import React, { useEffect, useState } from 'react';
import { ScanBarcode, X, Plus, Check } from 'lucide-react';
import { CatalogProduct } from '../types/freshgroup';
import { formatRupiah } from '../utils/commerce';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: CatalogProduct[];
  branchName: string;
  onAddToCart: (productId: string, isTebusMurahItem: boolean) => void;
}

export const BarcodeScannerModal: React.FC<BarcodeScannerModalProps> = ({
  isOpen,
  onClose,
  products,
  branchName,
  onAddToCart,
}) => {
  const [barcodeInput, setBarcodeInput] = useState('');
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = barcodeInput.trim();
  const matched = trimmed
    ? products.find(
        (p) => p.barcode === trimmed || p.sku.toLowerCase() === trimmed.toLowerCase()
      )
    : undefined;

  const samplePresets = products.slice(0, 4);

  const handleAddMatched = (prod: CatalogProduct) => {
    if (!prod.isAvailable) return;
    onAddToCart(prod.id, false);
    setAddedId(prod.id);
    window.setTimeout(() => setAddedId(null), 1500);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="barcode-scanner-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
    >
      <div className="w-full max-w-md bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
              <ScanBarcode className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="barcode-scanner-title" className="text-base font-bold text-slate-900">
                Cek Harga &amp; Scan Barcode Produk
              </h2>
              <p className="text-xs text-slate-500">Cabang: {branchName}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai barcode"
            className="min-w-[40px] min-h-[40px] rounded-lg border border-slate-200 flex items-center justify-center text-slate-500 hover:bg-slate-50 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Simulated Viewfinder */}
        <div className="rounded-xl bg-slate-900 p-5 text-center text-white space-y-2">
          <div className="mx-auto w-48 h-16 border-2 border-emerald-400/80 rounded-lg flex items-center justify-center">
            <span className="font-mono-code text-xs text-emerald-300 tracking-widest">
              {trimmed || 'ARAHKAN BARCODE'}
            </span>
          </div>
          <p className="text-xs text-slate-300">
            Masukkan nomor barcode kemasan atau ketuk contoh pindai cepat di bawah.
          </p>
        </div>

        <div>
          <label
            htmlFor="barcode-number-input"
            className="block text-xs font-semibold text-slate-700 mb-1.5"
          >
            Kode Barcode / SKU Produk
          </label>
          <input
            id="barcode-number-input"
            type="text"
            value={barcodeInput}
            onChange={(e) => setBarcodeInput(e.target.value)}
            placeholder="Contoh: 8992761110012"
            className="w-full px-3.5 py-2.5 text-sm font-mono-code border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600"
          />
        </div>

        {/* Quick Scan Presets */}
        <div>
          <p className="text-xs font-semibold text-slate-500 mb-2">
            Simulasi Pindai Cepat di Rak Toko
          </p>
          <div className="grid grid-cols-2 gap-2">
            {samplePresets.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setBarcodeInput(p.barcode)}
                className="text-left p-2.5 rounded-xl border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/40 cursor-pointer"
              >
                <p className="font-mono-code text-[11px] text-emerald-700 font-semibold">
                  {p.barcode}
                </p>
                <p className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                  {p.name}
                </p>
              </button>
            ))}
          </div>
        </div>

        {/* Matched Result */}
        {trimmed && (
          <div className="p-4 rounded-xl border border-slate-200 bg-slate-50">
            {matched ? (
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">
                    {matched.sku} · {matched.unit}
                  </p>
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {matched.name}
                  </p>
                  <p className="text-sm font-extrabold text-emerald-700 tabular-nums mt-0.5">
                    {formatRupiah(matched.effectivePrice)}{' '}
                    <span className="text-xs font-normal text-slate-500">
                      (Stok: {matched.stockQty})
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={!matched.isAvailable}
                  onClick={() => handleAddMatched(matched)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  {addedId === matched.id ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Masuk</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Tambah</span>
                    </>
                  )}
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-600">
                Barcode <span className="font-mono-code font-semibold">{trimmed}</span> tidak ditemukan pada katalog cabang ini.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
