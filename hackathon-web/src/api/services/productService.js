import apiClient from '../client';

const productService = {
  async getProducts(params = {}) {
    const response = await apiClient.get('/api/v1/shopify/products', { params });
    return response.data;
  },

  async getProductById(productId) {
    const response = await apiClient.get('/api/v1/shopify/products', {
      params: { limit: 1, query: productId },
    });
    const products = response.data?.products ?? [];
    return products[0] ?? null;
  },
};

export default productService;
