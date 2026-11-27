import assert from 'node:assert/strict';
import test from 'node:test';
import { cartSchema } from './cart.schema.js';

const BERAS = '44444444-4444-4444-8444-444444444401';
const APEL = '44444444-4444-4444-8444-444444444403';

function payload(items: unknown[]): Record<string, unknown> {
  return { items };
}

test('payload keranjang valid diterima', () => {
  const result = cartSchema.safeParse(
    payload([
      { product_id: BERAS, qty: 1 },
      { product_id: APEL, qty: 99 },
    ]),
  );
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.data.items, [
      { product_id: BERAS, qty: 1 },
      { product_id: APEL, qty: 99 },
    ]);
  }
});

test('keranjang kosong valid untuk menghapus cart', () => {
  const result = cartSchema.safeParse(payload([]));
  assert.equal(result.success, true);
  if (result.success) {
    assert.deepEqual(result.data.items, []);
  }
});

test('qty nol, 100, dan pecahan ditolak', () => {
  for (const qty of [0, 100, 1.5, -1]) {
    const result = cartSchema.safeParse(payload([{ product_id: BERAS, qty }]));
    assert.equal(result.success, false, `qty ${qty} harus ditolak`);
  }
});

test('lebih dari 50 item ditolak', () => {
  const items = Array.from({ length: 51 }, (_, index) => ({
    product_id: `44444444-4444-4444-8444-4444444444${String(index + 10).padStart(2, '0')}`,
    qty: 1,
  }));
  assert.equal(cartSchema.safeParse(payload(items)).success, false);
  assert.equal(cartSchema.safeParse(payload(items.slice(0, 50))).success, true);
});

test('product_id duplikat ditolak agar jumlah tidak ambigu', () => {
  const result = cartSchema.safeParse(
    payload([
      { product_id: BERAS, qty: 1 },
      { product_id: BERAS, qty: 2 },
    ]),
  );
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(
      result.error.issues.some(
        (issue) =>
          issue.path.includes('items') &&
          issue.message ===
            'Produk yang sama tidak boleh disimpan lebih dari sekali; gabungkan jumlahnya.',
      ),
    );
  }
});

test('product_id bukan UUID ditolak', () => {
  assert.equal(
    cartSchema.safeParse(payload([{ product_id: 'beras-pulen', qty: 1 }])).success,
    false,
  );
  assert.equal(cartSchema.safeParse(payload([{ product_id: '', qty: 1 }])).success, false);
  assert.equal(cartSchema.safeParse({ items: undefined }).success, false);
  assert.equal(cartSchema.safeParse({}).success, false);
});
