"""FastAPI routes for Shopify Admin API integration."""
from __future__ import annotations

from typing import Optional
import logging

from dotenv import load_dotenv
from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, validator

from api.shopify.analytics import calculate_sales_metrics, get_top_products, get_sales_trend
from api.shopify.client import ShopifyGraphQLClient, ShopifyAuthenticationError, ShopifyRateLimitError, ShopifyAPIError
from api.shopify.queries import fetch_products, fetch_orders, fetch_inventory_levels, fetch_locations, fetch_customers
from api.shopify.utils import fetch_all_pages
from app.services.shopify_settings_service import (
    ShopifySettings,
    ShopifySettingsNotConfigured,
    shopify_settings_service,
)

load_dotenv()
logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/v1/shopify", tags=["shopify"])


class ShopifySettingsPayload(BaseModel):
    """Incoming payload for saving or testing Shopify credentials."""

    shop_url: str = Field(..., description="Shopify shop domain")
    access_token: Optional[str] = Field(
        default=None,
        description="Admin API access token. Leave empty to reuse stored token.",
    )
    api_version: str = Field(default="2025-01", description="Shopify Admin API version")

    @validator("shop_url")
    def _normalize_shop_url(cls, value: str) -> str:  # pylint: disable=E0213
        cleaned = value.strip()
        if cleaned.startswith("https://"):
            cleaned = cleaned[len("https://") :]
        if cleaned.startswith("http://"):
            cleaned = cleaned[len("http://") :]
        return cleaned.rstrip("/")


async def get_client() -> ShopifyGraphQLClient:
    """Get configured Shopify client or raise appropriate error."""
    try:
        settings = shopify_settings_service.get_settings()
        
        if not settings.shop_url or not settings.access_token:
            raise HTTPException(
                status_code=503,
                detail="Shopify integration not properly configured. Please configure shop URL and access token in Settings."
            )
        
        return ShopifyGraphQLClient(
            shop_url=settings.shop_url,
            access_token=settings.access_token,
            api_version=settings.api_version,
        )
    except ShopifySettingsNotConfigured as exc:
        raise HTTPException(
            status_code=503,
            detail="Shopify settings not configured. Please go to Settings page and configure Shopify integration."
        ) from exc
    except HTTPException:
        raise
    except Exception as exc:
        logger.error(f"Failed to create Shopify client: {str(exc)}", exc_info=True)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to initialize Shopify client: {str(exc)}"
        ) from exc


def _handle_query_error(exc: Exception) -> HTTPException:
    """Convert Shopify exceptions to HTTP exceptions with proper status codes."""
    if isinstance(exc, ShopifyAuthenticationError):
        return HTTPException(
            status_code=401,
            detail=f"Shopify authentication failed. Please check your access token: {str(exc)}"
        )
    if isinstance(exc, ShopifyRateLimitError):
        return HTTPException(
            status_code=429,
            detail=f"Shopify API rate limit exceeded. Please try again later: {str(exc)}"
        )
    if isinstance(exc, ShopifyAPIError):
        # Log the full error for debugging
        logger.error(f"Shopify API error: {str(exc)}")
        return HTTPException(
            status_code=400,
            detail=f"Shopify API error: {str(exc)}"
        )
    
    logger.error(f"Unexpected error in Shopify integration: {str(exc)}", exc_info=True)
    return HTTPException(
        status_code=500,
        detail=f"An unexpected error occurred: {str(exc)}"
    )


@router.get("/config")
async def get_shopify_config() -> dict[str, object]:
    """Expose whether Shopify credentials have been configured."""
    if not shopify_settings_service.has_settings():
        return {"configured": False}

    try:
        settings = shopify_settings_service.get_settings()
        
        # Mask the access token for security
        masked_token = None
        if settings.access_token:
            token = settings.access_token
            if len(token) > 4:
                masked_token = f"{'*' * (len(token) - 4)}{token[-4:]}"
            else:
                masked_token = "****"

        return {
            "configured": True,
            "shop_url": settings.shop_url,
            "api_version": settings.api_version,
            "access_token_masked": masked_token,
            "has_access_token": bool(settings.access_token),
        }
    except Exception as exc:
        logger.error(f"Error getting Shopify config: {str(exc)}")
        return {"configured": False, "error": str(exc)}


@router.post("/config")
async def save_shopify_config(payload: ShopifySettingsPayload) -> dict[str, object]:
    """Persist Shopify credentials for subsequent API calls."""
    token_to_use: Optional[str] = payload.access_token
    
    if shopify_settings_service.has_settings() and token_to_use is None:
        existing_settings = shopify_settings_service.get_settings()
        token_to_use = existing_settings.access_token

    if not token_to_use:
        raise HTTPException(status_code=400, detail="Access token is required")

    settings_model = ShopifySettings(
        shop_url=payload.shop_url,
        access_token=token_to_use,
        api_version=payload.api_version,
    )

    shopify_settings_service.save_settings(settings_model)
    shopify_settings_service.reset_cache()
    
    return {"message": "Shopify settings saved successfully", "has_access_token": True}


