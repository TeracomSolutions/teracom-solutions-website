// Deleting a discount code, decided in one place so the route stays thin and
// the rule can be tested by calling it. The coupon service calls are passed in.
//
// The use count is checked here before the coupon service is asked, so a used
// code is refused even if the service has not caught up yet. The service is
// expected to refuse a used code too (409 with the same reason).

import { COUPON_IN_USE, couponCanDelete, findCoupon } from './couponEdit.js';

export async function decideCouponDelete(code, { listCoupons, deleteCoupon }) {
  const wanted = String(code || '').trim();
  if (!wanted || wanted.length > 40) {
    return { status: 400, body: { error: 'Invalid request.' } };
  }

  let coupon;
  try {
    const data = await listCoupons();
    coupon = findCoupon(data?.coupons, wanted);
  } catch {
    return { status: 502, body: { error: 'Could not reach the coupon service.' } };
  }

  if (!coupon) return { status: 404, body: { error: 'No such code.' } };
  if (!couponCanDelete(coupon)) return { status: 409, body: { error: COUPON_IN_USE } };

  try {
    await deleteCoupon(coupon.code);
    return { status: 200, body: { deleted: coupon.code } };
  } catch (err) {
    const status = err?.status;
    if (status === 409) return { status: 409, body: { error: COUPON_IN_USE } };
    if (status === 404) return { status: 404, body: { error: 'No such code.' } };
    if (status === 405 || status === 501) {
      return { status: 502, body: { error: 'The coupon service cannot delete codes yet. Switch the code off instead.' } };
    }
    return { status: 502, body: { error: 'Could not reach the coupon service.' } };
  }
}
