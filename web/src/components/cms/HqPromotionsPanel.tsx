import { useEffect, useState, type FormEvent } from 'react';
import { Edit3, Plus, Trash2, X } from 'lucide-react';
import {
  apiErrorMessage,
  deleteHqPromotion,
  upsertHqPromotion,
  type ApiHqBranchSummary,
  type ApiHqPromotion,
} from '../../lib/api';
import { formatDateShortId, formatRp } from './cmsUtils';

interface HqPromotionsPanelProps {
  token: string;
  promotions: ApiHqPromotion[];
  branches: ApiHqBranchSummary[];
  onRefresh: () => Promise<void>;
  onToast: (message: string) => void;
}

interface PromoDraft {
  id: string | null;
  code: string;
  title: string;
  description: string;
  branch_id: string;
  discount_type: 'fixed' | 'percentage' | 'free_shipping';
  discount_value: string;
  min_purchase: string;
  ends_at: string;
  is_active: boolean;
}

function defaultEndDate(): string {
  const next = new Date();
  next.setDate(next.getDate() + 30);
  return next.toISOString().slice(0, 10);
}

function emptyPromoDraft(): PromoDraft {
  return {
    id: null,
    code: '',
    title: '',
    description: '',
    branch_id: '',
    discount_type: 'fixed',
    discount_value: '10000',
    min_purchase: '50000',
    ends_at: defaultEndDate(),
    is_active: true,
  };
}

