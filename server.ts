import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import express from 'express';
import {
  BRANCHES,
  INITIAL_AUDIT_LOGS,
  INITIAL_MEMBER,
  INITIAL_ORDERS,
  INITIAL_POINT_LEDGER,
  PRODUCTS,
  REGIONS,
  VOUCHERS,
  createInitialInventory,
} from './src/data/seedData.ts';
import type {
  AuditLogEntry,
  BranchInventoryItem,
  CartItem,
  CatalogProduct,
  FulfillmentType,
  MemberProfile,
  Order,
  OrderItemSnapshot,
  PaymentMethod,
  PointLedgerEntry,
  RegionCode,
  Voucher,
} from './src/types/freshgroup.ts';
import {
  buildWhatsAppStatusMessage,
  calculateCartTotals,
  computeCityAnalytics,
  formatRupiah,
  getBranchProducts,
  getNextOrderStatus,
  getOrderStatusLabel,
} from './src/utils/commerce.ts';
import {
  type OtpRateRecord,
  checkOtpRateLimit,
  maskPhoneNumber,
  signHmacPayload,
  verifyHmacSignature,
} from './src/utils/security.ts';

interface DatabaseState {
  member: MemberProfile;
  inventory: BranchInventoryItem[];
  orders: Order[];
  vouchers: Voucher[];
  pointLedger: PointLedgerEntry[];
  auditLogs: AuditLogEntry[];
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DATA_FILE = path.join(DATA_DIR, 'freshgroup-db.json');
const POS_HMAC_SECRET =
  process.env.POS_WEBHOOK_SECRET || 'fg-pos-sync-dev-secret-2026';

function getNowWib(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm} WIB`;
}

function createSeedDb(): DatabaseState {
  return {
    member: structuredClone(INITIAL_MEMBER),
    inventory: createInitialInventory(),
    orders: structuredClone(INITIAL_ORDERS),
    vouchers: structuredClone(VOUCHERS),
    pointLedger: structuredClone(INITIAL_POINT_LEDGER),
    auditLogs: structuredClone(INITIAL_AUDIT_LOGS),
  };
}

function loadDb(): DatabaseState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      const parsed = JSON.parse(raw) as DatabaseState;
      if (parsed && parsed.member && Array.isArray(parsed.orders)) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed
  }
  const seeded = createSeedDb();
  saveDb(seeded);
  return seeded;
}

function saveDb(db: DatabaseState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // Ignore disk persistence errors in read-only environments
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const db: DatabaseState = loadDb();
  const idempotencyCache = new Map<string, { status: number; body: unknown }>();
  const otpStore = new Map<string, OtpRateRecord>();

  // Capture raw body for HMAC-SHA256 verification on POS webhook
  app.use(
    express.json({
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: string }).rawBody = buf.toString('utf8');
      },
    })
  );

  // Healthcheck
  app.get('/v1/health', (_req, res) => {
    res.json({ status: 'ok', service: 'freshgroup-core-api' });
  });

  // Bootstrap full multi-city snapshot
  app.get('/v1/bootstrap', (_req, res) => {
    res.json({
      regions: REGIONS,
      branches: BRANCHES,
      products: PRODUCTS,
      vouchers: db.vouchers,
      inventory: db.inventory,
      orders: db.orders,
      member: db.member,
      pointLedger: db.pointLedger,
      auditLogs: db.auditLogs,
    });
  });

  // A. WhatsApp OTP Authentication + Rate Limiting
  app.post('/v1/auth/request-otp', (req, res) => {
    const phone = String(req.body?.phone_number || '').trim();
    if (phone.length < 10) {
      res.status(400).json({ error: 'Nomor WhatsApp minimal 10 digit.' });
      return;
    }

    const now = Date.now();
    const existing = otpStore.get(phone);
    const rateCheck = checkOtpRateLimit(existing, now);
    if (!rateCheck.allowed) {
      res.status(429).json({
        error: 'Batas permintaan OTP tercapai (maks. 3x per 10 menit). Coba lagi nanti.',
        remaining_requests: 0,
      });
      return;
    }

    const otpCode = '482910';
    otpStore.set(phone, {
      timestamps: rateCheck.recentTimestamps,
      code: otpCode,
      expiresAt: now + 3 * 60 * 1000,
      failedAttempts: 0,
      lockedUntil: 0,
    });

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `17 Nov 2026 · ${getNowWib()}`,
      actor: maskPhoneNumber(phone),
      action: 'AUTH_OTP_REQUESTED',
      branchCode: 'HQ-AUTH',
      detail: `Permintaan OTP WhatsApp (sisa kuota ${rateCheck.remainingRequests}/3).`,
    });
    saveDb(db);

    res.json({
      message: `Kode OTP dikirim ke WhatsApp ${maskPhoneNumber(phone)}.`,
      remaining_requests: rateCheck.remainingRequests,
      expires_in_seconds: 180,
      simulated_wa_otp: otpCode,
    });
  });

  app.post('/v1/auth/verify-otp', (req, res) => {
    const phone = String(req.body?.phone_number || '').trim();
    const otp = String(req.body?.otp_code || '').trim();
    const now = Date.now();

    const record = otpStore.get(phone);
    if (!record || !record.code) {
      res.status(400).json({ error: 'Silakan minta kode OTP terlebih dahulu.' });
      return;
    }
    if (record.lockedUntil > now) {
      res.status(423).json({ error: 'Akun terkunci sementara karena terlalu banyak percobaan salah.' });
      return;
    }
    if (record.expiresAt < now) {
      res.status(400).json({ error: 'Kode OTP sudah kedaluwarsa (> 3 menit).' });
      return;
    }

    if (record.code !== otp) {
      record.failedAttempts += 1;
      if (record.failedAttempts >= 5) {
        record.lockedUntil = now + 5 * 60 * 1000;
      }
      res.status(401).json({
        error: `Kode OTP tidak valid (percobaan ${record.failedAttempts}/5).`,
      });
      return;
    }

    otpStore.delete(phone);
    db.member.phone = phone;
    db.member.isPhoneVerified = true;

    const accessToken = crypto
      .createHmac('sha256', POS_HMAC_SECRET)
      .update(`${db.member.memberCode}:${now}`)
      .digest('hex');

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `17 Nov 2026 · ${getNowWib()}`,
      actor: db.member.memberCode,
      action: 'AUTH_OTP_VERIFIED',
      branchCode: 'HQ-AUTH',
      detail: `Verifikasi WA OTP sukses untuk ${maskPhoneNumber(phone)}; access token diterbitkan.`,
    });
    saveDb(db);

    res.json({
      verified: true,
      access_token: `fg_${accessToken.slice(0, 32)}`,
      token_type: 'Bearer',
      expires_in: 900,
      member: db.member,
    });
  });

  // B. Regions, Branches & Branch Catalog
  app.get('/v1/regions', (_req, res) => {
    res.json({ regions: REGIONS });
  });

  app.get('/v1/branches', (req, res) => {
    const regionCode = String(req.query.region_code || '').toUpperCase();
    const list = regionCode
      ? BRANCHES.filter((b) => b.regionCode === regionCode)
      : BRANCHES;
    res.json({
      branches: [...list].sort((a, b) => a.distanceKm - b.distanceKm),
    });
  });

  app.get('/v1/branches/:branchId/products', (req, res) => {
    const { branchId } = req.params;
    const search = typeof req.query.search === 'string' ? req.query.search : '';
    const items = getBranchProducts(PRODUCTS, db.inventory, branchId, {
      search,
      includeTebusMurah: true,
    });
    res.json({ branch_id: branchId, products: items });
  });

  // C. Zero-Trust Idempotent Checkout
  app.post('/v1/orders', (req, res) => {
    const idempotencyKey = req.header('Idempotency-Key');
    if (idempotencyKey && idempotencyCache.has(idempotencyKey)) {
      const cached = idempotencyCache.get(idempotencyKey)!;
      res.status(cached.status).json({ ...(cached.body as object), idempotent_replay: true });
      return;
    }

    const branchId = String(req.body?.branch_id || '');
    const fulfillmentType = (req.body?.fulfillment_type === 'pickup'
      ? 'pickup'
      : 'delivery') as FulfillmentType;
    const deliveryAddress = String(req.body?.delivery_address || '');
    const deliverySlot = String(req.body?.delivery_slot || 'Kirim Instan (≤ 45 Menit)');
    const paymentMethod = (req.body?.payment_method || 'QRIS') as PaymentMethod;
    const voucherCode = req.body?.voucher_code ? String(req.body.voucher_code) : null;
    const usePoints = Boolean(req.body?.use_points);
    const itemsInput = Array.isArray(req.body?.items) ? req.body.items : [];

    const branch = BRANCHES.find((b) => b.id === branchId);
    if (!branch) {
      res.status(404).json({ error: 'Cabang tidak ditemukan.' });
      return;
    }

    const cart: CartItem[] = itemsInput
      .map((item: { product_id?: string; qty?: number; notes?: string }) => ({
        productId: String(item.product_id || ''),
        qty: Math.max(0, Math.floor(Number(item.qty || 0))),
        notes: String(item.notes || ''),
        isTebusMurahItem: false,
      }))
      .filter((c: CartItem) => c.productId && c.qty > 0);

    if (cart.length === 0) {
      res.status(400).json({ error: 'Keranjang belanja kosong.' });
      return;
    }

    const branchCatalog = getBranchProducts(PRODUCTS, db.inventory, branch.id, {
      includeTebusMurah: true,
    });
    const catalogMap = new Map<string, CatalogProduct>(
      branchCatalog.map((p) => [p.id, p])
    );

    // Atomic stock validation
    for (const c of cart) {
      const prod = catalogMap.get(c.productId);
      if (!prod || !prod.isAvailable || prod.stockQty < c.qty) {
        res.status(409).json({
          error: `Stok ${prod?.name ?? c.productId} di cabang ${branch.name} tidak mencukupi.`,
        });
        return;
      }
      c.isTebusMurahItem = prod.isTebusMurah;
    }

    const voucher = voucherCode
      ? db.vouchers.find((v) => v.code === voucherCode) ?? null
      : null;

    // 100% server-side Zero-Trust calculation
    const totals = calculateCartTotals({
      cart,
      catalogMap,
      branch,
      fulfillmentType,
      voucher,
      usePoints,
      availablePoints: db.member.pointsBalance,
    });

    const nowTime = getNowWib();
    const orderNumSuffix = String(db.orders.length + 42).padStart(4, '0');
    const formattedBranchCode = branch.branchCode.replace(/-(\d+)$/, '$1');
    const orderNumber = `INV-${formattedBranchCode}-20261117-${orderNumSuffix}`;

    const itemSnapshots: OrderItemSnapshot[] = cart
      .filter((i) => !i.isTebusMurahItem || totals.tebusMurahSubtotal > 0)
      .map((i) => {
        const prod = catalogMap.get(i.productId)!;
        return {
          productId: prod.id,
          name: prod.name,
          unit: prod.unit,
          qty: i.qty,
          unitPrice: prod.effectivePrice,
          notes: i.notes,
          isTebusMurahItem: prod.isTebusMurah,
        };
      });

    const initialWaMsg = buildWhatsAppStatusMessage(
      orderNumber,
      db.member.name,
      branch.name,
      'pending',
      fulfillmentType
    );

    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      orderNumber,
      branchId: branch.id,
      regionCode: branch.regionCode,
      customerName: db.member.name,
      customerPhone: db.member.phone,
      memberCode: db.member.memberCode,
      fulfillmentType,
      deliveryAddress:
        fulfillmentType === 'pickup'
          ? `Ambil di Counter Pick-up ${branch.name}`
          : deliveryAddress || db.member.defaultAddresses[branch.regionCode],
      deliverySlot,
      paymentMethod,
      voucherCode: totals.voucherValid ? voucherCode : null,
      subtotal: totals.subtotal,
      discountAmount: totals.voucherDiscount,
      pointsDiscount: totals.pointsDiscount,
      shippingFee: totals.shippingFee,
      grandTotal: totals.grandTotal,
      pointsEarned: totals.pointsEarned,
      pointsRedeemed: totals.pointsRedeemed,
      status: 'pending',
      createdAt: `17 Nov 2026 · ${nowTime}`,
      items: itemSnapshots,
      whatsappLogs: [
        {
          id: `wa-${Date.now()}`,
          timestamp: nowTime,
          status: 'pending',
          message: initialWaMsg,
        },
      ],
    };

    db.orders.unshift(newOrder);

    const prevPoints = db.member.pointsBalance;
    const netDelta = totals.pointsEarned - totals.pointsRedeemed;
    db.member.pointsBalance = Math.max(0, prevPoints + netDelta);

    const regionObj = REGIONS.find((r) => r.code === branch.regionCode);
    const branchLabel = `${branch.name} (${regionObj?.name ?? branch.regionCode})`;

    if (totals.pointsRedeemed > 0) {
      db.pointLedger.unshift({
        id: `pt-redeem-${Date.now()}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        type: 'redeem',
        description: `Penukaran Poin Checkout #${orderNumber}`,
        pointsDelta: -totals.pointsRedeemed,
        balanceAfter: prevPoints - totals.pointsRedeemed,
        branchName: branchLabel,
      });
    }
    if (totals.pointsEarned > 0) {
      db.pointLedger.unshift({
        id: `pt-earn-${Date.now() + 1}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        type: 'earn_online',
        description: `Reward Belanja Online #${orderNumber}`,
        pointsDelta: totals.pointsEarned,
        balanceAfter: db.member.pointsBalance,
        branchName: branchLabel,
      });
    }

    // Atomic stock deduction
    for (const row of db.inventory) {
      if (row.branchId !== branch.id) continue;
      const ordered = itemSnapshots.find((s) => s.productId === row.productId);
      if (!ordered) continue;
      row.stockQty = Math.max(0, row.stockQty - ordered.qty);
      if (row.stockQty === 0) row.isAvailable = false;
    }

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `17 Nov 2026 · ${nowTime}`,
      actor: `${db.member.name} (${db.member.memberCode})`,
      action: 'ORDER_CREATED',
      branchCode: branch.branchCode,
      detail: `Order ${orderNumber} senilai ${formatRupiah(
        totals.grandTotal
      )} diverifikasi Zero-Trust (Idempotency: ${idempotencyKey ? 'OK' : 'N/A'}).`,
    });

    saveDb(db);

    const responsePayload = {
      order: newOrder,
      member: db.member,
      inventory: db.inventory,
      pointLedger: db.pointLedger,
      auditLogs: db.auditLogs,
    };

    if (idempotencyKey) {
      idempotencyCache.set(idempotencyKey, { status: 201, body: responsePayload });
    }
    res.status(201).json(responsePayload);
  });

  // D. Cashier Fulfillment Status Update
  app.patch('/v1/admin/orders/:orderId/status', (req, res) => {
    const { orderId } = req.params;
    const order = db.orders.find((o) => o.id === orderId);
    if (!order) {
      res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
      return;
    }

    const nextStatus = getNextOrderStatus(order.status, order.fulfillmentType);
    if (!nextStatus) {
      res.status(400).json({ error: 'Pesanan sudah berada pada status akhir.' });
      return;
    }

    const branch = BRANCHES.find((b) => b.id === order.branchId) ?? BRANCHES[0];
    const nowTime = getNowWib();
    const waMessage = buildWhatsAppStatusMessage(
      order.orderNumber,
      order.customerName,
      branch.name,
      nextStatus,
      order.fulfillmentType
    );

    order.status = nextStatus;
    order.whatsappLogs.push({
      id: `wa-${Date.now()}`,
      timestamp: nowTime,
      status: nextStatus,
      message: waMessage,
    });

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `17 Nov 2026 · ${nowTime}`,
      actor: `Kasir ${branch.branchCode}`,
      action: 'FULFILLMENT_UPDATE',
      branchCode: branch.branchCode,
      detail: `${order.orderNumber} diperbarui ke ${getOrderStatusLabel(
        nextStatus
      )} (+notifikasi WA otomatis).`,
    });

    saveDb(db);
    res.json({ order, auditLogs: db.auditLogs });
  });

  // E. Branch Inventory & Regional Price Control
  app.patch('/v1/admin/branches/:branchId/inventory/:productId', (req, res) => {
    const { branchId, productId } = req.params;
    const row = db.inventory.find(
      (r) => r.branchId === branchId && r.productId === productId
    );
    const branch = BRANCHES.find((b) => b.id === branchId);
    const prod = PRODUCTS.find((p) => p.id === productId);
    if (!row || !branch || !prod) {
      res.status(404).json({ error: 'SKU cabang tidak ditemukan.' });
      return;
    }

    const nowTime = getNowWib();
    if (typeof req.body?.is_available === 'boolean') {
      row.isAvailable = req.body.is_available;
      if (row.isAvailable && row.stockQty === 0) {
        row.stockQty = 15;
      }
      db.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        actor: `Kepala Toko ${branch.branchCode}`,
        action: 'BRANCH_STOCK_TOGGLE',
        branchCode: branch.branchCode,
        detail: `${prod.name} diubah menjadi ${
          row.isAvailable ? 'Tersedia' : 'Stok Habis'
        } khusus cabang ${branch.name}.`,
      });
    }

    if (req.body?.promo_price !== undefined) {
      row.promoPrice =
        req.body.promo_price === null ? null : Math.max(500, Number(req.body.promo_price));
      db.auditLogs.unshift({
        id: `aud-${Date.now()}`,
        timestamp: `17 Nov 2026 · ${nowTime}`,
        actor: `Manajer Regional ${branch.regionCode}`,
        action: 'REGIONAL_PRICE_UPDATE',
        branchCode: branch.branchCode,
        detail: `Harga promo ${prod.name} di ${branch.name} diatur ke ${
          row.promoPrice ? formatRupiah(row.promoPrice) : 'Harga Normal'
        }.`,
      });
    }

    saveDb(db);
    res.json({ inventoryItem: row, inventory: db.inventory, auditLogs: db.auditLogs });
  });

  // F. HQ Regional Voucher Management (HQ-02)
  app.post('/v1/admin/vouchers', (req, res) => {
    const code = String(req.body?.code || '').trim().toUpperCase();
    const title = String(req.body?.title || '').trim();
    const regionCodeRaw = req.body?.region_code ? String(req.body.region_code).toUpperCase() : null;
    const regionCode =
      regionCodeRaw === 'JBI' || regionCodeRaw === 'PLM' || regionCodeRaw === 'KLW'
        ? (regionCodeRaw as RegionCode)
        : null;
    const discountValue = Math.max(1000, Number(req.body?.discount_value || 10000));
    const minPurchase = Math.max(0, Number(req.body?.min_purchase || 50000));

    if (!code || !title) {
      res.status(400).json({ error: 'Kode voucher dan judul promo wajib diisi.' });
      return;
    }
    if (db.vouchers.some((v) => v.code === code)) {
      res.status(409).json({ error: `Kode voucher ${code} sudah terdaftar.` });
      return;
    }

    const newVoucher: Voucher = {
      code,
      regionCode,
      title,
      subtitle: `${regionCode ? `Khusus wilayah ${regionCode}` : 'Berlaku Nasional'} · Min. ${formatRupiah(minPurchase)}`,
      discountType: 'fixed',
      discountValue,
      maxDiscount: discountValue,
      minPurchase,
    };

    db.vouchers.unshift(newVoucher);
    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `17 Nov 2026 · ${getNowWib()}`,
      actor: 'HQ Direksi Jambi',
      action: 'HQ_VOUCHER_CREATED',
      branchCode: regionCode ?? 'NASIONAL',
      detail: `Voucher ${code} (${formatRupiah(discountValue)}) diterbitkan dari HQ Jambi.`,
    });
    saveDb(db);

    res.status(201).json({ voucher: newVoucher, vouchers: db.vouchers, auditLogs: db.auditLogs });
  });

  // G. HQ Multi-City Analytics
  app.get('/v1/hq/analytics/summary', (req, res) => {
    const regionParam = String(req.query.region_code || 'ALL').toUpperCase();
    const branchParam = String(req.query.branch_id || 'ALL');
    const selectedRegion =
      regionParam === 'JBI' || regionParam === 'PLM' || regionParam === 'KLW'
        ? (regionParam as RegionCode)
        : 'ALL';
    const summary = computeCityAnalytics(
      db.orders,
      BRANCHES,
      REGIONS,
      selectedRegion,
      branchParam
    );
    res.json(summary);
  });

  // H. POS Integration Sync Webhook with HMAC-SHA256 + Replay Protection
  app.post('/v1/integration/pos-sync/inventory', (req, res) => {
    const rawBody = (req as express.Request & { rawBody?: string }).rawBody ?? JSON.stringify(req.body);
    const check = verifyHmacSignature({
      secret: POS_HMAC_SECRET,
      signatureHeader: req.header('X-Signature'),
      timestampHeader: req.header('X-Timestamp'),
      rawBody,
    });

    if (!check.valid) {
      res.status(401).json({ error: check.reason });
      return;
    }

    const branchCode = String(req.body?.branch_code || '');
    const updates = Array.isArray(req.body?.updates) ? req.body.updates : [];
    const branch = BRANCHES.find((b) => b.branchCode === branchCode);
    if (!branch) {
      res.status(404).json({ error: 'Cabang POS tidak ditemukan.' });
      return;
    }

    let updatedCount = 0;
    for (const u of updates) {
      const prod = PRODUCTS.find((p) => p.sku === u.sku || p.id === u.product_id);
      if (!prod) continue;
      const row = db.inventory.find(
        (r) => r.branchId === branch.id && r.productId === prod.id
      );
      if (row && typeof u.stock_qty === 'number') {
        row.stockQty = Math.max(0, Math.floor(u.stock_qty));
        row.isAvailable = row.stockQty > 0;
        updatedCount += 1;
      }
    }

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `17 Nov 2026 · ${getNowWib()}`,
      actor: `${branch.posAdapterType} (${branch.posSoftwareName})`,
      action: 'POS_STOCK_SYNC',
      branchCode: branch.branchCode,
      detail: `Sinkronisasi ${updatedCount} SKU terverifikasi HMAC-SHA256.`,
    });
    saveDb(db);

    res.json({
      synced: true,
      branch_code: branch.branchCode,
      updated_skus: updatedCount,
      inventory: db.inventory,
      auditLogs: db.auditLogs,
    });
  });

  // Helper endpoint for Owner Dashboard to trigger an authentic signed POS Sync simulation
  app.post('/v1/integration/pos-sync/simulate', (req, res) => {
    const branchId = String(req.body?.branch_id || BRANCHES[0].id);
    const branch = BRANCHES.find((b) => b.id === branchId) ?? BRANCHES[0];
    const ts = Date.now();
    const payloadObj = {
      branch_code: branch.branchCode,
      updates: [
        { sku: 'FG-SMB-001', stock_qty: 48 },
        { sku: 'FG-SMB-002', stock_qty: 60 },
      ],
    };
    const rawBody = JSON.stringify(payloadObj);
    const signature = signHmacPayload(POS_HMAC_SECRET, ts, rawBody);

    const verification = verifyHmacSignature({
      secret: POS_HMAC_SECRET,
      signatureHeader: signature,
      timestampHeader: String(ts),
      rawBody,
      nowMs: ts,
    });

    if (!verification.valid) {
      res.status(401).json({ error: verification.reason });
      return;
    }

    for (const u of payloadObj.updates) {
      const prod = PRODUCTS.find((p) => p.sku === u.sku);
      if (!prod) continue;
      const row = db.inventory.find(
        (r) => r.branchId === branch.id && r.productId === prod.id
      );
      if (row) {
        row.stockQty = u.stock_qty;
        row.isAvailable = true;
      }
    }

    db.auditLogs.unshift({
      id: `aud-${Date.now()}`,
      timestamp: `17 Nov 2026 · ${getNowWib()}`,
      actor: `${branch.posAdapterType} (${branch.posSoftwareName})`,
      action: 'POS_STOCK_SYNC',
      branchCode: branch.branchCode,
      detail: `Sinkronisasi 2 SKU utama terverifikasi HMAC-SHA256 (${signature.slice(0, 12)}...).`,
    });
    saveDb(db);

    res.json({
      verified: true,
      signature_prefix: signature.slice(0, 16),
      branch_code: branch.branchCode,
      inventory: db.inventory,
      auditLogs: db.auditLogs,
    });
  });

  // I. UU PDP Compliance: Personal Data Export & Anonymization/Reset
  app.get('/v1/member/export', (_req, res) => {
    const memberOrders = db.orders.filter(
      (o) => o.memberCode === db.member.memberCode
    );
    res.json({
      exported_at: new Date().toISOString(),
      compliance: 'UU PDP No. 27 Tahun 2022',
      member_profile: db.member,
      orders: memberOrders,
      point_ledger: db.pointLedger,
    });
  });

  app.post('/v1/member/anonymize', (_req, res) => {
    const freshSeed = createSeedDb();
    db.member = freshSeed.member;
    db.inventory = freshSeed.inventory;
    db.orders = freshSeed.orders;
    db.vouchers = freshSeed.vouchers;
    db.pointLedger = freshSeed.pointLedger;
    db.auditLogs = [
      {
        id: `aud-${Date.now()}`,
        timestamp: `17 Nov 2026 · ${getNowWib()}`,
        actor: 'UU PDP Privacy Service',
        action: 'DATA_RESET_ANONYMIZED',
        branchCode: 'HQ-PDP',
        detail: 'Data sesi pelanggan dianonimkan & dikembalikan ke profil awal demo.',
      },
      ...freshSeed.auditLogs,
    ];
    saveDb(db);
    res.json(db);
  });

  // Mount Vite in dev, or serve dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(disableHmr ? { hmr: false, ws: false } : { ws: { server: httpServer } }),
      },
      appType: 'spa',
    });
    if (disableHmr) {
      app.get('/@vite/client', async (_req, res, next) => {
        try {
          const transformed = await vite.transformRequest('/@vite/client');
          if (!transformed) return next();
          const code = transformed.code.replace(
            'const createWebSocketModuleRunnerTransport = (options) => {',
            'const createWebSocketModuleRunnerTransport = () => ({ connect() {}, disconnect() {}, send() {} }); const _unusedCreateWsTransport = (options) => {'
          );
          res.type('application/javascript').send(code);
        } catch (err) {
          next(err);
        }
      });
    }
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  httpServer.listen(port, '0.0.0.0', () => {
    console.log(`Fresh Group omnichannel server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Fresh Group server:', err);
  process.exit(1);
});
