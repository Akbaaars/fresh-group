import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Edit3, ImagePlus, Plus, Trash2, X } from 'lucide-react';
import {
  apiErrorMessage,
  deleteHqProduct,
  deleteHqTebusMurah,
  upsertHqProduct,
  upsertHqTebusMurah,
  type ApiHqMasterProduct,
  type ApiHqTebusMurahItem,
} from '../../lib/api';
import { normalizeProductImageUrl } from '../../lib/mapping';
import { PRODUCT_CATEGORIES } from '../../data/product-catalog';
import { formatRp, isSafeImageUrl, resizeImageFileToDataUrl } from './cmsUtils';

interface HqProductsPanelProps {
  token: string;
  products: ApiHqMasterProduct[];
  tebusItems: ApiHqTebusMurahItem[];
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

interface ProductDraft {
  id: string | null;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  description: string;
  image_url: string;
  base_price: string;
  promo_price: string;
  apply_price_to_all_branches: boolean;
  is_tebus_murah: boolean;
  tebus_min_spend: string;
  tebus_special_price: string;
}

const DEFAULT_CATEGORIES = PRODUCT_CATEGORIES.map((c) => c.name);

function emptyDraft(): ProductDraft {
  return {
    id: null,
    sku: '',
    barcode: '',
    name: '',
    category: DEFAULT_CATEGORIES[0] ?? 'Sembako',
    unit: '1 pcs',
    description: '',
    image_url: '/images/product-placeholder.svg',
    base_price: '',
    promo_price: '',
    apply_price_to_all_branches: false,
    is_tebus_murah: false,
    tebus_min_spend: '50000',
    tebus_special_price: '',
  };
}

export default function HqProductsPanel({
  token,
  products,
  tebusItems,
  onRefresh,
  onToast,
}: HqProductsPanelProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<ProductDraft>(emptyDraft);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!modalOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !saving) {
        event.preventDefault();
        setModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [modalOpen, saving]);

  const tebusByProductId = useMemo(() => {
    const map = new Map<string, ApiHqTebusMurahItem>();
    for (const item of tebusItems) {
      if (item.is_active && !map.has(item.product_id)) {
        map.set(item.product_id, item);
      }
    }
    return map;
  }, [tebusItems]);

