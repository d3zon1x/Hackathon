const parseAmount = (value) => {
  if (typeof value === 'number') return value;
  if (value == null) return 0;
  const parsed = Number.parseFloat(value);
  return Number.isNaN(parsed) ? 0 : parsed;
};

export const adaptBackendOrder = (backendOrder = {}) => {
  const totalPrice = backendOrder?.totalPriceSet?.shopMoney;
  const subtotalPrice = backendOrder?.subtotalPriceSet?.shopMoney;
  return {
    id: backendOrder.id ?? backendOrder.name,
    orderNumber: backendOrder.name ?? backendOrder.id ?? 'N/A',
    customerName: backendOrder.customer?.displayName ?? backendOrder.customer?.email ?? 'Unknown customer',
    total: parseAmount(totalPrice?.amount ?? subtotalPrice?.amount ?? 0),
    currency: totalPrice?.currencyCode ?? subtotalPrice?.currencyCode ?? 'USD',
    createdAt: backendOrder.createdAt ?? null,
    fulfillmentStatus: backendOrder.displayFulfillmentStatus ?? 'UNKNOWN',
    financialStatus: backendOrder.displayFinancialStatus ?? 'UNKNOWN',
    raw: backendOrder,
  };
};

export const adaptBackendOrders = (response = {}) => {
  const list = response.orders ?? response.items ?? response.data ?? [];
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map(adaptBackendOrder);
};
