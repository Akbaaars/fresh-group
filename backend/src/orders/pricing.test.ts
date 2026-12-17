import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateOrderTotals,
  formatRupiah,
  OrderRuleError,
  type PricingInput,
  type PricingItem,
} from './pricing.js';

const BRANCH = { freeShippingMin: 75000, deliveryFee: 8000 };

function item(
  overrides: Partial<PricingItem> & Pick<PricingItem, 'productId' | 'qty' | 'unitPrice'>,
): PricingItem {
  return {
    basePrice: overrides.unitPrice,
    isTebusMurah: false,
    tebusMurahMinSpend: null,
    ...overrides,
  };
}

function input(overrides: Partial<PricingInput> = {}): PricingInput {
  return {
    items: [item({ productId: 'beras', qty: 1, unitPrice: 67900 })],
    branch: BRANCH,
    fulfillmentType: 'delivery',
    voucher: null,
    usePoints: false,
    availablePoints: 0,
    ...overrides,
  };
}

test('delivery di bawah gratis ongkir dikenai tarif kurir', () => {
  const totals = calculateOrderTotals(input());
  assert.equal(totals.subtotal, 67900);
  assert.equal(totals.shippingFee, 8000);
  assert.equal(totals.discountAmount, 0);
  assert.equal(totals.grandTotal, 75900);
  assert.equal(totals.pointsEarned, 75);
});

test('delivery tepat di ambang gratis ongkir tidak dikenai tarif', () => {
  const totals = calculateOrderTotals(
    input({ items: [item({ productId: 'besar', qty: 1, unitPrice: 75000 })] }),
  );
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.grandTotal, 75000);
});

test('pickup selalu gratis ongkir walau belanja kecil', () => {
  const totals = calculateOrderTotals(
    input({
      fulfillmentType: 'pickup',
      items: [item({ productId: 'susu', qty: 1, unitPrice: 17900 })],
    }),
  );
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.grandTotal, 17900);
  assert.equal(totals.pointsEarned, 17);
});

test('voucher fixed dipotong dari subtotal dan tetap kena ongkir', () => {
  const totals = calculateOrderTotals(
    input({
      voucher: {
        code: 'FRESHHEMAT10',
        discountType: 'fixed',
        discountValue: 10000,
        minPurchase: 50000,
      },
    }),
  );
  assert.equal(totals.voucherAmount, 10000);
  assert.equal(totals.discountAmount, 10000);
  assert.equal(totals.shippingFee, 8000);
  assert.equal(totals.grandTotal, 65900);
});

test('voucher percentage dihitung dari subtotal dan dibatasi subtotal', () => {
  const totals = calculateOrderTotals(
    input({
      items: [item({ productId: 'besar', qty: 1, unitPrice: 100000 })],
      voucher: {
        code: 'PERSEN10',
        discountType: 'percentage',
        discountValue: 10,
        minPurchase: 0,
      },
    }),
  );
  assert.equal(totals.voucherAmount, 10000);
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.grandTotal, 90000);
  assert.equal(totals.pointsEarned, 90);
});

test('voucher gratis ongkir memotong ongkir hingga nol', () => {
  const totals = calculateOrderTotals(
    input({
      voucher: {
        code: 'ONGKIRGRATIS',
        discountType: 'free_shipping',
        discountValue: 10000,
        minPurchase: 40000,
      },
    }),
  );
  assert.equal(totals.shippingDiscount, 8000);
  assert.equal(totals.discountAmount, 8000);
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.grandTotal, 67900);
});

test('tukar poin dibatasi sampai grand total dan poin baru dihitung dari sisa', () => {
  const totals = calculateOrderTotals(input({ usePoints: true, availablePoints: 100000 }));
  assert.equal(totals.pointsRedeemed, 75900);
  assert.equal(totals.grandTotal, 0);
  assert.equal(totals.pointsEarned, 0);
});

test('tukar poin sebagian menyisakan tagihan dan tetap dapat poin', () => {
  const totals = calculateOrderTotals(input({ usePoints: true, availablePoints: 10000 }));
  assert.equal(totals.pointsRedeemed, 10000);
  assert.equal(totals.grandTotal, 65900);
  assert.equal(totals.pointsEarned, 65);
});

