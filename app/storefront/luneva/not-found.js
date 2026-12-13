import Link from 'next/link';

export default function LunevaNotFound() {
  return (
    <main className="section">
      <div className="container text-center">
        <h1>We can&apos;t find that page.</h1>
        <p className="shop-back"><Link href="/shop">← Back to shop</Link></p>
      </div>
    </main>
  );
}
