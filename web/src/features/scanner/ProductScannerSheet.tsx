import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  ChevronRight,
  Minus,
  Plus,
  RotateCcw,
  ScanBarcode,
  Search,
  X,
} from 'lucide-react';
import type { Branch, Product } from '../../data/seed';
import { discountPercent, money } from '../../lib/format';
import { quick, spring, tap } from '../../lib/motion';

interface DetectedBarcode {
  rawValue?: string;
}

interface BrowserBarcodeDetector {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>;
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BrowserBarcodeDetector;
}

declare global {
  interface Window {
    BarcodeDetector?: BarcodeDetectorConstructor;
  }
}

type CameraStatus = 'idle' | 'starting' | 'active' | 'denied' | 'unsupported';

interface ProductScannerSheetProps {
  branch: Branch;
  products?: readonly Product[];
  cart: Record<string, number>;
  availability: Record<string, boolean>;
  onAdd: (id: string) => void;
  onDec: (id: string) => void;
  onSelectProduct: (product: Product) => void;
  onToast: (message: string) => void;
  onClose: () => void;
}

function matchProductByCode(products: readonly Product[], rawQuery: string): Product | undefined {
  const needle = rawQuery.trim().toLowerCase();
  if (!needle) return undefined;

  const exact = products.find(
    (product) =>
      product.sku.toLowerCase() === needle ||
      product.barcode?.toLowerCase() === needle ||
      product.slug.toLowerCase() === needle,
  );
  if (exact) return exact;

  return products.find(
    (product) =>
      product.name.toLowerCase().includes(needle) ||
      product.sku.toLowerCase().includes(needle) ||
      (product.barcode?.toLowerCase().includes(needle) ?? false),
  );
}

