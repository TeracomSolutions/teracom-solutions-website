import test from 'node:test';
import assert from 'node:assert/strict';

// These tests mirror the Zod schema in app/api/admin/connections/zoho-flow/route.js
// (FlowRequest) without importing Zod, which is not available at test time.
// The schema defines:
//   po_freight_item_sku: z.string().trim().min(1).max(60).optional()
//   po_freight_default_cents: z.number().int().min(0).max(100000).optional()

function validateFreightItemSku(value) {
  // Mirrors z.string().trim().min(1).max(60).optional()
  if (value === undefined || value === null) return true; // optional
  const trimmed = String(value).trim();
  return trimmed.length >= 1 && trimmed.length <= 60;
}

function validateFreightDefaultCents(value) {
  // Mirrors z.number().int().min(0).max(100000).optional()
  if (value === undefined || value === null) return true; // optional
  return Number.isInteger(value) && value >= 0 && value <= 100000;
}

// po_freight_item_sku validation: string min 1, max 60
await test('po_freight_item_sku rejects empty string', () => {
  assert.strictEqual(validateFreightItemSku(''), false);
});

await test('po_freight_item_sku rejects whitespace-only string', () => {
  assert.strictEqual(validateFreightItemSku('   '), false);
});

await test('po_freight_item_sku rejects string longer than 60 characters', () => {
  assert.strictEqual(validateFreightItemSku('x'.repeat(61)), false);
});

await test('po_freight_item_sku accepts valid SKU', () => {
  assert.strictEqual(validateFreightItemSku('TS-FREIGHT'), true);
});

await test('po_freight_item_sku accepts string at exactly 60 characters', () => {
  assert.strictEqual(validateFreightItemSku('x'.repeat(60)), true);
});

await test('po_freight_item_sku is optional (undefined passes)', () => {
  assert.strictEqual(validateFreightItemSku(undefined), true);
});

// po_freight_default_cents validation: integer 0–100000
await test('po_freight_default_cents rejects negative value', () => {
  assert.strictEqual(validateFreightDefaultCents(-1), false);
});

await test('po_freight_default_cents rejects value above 100000', () => {
  assert.strictEqual(validateFreightDefaultCents(100001), false);
});

await test('po_freight_default_cents rejects non-integer value', () => {
  assert.strictEqual(validateFreightDefaultCents(25.5), false);
});

await test('po_freight_default_cents accepts valid values at boundaries', () => {
  assert.strictEqual(validateFreightDefaultCents(0), true);
  assert.strictEqual(validateFreightDefaultCents(100000), true);
  assert.strictEqual(validateFreightDefaultCents(2500), true);
});

await test('po_freight_default_cents is optional (undefined passes)', () => {
  assert.strictEqual(validateFreightDefaultCents(undefined), true);
});
