import assert from 'node:assert/strict';
import test from 'node:test';
import { createOrderSchema, idempotencyKeySchema } from './orders.schema.js';

const BRANCH_ID = '22222222-2222-4222-8222-222222222201';
const PRODUCT_ID = '44444444-4444-4444-8444-444444444401';

function payload(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    branch_id: BRANCH_ID,
    fulfillment_type: 'delivery',
    delivery_address: 'Jl. Sentot Ali Basa No. 10, Jambi',
    delivery_slot: 'Kirim Instan (≤ 45 Menit)',
    payment_method: 'COD',
    voucher_code: ' freshhemat10 ',
    use_points: true,
    items: [{ product_id: PRODUCT_ID, qty: 1, notes: '  pilih yang segar  ' }],
    ...overrides,
  };
}

test('payload checkout valid dinormalisasi', () => {
  const result = createOrderSchema.safeParse(payload());
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.voucher_code, 'FRESHHEMAT10');
    assert.equal(result.data.items[0]?.notes, 'pilih yang segar');
    assert.equal(result.data.use_points, true);
  }
});

test('use_points default false jika tidak dikirim', () => {
  const data = payload();
  delete data.use_points;
  const result = createOrderSchema.safeParse(data);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.use_points, false);
  }
});

test('delivery wajib menyertakan alamat', () => {
  const data = payload();
  delete data.delivery_address;
  const result = createOrderSchema.safeParse(data);
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.error.issues.some((issue) => issue.path.includes('delivery_address')));
  }
});

test('pembayaran KASIR hanya untuk pickup', () => {
  const result = createOrderSchema.safeParse(payload({ payment_method: 'KASIR' }));
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.error.issues.some((issue) => issue.path.includes('payment_method')));
  }
});

test('pickup KASIR diterima tanpa alamat, slot, maupun jadwal', () => {
  const data = payload({
    fulfillment_type: 'pickup',
    payment_method: 'KASIR',
  });
  delete data.delivery_address;
  delete data.delivery_slot;
  delete data.delivery_schedule_type;
  const result = createOrderSchema.safeParse(data);
  assert.equal(result.success, true);
});

test('pembayaran COD hanya untuk delivery dan ditolak saat pickup', () => {
  const result = createOrderSchema.safeParse(
    payload({
      fulfillment_type: 'pickup',
      payment_method: 'COD',
    }),
  );
  assert.equal(result.success, false);
  if (!result.success) {
    assert.ok(result.error.issues.some((issue) => issue.path.includes('payment_method')));
  }
});

test('delivery default ke jadwal instant jika opsi waktu tidak dikirim', () => {
  const data = payload();
  delete data.delivery_slot;
  delete data.delivery_schedule_type;
  const result = createOrderSchema.safeParse(data);
  assert.equal(result.success, true);
  if (result.success) {
    assert.equal(result.data.delivery_schedule_type, 'instant');
    assert.equal(result.data.delivery_custom_time, undefined);
  }
});

test('delivery jadwal custom mewajibkan delivery_custom_time', () => {
  const missing = createOrderSchema.safeParse(
    payload({ delivery_schedule_type: 'custom', delivery_custom_time: '   ' }),
  );
  assert.equal(missing.success, false);
  if (!missing.success) {
    assert.ok(missing.error.issues.some((issue) => issue.path.includes('delivery_custom_time')));
  }

  const valid = createOrderSchema.safeParse(
    payload({
      delivery_schedule_type: 'custom',
      delivery_custom_time: '  Hari Ini, 15:30 WIB - titip di pos satpam  ',
    }),
  );
  assert.equal(valid.success, true);
  if (valid.success) {
    assert.equal(valid.data.delivery_schedule_type, 'custom');
    assert.equal(valid.data.delivery_custom_time, 'Hari Ini, 15:30 WIB - titip di pos satpam');
  }
});

test('produk duplikat ditolak agar stok tidak ambigu', () => {
  const result = createOrderSchema.safeParse(
    payload({
      items: [
        { product_id: PRODUCT_ID, qty: 1 },
        { product_id: PRODUCT_ID, qty: 2 },
      ],
    }),
  );
  assert.equal(result.success, false);
});

test('qty nol atau pecahan ditolak', () => {
  assert.equal(
    createOrderSchema.safeParse(payload({ items: [{ product_id: PRODUCT_ID, qty: 0 }] })).success,
    false,
  );
  assert.equal(
    createOrderSchema.safeParse(payload({ items: [{ product_id: PRODUCT_ID, qty: 1.5 }] })).success,
    false,
  );
});

test('Idempotency-Key hanya menerima UUID v4', () => {
  assert.equal(
    idempotencyKeySchema.safeParse('9f1c1b2a-7d3e-4b5a-9c8d-0e1f2a3b4c5d').success,
    true,
  );
  assert.equal(
    idempotencyKeySchema.safeParse('f47ac10b-58cc-1372-a567-0e02b2c3d479').success,
    false,
  );
  assert.equal(idempotencyKeySchema.safeParse('bukan-uuid').success, false);
  assert.equal(idempotencyKeySchema.safeParse(undefined).success, false);
});
