import Link from 'next/link';

import ClearBag from '@/components/storefronts/luneva/ClearBag';
import { stripe } from '@/lib/stripe';

export const metadata = { title: 'Thank you — LUNÉVA', robots: { index: false, follow: false } };

// Where Stripe returns the customer. The session is checked with LUNÉVA's own Stripe account before
// anything is claimed: a shared link or an unfinished payment never shows a thank-you.
export default async function CheckoutCompletePage(props) {
  const searchParams = await props.searchParams;
  const sessionId = typeof searchParams?.session_id === 'string' ? searchParams.session_id : '';
  let paid = false;
  if (sessionId && process.env.STRIPE_SECRET_KEY) {
    try {
      const session = await stripe.checkout.sessions.retrieve(sessionId);
      paid = session.status === 'complete' && session.metadata?.storefront === 'luneva';
    } catch {
      paid = false;
    }
  }
  return (
    <main className="lv-checkout-page lv-section">
      <div className="lv-container lv-text-center">
        {paid ? (
          <>
            <ClearBag />
            <h1>Thank you.</h1>
            <p>Your order is confirmed. A receipt is on its way to your email.</p>
          </>
        ) : (
          <>
            <h1>We could not confirm this payment.</h1>
            <p>If you were charged, your receipt from Stripe is your confirmation.</p>
          </>
        )}
        <Link href="/" className="lv-btn">BACK TO HOME</Link>
      </div>
    </main>
  );
}
