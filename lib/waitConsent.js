// The out-of-stock items the customer ticked to accept the wait for, kept for this browser tab so the checkout
// page can send them (30 November 2026). Storage can be unavailable; then the checkout asks again.
const KEY = 'teracom-wait-consent';

export function readWaitConsent() {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(KEY) || '[]');
    return Array.isArray(value) ? value.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

export function saveWaitConsent(ids) {
  try {
    window.sessionStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    // ignore: the checkout route refuses without it and sends the customer back to the cart
  }
}
