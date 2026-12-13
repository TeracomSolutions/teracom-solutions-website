import Image from 'next/image';
import Link from 'next/link';
import { products, formatPrice } from '@/lib/storefronts/luneva';
import AddToCartButton from '@/components/storefronts/luneva/AddToCartButton';
import CartStatusBar from '@/components/storefronts/luneva/CartStatusBar';

export const metadata = {
  title: 'Shop — LUNÉVA',
};

export default function ShopPage() {
  return (
    <main className="lv-shop-page lv-section">
      <CartStatusBar />
      <div className="lv-container">
        <p className="lv-eyebrow lv-text-center">THE 32 OZ EVERYDAY BOTTLE</p>
        <h1 className="lv-text-center">Shop LUNÉVA</h1>
        <p className="lv-text-center lv-shop-intro">One bottle, three considered finishes. Choose the one that fits your day.</p>
        <p className="lv-text-center lv-shop-gst-note">Prices shown include GST.</p>

        <div className="lv-shop-grid">
          {products.map((product) => (
            <div className="lv-shop-card" key={product.id}>
              <Link href={`/shop/${product.id}`} className="lv-shop-card-link">
                <div className="lv-shop-card-image">
                  <Image src={product.image} alt={product.name} fill style={{ objectFit: 'cover' }} />
                </div>
                <h3 className="lv-shop-card-name">{product.name}</h3>
                <p className="lv-shop-card-desc">{product.description}</p>
                <p className="lv-price">{formatPrice(product.priceCents)}</p>
              </Link>
              <AddToCartButton productId={product.id} />
            </div>
          ))}
        </div>

        <p className="lv-text-center lv-shop-back">
          <Link href="/">← Back to home</Link>
        </p>
      </div>
    </main>
  );
}
