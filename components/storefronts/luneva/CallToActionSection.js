import Image from 'next/image';
import Link from 'next/link';

export default function CallToActionSection() {
  return (
    <section className="lv-call-to-action">
      <div className="lv-cta-image-wrapper">
        <Image
          src="/storefronts/luneva/images/luneva-three-routine.jpg"
          alt="Cloud, Oat, and Noir LUNÉVA bottles with the message Your routine, your moment"
          fill
          style={{ objectFit: 'cover' }}
        />
        <div className="lv-cta-overlay" />
      </div>
      <div className="lv-container lv-cta-content">
        <p className="lv-eyebrow">ONE BOTTLE. EVERY PART OF YOUR DAY.</p>
        <h2>Your routine, your moment.</h2>
        <p>From the first commute to the final class, LUNÉVA is the quiet constant designed to keep pace — so the small ritual of drinking water feels like a moment made just for you.</p>
        <Link href="/shop" className="lv-btn lv-btn-light">FIND YOUR COLOUR</Link>
      </div>
    </section>
  );
}
