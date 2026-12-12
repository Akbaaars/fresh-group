import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Camera,
  CameraOff,
  ChevronRight,
  Flashlight,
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

function playScanFeedback(): void {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(40);
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.09);
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 150);
  } catch {
    // Abaikan jika browser memblokir audio/haptic tanpa interaksi
  }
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
  const [torchOn, setTorchOn] = useState(false);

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
    setTorchOn(false);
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
              playScanFeedback();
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

  const handleToggleTorch = async () => {
    const stream = streamRef.current;
    const track = stream?.getVideoTracks()[0];
    if (!track) {
      onToast('Lampu flash memerlukan kamera belakang yang aktif.');
      return;
    }

    try {
      const capabilities =
        typeof track.getCapabilities === 'function'
          ? (track.getCapabilities() as MediaTrackCapabilities & { torch?: boolean })
          : undefined;
      if (!capabilities?.torch) {
        onToast('Lampu flash tidak didukung pada perangkat atau peramban ini.');
        return;
      }
      const nextTorch = !torchOn;
      await track.applyConstraints({
        advanced: [{ torch: nextTorch } as MediaTrackConstraintSet],
      });
      setTorchOn(nextTorch);
    } catch {
      onToast('Lampu flash tidak didukung pada perangkat atau peramban ini.');
    }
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
      className="focus-overlay-layer fscan-fullscreen"
      role="dialog"
      aria-modal="true"
      aria-label="Pindai barcode produk"
    >
      <motion.div
        className="fscan-shell"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 20, opacity: 0 }}
        transition={spring}
      >
        {/* Full Camera Viewfinder (min-h-[54dvh]) with Floating Circular Buttons */}
        <section className="fscan-camera-stage" aria-label="Kamera pemindai barcode produk">
          <div className="fscan-floating-bar">
            <div className="fscan-header-left">
              <button
                type="button"
                className="fscan-float-btn"
                onClick={handleClose}
                aria-label="Kembali"
              >
                <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
              </button>

              <span className="fscan-branch-badge">Cek Harga · {branch.name}</span>
            </div>

            <button
              type="button"
              className={`fscan-float-btn fscan-flash-btn${torchOn ? ' is-active' : ''}`}
              onClick={() => void handleToggleTorch()}
              aria-pressed={torchOn}
              aria-label={torchOn ? 'Matikan Flash' : 'Nyalakan Flash'}
            >
              <Flashlight size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>Flash</span>
            </button>
          </div>

          <div className="fscan-viewfinder">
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
                  ? 'Kamera aktif · Arahkan ke barcode kemasan produk'
                  : 'Kamera aktif · Ketik kode kemasan di panel bawah'}
              </span>
            )}
          </div>
        </section>

        {/* Compact White Bottom Panel */}
        <section className="fscan-bottom-sheet" aria-label="Pencarian kode dan hasil pindai">
          <div className="fscan-bottom-inner">
            <p className="fscan-guide-line">
              Pindai barcode kemasan atau ketik kode untuk melihat harga dan stok di {branch.name}
            </p>

            <form className="scanner-form" onSubmit={handleSubmit}>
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
                  placeholder="Masukkan kode barcode atau nama barang"
                  value={code}
                  onChange={(event) => setCode(event.target.value)}
                  aria-label="Masukkan kode barcode atau nama barang"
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
                  Pintasan produk dari katalog {branch.name}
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

            <div className="scanner-result-section" aria-live="polite">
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
                        width={84}
                        height={84}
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
                        <span>+ Keranjang</span>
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
            </div>
          </div>
        </section>
      </motion.div>
    </div>
  );
}
