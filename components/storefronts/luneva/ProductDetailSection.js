import Image from 'next/image';
import AddToCartButton from './AddToCartButton';

export default function ProductDetailSection() {
  return (
    <section className="lv-product-detail lv-section">
      <div className="lv-container lv-product-detail-grid">
        <div className="lv-product-image">
          <Image
            src="/storefronts/luneva/images/luneva-rock-oat.jpg"
            alt="LUNÉVA 32 oz insulated bottle in Oat"
            fill
            style={{ objectFit: 'cover' }}
          />
        </div>
        <div className="lv-product-detail-info">
          <p className="lv-eyebrow">THE EVERYDAY ESSENTIAL</p>
          <h2>The LUNÉVA 32 oz bottle</h2>
          <p>One bottle, three considered finishes. Crafted from 18/8 food-grade stainless steel with a soft-touch matte coating, a comfortable handle, and a slim base that fits cup holders, bike cages, and the side pocket of your favourite tote.</p>
          <p className="lv-product-sub">Double-wall insulated stainless steel with an easy-carry handle.</p>
          <p className="lv-price lv-price-large">$59.95</p>
          <p className="lv-colour-label">COLOUR — OAT</p>
          <p className="lv-colour-desc">A warm neutral inspired by sunlit stone, quiet interiors, and an unhurried pace.</p>
          <AddToCartButton productId="luneva-oat" label="ADD OAT TO BAG · $59.95" />
          <div className="lv-badge-row">
            <span>FREE SHIPPING OVER $75</span>
            <span>30-DAY RETURNS</span>
          </div>
        </div>
      </div>
    </section>
  );
}