export default function HqPromotionsPanel({
  token,
  promotions,
  branches,
  onRefresh,
  onToast,
}: HqPromotionsPanelProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [draft, setDraft] = useState<PromoDraft>(emptyPromoDraft);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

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

  const openCreate = () => {
    setDraft(emptyPromoDraft());
    setFormError(null);
    setModalOpen(true);
  };

  const openEdit = (promo: ApiHqPromotion) => {
    setDraft({
      id: promo.id,
      code: promo.code,
      title: promo.title,
      description: promo.description,
      branch_id: promo.branch_id ?? '',
      discount_type:
        promo.discount_type === 'percentage' || promo.discount_type === 'free_shipping'
          ? promo.discount_type
          : 'fixed',
      discount_value: String(promo.discount_value),
      min_purchase: String(promo.min_purchase),
      ends_at: promo.ends_at.slice(0, 10),
      is_active: promo.is_active,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    const code = draft.code.trim().toUpperCase();
    const title = draft.title.trim();
    const description = draft.description.trim();
    const discountValue = Number(draft.discount_value || '0');
    const minPurchase = Number(draft.min_purchase || '0');
    if (code.length < 3 || title.length < 3 || description.length < 3) {
      setFormError('Kode, judul, dan deskripsi kampanye masing-masing minimal 3 karakter.');
      return;
    }

    setFormError(null);
    setSaving(true);
    try {
      await upsertHqPromotion(
        token,
        {
          code,
          title,
          description,
          branch_id: draft.branch_id || null,
          discount_type: draft.discount_type,
          discount_value: Math.max(0, discountValue),
          min_purchase: Math.max(0, minPurchase),
          starts_at: new Date().toISOString(),
          ends_at: new Date(`${draft.ends_at}T23:59:59+07:00`).toISOString(),
          is_active: draft.is_active,
        },
        draft.id ?? undefined,
      );
      onToast(draft.id ? `Kampanye ${title} diperbarui.` : `Kampanye ${title} ditambahkan.`);
      setModalOpen(false);
      await onRefresh();
    } catch (err) {
      setFormError(apiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (promo: ApiHqPromotion) => {
    setBusyId(promo.id);
    try {
      await upsertHqPromotion(
        token,
        {
          code: promo.code,
          title: promo.title,
          description: promo.description,
          branch_id: promo.branch_id,
          discount_type: promo.discount_type,
          discount_value: promo.discount_value,
          min_purchase: promo.min_purchase,
          starts_at: promo.starts_at,
          ends_at: promo.ends_at,
          is_active: !promo.is_active,
        },
        promo.id,
      );
      onToast(`Kampanye ${promo.title} ${promo.is_active ? 'dinonaktifkan' : 'diaktifkan'}.`);
      await onRefresh();
    } catch (err) {
      onToast(apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (promo: ApiHqPromotion) => {
    setConfirmDeleteId(null);
    setBusyId(promo.id);
    try {
      await deleteHqPromotion(token, promo.id);
      onToast(`Kampanye ${promo.title} dihapus.`);
      await onRefresh();
    } catch (err) {
      onToast(apiErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const branchName = (branchId: string | null) => {
    if (!branchId) return 'Semua Cabang';
    return branches.find((b) => b.branch_id === branchId)?.branch_name ?? 'Cabang Khusus';
  };

  return (
    <section className="cms-card">
      <div className="cms-row-between" style={{ flexWrap: 'wrap', gap: 12, marginBottom: 14 }}>
        <div>
          <h2 className="cms-h2">Kampanye Promo Aktif ({promotions.length})</h2>
          <p className="cms-desc">
            Kampanye aktif langsung tampil di halaman Promo pelanggan (member &amp; tamu).
          </p>
        </div>
        <button type="button" className="cms-btn-primary cms-btn-sm" onClick={openCreate}>
          <Plus size={14} strokeWidth={1.75} aria-hidden="true" />
          Buat Kampanye
        </button>
      </div>

      <div className="cms-table-wrap">
        <table className="cms-table">
          <thead>
            <tr>
              <th>Kode &amp; Judul</th>
              <th>Cakupan</th>
              <th>Benefit</th>
              <th>Berakhir</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {promotions.length === 0 ? (
              <tr>
                <td
                  colSpan={6}
                  className="cms-muted-text"
                  style={{ textAlign: 'center', padding: 20 }}
                >
                  Belum ada kampanye promo. Klik &ldquo;Buat Kampanye&rdquo; untuk menambahkan.
                </td>
              </tr>
            ) : (
              promotions.map((promo) => (
                <tr key={promo.id}>
                  <td>
                    <div className="cms-cell-title">{promo.title}</div>
                    <div className="cms-cell-sub">
                      <span className="cms-mono">{promo.code}</span> · {promo.description}
                    </div>
                  </td>
                  <td>{branchName(promo.branch_id)}</td>
                  <td className="cms-tabular">
                    {promo.discount_type === 'free_shipping'
                      ? 'Gratis Ongkir'
                      : promo.discount_type === 'percentage'
                        ? `Diskon ${promo.discount_value}%`
                        : `Potongan ${formatRp(promo.discount_value)}`}
                    <div className="cms-cell-sub">Min. {formatRp(promo.min_purchase)}</div>
                  </td>
                  <td className="cms-tabular">{formatDateShortId(promo.ends_at)}</td>
                  <td>
                    <button
                      type="button"
                      className={`cms-toggle${promo.is_active ? ' is-on' : ''}`}
                      disabled={busyId === promo.id}
                      onClick={() => void handleToggle(promo)}
                    >
                      {promo.is_active ? 'Aktif' : 'Nonaktif'}
                    </button>
                  </td>
                  <td>
                    <div className="cms-row" style={{ justifyContent: 'flex-end', gap: 6 }}>
                      <button
                        type="button"
                        className="cms-btn-outline cms-btn-sm"
                        onClick={() => openEdit(promo)}
                      >
                        <Edit3 size={13} strokeWidth={1.75} aria-hidden="true" />
                        Edit
                      </button>
                      {confirmDeleteId === promo.id ? (
                        <>
                          <button
                            type="button"
                            className="cms-btn-primary cms-btn-sm"
                            style={{ background: 'var(--cms-danger)' }}
                            disabled={busyId === promo.id}
                            onClick={() => void handleDelete(promo)}
                          >
                            Ya, Hapus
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
                          disabled={busyId === promo.id}
                          onClick={() => setConfirmDeleteId(promo.id)}
                        >
                          <Trash2 size={13} strokeWidth={1.75} aria-hidden="true" />
                          Hapus
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {modalOpen ? (
        <div
          className="cms-overlay cms-overlay-center"
          role="dialog"
          aria-modal="true"
          aria-label={draft.id ? 'Edit kampanye promo' : 'Buat kampanye promo'}
        >
          <button
            type="button"
            className="cms-overlay-scrim"
            aria-label="Tutup modal kampanye"
            onClick={() => !saving && setModalOpen(false)}
          />
          <form className="cms-modal" onSubmit={(e) => void handleSubmit(e)}>
            <div className="cms-row-between">
              <h2 className="cms-h2">{draft.id ? 'Edit Kampanye Promo' : 'Buat Kampanye Promo'}</h2>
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
                <span className="cms-label">Kode Kampanye</span>
                <input
                  className="cms-input cms-mono"
                  value={draft.code}
                  onChange={(e) => setDraft((p) => ({ ...p, code: e.target.value.toUpperCase() }))}
                  placeholder="JSMHEMAT15"
                  required
                />
              </label>
              <label className="cms-form-group">
                <span className="cms-label">Cabang</span>
                <select
                  className="cms-select"
                  value={draft.branch_id}
                  onChange={(e) => setDraft((p) => ({ ...p, branch_id: e.target.value }))}
                >
                  <option value="">Semua Cabang</option>
                  {branches.map((b) => (
                    <option key={b.branch_id} value={b.branch_id}>
                      {b.branch_name} ({b.branch_code})
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="cms-form-group">
              <span className="cms-label">Judul Kampanye</span>
              <input
                className="cms-input"
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
                placeholder="Promo Akhir Pekan Hemat 15%"
                required
              />
            </label>

            <label className="cms-form-group">
              <span className="cms-label">Deskripsi</span>
              <textarea
                className="cms-input"
                rows={2}
                style={{ height: 'auto', padding: '8px 10px' }}
                value={draft.description}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
                placeholder="Berlaku untuk semua kategori sembako dan buah segar."
                required
              />
            </label>

            <div className="cms-grid-2">
              <label className="cms-form-group">
                <span className="cms-label">Tipe Diskon</span>
                <select
                  className="cms-select"
                  value={draft.discount_type}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      discount_type: e.target.value as PromoDraft['discount_type'],
                    }))
                  }
                >
                  <option value="fixed">Potongan Rupiah (Rp)</option>
                  <option value="percentage">Persentase (%)</option>
                  <option value="free_shipping">Gratis Ongkir</option>
                </select>
              </label>
              <label className="cms-form-group">
                <span className="cms-label">
                  {draft.discount_type === 'percentage' ? 'Nilai Diskon (%)' : 'Nilai Diskon (Rp)'}
                </span>
                <input
                  className="cms-input cms-tabular"
                  type="number"
                  min={0}
                  value={draft.discount_value}
                  onChange={(e) => setDraft((p) => ({ ...p, discount_value: e.target.value }))}
                />
              </label>
            </div>

            <div className="cms-grid-2">
              <label className="cms-form-group">
                <span className="cms-label">Min. Belanja (Rp)</span>
                <input
                  className="cms-input cms-tabular"
                  type="number"
                  min={0}
                  step={5000}
                  value={draft.min_purchase}
                  onChange={(e) => setDraft((p) => ({ ...p, min_purchase: e.target.value }))}
                />
              </label>
              <label className="cms-form-group">
                <span className="cms-label">Berakhir Pada</span>
                <input
                  className="cms-input cms-tabular"
                  type="date"
                  value={draft.ends_at}
                  onChange={(e) => setDraft((p) => ({ ...p, ends_at: e.target.value }))}
                  required
                />
              </label>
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
                {saving ? 'Menyimpan...' : draft.id ? 'Simpan Perubahan' : 'Terbitkan Kampanye'}
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}
