from enum import Enum
from typing import List

class OrderFinancialStatus(str, Enum):
    PENDING = "pending"
    AUTHORIZED = "authorized"
    PARTIALLY_PAID = "partially_paid"
    PAID = "paid"
    PARTIALLY_REFUNDED = "partially_refunded"
    REFUNDED = "refunded"
    VOIDED = "voided"

class OrderFulfillmentStatus(str, Enum):
    FULFILLED = "fulfilled"
    PARTIAL = "partial"
    UNFULFILLED = "unfulfilled"
    RESTOCKED = "restocked"
    CANCELLED = "cancelled"

# Configuration for which order statuses to include in revenue calculations
REVENUE_INCLUDED_FINANCIAL_STATUSES: List[str] = [
    OrderFinancialStatus.PAID,
    OrderFinancialStatus.PARTIALLY_PAID,
    OrderFinancialStatus.AUTHORIZED,  # Optional - you may want to exclude authorized
]

REVENUE_EXCLUDED_FULFILLMENT_STATUSES: List[str] = [
    OrderFulfillmentStatus.CANCELLED,
    OrderFulfillmentStatus.RESTOCKED,
]

REVENUE_EXCLUDED_FINANCIAL_STATUSES: List[str] = [
    OrderFinancialStatus.REFUNDED,
    OrderFinancialStatus.VOIDED,
]