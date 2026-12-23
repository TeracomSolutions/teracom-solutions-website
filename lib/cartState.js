/**
 * What the cart pages may say about the cart: 'loading', 'unavailable' (its products could not be
 * loaded), 'empty' or 'ready'. An item with no product yet is not an empty cart.
 * `catalogue` is 'loading', 'ready' or 'failed'.
 */
export function cartState({ hydrated, items, lines, catalogue }) {
  if (!hydrated) return 'loading';
  if (items.length > lines.length && catalogue === 'loading') return 'loading';
  if (items.length > lines.length && catalogue === 'failed') return 'unavailable';
  return lines.length ? 'ready' : 'empty';
}