test('Tebus Murah terbuka saat belanja non-Tebus mencapai ambang', () => {
  const totals = calculateOrderTotals(
    input({
      items: [
        item({ productId: 'beras', qty: 1, unitPrice: 67900 }),
        item({
          productId: 'tebus-minyak',
          qty: 1,
          unitPrice: 12900,
          basePrice: 19500,
          isTebusMurah: true,
          tebusMurahMinSpend: 50000,
        }),
      ],
    }),
  );
  assert.equal(totals.regularSubtotal, 67900);
  assert.equal(totals.tebusMurahSubtotal, 12900);
  assert.equal(totals.subtotal, 80800);
  assert.equal(totals.grandTotal, 80800);
});

test('Tebus Murah ditolak jika belanja non-Tebus belum mencapai ambang', () => {
  assert.throws(
    () =>
      calculateOrderTotals(
        input({
          items: [
            item({ productId: 'kecil', qty: 1, unitPrice: 40000 }),
            item({
              productId: 'tebus-minyak',
              qty: 1,
              unitPrice: 12900,
              isTebusMurah: true,
              tebusMurahMinSpend: 50000,
            }),
          ],
        }),
      ),
    (error: unknown) => error instanceof OrderRuleError && error.code === 'TEBUS_MURAH_MIN_SPEND',
  );
});

test('voucher ditolak jika subtotal belum mencapai minimum', () => {
  assert.throws(
    () =>
      calculateOrderTotals(
        input({
          items: [item({ productId: 'susu', qty: 1, unitPrice: 17900 })],
          voucher: {
            code: 'FRESHHEMAT10',
            discountType: 'fixed',
            discountValue: 10000,
            minPurchase: 50000,
          },
        }),
      ),
    (error: unknown) => error instanceof OrderRuleError && error.code === 'VOUCHER_MIN_SPEND',
  );
});

test('formatRupiah memakai pemisah ribuan Indonesia', () => {
  assert.equal(formatRupiah(50000), 'Rp 50.000');
});

test('bonus 2x Fresh Poin akhir pekan berlaku untuk grand total minimal Rp 50.000', () => {
  const weekendEligible = calculateOrderTotals(input({ isWeekend: true }));
  assert.equal(weekendEligible.grandTotal, 75900);
  assert.equal(weekendEligible.basePointsEarned, 75);
  assert.equal(weekendEligible.weekendBonusPoints, 75);
  assert.equal(weekendEligible.pointsEarned, 150);

  const weekendBelowThreshold = calculateOrderTotals(
    input({
      isWeekend: true,
      fulfillmentType: 'pickup',
      items: [item({ productId: 'susu', qty: 1, unitPrice: 17900 })],
    }),
  );
  assert.equal(weekendBelowThreshold.grandTotal, 17900);
  assert.equal(weekendBelowThreshold.basePointsEarned, 17);
  assert.equal(weekendBelowThreshold.weekendBonusPoints, 0);
  assert.equal(weekendBelowThreshold.pointsEarned, 17);
});

test('Tebus Murah menolak lebih dari 1 barang atau qty lebih dari 1 per transaksi', () => {
  assert.throws(
    () =>
      calculateOrderTotals(
        input({
          items: [
            item({ productId: 'beras', qty: 1, unitPrice: 67900 }),
            item({
              productId: 'tebus-1',
              qty: 2,
              unitPrice: 12000,
              isTebusMurah: true,
              tebusMurahMinSpend: 50000,
            }),
          ],
        }),
      ),
    (error: unknown) =>
      error instanceof OrderRuleError &&
      error.code === 'TEBUS_MURAH_MAX_LIMIT' &&
      error.message === 'Promo Tebus Murah hanya berlaku maksimal 1 barang per transaksi',
  );

  assert.throws(
    () =>
      calculateOrderTotals(
        input({
          items: [
            item({ productId: 'beras', qty: 1, unitPrice: 67900 }),
            item({
              productId: 'tebus-1',
              qty: 1,
              unitPrice: 12000,
              isTebusMurah: true,
              tebusMurahMinSpend: 50000,
            }),
            item({
              productId: 'tebus-2',
              qty: 1,
              unitPrice: 10000,
              isTebusMurah: true,
              tebusMurahMinSpend: 50000,
            }),
          ],
        }),
      ),
    (error: unknown) =>
      error instanceof OrderRuleError &&
      error.code === 'TEBUS_MURAH_MAX_LIMIT' &&
      error.message === 'Promo Tebus Murah hanya berlaku maksimal 1 barang per transaksi',
  );
});
