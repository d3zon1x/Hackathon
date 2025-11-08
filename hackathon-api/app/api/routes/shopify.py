"""FastAPI routes for Shopify Admin API integration."""
from __future__ import annotations

import os
from functools import lru_cache
from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Query

from app.shopify.analytics import calculate_sales_metrics, get_sales_trend, get_top_products
from app.shopify.client import (
    ShopifyAPIError,
    ShopifyAuthenticationError,
    ShopifyGraphQLClient,
    ShopifyRateLimitError,
)
from app.shopify.queries import (
    fetch_customers,
    fetch_inventory_levels,
    fetch_locations,
    fetch_orders,
    fetch_products,
)
from app.shopify.utils import fetch_all_pages

router = APIRouter(prefix="/api/v1/shopify", tags=["shopify"])


@lru_cache
def _get_cached_client() -> ShopifyGraphQLClient:
    shop_url = os.getenv("SHOPIFY_SHOP_URL")
    access_token = os.getenv("SHOPIFY_ACCESS_TOKEN")
    api_version = os.getenv("SHOPIFY_API_VERSION")
    if not shop_url or not access_token:
        raise RuntimeError("Shopify credentials are not configured")
    return ShopifyGraphQLClient(shop_url=shop_url, access_token=access_token, api_version=api_version)


async def get_client() -> ShopifyGraphQLClient:
    try:
        return _get_cached_client()
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc


def _handle_query_error(exc: Exception) -> HTTPException:
    if isinstance(exc, ShopifyAuthenticationError):
        return HTTPException(status_code=401, detail=str(exc))
    if isinstance(exc, ShopifyRateLimitError):
        return HTTPException(status_code=429, detail=str(exc))
    if isinstance(exc, ShopifyAPIError):
        return HTTPException(status_code=400, detail=str(exc))
    return HTTPException(status_code=500, detail="Unexpected Shopify integration error")


@router.get("/products")
async def get_products(
    cursor: Optional[str] = Query(default=None),
    query: Optional[str] = Query(default=None),
    limit: int = Query(default=50, le=250),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        return await fetch_products(client, cursor=cursor, query=query, limit=limit)
    except Exception as exc:  # pylint: disable=broad-except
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
    except Exception as exc:  # pylint: disable=broad-except
        raise _handle_query_error(exc) from exc


@router.get("/inventory")
async def get_inventory(
    cursor: Optional[str] = Query(default=None),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        return await fetch_inventory_levels(client, cursor=cursor)
    except Exception as exc:  # pylint: disable=broad-except
        raise _handle_query_error(exc) from exc


@router.get("/inventory/locations")
async def get_inventory_locations(client: ShopifyGraphQLClient = Depends(get_client)):
    try:
        return await fetch_locations(client)
    except Exception as exc:  # pylint: disable=broad-except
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
    except Exception as exc:  # pylint: disable=broad-except
        raise _handle_query_error(exc) from exc


@router.get("/analytics/sales")
async def get_sales_analytics(
    days: int = Query(default=30, le=365),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        metrics = await calculate_sales_metrics(client, days=days)
        return {**metrics, "days": days}
    except Exception as exc:  # pylint: disable=broad-except
        raise _handle_query_error(exc) from exc


@router.get("/analytics/top-products")
async def get_top_products_endpoint(
    days: int = Query(default=30, le=365),
    limit: int = Query(default=10, le=100),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        products = await get_top_products(client, days=days, limit=limit)
        return {"products": products, "days": days, "limit": limit}
    except Exception as exc:  # pylint: disable=broad-except
        raise _handle_query_error(exc) from exc


@router.get("/analytics/sales-trend")
async def get_sales_trend_endpoint(
    days: int = Query(default=30, le=365),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        trend = await get_sales_trend(client, days=days)
        return {"trend": trend, "days": days}
    except Exception as exc:  # pylint: disable=broad-except
        raise _handle_query_error(exc) from exc


@router.get("/bulk/products")
async def get_all_products(
    max_pages: int = Query(default=10, le=40),
    client: ShopifyGraphQLClient = Depends(get_client),
):
    try:
        products, page_info = await fetch_all_pages(
            lambda **kwargs: fetch_products(client, **kwargs), key="products", max_pages=max_pages
        )
        return {"products": products, "page_info": page_info}
    except Exception as exc:  # pylint: disable=broad-except
        raise _handle_query_error(exc) from exc
