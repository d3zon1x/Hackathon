"""Analytics utilities built on top of Shopify Admin API data."""
from __future__ import annotations

from collections import defaultdict
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from typing import Any, Dict, List
from api.shopify.client import ShopifyGraphQLClient
from api.shopify.utils import parse_graphql_edges

# Optimized query that works with your permissions
SALES_ANALYTICS_QUERY = """
query getSalesAnalytics($first: Int!, $query: String) {
  orders(first: $first, query: $query, sortKey: CREATED_AT, reverse: true) {
    edges {
      node {
        id
        name
        createdAt
        financialStatus
        fulfillmentStatus
        cancelledAt
        totalPriceSet {
          shopMoney {
            amount
            currencyCode
          }
        }
        subtotalPriceSet {
          shopMoney {
            amount
            currencyCode
          }
        }
        totalRefundedSet {
          shopMoney {
            amount
            currencyCode
          }
        }
        currentSubtotalPriceSet {
          shopMoney {
            amount
            currencyCode
          }
        }
        currentTotalPriceSet {
          shopMoney {
            amount
            currencyCode
          }
        }
        lineItems(first: 100) {
          edges {
            node {
              id
              name
              quantity
              sku
              variant {
                id
                title
                sku
                product {
                  id
                  title
                }
              }
              originalUnitPriceSet {
                shopMoney {
                  amount
                  currencyCode
                }
              }
            }
          }
        }
      }
    }
  }
}
"""


def _format_created_at_filter(days: int) -> str:
    interval_start = datetime.now(timezone.utc) - timedelta(days=days)
    # Shopify expects RFC 3339 timestamps (ISO 8601 with Z)
    return interval_start.isoformat().replace("+00:00", "Z")


def _money_to_decimal(money: Dict[str, Any]) -> Decimal:
    amount = money.get("amount", "0") if money else "0"
    return Decimal(str(amount))


async def _fetch_sales_orders(client: ShopifyGraphQLClient, days: int, first: int = 250) -> List[Dict[str, Any]]:
    """Fetch orders for sales calculations, excluding problematic statuses."""
    created_at_min = _format_created_at_filter(days)
    
    # Only fetch orders that are likely to contribute to revenue
    # Exclude cancelled, refunded, and pending orders from the query itself
    query_filter = f"created_at:>={created_at_min} AND -financial_status:refunded AND -financial_status:voided"
    
    try:
        response = await client.execute_query(
            SALES_ANALYTICS_QUERY,
            {"first": min(first, 250), "query": query_filter},
        )
        orders = response.get("data", {}).get("orders", {})
        return parse_graphql_edges(orders.get("edges", []))
    except Exception as e:
        import logging
        logger = logging.getLogger(__name__)
        logger.error(f"Failed to fetch sales orders: {str(e)}")
        return []


def _is_order_valid_for_revenue(order: Dict[str, Any]) -> bool:
    """Check if an order should be included in revenue calculations."""
    # Check if order was cancelled
    if order.get("cancelledAt"):
        return False
    
    # Check financial status
    financial_status = (order.get("financialStatus") or "").upper()
    if financial_status in ["REFUNDED", "VOIDED"]:
        return False
    
    # Check fulfillment status
    fulfillment_status = (order.get("fulfillmentStatus") or "").upper()
    if fulfillment_status == "CANCELLED":
        return False
    
    # Only include orders that are at least authorized
    valid_financial_statuses = ["PAID", "PARTIALLY_PAID", "AUTHORIZED", "PARTIALLY_REFUNDED"]
    return financial_status in valid_financial_statuses


def _calculate_order_net_revenue(order: Dict[str, Any]) -> Decimal:
    """Calculate the net revenue for an order (total minus refunds)."""
    # Try to use current total (accounts for edits and refunds)
    current_total = order.get("currentTotalPriceSet", {}).get("shopMoney")
    if current_total:
        return _money_to_decimal(current_total)
    
    # Fallback: calculate from total minus refunds
    total = _money_to_decimal(order.get("totalPriceSet", {}).get("shopMoney"))
    refunded = _money_to_decimal(order.get("totalRefundedSet", {}).get("shopMoney"))
    
    net_amount = total - refunded
    return max(net_amount, Decimal("0"))  # Don't count negative revenues


