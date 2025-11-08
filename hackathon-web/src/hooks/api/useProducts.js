import { useQuery } from '@tanstack/react-query';
import productService from '../../api/services/productService';
import { adaptBackendProduct, adaptBackendProducts } from '../../adapters/productAdapter';

const adaptProductsResponse = (data) => ({
  products: adaptBackendProducts(data),
  pageInfo: data?.page_info ?? data?.pageInfo ?? null,
  raw: data,
});

export const useProducts = (params = {}, options = {}) => {
  const { enabled, ...queryOptions } = options;
  return useQuery({
    queryKey: ['products', params],
    queryFn: () => productService.getProducts(params),
    select: adaptProductsResponse,
    staleTime: 2 * 60 * 1000,
    placeholderData: (previousData) => previousData,
    enabled: enabled ?? true,
    ...queryOptions,
  });
};

export const useProduct = (productId, options = {}) => {
  const { enabled, ...queryOptions } = options;
  return useQuery({
    queryKey: ['product', productId],
    queryFn: async () => {
      const raw = await productService.getProductById(productId);
      return raw ? adaptBackendProduct(raw) : null;
    },
    enabled: Boolean(productId) && (enabled !== false),
    placeholderData: (previousData) => previousData,
    ...queryOptions,
  });
};
