import { useMemo, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Crosshair, Info, MapPin } from 'lucide-react';
import type { Branch } from '../../data/seed';
import { OFFICIAL_CITIES } from '../../core/branch-logic';
import { apiErrorMessage } from '../../lib/api';
import { detectCurrentCoordinates, geoErrorMessage, nearestBranch } from '../../lib/geo';
import { quick, tap } from '../../lib/motion';
import { addressInputSchema, type AddressInput, type SavedAddress } from './schema';

export interface AddressFormScreenProps {
  mode: 'create' | 'edit';
  initialAddress?: SavedAddress | null;
  branches: readonly Branch[];
  defaultCity: string;
  defaultRecipient: string;
  defaultWhatsapp: string;
  isFirstAddress: boolean;
  onSave: (input: AddressInput, makePrimary: boolean, editId?: string) => Promise<void> | void;
  onClose: () => void;
}

const NOTE_SEPARATOR = ' · Catatan: ';

const AREA_DESCRIPTIONS: Record<string, string> = {
  Jambi: 'Kota Jambi, Provinsi Jambi (Jangkauan Fresh One Mayang & Selincah)',
  Palembang: 'Kota Palembang, Sumatera Selatan (Jangkauan Fresh Ulu Palembang)',
  Tangerang: 'Kota Tangerang, Banten (Jangkauan Fresh Jatiuwung Tangerang)',
};

function splitStreetAndNote(raw: string): { detail: string; note: string } {
  const idx = raw.indexOf(NOTE_SEPARATOR);
  if (idx === -1) return { detail: raw, note: '' };
  return {
    detail: raw.slice(0, idx).trim(),
    note: raw.slice(idx + NOTE_SEPARATOR.length).trim(),
  };
}

function combineStreetAndNote(detail: string, note: string): string {
  const trimmedDetail = detail.trim();
  const trimmedNote = note.trim();
  if (!trimmedNote) return trimmedDetail;
  return `${trimmedDetail}${NOTE_SEPARATOR}${trimmedNote}`;
}