export default function ProductScannerSheet({
  branch,
  products = [],
  cart,
  availability,
  onAdd,
  onDec,
  onSelectProduct,
  onToast,
  onClose,
}: ProductScannerSheetProps) {
  const [code, setCode] = useState('');
  const [cameraStatus, setCameraStatus] = useState<CameraStatus>('idle');
  const [cameraMessage, setCameraMessage] = useState<string | null>(null);
  const [detectorSupported, setDetectorSupported] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scanTimerRef = useRef<number | null>(null);
  const lastDetectedRef = useRef<string>('');

  const quickProducts = useMemo(() => products.slice(0, 4), [products]);
  const trimmed = code.trim();
  const matched = useMemo(() => matchProductByCode(products, trimmed), [products, trimmed]);
  const matchedQty = matched ? (cart[matched.id] ?? 0) : 0;
  const matchedSoldOut = matched ? availability[matched.id] === false : false;
  const matchedPromo = matched ? matched.price < matched.base : false;
  const matchedDiscountPct = matched ? discountPercent(matched) : 0;

  const stopCamera = useCallback(() => {
    if (scanTimerRef.current !== null) {
      window.clearInterval(scanTimerRef.current);
      scanTimerRef.current = null;
    }
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const startCamera = useCallback(async () => {
    stopCamera();
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setCameraStatus('unsupported');
      setCameraMessage(
        'Kamera langsung belum didukung di peramban ini. Masukkan kode produk di bawah.',
      );
      return;
    }

    setCameraStatus('starting');
    setCameraMessage(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false,
      });

      streamRef.current = stream;
      const videoEl = videoRef.current;
      if (videoEl) {
        videoEl.srcObject = stream;
        try {
          await videoEl.play();
        } catch {
          // Abaikan penundaan autoplay pada beberapa browser mobile
        }
      }

      setCameraStatus('active');

      const DetectorCtor = window.BarcodeDetector;
      if (typeof DetectorCtor === 'function') {
        setDetectorSupported(true);
        const detector = new DetectorCtor({
          formats: ['ean_13', 'ean_8', 'code_128', 'upc_a', 'upc_e', 'qr_code'],
        });

        scanTimerRef.current = window.setInterval(() => {
          const currentVideo = videoRef.current;
          if (!currentVideo || currentVideo.readyState < 2) return;
          void detector
            .detect(currentVideo)
            .then((detected) => {
              const first = detected.find((item) => Boolean(item.rawValue?.trim()));
              const rawValue = first?.rawValue?.trim();
              if (!rawValue || rawValue === lastDetectedRef.current) return;
              lastDetectedRef.current = rawValue;
              setCode(rawValue);
              onToast(`Kode ${rawValue} berhasil dipindai.`);
            })
            .catch(() => {
              // Abaikan frame yang gagal didekode
            });
        }, 420);
      } else {
        setDetectorSupported(false);
      }
    } catch {
      stopCamera();
      setCameraStatus('denied');
      setCameraMessage(
        'Izin kamera tidak aktif atau kamera tidak ditemukan. Anda tetap dapat memasukkan kode kemasan di bawah.',
      );
    }
  }, [onToast, stopCamera]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void startCamera();
    }, 60);
    return () => {
      window.clearTimeout(timer);
      stopCamera();
    };
  }, [startCamera, stopCamera]);

  const handleClose = () => {
    stopCamera();
    onClose();
  };

  const handleResetScan = () => {
    lastDetectedRef.current = '';
    setCode('');
    inputRef.current?.focus();
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!trimmed) {
      inputRef.current?.focus();
      return;
    }
    if (matched && !matchedSoldOut) {
      onAdd(matched.id);
    }
  };

  return (
    <div
      className="focus-overlay-layer"
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-page-title"
    >
      <motion.div
        className="focus-overlay-shell"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={spring}
      >
        <header className="focus-toolbar">
          <div className="app-container focus-toolbar-row">
            <button
              type="button"
              className="focus-toolbar-btn"
              onClick={handleClose}
              aria-label="Kembali"
            >
              <ArrowLeft size={19} strokeWidth={1.75} aria-hidden="true" />
            </button>
            <div className="focus-toolbar-copy">
              <h1 id="scanner-page-title">Pindai Produk</h1>
              <p>Cek harga dan stok langsung di {branch.name}</p>
            </div>
          </div>
        </header>

        <div className="focus-overlay-body">
          <div className="app-container scanner-stack">
            <section className="scanner-camera-card" aria-label="Kamera pemindai barcode">
              <div className="scanner-viewfinder">
                <video
                  ref={videoRef}
                  className={`scanner-video${cameraStatus === 'active' ? ' is-ready' : ''}`}
                  playsInline
                  muted
                  autoPlay
                />

                <div className="scanner-frame" aria-hidden="true">
                  <span className="scanner-corner tl" />
                  <span className="scanner-corner tr" />
                  <span className="scanner-corner bl" />
                  <span className="scanner-corner br" />
                  {cameraStatus === 'active' ? <span className="scanner-laser" /> : null}
                </div>

                {cameraStatus !== 'active' ? (
                  <div className="scanner-camera-overlay">
                    <span className="scanner-camera-ico">
                      {cameraStatus === 'starting' ? (
                        <Camera size={22} strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <CameraOff size={22} strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </span>
                    <strong>
                      {cameraStatus === 'starting'
                        ? 'Mengaktifkan kamera belakang'
                        : 'Kamera belum aktif'}
                    </strong>
                    <p>
                      {cameraMessage ??
                        'Arahkan barcode kemasan ke bingkai hijau untuk cek harga cepat.'}
                    </p>
                    {cameraStatus !== 'starting' ? (
                      <button
                        type="button"
                        className="scanner-retry-btn"
                        onClick={() => void startCamera()}
                      >
                        <Camera size={14} strokeWidth={1.75} aria-hidden="true" />
                        <span>Aktifkan kamera</span>
                      </button>
                    ) : null}
                  </div>
                ) : (
                  <span className="scanner-camera-pill">
                    {detectorSupported
                      ? 'Kamera aktif · Pindai barcode kemasan'
                      : 'Kamera aktif · Ketik kode kemasan di bawah'}
                  </span>
                )}
              </div>
            </section>

            <section className="scanner-manual-card" aria-label="Input manual kode produk">
              <form className="scanner-form" onSubmit={handleSubmit}>
                <label className="scanner-label" htmlFor="product-scanner-input">
                  Cari lewat kode barcode atau nama produk
                </label>
                <div className="scanner-input-wrap">
                  <Search
                    size={16}
                    strokeWidth={1.75}
                    className="scanner-input-ico"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    id="product-scanner-input"
                    type="text"
                    inputMode="text"
                    autoComplete="off"
                    placeholder="Masukkan kode produk atau nama barang"
                    value={code}
                    onChange={(event) => setCode(event.target.value)}
                  />
                  {code ? (
                    <button
                      type="button"
                      className="scanner-clear-btn"
                      onClick={handleResetScan}
                      aria-label="Hapus kode"
                    >
                      <X size={15} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </form>

              {quickProducts.length > 0 ? (
                <div className="scanner-quick-wrap">
                  <span className="scanner-quick-label">
                    Pintasan cepat dari katalog {branch.name}
                  </span>
                  <div className="scanner-quick-chips">
                    {quickProducts.map((item) => {
                      const chipCode = item.barcode ?? item.sku;
                      const isPicked = trimmed.toLowerCase() === chipCode.toLowerCase();
                      return (
                        <button
                          key={item.id}
                          type="button"
                          className={`scanner-quick-chip${isPicked ? ' is-selected' : ''}`}
                          onClick={() => setCode(chipCode)}
                        >
                          <strong className="tabular-num">{chipCode}</strong>
                          <span>{item.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </section>

            <section className="scanner-result-section" aria-live="polite">
              {!trimmed ? (
                <div className="scanner-idle-box">
                  <ScanBarcode size={18} strokeWidth={1.75} aria-hidden="true" />
                  <span>
                    Hasil cek harga dan stok gerai {branch.name} akan tampil otomatis di sini.
                  </span>
                </div>
              ) : matched ? (
                <article className="scanner-result-card">
                  <div className="scanner-result-top">
                    <div className="scanner-result-media">
                      <img
                        src={matched.img}
                        alt={matched.name}
                        width={88}
                        height={88}
                        decoding="async"
                      />
                      {matchedPromo && matchedDiscountPct > 0 ? (
                        <span className="p-disc tabular-num">-{matchedDiscountPct}%</span>
                      ) : null}
                    </div>

                    <div className="scanner-result-copy">
                      <span className="scanner-result-code tabular-num">
                        {matched.barcode ?? matched.sku} · {matched.unit}
                      </span>
                      <h2>{matched.name}</h2>
                      <div className="scanner-result-prices">
                        <strong className="tabular-num">{money(matched.price)}</strong>
                        {matchedPromo ? <s className="tabular-num">{money(matched.base)}</s> : null}
                      </div>
                      <span className={`scanner-result-stock${matchedSoldOut ? ' is-out' : ''}`}>
                        {matchedSoldOut
                          ? `Stok habis di ${branch.name}`
                          : `Tersedia di ${branch.name}`}
                      </span>
                    </div>
                  </div>

                  <div className="scanner-result-actions">
                    {matchedSoldOut ? (
                      <button
                        type="button"
                        className="btn-add is-soldout-btn scanner-act-btn"
                        disabled
                      >
                        Habis
                      </button>
                    ) : matchedQty > 0 ? (
                      <div
                        className="stepper scanner-act-btn"
                        role="group"
                        aria-label={`Jumlah ${matched.name}`}
                      >
                        <motion.button
                          type="button"
                          onClick={() => onDec(matched.id)}
                          aria-label={`Kurangi ${matched.name}`}
                          whileTap={tap}
                          transition={quick}
                        >
                          <Minus size={14} strokeWidth={1.75} aria-hidden="true" />
                        </motion.button>
                        <span className="tabular-num">{matchedQty}</span>
                        <motion.button
                          type="button"
                          onClick={() => onAdd(matched.id)}
                          aria-label={`Tambah ${matched.name}`}
                          whileTap={tap}
                          transition={quick}
                        >
                          <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
                        </motion.button>
                      </div>
                    ) : (
                      <motion.button
                        type="button"
                        className="btn-add scanner-act-btn"
                        onClick={() => onAdd(matched.id)}
                        whileTap={tap}
                        transition={quick}
                      >
                        <span>+ Beli</span>
                      </motion.button>
                    )}

                    <button
                      type="button"
                      className="scanner-detail-btn"
                      onClick={() => {
                        stopCamera();
                        onClose();
                        onSelectProduct(matched);
                      }}
                    >
                      <span>Lihat Detail</span>
                      <ChevronRight size={15} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              ) : (
                <div className="scanner-miss-card">
                  <strong>Produk belum ditemukan</strong>
                  <p>
                    Kode <span className="tabular-num">{trimmed}</span> tidak terdaftar di katalog{' '}
                    {branch.name}. Periksa kembali kode atau coba pindai kemasan lain.
                  </p>
                  <button type="button" className="scanner-rescan-btn" onClick={handleResetScan}>
                    <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>Pindai Ulang</span>
                  </button>
                </div>
              )}
            </section>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
