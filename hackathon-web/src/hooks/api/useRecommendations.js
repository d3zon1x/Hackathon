import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import recommendationService from '../../api/services/recommendationService';

export const useRecommendations = (filters = {}) => {
  return useQuery({
    queryKey: ['recommendations', filters],
    queryFn: () => recommendationService.getRecommendations(filters),
    staleTime: 2 * 60 * 1000,
    placeholderData: (previousData) => previousData,
  });
};

export const useActionRecommendation = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ recommendationId, actionData }) =>
      recommendationService.actionRecommendation(recommendationId, actionData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
    },
  });
};

export const useGenerateRecommendations = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => recommendationService.generateRecommendations(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['recommendations'] });
    },
  });
};
