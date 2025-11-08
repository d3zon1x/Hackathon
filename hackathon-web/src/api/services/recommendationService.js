import apiClient from '../client';

const recommendationService = {
  async getRecommendations(params = {}) {
    const response = await apiClient.get('/api/v1/recommendations', { params });
    return response.data;
  },

  async actionRecommendation(recommendationId, actionData) {
    const response = await apiClient.post(
      `/api/v1/recommendations/${recommendationId}/action`,
      actionData,
    );
    return response.data;
  },

  async generateRecommendations() {
    const response = await apiClient.post('/api/v1/recommendations/generate');
    return response.data;
  },
};

export default recommendationService;
