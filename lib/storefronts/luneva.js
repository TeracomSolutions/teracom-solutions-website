// LUNÉVA's shop: the products and wording from Sharon's original site (Luneva-Collections/Luneva,
// last changed 25 October 2026), moved onto the shared website code on 13 December 2026.
// Prices are in cents and include GST.

export const BRAND_NAME = 'LUNÉVA';
export const ADMIN_URL = 'https://admin.luneva.com.au/admin';
export const IMAGE_BASE = '/storefronts/luneva/images';

export const products = [
  {
    id: 'luneva-cloud',
    sku: 'LUNEVA-32OZ-CLOUD',
    name: 'LUNÉVA 32oz — Cloud',
    colour: 'Cloud',
    description: 'A beautifully balanced, double-wall insulated bottle in a soft, light neutral finish.',
    priceCents: 5995,
    image: `${IMAGE_BASE}/luneva-held-white.jpg`,
  },
  {
    id: 'luneva-oat',
    sku: 'LUNEVA-32OZ-OAT',
    name: 'LUNÉVA 32oz — Oat',
    colour: 'Oat',
    description: 'A warm neutral inspired by sunlit stone, quiet interiors, and an unhurried pace.',
    priceCents: 5995,
    image: `${IMAGE_BASE}/luneva-rock-oat.jpg`,
  },
  {
    id: 'luneva-noir',
    sku: 'LUNEVA-32OZ-NOIR',
    name: 'LUNÉVA 32oz — Noir',
    colour: 'Noir',
    description: 'A deep matte black finish for a bottle that keeps pace anywhere life takes you.',
    priceCents: 5995,
    image: `${IMAGE_BASE}/luneva-desk-black.jpg`,
  },
];

export function findProduct(productId) {
  return products.find((p) => p.id === productId) || null;
}

export function formatPrice(cents) {
  return `$${(cents / 100).toFixed(2)}`;
}

export const MAX_QUANTITY = 20;

// The bag priced on the server from the list above; a price sent by the browser is never used.
// Returns { lines, totalCents }, or { error } for an unknown product or a quantity out of range.
export function priceCart(items) {
  if (!Array.isArray(items) || items.length === 0) return { error: 'Your bag is empty.' };
  const lines = [];
  for (const item of items) {
    const product = findProduct(item && item.productId);
    const quantity = Number(item && item.quantity);
    if (!product) return { error: 'One of the items in your bag is no longer available.' };
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) {
      return { error: `Choose between 1 and ${MAX_QUANTITY} of each bottle.` };
    }
    lines.push({ product, quantity });
  }
  return { lines, totalCents: lines.reduce((sum, line) => sum + line.product.priceCents * line.quantity, 0) };
}

export const metadata = {
  title: 'LUNÉVA - Hydration, Elevated',
  description: 'Premium 32oz double-wall insulated water bottle',
};

// Search engines get the shop pages only.
export function robots(siteUrl) {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/cart', '/checkout'] }],
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}

export function sitemap(siteUrl) {
  const paths = ['', '/shop', ...products.map((p) => `/shop/${p.id}`), '/our-design', '/journal', '/contact'];
  return paths.map((path) => ({ url: `${siteUrl}${path}` }));
}
