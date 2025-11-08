import apiClient from '../client';

const orderService = {
  async getOrders(params = {}) {
    const response = await apiClient.get('/api/v1/shopify/orders', { params });
    return response.data;
  },

  async getOrderById(orderId) {
    const response = await apiClient.get('/api/v1/shopify/orders', {
      params: { limit: 1, query: orderId },
    });
    const orders = response.data?.orders ?? [];
    return orders[0] ?? null;
  },

  async updateOrder(orderId, updates) {
    // Backend update endpoint may not exist yet; keep method for future parity.
    const response = await apiClient.patch(`/api/v1/orders/${orderId}`, updates);
    return response.data;
  },

  async createOrder(payload) {
    const response = await apiClient.post('/api/v1/orders', payload);
    return response.data;
  },
};

export default orderService;
