/**
 * Shopify utility functions for handling product URLs and IDs
 */

/**
 * Extract the numeric ID from a Shopify GID
 * @param {string} gid - Shopify GID (e.g., "gid://shopify/Product/7993198575670")
 * @returns {string} - Numeric ID
 */
export const extractShopifyId = (gid) => {
  if (!gid) return '';

  // If already numeric, return as is
  if (/^\d+$/.test(gid)) {
    return gid;
  }

  // Extract from GID format: gid://shopify/Product/ID
  const match = gid.match(/\/(\d+)$/);
  return match ? match[1] : gid;
};

/**
 * Get the Shopify store name from product data or settings
 * @param {object} product - Product object (optional)
 * @returns {string} - Store name
 */
export const getShopifyStoreName = (product) => {
  // Try to get from product data if it contains store info
  if (product?.store_name) {
    return product.store_name;
  }

  // Try to get from localStorage (saved during Shopify connection)
  try {
    const shopifySettings = localStorage.getItem('shopify_settings');
    if (shopifySettings) {
      const settings = JSON.parse(shopifySettings);
      if (settings.shop_url || settings.shopUrl) {
        const shopUrl = settings.shop_url || settings.shopUrl;
        // Extract store name from shop_url (e.g., "mystore.myshopify.com" -> "mystore")
        const match = shopUrl.match(/^([^.]+)/);
        if (match) {
          const storeName = match[1];
          // Cache it for faster access
          sessionStorage.setItem('shopify_store_name', storeName);
          return storeName;
        }
      }
    }
  } catch (e) {
    console.error('Error parsing Shopify settings:', e);
  }

  // Fallback: try to get from sessionStorage
  const cachedStoreName = sessionStorage.getItem('shopify_store_name');
  if (cachedStoreName) {
    return cachedStoreName;
  }

  // Try to fetch from API settings endpoint as last resort
  fetch('/api/v1/shopify/config')
    .then(res => res.json())
    .then(data => {
      if (data?.shop_url) {
        const match = data.shop_url.match(/^([^.]+)/);
        if (match) {
          const storeName = match[1];
          sessionStorage.setItem('shopify_store_name', storeName);
          localStorage.setItem('shopify_settings', JSON.stringify(data));
        }
      }
    })
    .catch(err => console.warn('Could not fetch Shopify settings:', err));

  // Default fallback - will be replaced after API call
  return 'admin';
};

/**
 * Save Shopify store name to cache for quick access
 * @param {string} shopUrl - Shopify shop URL
 */
export const cacheShopifyStoreName = (shopUrl) => {
  if (!shopUrl) return;

  const match = shopUrl.match(/^([^.]+)/);
  if (match) {
    const storeName = match[1];
    sessionStorage.setItem('shopify_store_name', storeName);
  }
};

/**
 * Generate Shopify admin URL for a product
 * @param {object} product - Product object with id or gid
 * @returns {string} - Shopify admin product URL
 */
export const getProductAdminUrl = (product) => {
  const storeName = getShopifyStoreName(product);
  const productId = extractShopifyId(product.id || product.gid || product.sku);
  return `https://admin.shopify.com/store/${storeName}/products/${productId}`;
};

/**
 * Generate Shopify admin URL for an order
 * @param {object} order - Order object with id or gid
 * @returns {string} - Shopify admin order URL
 */
export const getOrderAdminUrl = (order) => {
  const storeName = getShopifyStoreName(order);
  const orderId = extractShopifyId(order.id || order.gid);
  return `https://admin.shopify.com/store/${storeName}/orders/${orderId}`;
};

/**
 * Open Shopify admin product page in a new tab
 * @param {object} product - Product object
 */
export const openShopifyProduct = (product) => {
  const url = getProductAdminUrl(product);
  window.open(url, '_blank', 'noopener,noreferrer');
};