  const categories = useMemo(() => {
    const set = new Set<string>(DEFAULT_CATEGORIES);
    for (const p of products) {
      if (p.category.trim()) set.add(p.category.trim());
    }
    return Array.from(set);
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    });
  }, [products, search, categoryFilter]);

  const openCreate = () => {
    setDraft(emptyDraft());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (product: ApiHqMasterProduct) => {
    const tebus = tebusByProductId.get(product.id);
    setDraft({
      id: product.id,
      sku: product.sku,
      barcode: product.barcode ?? '',
      name: product.name,
      category: product.category,
      unit: product.unit,
      description: product.description,
      image_url: product.image_url,
      base_price: product.min_base_price > 0 ? String(product.min_base_price) : '',
      promo_price: product.min_promo_price ? String(product.min_promo_price) : '',
      apply_price_to_all_branches: false,
      is_tebus_murah: product.is_tebus_murah || Boolean(tebus?.is_active),
      tebus_min_spend: String(tebus?.required_min_spend ?? product.tebus_murah_min_spend ?? 50000),
      tebus_special_price: tebus ? String(tebus.special_price) : '',
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const dataUrl = await resizeImageFileToDataUrl(file, 640, 0.82);
      setDraft((prev) => ({ ...prev, image_url: dataUrl }));
      setFormError(null);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Gagal memproses foto produk.');
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const sku = draft.sku.trim().toUpperCase();
    const name = draft.name.trim();
    const category = draft.category.trim();
    const unit = draft.unit.trim();
    const imageUrl = draft.image_url.trim() || '/images/product-placeholder.svg';
    const basePrice = Number(draft.base_price);
    const promoPriceRaw = draft.promo_price.trim();
    const promoPrice = promoPriceRaw ? Number(promoPriceRaw) : null;
    const tebusMinSpend = Number(draft.tebus_min_spend || '50000');
    const tebusSpecialPrice = draft.tebus_special_price.trim()
      ? Number(draft.tebus_special_price)
      : (promoPrice ?? Math.round((basePrice * 0.85) / 500) * 500);

    if (sku.length < 3) {
      setFormError('SKU minimal 3 karakter.');
      return;
    }
    if (name.length < 2) {
      setFormError('Nama produk minimal 2 karakter.');
      return;
    }
    if (!Number.isFinite(basePrice) || basePrice <= 0) {
      setFormError('Harga dasar wajib lebih besar dari 0.');
      return;
    }
    if (promoPrice !== null && (!Number.isFinite(promoPrice) || promoPrice <= 0)) {
      setFormError('Harga promo harus angka positif atau dikosongkan.');
      return;
    }
    if (promoPrice !== null && promoPrice >= basePrice) {
      setFormError('Harga promo harus lebih rendah dari harga dasar.');
      return;
    }
    if (!isSafeImageUrl(imageUrl)) {
      setFormError('URL gambar tidak valid. Gunakan upload gambar, path lokal, atau HTTPS.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      const saved = await upsertHqProduct(
        token,
        {
          sku,
          barcode: draft.barcode.trim() || null,
          name,
          category,
          unit,
          description: draft.description.trim(),
          image_url: imageUrl,
          is_tebus_murah: draft.is_tebus_murah,
          tebus_murah_min_spend: draft.is_tebus_murah ? Math.max(0, tebusMinSpend) : null,
          base_price: basePrice,
          promo_price: promoPrice,
          apply_price_to_all_branches: !draft.id || draft.apply_price_to_all_branches,
        },
        draft.id ?? undefined,
      );

      const existingTebus = tebusByProductId.get(saved.product.id);
      if (draft.is_tebus_murah && Number.isFinite(tebusSpecialPrice) && tebusSpecialPrice > 0) {
        await upsertHqTebusMurah(token, {
          product_id: saved.product.id,
          branch_id: null,
          required_min_spend: Math.max(0, tebusMinSpend),
          special_price: tebusSpecialPrice,
          is_active: true,
        });
      } else if (!draft.is_tebus_murah && existingTebus) {
        await deleteHqTebusMurah(token, existingTebus.id);
      }

      onToast(
        draft.id
          ? draft.apply_price_to_all_branches
            ? `Produk ${name} & harga semua cabang diperbarui.`
            : `Detail produk ${name} diperbarui (harga per cabang dipertahankan).`
          : `Produk ${name} ditambahkan ke katalog semua cabang aktif.`,
      );
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (product: ApiHqMasterProduct) => {
    setConfirmDeleteId(null);
    setDeletingId(product.id);
    try {
      const res = await deleteHqProduct(token, product.id);
      onToast(
        res.archived
          ? `${product.name} ditarik dari katalog aktif (riwayat pesanan tetap tersimpan).`
          : `${product.name} dihapus permanen dari katalog.`,
      );
      await onRefresh();
    } catch (err) {
      onToast(apiErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="cms-section cms-stack">
      <section className="cms-card">
        <div className="cms-row-between" style={{ flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
          <div>
            <h2 className="cms-h2">Katalog Produk Master ({products.length} SKU)</h2>
            <p className="cms-desc">
              Tambah, edit, atau hapus produk. Perubahan langsung tersinkron ke etalase pelanggan.
            </p>
          </div>
          <button type="button" className="cms-btn-primary cms-btn-sm" onClick={openCreate}>
            <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
            Tambah Produk
          </button>
        </div>

        <div className="cms-row-between" style={{ flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <input
            type="search"
            className="cms-input"
            style={{ maxWidth: 320 }}
            placeholder="Cari nama produk, SKU, atau kategori..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <div className="cms-seg" style={{ flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`cms-seg-btn${categoryFilter === 'ALL' ? ' is-active' : ''}`}
              onClick={() => setCategoryFilter('ALL')}
            >
              Semua ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cms-seg-btn${categoryFilter === cat ? ' is-active' : ''}`}
                onClick={() => setCategoryFilter(cat)}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="cms-table-wrap">
          <table className="cms-table">
            <thead>
              <tr>
                <th>Produk</th>
                <th>SKU</th>
                <th>Kategori</th>
                <th>Harga Dasar</th>
                <th>Harga Promo</th>
                <th>Tebus Murah</th>
                <th style={{ textAlign: 'right' }}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="cms-muted-text"
                    style={{ textAlign: 'center', padding: 24 }}
                  >
                    Tidak ada produk yang cocok dengan filter saat ini.
                  </td>
                </tr>
              ) : (
                filtered.map((product) => {
                  const tebus = tebusByProductId.get(product.id);
                  const imgSrc = normalizeProductImageUrl(product.image_url, product.sku);
                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="cms-row" style={{ gap: 10 }}>
                          <img
                            src={imgSrc}
                            alt={product.name}
                            width={38}
                            height={38}
                            style={{
                              borderRadius: 8,
                              objectFit: 'cover',
                              border: '1px solid var(--cms-border)',
                              flexShrink: 0,
                              background: 'var(--cms-surface-subtle)',
                            }}
                          />
                          <div>
                            <div className="cms-cell-title">{product.name}</div>
                            <div className="cms-cell-sub">{product.unit}</div>
                          </div>
                        </div>
                      </td>
                      <td className="cms-mono">{product.sku}</td>
                      <td>{product.category}</td>
                      <td className="cms-tabular" style={{ fontWeight: 600 }}>
                        {formatRp(product.min_base_price)}
                      </td>
                      <td className="cms-tabular">
                        {product.min_promo_price ? (
                          <span className="cms-code-chip" style={{ color: 'var(--cms-danger)' }}>
                            {formatRp(product.min_promo_price)}
                          </span>
                        ) : (
                          <span className="cms-muted-text">-</span>
                        )}
                      </td>
                      <td className="cms-tabular">
                        {product.is_tebus_murah || tebus ? (
                          <span className="cms-code-chip">
                            {tebus ? formatRp(tebus.special_price) : 'Aktif'} · min{' '}
                            {formatRp(
                              tebus?.required_min_spend ?? product.tebus_murah_min_spend ?? 50000,
                            )}
                          </span>
                        ) : (
                          <span className="cms-muted-text">-</span>
                        )}
                      </td>
                      <td>
                        <div className="cms-row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                          <button
                            type="button"
                            className="cms-btn-outline cms-btn-sm"
                            onClick={() => openEdit(product)}
                          >
                            <Edit3 size={13} strokeWidth={1.75} aria-hidden="true" />
                            Edit
                          </button>
                          {confirmDeleteId === product.id ? (
                            <>
                              <button
                                type="button"
                                className="cms-btn-primary cms-btn-sm"
                                style={{ background: 'var(--cms-danger)' }}
                                onClick={() => void handleDelete(product)}
                                disabled={deletingId === product.id}
                              >
                                {deletingId === product.id ? 'Menghapus...' : 'Ya, Hapus'}
                              </button>
                              <button
                                type="button"
                                className="cms-btn-outline cms-btn-sm"
                                onClick={() => setConfirmDeleteId(null)}
                              >
                                Batal
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              className="cms-btn-outline cms-btn-sm"
                              style={{
                                color: 'var(--cms-danger)',
                                borderColor: 'rgba(215, 25, 45, 0.25)',
                              }}
                              onClick={() => setConfirmDeleteId(product.id)}
                              disabled={deletingId === product.id}
                            >
                              <Trash2 size={13} strokeWidth={1.75} aria-hidden="true" />
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen ? (
        <div
          className="cms-overlay cms-overlay-center"
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? 'Edit produk master' : 'Tambah produk baru'}
        >
          <button
            type="button"
            className="cms-overlay-scrim"
            aria-label="Tutup modal produk"
            onClick={() => !saving && setModalOpen(false)}
          />
          <form className="cms-modal" onSubmit={(e) => void handleSubmit(e)}>
            <div className="cms-row-between">
              <div>
                <h2 className="cms-h2">{draft.id ? 'Edit Produk Master' : 'Tambah Produk Baru'}</h2>
                <p className="cms-desc">
                  Produk baru otomatis ditambahkan ke seluruh cabang aktif dengan stok awal 20.
                </p>
              </div>
              <button
                type="button"
                className="cms-icon-btn"
                onClick={() => !saving && setModalOpen(false)}
                aria-label="Tutup"
              >
                <X size={16} strokeWidth={1.75} />
              </button>
            </div>

            {formError ? <p className="cms-error-text">{formError}</p> : null}

            <div className="cms-grid-2">
              <label className="cms-form-group">
                <span className="cms-label">SKU Produk</span>
                <input
                  className="cms-input cms-mono"
                  value={draft.sku}
                  onChange={(e) => setDraft((p) => ({ ...p, sku: e.target.value.toUpperCase() }))}
                  placeholder="FG-SMB-099"
                  required
                />
              </label>
              <label className="cms-form-group">
                <span className="cms-label">Satuan / Kemasan</span>
                <input
                  className="cms-input"
                  value={draft.unit}
                  onChange={(e) => setDraft((p) => ({ ...p, unit: e.target.value }))}
                  placeholder="Contoh: 1 kg, 5 kg, 2 L, 250 ml"
                  required
                />
                <span className="cms-muted-text">
                  Tampil di bawah nama produk pada kartu belanja pelanggan.
                </span>
              </label>
            </div>

            <label className="cms-form-group">
              <span className="cms-label">Nama Produk</span>
              <input
                className="cms-input"
                value={draft.name}
                onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                placeholder="Beras Pandan Wangi 5 kg"
                required
              />
            </label>

            <label className="cms-form-group">
              <span className="cms-label">Barcode Produk (opsional, untuk Scanner)</span>
              <input
                className="cms-input cms-mono"
                value={draft.barcode}
                onChange={(e) => setDraft((p) => ({ ...p, barcode: e.target.value }))}
                placeholder="Contoh: 8991234567890"
              />
            </label>

            <div className="cms-grid-2">
              <label className="cms-form-group">
                <span className="cms-label">Kategori</span>
                <select
                  className="cms-select"
                  value={draft.category}
                  onChange={(e) => setDraft((p) => ({ ...p, category: e.target.value }))}
                >
                  {categories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </label>
              <label className="cms-form-group">
                <span className="cms-label">Harga Dasar (Rp)</span>
                <input
                  className="cms-input cms-tabular"
                  type="number"
                  min={100}
                  step={100}
                  value={draft.base_price}
                  onChange={(e) => setDraft((p) => ({ ...p, base_price: e.target.value }))}
                  placeholder="25000"
                  required
                />
              </label>
            </div>

            {draft.id ? (
              <label
                className="cms-checkbox-row"
                style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}
              >
                <input
                  type="checkbox"
                  checked={draft.apply_price_to_all_branches}
                  onChange={(e) =>
                    setDraft((p) => ({ ...p, apply_price_to_all_branches: e.target.checked }))
                  }
                />
                <span className="cms-muted-text">
                  Terapkan perubahan harga dasar/promo ini ke semua cabang aktif
                </span>
              </label>
            ) : null}

            <div className="cms-grid-2">
              <label className="cms-form-group">
                <span className="cms-label">Harga Promo (Rp, opsional)</span>
                <input
                  className="cms-input cms-tabular"
                  type="number"
                  min={100}
                  step={100}
                  value={draft.promo_price}
                  onChange={(e) => setDraft((p) => ({ ...p, promo_price: e.target.value }))}
                  placeholder="Kosongkan jika normal"
                />
              </label>
              <div className="cms-form-group">
                <span className="cms-label">Foto Produk (URL atau Upload)</span>
                <div className="cms-row" style={{ gap: 6 }}>
                  <input
                    className="cms-input"
                    value={draft.image_url}
                    onChange={(e) => setDraft((p) => ({ ...p, image_url: e.target.value }))}
                    placeholder="https://... atau upload"
                  />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(e) => void handleImageFile(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    className="cms-btn-outline cms-btn-sm"
                    onClick={() => fileInputRef.current?.click()}
                    title="Upload foto produk"
                  >
                    <ImagePlus size={14} strokeWidth={1.75} />
                  </button>
                </div>
              </div>
            </div>

            <label className="cms-form-group">
              <span className="cms-label">Deskripsi Produk</span>
              <textarea
                className="cms-input"
                rows={2}
                style={{ height: 'auto', padding: '8px 10px' }}
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Keterangan singkat produk untuk halaman detail pelanggan"
              />
            </label>

            <div
              style={{
                padding: 12,
                borderRadius: 10,
                background: 'var(--cms-surface-subtle)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <label
                className="cms-row"
                style={{ gap: 8, fontSize: 13, fontWeight: 600, cursor: 'pointer' }}
              >
                <input
                  type="checkbox"
                  checked={draft.is_tebus_murah}
                  onChange={(e) => setDraft((p) => ({ ...p, is_tebus_murah: e.target.checked }))}
                />
                Masukkan ke Rak Tebus Murah
              </label>

              {draft.is_tebus_murah ? (
                <div className="cms-grid-2">
                  <label className="cms-form-group">
                    <span className="cms-label">Harga Tebus Murah (Rp)</span>
                    <input
                      className="cms-input cms-tabular"
                      type="number"
                      min={100}
                      step={100}
                      value={draft.tebus_special_price}
                      onChange={(e) =>
                        setDraft((p) => ({ ...p, tebus_special_price: e.target.value }))
                      }
                      placeholder="14900"
                    />
                  </label>
                  <label className="cms-form-group">
                    <span className="cms-label">Min. Belanja Syarat (Rp)</span>
                    <input
                      className="cms-input cms-tabular"
                      type="number"
                      min={0}
                      step={5000}
                      value={draft.tebus_min_spend}
                      onChange={(e) => setDraft((p) => ({ ...p, tebus_min_spend: e.target.value }))}
                      placeholder="50000"
                    />
                  </label>
                </div>
              ) : null}
            </div>

            <div className="cms-row" style={{ justifyContent: 'flex-end', marginTop: 4 }}>
              <button
                type="button"
                className="cms-btn-outline"
                onClick={() => setModalOpen(false)}
                disabled={saving}
              >
                Batal
              </button>
              <button type="submit" className="cms-btn-primary" disabled={saving}>
                {saving ? 'Menyimpan...' : draft.id ? 'Simpan Perubahan' : 'Simpan Produk'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </div>
  );
}
