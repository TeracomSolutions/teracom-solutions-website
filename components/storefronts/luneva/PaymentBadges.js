export default function PaymentBadges() {
  const cards = ['VISA', 'MASTERCARD', 'AMEX'];
  return (
    <div className="lv-payment-badges">
      <span className="lv-payment-badges-label">Secure checkout powered by Stripe</span>
      <div className="lv-payment-badges-row">
        {cards.map((c) => (
          <span className="lv-payment-badge" key={c}>{c}</span>
        ))}
      </div>
    </div>
  );
}