@router.post("/test-credentials")
async def test_shopify_credentials(payload: ShopifySettingsPayload) -> dict[str, object]:
    """Validate provided Shopify credentials."""
    token_to_use = payload.access_token
    
    if token_to_use is None and shopify_settings_service.has_settings():
        try:
            token_to_use = shopify_settings_service.get_settings().access_token
        except ShopifySettingsNotConfigured:
            token_to_use = None

    if not token_to_use:
        raise HTTPException(
            status_code=400,
            detail="Access token is required to test credentials"
        )

    client = ShopifyGraphQLClient(
        shop_url=payload.shop_url,
        access_token=token_to_use,
        api_version=payload.api_version,
    )

    try:
        response = await client.execute_query(
            """
            query getShopInfo {
              shop {
                name
                primaryDomain { url }
                currencyCode
              }
            }
            """
        )
        
        shop_data = response.get("data", {}).get("shop", {})
        return {
            "success": True,
            "shop_name": shop_data.get("name"),
            "primary_domain": (shop_data.get("primaryDomain") or {}).get("url"),
            "currency": shop_data.get("currencyCode", "USD")
        }
    except Exception as exc:
        raise _handle_query_error(exc) from exc


@router.get("/products")
async def get_products(
    cursor: Optional[str] = Query(default=None),
    query: Optional[str] = Query(default=None),
    limit: int = Query(default=50, le=250),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        return await fetch_products(client, cursor=cursor, query=query, limit=limit)
    except Exception as exc:
        raise _handle_query_error(exc) from exc


@router.get("/orders")
async def get_orders(
    cursor: Optional[str] = Query(default=None),
    status: Optional[str] = Query(default=None),
    query: Optional[str] = Query(default=None),
    limit: int = Query(default=50, le=250),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    filters = []
    if status:
        filters.append(f"fulfillment_status:{status}")
    if query:
        filters.append(query)
    combined_query = " ".join(filters) or None

    try:
        return await fetch_orders(client, cursor=cursor, query=combined_query, limit=limit)
    except Exception as exc:
        raise _handle_query_error(exc) from exc


@router.get("/inventory")
async def get_inventory(
    cursor: Optional[str] = Query(default=None),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        return await fetch_inventory_levels(client, cursor=cursor)
    except Exception as exc:
        raise _handle_query_error(exc) from exc


@router.get("/inventory/locations")
async def get_inventory_locations(client: ShopifyGraphQLClient = Depends(get_client)):
    try:
        return await fetch_locations(client)
    except Exception as exc:
        raise _handle_query_error(exc) from exc


@router.get("/customers")
async def get_customers(
    cursor: Optional[str] = Query(default=None),
    search: Optional[str] = Query(default=None),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    query_string = None
    if search:
        query_string = search if ":" in search else f"{search}"
    
    try:
        return await fetch_customers(client, cursor=cursor, query=query_string)
    except Exception as exc:
        raise _handle_query_error(exc) from exc


@router.get("/analytics/sales")
async def get_sales_analytics(
    days: int = Query(default=30, le=365),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    """Get sales analytics excluding cancelled and refunded orders."""
    try:
        metrics = await calculate_sales_metrics(client, days=days)
        
        # Ensure all numeric values are JSON serializable
        return {
            "total_revenue": float(metrics["total_revenue"]),
            "order_count": metrics["order_count"],
            "average_order_value": float(metrics["average_order_value"]),
            "excluded_orders": metrics.get("excluded_orders", 0),
            "total_orders_checked": metrics.get("total_orders_checked", 0),
            "days": days
        }
    except Exception as exc:
        logger.error(f"Error in sales analytics: {str(exc)}", exc_info=True)
        
        # Return empty data with error flag instead of raising exception
        return {
            "total_revenue": 0.0,
            "order_count": 0,
            "average_order_value": 0.0,
            "days": days,
            "error": True,
            "message": str(exc)
        }


@router.get("/analytics/top-products")
async def get_top_products_endpoint(
    days: int = Query(default=30, le=365),
    limit: int = Query(default=10, le=100),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    """Get top selling products excluding cancelled and refunded orders."""
    try:
        products = await get_top_products(client, days=days, limit=limit)
        
        # Convert Decimal to float for JSON serialization
        for product in products:
            product["total_revenue"] = float(product["total_revenue"])
        
        return {
            "products": products,
            "days": days,
            "limit": limit
        }
    except Exception as exc:
        logger.error(f"Error in top products: {str(exc)}", exc_info=True)
        return {
            "products": [],
            "days": days,
            "limit": limit,
            "error": True,
            "message": str(exc)
        }


@router.get("/analytics/sales-trend")
async def get_sales_trend_endpoint(
    days: int = Query(default=30, le=365),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    """Get daily sales trend excluding cancelled and refunded orders."""
    try:
        trend = await get_sales_trend(client, days=days)
        
        # Convert Decimal to float for JSON serialization
        for day in trend:
            day["total_revenue"] = float(day["total_revenue"])
        
        return {
            "trend": trend,
            "days": days
        }
    except Exception as exc:
        logger.error(f"Error in sales trend: {str(exc)}", exc_info=True)
        return {
            "trend": [],
            "days": days,
            "error": True,
            "message": str(exc)
        }


@router.get("/bulk/products")
async def get_all_products(
    max_pages: int = Query(default=10, le=40),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        products, page_info = await fetch_all_pages(
            lambda **kwargs: fetch_products(client, **kwargs),
            key="products",
            max_pages=max_pages
        )
        return {"products": products, "page_info": page_info}
    except Exception as exc:
        raise _handle_query_error(exc) from exc