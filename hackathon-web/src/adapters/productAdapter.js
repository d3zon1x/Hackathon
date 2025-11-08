const parseInventory = (product = {}) => {
  const inventory = product.totalInventory ?? product.total_inventory ?? 0;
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

export const adaptBackendProduct = (backendProduct = {}) => {
  const primaryVariant = backendProduct.variants?.[0] ?? backendProduct.variants?.edges?.[0]?.node ?? null;
  return {
    id: backendProduct.id ?? backendProduct.gid ?? backendProduct.sku ?? 'N/A',
    sku: primaryVariant?.sku ?? 'N/A',
    name: backendProduct.title ?? backendProduct.name ?? 'Unnamed product',
    category: backendProduct.productType ?? backendProduct.category ?? 'Uncategorized',
    stock: parseInventory(backendProduct),
    price: parsePrice(primaryVariant ?? {}),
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
