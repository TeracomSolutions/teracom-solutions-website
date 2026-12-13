import Image from 'next/image';
import Link from 'next/link';

export default function HeroSection() {
  return (
    <section className="lv-hero">
      <div className="lv-hero-image-bg">
        <Image
          src="/storefronts/luneva/images/luneva-beach-three.jpg"
          alt="Cloud, Oat, and Noir LUNÉVA bottles overlooking the coast"
          fill
          priority
          style={{ objectFit: 'cover' }}
        />
        <div className="lv-hero-image-overlay" />
      </div>
      <div className="lv-container lv-hero-content">
        <p className="lv-hero-eyebrow">THE 32 OZ EVERYDAY BOTTLE</p>
        <h1 className="lv-hero-headline">LUNÉVA</h1>
        <p className="lv-hero-description">A beautifully balanced, double-wall insulated bottle designed to move through every part of your day.</p>
        <div className="lv-hero-cta-row">
          <Link href="/shop" className="lv-btn">SHOP THE BOTTLE</Link>
          <span className="lv-price">$59.95</span>
        </div>
      </div>
    </section>
  );
}
