import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BRANCHES,
  INITIAL_ORDERS,
  PRODUCTS,
  REGIONS,
  VOUCHERS,
  createInitialInventory,
} from '../data/seedData';
import {
  buildWhatsAppStatusMessage,
  calculateCartTotals,
  computeCityAnalytics,
  formatRupiah,
  getBranchProducts,
  getNextOrderStatus,
  isTebusMurahUnlocked,
} from './commerce';
import {
  checkOtpRateLimit,
  maskPhoneNumber,
  signHmacPayload,
  verifyHmacSignature,
} from './security';
import { CatalogProduct } from '../types/freshgroup';

test('formatRupiah formats Indonesian currency without decimals', () => {
  assert.equal(formatRupiah(67900), 'Rp 67.900');
  assert.equal(formatRupiah(0), 'Rp 0');
});

test('getBranchProducts reflects regional pricing differences between Jambi and Palembang', () => {
  const inventory = createInitialInventory();
  const jambiItems = getBranchProducts(PRODUCTS, inventory, 'br-jmb-01');
  const palembangItems = getBranchProducts(PRODUCTS, inventory, 'br-plg-01');

  const jambiRice = jambiItems.find((p) => p.id === 'prd-beras-5kg');
  const palembangRice = palembangItems.find((p) => p.id === 'prd-beras-5kg');

  assert.ok(jambiRice);
  assert.ok(palembangRice);
  assert.equal(palembangRice.effectivePrice - jambiRice.effectivePrice, 1000);
});

test('Tebus Murah unlocks at branch threshold and calculates server-side totals accurately', () => {
  const inventory = createInitialInventory();
  const branch = BRANCHES.find((b) => b.id === 'br-jmb-01')!;
  const allProducts = getBranchProducts(PRODUCTS, inventory, branch.id, {
    includeTebusMurah: true,
  });
  const catalogMap = new Map<string, CatalogProduct>(allProducts.map((p) => [p.id, p]));

  const lockedState = isTebusMurahUnlocked(32500, branch.tebusMurahThreshold);
  assert.equal(lockedState.unlocked, false);
  assert.equal(lockedState.remaining, 17500);

  const voucher = VOUCHERS.find((v) => v.code === 'FRESHHEMAT10')!;
  const totals = calculateCartTotals({
    cart: [
      { productId: 'prd-beras-5kg', qty: 1, notes: '', isTebusMurahItem: false },
      { productId: 'prd-minyak-2l', qty: 1, notes: '', isTebusMurahItem: false },
      { productId: 'prd-tm-minyak-1l', qty: 1, notes: '', isTebusMurahItem: true },
    ],
    catalogMap,
    branch,
    fulfillmentType: 'delivery',
    voucher,
    usePoints: true,
    availablePoints: 12500,
  });

  assert.equal(totals.regularSubtotal, 100400);
  assert.equal(totals.tebusMurahSubtotal, 12900);
  assert.equal(totals.subtotal, 113300);
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.voucherValid, true);
  assert.equal(totals.voucherDiscount, 10000);
  assert.equal(totals.pointsRedeemed, 12500);
  assert.equal(totals.grandTotal, 113300 - 10000 - 12500);
  assert.equal(totals.pointsEarned, Math.floor(totals.grandTotal / 1000));
});

test('Voucher regional restriction blocks Jambi-only voucher in Palembang', () => {
  const inventory = createInitialInventory();
  const branchPlm = BRANCHES.find((b) => b.id === 'br-plg-01')!;
  const allProducts = getBranchProducts(PRODUCTS, inventory, branchPlm.id, {
    includeTebusMurah: true,
  });
  const catalogMap = new Map<string, CatalogProduct>(allProducts.map((p) => [p.id, p]));
  const jambiVoucher = VOUCHERS.find((v) => v.code === 'JSMJAMBI')!;

  const totals = calculateCartTotals({
    cart: [{ productId: 'prd-beras-5kg', qty: 1, notes: '', isTebusMurahItem: false }],
    catalogMap,
    branch: branchPlm,
    fulfillmentType: 'pickup',
    voucher: jambiVoucher,
    usePoints: false,
    availablePoints: 5000,
  });

  assert.equal(totals.voucherValid, false);
  assert.equal(totals.voucherDiscount, 0);
  assert.equal(totals.shippingFee, 0);
});

