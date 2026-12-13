import ProductPageView from '@/components/storePages/ProductPageView';

// The product page for visitors who are not signed in (proxy.js rewrites them
// here, the address in their browser does not change). It is built on each
// visit and NOT kept as a saved copy: with thousands of products, most visited
// rarely and mostly by search engines, far more saved copies were written
// than read (10K write units against 3.9K read, measured 16 Nov 2026 on the
// old hosting), and those writes were what pushed the site over its plan. Category,
// brand and store pages are still saved copies.
export { generateMetadata } from '@/components/storePages/ProductPageView';
export const dynamic = 'force-dynamic';

export default async function GuestProductPage(props) {
  return ProductPageView(props, null);
}