async def calculate_sales_metrics(client: ShopifyGraphQLClient, days: int = 30) -> Dict[str, Any]:
    """Calculate sales metrics excluding cancelled and refunded orders."""
    orders = await _fetch_sales_orders(client, days)
    
    if not orders:
        return {
            "total_revenue": Decimal("0"),
            "order_count": 0,
            "average_order_value": Decimal("0")
        }
    
    total_revenue = Decimal("0")
    valid_orders = 0
    excluded_orders = 0
    
    for order in orders:
        if not _is_order_valid_for_revenue(order):
            excluded_orders += 1
            continue
        
        net_revenue = _calculate_order_net_revenue(order)
        if net_revenue > 0:
            total_revenue += net_revenue
            valid_orders += 1
    
    average_order_value = total_revenue / valid_orders if valid_orders > 0 else Decimal("0")
    
    return {
        "total_revenue": total_revenue,
        "order_count": valid_orders,
        "average_order_value": average_order_value,
        "excluded_orders": excluded_orders,  # For transparency
        "total_orders_checked": len(orders)
    }


async def get_top_products(
    client: ShopifyGraphQLClient,
    *,
    days: int = 30,
    limit: int = 10,
) -> List[Dict[str, Any]]:
    """Get top selling products excluding cancelled/refunded orders."""
    orders = await _fetch_sales_orders(client, days)
    product_totals: Dict[str, Dict[str, Any]] = {}

    for order in orders:
        # Skip invalid orders
        if not _is_order_valid_for_revenue(order):
            continue
        
        line_items = parse_graphql_edges(order.get("lineItems", {}).get("edges", []))
        
        for item in line_items:
            quantity = item.get("quantity", 0)
            price = _money_to_decimal(
                item.get("originalUnitPriceSet", {}).get("shopMoney")
            )
            revenue = price * quantity
            
            variant = item.get("variant") or {}
            product = variant.get("product") or {}
            product_id = product.get("id") or variant.get("id") or item.get("id")
            
            if not product_id:
                continue
            
            entry = product_totals.setdefault(
                product_id,
                {
                    "product_id": product_id,
                    "title": product.get("title") or variant.get("title") or item.get("name"),
                    "total_revenue": Decimal("0"),
                    "quantity_sold": 0,
                },
            )
            entry["total_revenue"] += revenue
            entry["quantity_sold"] += quantity
    
    sorted_products = sorted(
        product_totals.values(),
        key=lambda product: (product["total_revenue"], product["quantity_sold"]),
        reverse=True,
    )
    
    return sorted_products[:limit]


async def get_sales_trend(client: ShopifyGraphQLClient, *, days: int = 30) -> List[Dict[str, Any]]:
    """Get daily sales trend excluding cancelled/refunded orders."""
    orders = await _fetch_sales_orders(client, days)
    daily_totals: Dict[str, Decimal] = defaultdict(lambda: Decimal("0"))
    
    for order in orders:
        # Skip invalid orders
        if not _is_order_valid_for_revenue(order):
            continue
        
        created_at = order.get("createdAt")
        if not created_at:
            continue
        
        day_key = created_at[:10]  # YYYY-MM-DD
        net_revenue = _calculate_order_net_revenue(order)
        
        if net_revenue > 0:
            daily_totals[day_key] += net_revenue
    
    # Fill in missing days with zero
    start_date = datetime.now(timezone.utc) - timedelta(days=days)
    all_days = []
    
    for i in range(days + 1):
        day = start_date + timedelta(days=i)
        day_key = day.strftime("%Y-%m-%d")
        all_days.append({
            "date": day_key,
            "total_revenue": daily_totals.get(day_key, Decimal("0"))
        })
    
    return sorted(all_days, key=lambda x: x["date"])