test('Order workflow transitions correctly for delivery vs pickup and generates WhatsApp message', () => {
  assert.equal(getNextOrderStatus('pending', 'delivery'), 'confirmed');
  assert.equal(getNextOrderStatus('confirmed', 'delivery'), 'preparing');
  assert.equal(getNextOrderStatus('preparing', 'delivery'), 'delivering');
  assert.equal(getNextOrderStatus('preparing', 'pickup'), 'ready_pickup');
  assert.equal(getNextOrderStatus('delivering', 'delivery'), 'completed');
  assert.equal(getNextOrderStatus('completed', 'delivery'), null);

  const msg = buildWhatsAppStatusMessage(
    'INV-FG-01',
    'Ibu Sari',
    'Fresh Swalayan Sentot Ali Basya',
    'ready_pickup',
    'pickup'
  );
  assert.ok(msg.includes('INV-FG-01'));
  assert.ok(msg.includes('Counter Pick-up'));
});

test('computeCityAnalytics aggregates multi-city revenue and updates dynamically', () => {
  const summary = computeCityAnalytics(INITIAL_ORDERS, BRANCHES, REGIONS, 'ALL', 'ALL');
  assert.equal(summary.totalOrders, INITIAL_ORDERS.length);
  assert.equal(summary.citySummaries.length, 3);
  const jmbSummary = summary.citySummaries.find((c) => c.regionCode === 'JMB')!;
  assert.equal(jmbSummary.orderCount, 2);
});

test('HMAC-SHA256 webhook verification validates authentic signature and rejects replay attacks', () => {
  const secret = 'test-secret';
  const now = 1_700_000_000_000;
  const body = JSON.stringify({ branch_code: 'FG-JMB-01', updates: [] });
  const sig = signHmacPayload(secret, now, body);

  const ok = verifyHmacSignature({
    secret,
    signatureHeader: sig,
    timestampHeader: String(now),
    rawBody: body,
    nowMs: now + 60_000,
  });
  assert.equal(ok.valid, true);

  const expired = verifyHmacSignature({
    secret,
    signatureHeader: sig,
    timestampHeader: String(now),
    rawBody: body,
    nowMs: now + 10 * 60 * 1000,
  });
  assert.equal(expired.valid, false);
});

test('OTP rate limiter enforces max 3 requests per 10 minutes and masks phone numbers', () => {
  assert.equal(maskPhoneNumber('081274889910'), '0812****910');

  const t0 = 1_000_000;
  const r1 = checkOtpRateLimit(undefined, t0);
  assert.equal(r1.allowed, true);
  assert.equal(r1.remainingRequests, 2);

  const r2 = checkOtpRateLimit({ timestamps: r1.recentTimestamps, code: null, expiresAt: 0, failedAttempts: 0, lockedUntil: 0 }, t0 + 1000);
  assert.equal(r2.allowed, true);
  assert.equal(r2.remainingRequests, 1);

  const r3 = checkOtpRateLimit({ timestamps: r2.recentTimestamps, code: null, expiresAt: 0, failedAttempts: 0, lockedUntil: 0 }, t0 + 2000);
  assert.equal(r3.allowed, true);
  assert.equal(r3.remainingRequests, 0);

  const r4 = checkOtpRateLimit({ timestamps: r3.recentTimestamps, code: null, expiresAt: 0, failedAttempts: 0, lockedUntil: 0 }, t0 + 3000);
  assert.equal(r4.allowed, false);
});
