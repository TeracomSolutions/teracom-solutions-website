import Link from 'next/link';

// The footer has always linked here. The address comes from NEXT_PUBLIC_STOREFRONT_EMAIL (Sharon supplies it);
// until it is set the page says so rather than showing an address nobody reads.
const EMAIL = String(process.env.NEXT_PUBLIC_STOREFRONT_EMAIL || '').trim();

export const metadata = { title: 'Contact — LUNÉVA' };

export default function ContactPage() {
  return (
    <main className="section">
      <div className="container text-center">
        <p className="eyebrow">CONTACT</p>
        <h1>We would love to hear from you.</h1>
        <p className="shop-intro">Questions about an order, a return or your bottle? Get in touch.</p>
        {EMAIL ? (
          <p className="price"><a href={`mailto:${EMAIL}`}>{EMAIL}</a></p>
        ) : (
          <p className="shop-intro">Our contact address is being set up.</p>
        )}
        <p className="shop-back"><Link href="/shop">← Back to shop</Link></p>
      </div>
    </main>
  );
}
