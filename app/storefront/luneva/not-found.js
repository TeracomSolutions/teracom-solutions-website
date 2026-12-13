import Link from 'next/link';

export default function LunevaNotFound() {
  return (
    <main className="lv-section">
      <div className="lv-container lv-text-center">
        <h1>We can&apos;t find that page.</h1>
        <p className="lv-shop-back"><Link href="/shop">← Back to shop</Link></p>
      </div>
    </main>
  );
}