export default function AddressFormScreen({
  mode,
  initialAddress,
  branches,
  defaultCity,
  defaultRecipient,
  defaultWhatsapp,
  isFirstAddress,
  onSave,
  onClose,
}: AddressFormScreenProps) {
  const initialSplit = splitStreetAndNote(initialAddress?.streetDetail ?? '');

  const [city, setCity] = useState(initialAddress?.city || defaultCity || 'Jambi');
  const [label, setLabel] = useState(initialAddress?.label ?? '');
  const [streetDetail, setStreetDetail] = useState(initialSplit.detail);
  const [note, setNote] = useState(initialSplit.note);
  const [recipientName, setRecipientName] = useState(
    initialAddress?.recipientName ?? defaultRecipient,
  );
  const [whatsapp, setWhatsapp] = useState(initialAddress?.whatsapp ?? defaultWhatsapp);
  const [makePrimary, setMakePrimary] = useState(
    mode === 'edit' ? Boolean(initialAddress?.isPrimary) : isFirstAddress,
  );

  const [pinPickerOpen, setPinPickerOpen] = useState(false);
  const [gpsStatus, setGpsStatus] = useState<string | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);

  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const fieldErrors = useMemo(() => {
    const errs: {
      label?: string;
      streetDetail?: string;
      recipientName?: string;
      whatsapp?: string;
      city?: string;
    } = {};

    const trimLabel = label.trim();
    if (trimLabel.length < 2) {
      errs.label = 'Label alamat wajib diisi (minimal 2 karakter).';
    } else if (trimLabel.length > 30) {
      errs.label = 'Label alamat maksimal 30 karakter.';
    }

    const trimDetail = streetDetail.trim();
    if (trimDetail.length < 8) {
      errs.streetDetail = 'Lengkapi nama jalan, nomor rumah, atau nomor unit (minimal 8 karakter).';
    } else if (trimDetail.length > 100) {
      errs.streetDetail = 'Detail alamat maksimal 100 karakter.';
    }

    const trimRecipient = recipientName.trim();
    if (trimRecipient.length < 2) {
      errs.recipientName = 'Nama penerima wajib diisi (minimal 2 karakter).';
    } else if (trimRecipient.length > 30) {
      errs.recipientName = 'Nama penerima maksimal 30 karakter.';
    }

    const trimWa = whatsapp.trim();
    if (!/^(\+62|62|0)[0-9\-\s]{8,16}$/.test(trimWa)) {
      errs.whatsapp = 'Masukkan nomor WhatsApp Indonesia yang valid.';
    }

    if (city.trim().length < 2) {
      errs.city = 'Pilih kota atau area pengantaran.';
    }

    return errs;
  }, [label, streetDetail, recipientName, whatsapp, city]);

  const isFormValid = Object.keys(fieldErrors).length === 0;

  const showErr = (field: keyof typeof fieldErrors) =>
    (submitted || touched[field]) && fieldErrors[field] ? fieldErrors[field] : null;

  const resolvedAreaText =
    AREA_DESCRIPTIONS[city.trim()] ?? `Area ${city.trim() || 'Jambi'}, Indonesia`;

  const handleDetectPin = () => {
    setGpsLoading(true);
    setGpsStatus(null);
    detectCurrentCoordinates()
      .then((coords) => {
        if (branches.length > 0) {
          const nearest = nearestBranch(branches, coords);
          setCity(nearest.branch.city);
          setGpsStatus(`Titik lokasi disesuaikan ke area ${nearest.branch.city}.`);
        } else {
          setGpsStatus('Titik lokasi terdeteksi.');
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && error.message === 'UNSUPPORTED') {
          setGpsStatus('Perangkat belum mendukung deteksi lokasi otomatis.');
          return;
        }
        const code =
          typeof error === 'object' && error !== null && 'code' in error
            ? Number((error as { code?: unknown }).code)
            : 2;
        setGpsStatus(geoErrorMessage(code));
      })
      .finally(() => {
        setGpsLoading(false);
      });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitted(true);
    setServerError(null);
    if (!isFormValid || busy) return;

    const combinedStreet = combineStreetAndNote(streetDetail, note);
    const parsed = addressInputSchema.safeParse({
      label: label.trim(),
      recipientName: recipientName.trim(),
      whatsapp: whatsapp.trim(),
      city: city.trim(),
      streetDetail: combinedStreet,
    });
    if (!parsed.success) {
      setServerError(parsed.error.issues[0]?.message ?? 'Periksa kembali data alamat Anda.');
      return;
    }

    setBusy(true);
    try {
      await onSave(parsed.data, makePrimary, initialAddress?.id);
    } catch (cause) {
      setServerError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  return (
    <motion.div
      className="af-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="address-form-title"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 18 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
    >
      <header className="cb-header">
        <div className="cb-header-inner">
          <button
            type="button"
            className="cb-close-btn"
            disabled={busy}
            onClick={onClose}
            aria-label="Kembali"
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 id="address-form-title" className="cb-header-title">
            {mode === 'edit' ? 'Ubah Alamat' : 'Alamat Baru'}
          </h1>
        </div>
      </header>

      <form className="af-form-shell" onSubmit={(event) => void handleSubmit(event)} noValidate>
        <div className="cb-body">
          <div className="cb-container">
            <div className="af-info-banner" role="note">
              <Info size={16} strokeWidth={1.75} aria-hidden="true" />
              <p>
                Khusus gedung, mal, apartemen, kos, dan area terbatas, pengantaran dilakukan hingga
                lobi atau pos penjagaan
              </p>
            </div>

            <section className="af-pin-card" aria-label="Titik lokasi alamat">
              <div className="af-pin-top">
                <div className="af-pin-preview" aria-hidden="true">
                  <svg viewBox="0 0 112 76" className="af-pin-svg">
                    <rect x="0" y="0" width="112" height="76" className="cb-map-land" />
                    <path d="M 0 58 Q 48 44, 112 52" className="cb-map-river" />
                    <path d="M 10 14 L 106 24" className="cb-map-road" />
                    <path d="M 32 76 L 58 2" className="cb-map-road" />
                    <circle cx="56" cy="36" r="13" className="cb-map-pin-ring" />
                    <circle cx="56" cy="36" r="7" className="cb-map-pin-circle is-selected" />
                    <circle cx="56" cy="36" r="2.5" className="cb-map-pin-core" />
                  </svg>
                </div>
                <div className="af-pin-copy">
                  <span className="af-pin-eyebrow">Alamat lengkap (berdasarkan titik lokasi)</span>
                  <strong>{city || 'Jambi'}</strong>
                  <p>{resolvedAreaText}</p>
                </div>
              </div>

              {pinPickerOpen ? (
                <div className="af-pin-picker">
                  <button
                    type="button"
                    className="af-pin-gps-btn"
                    disabled={gpsLoading}
                    onClick={handleDetectPin}
                  >
                    <Crosshair size={15} strokeWidth={1.75} aria-hidden="true" />
                    <span>{gpsLoading ? 'Mendeteksi lokasi…' : 'Gunakan titik lokasi GPS'}</span>
                  </button>
                  <div className="af-pin-cities" role="group" aria-label="Pilih area gerai Fresh">
                    {OFFICIAL_CITIES.map((officialCity) => (
                      <button
                        key={officialCity}
                        type="button"
                        className={`cb-city-chip${city === officialCity ? ' is-active' : ''}`}
                        onClick={() => {
                          setCity(officialCity);
                          setGpsStatus(null);
                        }}
                      >
                        {officialCity}
                      </button>
                    ))}
                  </div>
                  <div className="af-pin-custom">
                    <MapPin size={14} strokeWidth={1.75} aria-hidden="true" />
                    <input
                      type="text"
                      value={city}
                      maxLength={60}
                      onChange={(event) => setCity(event.target.value)}
                      placeholder="Atau ketik nama kota atau kecamatan"
                      aria-label="Kota atau kecamatan"
                    />
                  </div>
                  {gpsStatus ? (
                    <p className="af-pin-status" role="status">
                      {gpsStatus}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="af-pin-foot">
                <button
                  type="button"
                  className="af-pin-toggle-btn"
                  onClick={() => setPinPickerOpen((open) => !open)}
                >
                  {pinPickerOpen ? 'Tutup Pemilih Lokasi' : 'Ubah Titik Lokasi'}
                </button>
              </div>
            </section>

            {serverError ? (
              <p className="form-error" role="alert">
                {serverError}
              </p>
            ) : null}

            <div className="af-field">
              <div className="af-field-head">
                <label htmlFor="af-label">Label*</label>
                <span className="af-counter tabular-num">{label.length}/30</span>
              </div>
              <input
                id="af-label"
                type="text"
                maxLength={30}
                value={label}
                onChange={(event) => setLabel(event.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, label: true }))}
                placeholder="Contoh: Rumah, Kos, Kantor"
                className={`af-input${showErr('label') ? ' is-invalid' : ''}`}
                aria-invalid={Boolean(showErr('label'))}
                disabled={busy}
              />
              {showErr('label') ? (
                <p className="af-err" role="alert">
                  {showErr('label')}
                </p>
              ) : (
                <p className="af-help">Tulis Rumah, Kos, Kantor, atau lainnya</p>
              )}
            </div>

            <div className="af-field">
              <div className="af-field-head">
                <label htmlFor="af-detail">Detail alamat*</label>
                <span className="af-counter tabular-num">{streetDetail.length}/100</span>
              </div>
              <textarea
                id="af-detail"
                rows={3}
                maxLength={100}
                value={streetDetail}
                onChange={(event) => setStreetDetail(event.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, streetDetail: true }))}
                placeholder="Nama jalan, nomor rumah, blok, RT/RW, atau nomor unit"
                className={`af-textarea${showErr('streetDetail') ? ' is-invalid' : ''}`}
                aria-invalid={Boolean(showErr('streetDetail'))}
                disabled={busy}
              />
              {showErr('streetDetail') ? (
                <p className="af-err" role="alert">
                  {showErr('streetDetail')}
                </p>
              ) : (
                <p className="af-help">Wajib menyertakan nama jalan, nomor rumah, atau unit</p>
              )}
            </div>

            <div className="af-field">
              <div className="af-field-head">
                <label htmlFor="af-note">Catatan alamat (tidak wajib)</label>
                <span className="af-counter tabular-num">{note.length}/100</span>
              </div>
              <input
                id="af-note"
                type="text"
                maxLength={100}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Contoh: Rumah dekat pos ronda"
                className="af-input"
                disabled={busy}
              />
              <p className="af-help">Contoh: Rumah dekat pos ronda</p>
            </div>

            <div className="af-field">
              <div className="af-field-head">
                <label htmlFor="af-recipient">Nama penerima*</label>
                <span className="af-counter tabular-num">{recipientName.length}/30</span>
              </div>
              <input
                id="af-recipient"
                type="text"
                maxLength={30}
                value={recipientName}
                onChange={(event) => setRecipientName(event.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, recipientName: true }))}
                placeholder="Nama lengkap penerima pesanan"
                className={`af-input${showErr('recipientName') ? ' is-invalid' : ''}`}
                aria-invalid={Boolean(showErr('recipientName'))}
                disabled={busy}
              />
              {showErr('recipientName') ? (
                <p className="af-err" role="alert">
                  {showErr('recipientName')}
                </p>
              ) : null}
            </div>

            <div className="af-field">
              <div className="af-field-head">
                <label htmlFor="af-whatsapp">Nomor WhatsApp penerima*</label>
              </div>
              <input
                id="af-whatsapp"
                type="tel"
                inputMode="numeric"
                value={whatsapp}
                onChange={(event) => setWhatsapp(event.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, whatsapp: true }))}
                placeholder="081234567890"
                className={`af-input tabular-num${showErr('whatsapp') ? ' is-invalid' : ''}`}
                aria-invalid={Boolean(showErr('whatsapp'))}
                disabled={busy}
              />
              {showErr('whatsapp') ? (
                <p className="af-err" role="alert">
                  {showErr('whatsapp')}
                </p>
              ) : null}
            </div>

            <div className="af-switch-row">
              <span id="af-primary-label">Jadikan sebagai alamat utama</span>
              <button
                type="button"
                role="switch"
                aria-checked={makePrimary}
                aria-labelledby="af-primary-label"
                className={`af-switch${makePrimary ? ' is-on' : ''}`}
                disabled={busy}
                onClick={() => setMakePrimary((current) => !current)}
              >
                <span className="af-switch-thumb" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        <footer className="cb-footer">
          <div className="cb-footer-inner">
            <motion.button
              type="submit"
              className={`af-save-btn${isFormValid && !busy ? ' is-ready' : ''}`}
              disabled={!isFormValid || busy}
              whileTap={isFormValid && !busy ? tap : undefined}
              transition={quick}
            >
              {busy ? 'Menyimpan…' : 'Simpan'}
            </motion.button>
          </div>
        </footer>
      </form>
    </motion.div>
  );
}
