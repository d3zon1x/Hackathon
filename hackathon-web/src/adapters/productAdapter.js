const parseInventory = (product = {}) => {
  const inventory =
    product.totalInventory ??
    product.total_inventory ??
    product.current_stock ??
    product.stock ??
    0;
  if (typeof inventory === 'number') return inventory;
  const parsed = Number.parseInt(inventory, 10);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const parsePrice = (variant = {}) => {
  const price = variant.price ?? variant.amount;
  if (typeof price === 'number') return price;
  const parsed = Number.parseFloat(price ?? 0);
  return Number.isNaN(parsed) ? 0 : parsed;
};

const extractVariants = (backendProduct = {}) => {
  if (Array.isArray(backendProduct.variants)) {
    return backendProduct.variants;
  }
  const edges = backendProduct.variants?.edges;
  if (Array.isArray(edges)) {
    return edges.map((edge) => edge?.node ?? edge).filter(Boolean);
  }
  return [];
};

export const adaptBackendProduct = (backendProduct = {}) => {
  const variants = extractVariants(backendProduct);
  const primaryVariant = variants[0] ?? null;
  const fallbackVariant = {
    sku: backendProduct.sku,
    price: backendProduct.selling_price ?? backendProduct.price,
  };
  const chosenVariant = primaryVariant ?? fallbackVariant;
  return {
    id: backendProduct.id ?? backendProduct.gid ?? backendProduct.sku ?? 'N/A',
    sku: chosenVariant?.sku ?? backendProduct.sku ?? 'N/A',
    name: backendProduct.title ?? backendProduct.name ?? 'Unnamed product',
    category: backendProduct.productType ?? backendProduct.category ?? 'Uncategorized',
    stock: parseInventory(backendProduct),
    price: parsePrice(chosenVariant ?? {}),
    raw: backendProduct,
  };
};

export const adaptBackendProducts = (response = {}) => {
  const list = response.products ?? response.items ?? [];
  if (!Array.isArray(list)) {
    return [];
  }
  return list.map(adaptBackendProduct);
};
