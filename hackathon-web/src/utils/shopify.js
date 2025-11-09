/**
 * Extract numeric ID from Shopify GID format
 * @param {string} gid - Shopify GID like "gid://shopify/Product/7993198182454"
 * @returns {string} - Numeric ID like "7993198182454"
 */
export const extractShopifyId = (gid) => {
  if (!gid) return null;
  
  // If it's already a numeric ID, return it
  if (typeof gid === 'number') return gid.toString();
  if (/^\d+$/.test(gid)) return gid;
  
  // Extract from GID format: gid://shopify/ResourceType/ID
  const match = gid.match(/gid:\/\/shopify\/\w+\/(\d+)/);
  return match ? match[1] : gid;
};

/**
 * Get the Shopify store name from various sources
 * @param {object} item - Product or order object
 * @returns {string} - Store name or default
 */
export const getShopifyStoreName = (item) => {
  // Try to extract from shop field or use a default
  return item?.shop || 'mockstore-9115';
};

/**
 * Generate Shopify admin URL for a product
 * @param {object} product - Product object
 * @returns {string} - Full Shopify admin URL
 */
export const getProductAdminUrl = (product) => {
  const storeName = getShopifyStoreName(product);
  const productId = extractShopifyId(product.id || product.gid);
  return `https://admin.shopify.com/store/${storeName}/products/${productId}`;
};

/**
 * Generate Shopify admin URL for an order
 * @param {object} order - Order object
 * @returns {string} - Full Shopify admin URL
 */
export const getOrderAdminUrl = (order) => {
  const storeName = getShopifyStoreName(order);
  const orderId = extractShopifyId(order.id || order.gid);
  return `https://admin.shopify.com/store/${storeName}/orders/${orderId}`;
};
