import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Check, MapPin, Pencil, Plus, Trash2, X } from 'lucide-react';
import { apiErrorMessage } from '../../lib/api';
import { spring } from '../../lib/motion';
import { useDialogInteractions } from '../../lib/useDialogInteractions';
import { addressInputSchema, type AddressInput, type SavedAddress } from './schema';

interface AddressBookSheetProps {
  addresses: readonly SavedAddress[];
  defaultRecipient: string;
  defaultWhatsapp: string;
  onAdd: (input: AddressInput, makePrimary: boolean) => Promise<void> | void;
  onUpdate: (id: string, input: AddressInput) => Promise<void> | void;
  onRemove: (id: string) => Promise<void> | void;
  onSetPrimary: (id: string) => Promise<void> | void;
  onClose: () => void;
}

const FIXED_LABEL_PRESETS = ['Rumah', 'Kantor', 'Apartemen'] as const;
const LABEL_PRESETS = [...FIXED_LABEL_PRESETS, 'Lainnya'] as const;
type LabelPreset = (typeof LABEL_PRESETS)[number];

function isFixedPreset(value: string): value is (typeof FIXED_LABEL_PRESETS)[number] {
  return (FIXED_LABEL_PRESETS as readonly string[]).includes(value);
}

type FormErrors = Partial<Record<keyof AddressInput, string>>;

