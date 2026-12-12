// Editing an existing discount code: the API object becomes form strings,
// and the form goes back as a PATCH holding only what actually changed.
// Money is typed in dollars and stored in cents; blank means "none".

function centsToDollars(cents) {
  return cents ? (cents / 100).toFixed(2) : '';
}

function dollarsToCents(value) {
  const n = Number(String(value).replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : null;
}

export function couponToForm(coupon) {
  return {
    label: coupon.label || '',
    max_discount_cents: centsToDollars(coupon.max_discount_cents),
    min_subtotal_cents: centsToDollars(coupon.min_subtotal_cents),
    expires_at: coupon.expires_at ? coupon.expires_at.slice(0, 10) : '',
    max_redemptions: coupon.max_redemptions ? String(coupon.max_redemptions) : '',
    internal_note: coupon.internal_note || '',
  };
}

export function couponPatch(coupon, form) {
  const patch = {};

  const label = (form.label || '').trim();
  if (label && label !== coupon.label) patch.label = label;

  for (const field of ['max_discount_cents', 'min_subtotal_cents']) {
    const wanted = form[field] === '' || form[field] == null ? null : dollarsToCents(form[field]);
    const current = coupon[field] || null;
    if (wanted !== current) patch[field] = wanted;
  }

  const wantedDate = form.expires_at || null;
  const currentDate = coupon.expires_at ? coupon.expires_at.slice(0, 10) : null;
  if (wantedDate !== currentDate) {
    // A date with no time expires at the end of that day, as the create form does.
    patch.expires_at = wantedDate ? new Date(`${wantedDate}T23:59:59`).toISOString() : null;
  }

  const wantedUses = form.max_redemptions === '' || form.max_redemptions == null ? null : Number(form.max_redemptions);
  if (wantedUses !== (coupon.max_redemptions || null)) patch.max_redemptions = wantedUses;

  const note = (form.internal_note || '').trim() || null;
  if (note !== (coupon.internal_note || null)) patch.internal_note = note;

  return patch;
}

// Deleting a code (Robert, 12 Dec 2026). Order history must stay whole, so
// only a code that has never been used on an order can go. A used one is
// switched off instead. The backend refuses with 409 too; this is the screen.
export const COUPON_IN_USE_REASON = 'Used on orders: switch it off instead';

// Only an explicit count of 0 allows a delete. A missing or odd count is
// treated as used, so a gap in the data never lets history be removed.
export function canDeleteCoupon(coupon) {
  if (!coupon || coupon.redemptions === null || coupon.redemptions === undefined || coupon.redemptions === '') return false;
  return Number(coupon.redemptions) === 0;
}

export function deleteConfirmText(coupon) {
  return `Delete ${coupon.code}? This cannot be undone.`;
}

// The website route's answer for a delete the backend turned down.
export function couponDeleteRefusal(status) {
  if (status === 409) return { status: 409, error: COUPON_IN_USE_REASON };
  if (status === 404) return { status: 404, error: 'No such code.' };
  if (status === 405) return { status: 502, error: 'The coupon service cannot delete codes yet.' };
  return { status: 502, error: 'Could not reach the coupon service.' };
}
