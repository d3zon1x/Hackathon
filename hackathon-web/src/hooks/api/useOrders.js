import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import orderService from '../../api/services/orderService';
import { adaptBackendOrder, adaptBackendOrders } from '../../adapters/orderAdapter';

const adaptOrdersResponse = (data) => ({
  orders: adaptBackendOrders(data),
  pageInfo: data?.page_info ?? data?.pageInfo ?? null,
  raw: data,
});

export const useOrders = (params = {}, options = {}) => {
  const { enabled, ...queryOptions } = options;
  return useQuery({
    queryKey: ['orders', params],
    queryFn: () => orderService.getOrders(params),
    select: adaptOrdersResponse,
    staleTime: 5 * 60 * 1000,
    placeholderData: (previousData) => previousData,
    enabled: enabled ?? true,
    ...queryOptions,
  });
};

export const useOrder = (orderId, options = {}) => {
  const { enabled, ...queryOptions } = options;
  return useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => {
      const raw = await orderService.getOrderById(orderId);
      return raw ? adaptBackendOrder(raw) : null;
    },
    enabled: Boolean(orderId) && (enabled !== false),
    placeholderData: (previousData) => previousData,
    ...queryOptions,
  });
};

export const useUpdateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ orderId, updates }) => orderService.updateOrder(orderId, updates),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order', variables.orderId] });
      return data;
    },
  });
};

export const useCreateOrder = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload) => orderService.createOrder(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
};
