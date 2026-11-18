import { useEffect, useState } from 'react';
import { Plus, ScanBarcode, Search, X } from 'lucide-react';
import { useFreshStore } from '../state/FreshStoreContext';
import { formatRupiah } from '../utils/commerce';
import { ProductImage } from './ProductImage';

interface BarcodeScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function BarcodeScannerModal({ isOpen, onClose }: BarcodeScannerModalProps) {
  const { catalog, activeBranch, addToCart, pushToast } = useFreshStore();
  const [barcodeInput, setBarcodeInput] = useState('8992761110012');

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trimmed = barcodeInput.trim();
  const matchedProduct = catalog.find(
    (p) => p.barcode === trimmed || p.sku.toLowerCase() === trimmed.toLowerCase()
  );

  const sampleItems = catalog.slice(0, 4);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="scanner-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#0F172A]/60 sm:items-center"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-[412px] flex-col overflow-hidden rounded-t-2xl border border-[#E2E8F0] bg-white sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
          <div className="flex items-center gap-2">
            <ScanBarcode className="h-5 w-5 text-[#059669]" strokeWidth={1.75} aria-hidden="true" />
            <div>
              <h2 id="scanner-modal-title" className="font-display text-sm font-bold text-[#0F172A]">
                Pemindai Barcode Rak Toko
              </h2>
              <p className="text-[11px] text-[#475569]">Cek harga & stok di {activeBranch.name}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pemindai barcode"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-lg text-[#475569] hover:bg-[#F1F5F9]"
          >
            <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {/* Simulated Camera Frame */}
          <div className="rounded-xl border border-[#059669]/40 bg-[#0F172A] p-4 text-center text-white">
            <div className="mx-auto flex h-24 w-full max-w-[260px] flex-col items-center justify-center rounded-lg border-2 border-dashed border-[#059669] bg-[#1E293B] px-3">
              <ScanBarcode className="h-8 w-8 text-[#34D399]" strokeWidth={1.5} aria-hidden="true" />
              <p className="mt-1.5 text-[11px] text-[#CBD5E1]">
                Arahkan kamera atau masukkan kode EAN-13 di bawah
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="barcode-input" className="block text-xs font-bold text-[#0F172A]">
              Kode Barcode / SKU Produk
            </label>
            <div className="relative mt-1.5">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#475569]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              <input
                id="barcode-input"
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Contoh: 8992761110012"
                className="font-mono-code h-11 w-full rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pr-3 pl-9 text-xs text-[#0F172A] focus:border-[#059669] focus:bg-white"
              />
            </div>
          </div>

          {/* Quick Tap Sample Barcodes */}
          <div>
            <p className="text-[11px] font-bold text-[#475569]">Contoh Barcode Rak Cepat:</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {sampleItems.map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => setBarcodeInput(sample.barcode)}
                  className={`min-h-[36px] rounded-lg border px-2.5 text-[11px] font-medium ${
                    barcodeInput === sample.barcode
                      ? 'border-[#059669] bg-[#ECFDF5] font-bold text-[#065F46]'
                      : 'border-[#E2E8F0] bg-[#F8FAFC] text-[#0F172A] hover:bg-[#F1F5F9]'
                  }`}
                >
                  {sample.name.split(' ').slice(0, 2).join(' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Matched Result */}
          {matchedProduct ? (
            <div className="rounded-xl border border-[#059669]/40 bg-[#ECFDF5]/50 p-3">
              <div className="flex items-center gap-3">
                <ProductImage
                  src={matchedProduct.imageUrl}
                  alt={matchedProduct.name}
                  className="h-16 w-20 shrink-0 rounded-lg object-cover"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-mono-code text-[11px] text-[#475569]">{matchedProduct.barcode}</p>
                  <p className="truncate text-xs font-bold text-[#0F172A]">{matchedProduct.name}</p>
                  <p className="tabular-nums mt-0.5 text-sm font-bold text-[#059669]">
                    {formatRupiah(matchedProduct.effectivePrice)}
                  </p>
                  <p className="text-[11px] text-[#475569]">
                    {matchedProduct.stockQty > 0
                      ? `Stok rak tersedia: ${matchedProduct.stockQty}`
                      : 'Stok habis di cabang ini'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={matchedProduct.stockQty <= 0}
                onClick={() => {
                  addToCart(matchedProduct.id, 1);
                  pushToast('success', 'Produk Barcode Ditambahkan', matchedProduct.name);
                  onClose();
                }}
                className={`mt-3 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-lg text-xs font-bold ${
                  matchedProduct.stockQty <= 0
                    ? 'cursor-not-allowed bg-[#E2E8F0] text-[#475569]'
                    : 'bg-[#059669] text-white hover:bg-[#047857]'
                }`}
              >
                <Plus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>
                  {matchedProduct.stockQty <= 0 ? 'Stok Kosong' : 'Masukkan ke Keranjang'}
                </span>
              </button>
            </div>
          ) : (
            <p className="rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center text-xs text-[#475569]">
              Kode tidak ditemukan di katalog {activeBranch.name}. Pilih salah satu contoh barcode di atas.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
