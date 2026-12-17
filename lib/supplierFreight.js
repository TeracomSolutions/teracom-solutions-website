// The supplier's freight field on Ordering details (16 Dec 2026). Blank: null, so the backend clears the supplier's own
// amount and the standard freight applies. A number: cents, 0 meaning no freight for this supplier. Anything else, or
// outside $0 to $1,000: not ok. Kept out of the component so it is tested (the review of #560 found a blank field
// blocked Save).
export function parseFreight(text) {
  const clean = String(text ?? '').replace(/[$,\s]/g, '');
  if (clean === '') return { ok: true, cents: null };
  const cents = Math.round(Number(clean) * 100);
  if (!Number.isFinite(cents) || cents < 0 || cents > 100000) return { ok: false, cents: null };
  return { ok: true, cents };
}