export default function AddressBookSheet({
  addresses,
  defaultRecipient,
  defaultWhatsapp,
  onAdd,
  onUpdate,
  onRemove,
  onSetPrimary,
  onClose,
}: AddressBookSheetProps) {
  const [mode, setMode] = useState<'list' | 'create' | 'edit'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [presetChoice, setPresetChoice] = useState<LabelPreset>('Rumah');
  const [customLabel, setCustomLabel] = useState('');
  const [recipientName, setRecipientName] = useState(defaultRecipient);
  const [whatsapp, setWhatsapp] = useState(defaultWhatsapp);
  const [city, setCity] = useState('Jambi');
  const [streetDetail, setStreetDetail] = useState('');
  const [makePrimary, setMakePrimary] = useState(true);
  const [errors, setErrors] = useState<FormErrors>({});
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  useDialogInteractions(true, () => {
    if (mode !== 'list' && !busy) {
      setServerError(null);
      setMode('list');
      return;
    }
    if (!busy) onClose();
  });

  const openCreate = () => {
    setMode('create');
    setEditingId(null);
    setPresetChoice('Rumah');
    setCustomLabel('');
    setRecipientName(defaultRecipient);
    setWhatsapp(defaultWhatsapp);
    setCity('Jambi');
    setStreetDetail('');
    setMakePrimary(addresses.length === 0);
    setErrors({});
    setServerError(null);
  };

  const openEdit = (item: SavedAddress) => {
    setMode('edit');
    setEditingId(item.id);
    if (isFixedPreset(item.label)) {
      setPresetChoice(item.label);
      setCustomLabel('');
    } else {
      setPresetChoice('Lainnya');
      setCustomLabel(item.label);
    }
    setRecipientName(item.recipientName);
    setWhatsapp(item.whatsapp);
    setCity(item.city);
    setStreetDetail(item.streetDetail);
    setMakePrimary(item.isPrimary);
    setErrors({});
    setServerError(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setServerError(null);
    const effectiveLabel = presetChoice === 'Lainnya' ? customLabel.trim() : presetChoice;
    const parsed = addressInputSchema.safeParse({
      label: effectiveLabel,
      recipientName,
      whatsapp,
      city,
      streetDetail,
    });
    if (!parsed.success) {
      const nextErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof AddressInput | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      return;
    }
    setErrors({});
    setBusy(true);
    try {
      if (mode === 'edit' && editingId) {
        await onUpdate(editingId, parsed.data);
      } else {
        await onAdd(parsed.data, makePrimary);
      }
      setMode('list');
    } catch (cause) {
      setServerError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (id: string) => {
    setServerError(null);
    setBusy(true);
    try {
      await onRemove(id);
    } catch (cause) {
      setServerError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const handleSetPrimary = async (id: string) => {
    setServerError(null);
    setBusy(true);
    try {
      await onSetPrimary(id);
    } catch (cause) {
      setServerError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="sheet-layer">
      <motion.button
        className="sheet-scrim"
        type="button"
        onClick={onClose}
        aria-label="Tutup buku alamat"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.div
        className="sheet-panel feature-sheet-panel feature-addr-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="address-book-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div className="feature-addr-head-left">
            <div>
              <h2 id="address-book-title">
                {mode === 'list'
                  ? 'Buku Alamat Anda'
                  : mode === 'create'
                    ? 'Tambah Alamat Baru'
                    : 'Ubah Alamat'}
              </h2>
              <p>
                {mode === 'list'
                  ? 'Pilih Alamat Utama untuk digunakan otomatis saat pengiriman pesanan'
                  : 'Lengkapi detail penerima dan patokan jalan agar kurir mudah menemukan lokasi Anda'}
              </p>
            </div>
          </div>
          <button
            className="icon-btn"
            type="button"
            disabled={busy}
            onClick={() => {
              if (mode !== 'list') {
                setServerError(null);
                setMode('list');
                return;
              }
              onClose();
            }}
            aria-label={mode === 'list' ? 'Tutup' : 'Kembali ke daftar alamat'}
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {mode === 'list' ? (
          <>
            <div className="sheet-body feature-sheet-body feature-addr-scroll">
              {serverError ? (
                <p className="form-error" role="alert">
                  {serverError}
                </p>
              ) : null}

              {addresses.length === 0 ? (
                <div className="feature-address-card" role="status">
                  <p className="feature-address-detail">
                    Belum ada alamat pengiriman tersimpan pada akun Anda.
                  </p>
                </div>
              ) : (
                <div className="feature-address-list">
                  {addresses.map((item) => (
                    <article
                      key={item.id}
                      className={`feature-address-card${item.isPrimary ? ' is-primary' : ''}`}
                    >
                      <div className="feature-address-top">
                        <div className="feature-address-title">
                          <MapPin size={15} strokeWidth={1.75} aria-hidden="true" />
                          <strong>{item.label}</strong>
                          {item.isPrimary ? (
                            <span className="feature-primary-badge">Alamat Utama</span>
                          ) : null}
                        </div>
                        <div className="feature-address-icons">
                          <button
                            className="feature-icon-action"
                            type="button"
                            onClick={() => openEdit(item)}
                            disabled={busy}
                            aria-label={`Ubah alamat ${item.label}`}
                          >
                            <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                          </button>
                          {addresses.length > 1 ? (
                            <button
                              className="feature-icon-action is-danger"
                              type="button"
                              onClick={() => void handleRemove(item.id)}
                              disabled={busy}
                              aria-label={`Hapus alamat ${item.label}`}
                            >
                              <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          ) : null}
                        </div>
                      </div>

                      <p className="feature-address-recipient">
                        <strong>{item.recipientName}</strong> ·{' '}
                        <span className="tabular">{item.whatsapp}</span>
                      </p>
                      <p className="feature-address-detail">
                        {item.streetDetail} · {item.city}
                      </p>

                      {!item.isPrimary ? (
                        <button
                          className="feature-set-primary-btn"
                          type="button"
                          onClick={() => void handleSetPrimary(item.id)}
                          disabled={busy}
                        >
                          <Check size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>Jadikan Alamat Utama</span>
                        </button>
                      ) : null}
                    </article>
                  ))}
                </div>
              )}
            </div>

            <div className="feature-sheet-sticky-foot">
              <button
                className="btn-primary btn-block"
                type="button"
                onClick={openCreate}
                disabled={busy}
              >
                <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>Tambah Alamat Baru</span>
              </button>
            </div>
          </>
        ) : (
          <form
            className="feature-addr-form-shell"
            onSubmit={(event) => void handleSubmit(event)}
            noValidate
          >
            <div className="sheet-body feature-sheet-body feature-addr-scroll">
              {serverError ? (
                <p className="form-error" role="alert">
                  {serverError}
                </p>
              ) : null}

              <div className="feature-field">
                <span className="field-label">Label alamat</span>
                <div
                  className="city-chips feature-label-chips"
                  role="group"
                  aria-label="Pilihan label alamat"
                >
                  {LABEL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      className={`chip${presetChoice === preset ? ' is-active' : ''}`}
                      onClick={() => {
                        setPresetChoice(preset);
                        if (errors.label) {
                          setErrors((prev) => ({ ...prev, label: undefined }));
                        }
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
                {presetChoice === 'Lainnya' ? (
                  <input
                    id="addr-label"
                    className="field-input"
                    type="text"
                    value={customLabel}
                    onChange={(event) => {
                      setCustomLabel(event.target.value);
                      if (errors.label) {
                        setErrors((prev) => ({ ...prev, label: undefined }));
                      }
                    }}
                    placeholder="Contoh: Rumah Orang Tua, Kos"
                    aria-label="Label alamat lainnya"
                  />
                ) : null}
                {errors.label ? (
                  <p className="feature-field-error" role="alert">
                    {errors.label}
                  </p>
                ) : null}
              </div>

              <div className="feature-field">
                <label className="field-label" htmlFor="addr-recipient">
                  Nama penerima
                </label>
                <input
                  id="addr-recipient"
                  className="field-input"
                  type="text"
                  value={recipientName}
                  onChange={(event) => setRecipientName(event.target.value)}
                  placeholder="Nama penerima paket"
                />
                {errors.recipientName ? (
                  <p className="feature-field-error" role="alert">
                    {errors.recipientName}
                  </p>
                ) : null}
              </div>

              <div className="feature-field">
                <label className="field-label" htmlFor="addr-whatsapp">
                  Nomor WhatsApp
                </label>
                <input
                  id="addr-whatsapp"
                  className="field-input tabular"
                  type="tel"
                  inputMode="tel"
                  value={whatsapp}
                  onChange={(event) => setWhatsapp(event.target.value)}
                  placeholder="081234567890"
                />
                {errors.whatsapp ? (
                  <p className="feature-field-error" role="alert">
                    {errors.whatsapp}
                  </p>
                ) : null}
              </div>

              <div className="feature-field">
                <label className="field-label" htmlFor="addr-city">
                  Kota atau wilayah
                </label>
                <input
                  id="addr-city"
                  className="field-input"
                  type="text"
                  value={city}
                  onChange={(event) => setCity(event.target.value)}
                  placeholder="Contoh: Jambi"
                />
                {errors.city ? (
                  <p className="feature-field-error" role="alert">
                    {errors.city}
                  </p>
                ) : null}
              </div>

              <div className="feature-field">
                <label className="field-label" htmlFor="addr-street">
                  Detail jalan &amp; patokan
                </label>
                <textarea
                  id="addr-street"
                  className="checkout-note"
                  rows={2}
                  value={streetDetail}
                  onChange={(event) => setStreetDetail(event.target.value)}
                  placeholder="Nama jalan, nomor rumah, RT/RW, dan patokan terdekat"
                />
                {errors.streetDetail ? (
                  <p className="feature-field-error" role="alert">
                    {errors.streetDetail}
                  </p>
                ) : null}
              </div>

              {mode === 'create' ? (
                <label className="feature-checkbox">
                  <input
                    type="checkbox"
                    checked={makePrimary}
                    onChange={(event) => setMakePrimary(event.target.checked)}
                  />
                  <span>Jadikan sebagai Alamat Utama saat checkout</span>
                </label>
              ) : null}
            </div>

            <div className="feature-sheet-sticky-foot">
              <button className="btn-primary btn-block" type="submit" disabled={busy}>
                {busy ? 'Menyimpan…' : mode === 'create' ? 'Simpan Alamat' : 'Perbarui Alamat'}
              </button>
            </div>
          </form>
        )}
      </motion.div>
    </div>
  );
}
