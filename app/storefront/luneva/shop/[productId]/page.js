import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { products, findProduct, formatPrice } from '@/lib/storefronts/luneva';
import AddToCartButton from '@/components/storefronts/luneva/AddToCartButton';
import CartStatusBar from '@/components/storefronts/luneva/CartStatusBar';

export function generateStaticParams() {
  return products.map((p) => ({ productId: p.id }));
}

export async function generateMetadata({ params }) {
  const product = findProduct((await params).productId);
  return { title: product ? `${product.name} — LUNÉVA` : 'LUNÉVA' };
}

export default async function ProductPage({ params }) {
  const product = findProduct((await params).productId);
  if (!product) notFound();

  const otherProducts = products.filter((p) => p.id !== product.id);

  return (
    <main className="lv-product-page lv-section">
      <CartStatusBar />
      <div className="lv-container">
        <p className="lv-text-center lv-shop-back">
          <Link href="/shop">← Back to shop</Link>
        </p>

        <div className="lv-product-detail-grid">
          <div className="lv-product-image">
            <Image src={product.image} alt={product.name} fill style={{ objectFit: 'cover' }} priority />
          </div>
          <div className="lv-product-detail-info">
            <p className="lv-eyebrow">THE EVERYDAY ESSENTIAL</p>
            <h1>{product.name}</h1>
            <p>{product.description}</p>
            <p className="lv-product-sub">Double-wall insulated stainless steel with an easy-carry handle.</p>
            <p className="lv-price lv-price-large">{formatPrice(product.priceCents)}</p>
            <p className="lv-colour-label">COLOUR — {product.colour.toUpperCase()}</p>
            <AddToCartButton productId={product.id} label={`ADD ${product.colour.toUpperCase()} TO BAG · ${formatPrice(product.priceCents)}`} />
            <div className="lv-badge-row">
              <span>FREE SHIPPING OVER $75</span>
              <span>30-DAY RETURNS</span>
            </div>
          </div>
        </div>

        <div className="lv-product-page-other">
          <h2 className="lv-text-center">Also available in</h2>
          <div className="lv-shop-grid">
            {otherProducts.map((p) => (
              <Link href={`/shop/${p.id}`} className="lv-shop-card-link" key={p.id}>
                <div className="lv-shop-card">
                  <div className="lv-shop-card-image">
                    <Image src={p.image} alt={p.name} fill style={{ objectFit: 'cover' }} />
                  </div>
                  <h3 className="lv-shop-card-name">{p.name}</h3>
                  <p className="lv-price">{formatPrice(p.priceCents)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
