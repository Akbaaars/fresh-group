import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, CheckCircle2, X } from 'lucide-react';
import { apiErrorMessage } from '../../lib/api';
import { quick, spring, tap } from '../../lib/motion';
import { useMemberStore } from '../../state/MemberStore';
import { userProfileSchema, type UserProfileData } from './schema';

interface UserProfileScreenProps {
  profile: UserProfileData;
  memberCode: string;
  tierLabel: 'Silver' | 'Gold';
  onSave: (next: UserProfileData) => Promise<void> | void;
  onClose: () => void;
}

type FieldErrors = Partial<Record<keyof UserProfileData, string>>;
type ActiveEditPanel = 'info' | 'contact' | null;
type GenderOption = '' | 'Laki-laki' | 'Perempuan';

function formatBirthDateDisplay(iso: string): string {
  if (!iso) return 'Belum diatur';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export default function UserProfileScreen({
  profile,
  memberCode,
  onSave,
  onClose,
}: UserProfileScreenProps) {
  const store = useMemberStore();
  const initialName =
    profile.fullName && !/^beta\s+tester$/i.test(profile.fullName.trim())
      ? profile.fullName
      : store.user.fullName;
  const rawWa = profile.whatsapp.trim() || store.user.phone.trim();
  const initialWhatsapp = rawWa && rawWa !== '-' ? rawWa : '';

  const [fullName, setFullName] = useState(initialName);
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [email, setEmail] = useState(profile.email);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [gender, setGender] = useState<GenderOption>(profile.gender ?? '');
  const [editPanel, setEditPanel] = useState<ActiveEditPanel>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [profileServerError, setProfileServerError] = useState<string | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (editPanel) {
        if (!profileBusy) setEditPanel(null);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editPanel, profileBusy, onClose]);

  const resolvedMemberCode = memberCode || store.user.memberCode;
  const hasVerifiedWhatsapp = Boolean(whatsapp.trim() && whatsapp.trim() !== '-');
  const displayWhatsapp = hasVerifiedWhatsapp ? whatsapp.trim() : 'Belum diatur';

  const handleCopyMemberCode = () => {
    if (!resolvedMemberCode || resolvedMemberCode === '-') return;
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(resolvedMemberCode);
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const initials = fullName
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setProfileServerError(null);
    const parsed = userProfileSchema.safeParse({
      fullName,
      whatsapp,
      email,
      birthDate,
      gender,
    });
    if (!parsed.success) {
      const nextErrors: FieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof UserProfileData | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setSavedNotice(false);
      return;
    }
    setErrors({});
    setProfileBusy(true);
    try {
      await onSave(parsed.data);
      setSavedNotice(true);
      setEditPanel(null);
    } catch (cause) {
      setSavedNotice(false);
      setProfileServerError(apiErrorMessage(cause));
    } finally {
      setProfileBusy(false);
    }
  };

  return (
    <motion.div
      className="floy-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-profile-title"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 14 }}
      transition={spring}
    >
      <div className="floy-page">
        <header className="floy-sticky-bar">
          <div className="floy-container floy-sticky-inner">
            <div className="floy-sticky-left">
              <button
                type="button"
                className="floy-back-btn"
                onClick={onClose}
                aria-label="Kembali"
              >
                <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <h1 id="user-profile-title" className="floy-bar-title">
                Profil Saya
              </h1>
            </div>
          </div>
        </header>

        <div className="fprof-hero" aria-hidden="true">
          <div className="floy-hero-texture stage-wave-texture" />
        </div>

        <div className="floy-container fprof-stack">
          <section className="fprof-avatar-section" aria-label="Identitas member">
            <div className="fprof-avatar-ring">
              <span>{initials || 'FS'}</span>
            </div>
            <h2>{fullName}</h2>
            <div className="fprof-member-meta">
              <span>{store.user.tierLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="mono">{resolvedMemberCode}</span>
            </div>
          </section>

          {savedNotice ? (
            <div className="feature-inline-success" role="status">
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Perubahan profil Anda berhasil disimpan</span>
            </div>
          ) : null}

          {/* Kartu 1: Info Profil dengan 1 tombol Ubah tunggal di kanan atas */}
          <section className="fprof-card" aria-labelledby="fprof-info-heading">
            <div className="fprof-card-head">
              <h3 id="fprof-info-heading">Info Profil</h3>
              <button
                type="button"
                className="fprof-edit-link"
                onClick={() => {
                  setSavedNotice(false);
                  setErrors({});
                  setProfileServerError(null);
                  setEditPanel('info');
                }}
              >
                Ubah
              </button>
            </div>

            <div className="fprof-row">
              <span className="fprof-split-label">Nama</span>
              <span className="fprof-split-value">{fullName}</span>
            </div>

            <div className="fprof-row">
              <span className="fprof-split-label">Nomor member</span>
              <div className="fprof-split-right">
                <span className="fprof-split-value mono">{resolvedMemberCode}</span>
                <button type="button" className="fprof-edit-link" onClick={handleCopyMemberCode}>
                  {copiedCode ? 'Tersalin' : 'Salin'}
                </button>
              </div>
            </div>

            <div className="fprof-row">
              <span className="fprof-split-label">Tanggal lahir</span>
              <span className={`fprof-split-value tabular-num${birthDate ? '' : ' fprof-muted'}`}>
                {formatBirthDateDisplay(birthDate)}
              </span>
            </div>

            <div className="fprof-row">
              <span className="fprof-split-label">Jenis kelamin</span>
              <span className={`fprof-split-value${gender ? '' : ' fprof-muted'}`}>
                {gender || 'Belum diatur'}
              </span>
            </div>
          </section>

          {/* Kartu 2: Nomor WhatsApp & Email */}
          <section className="fprof-card" aria-labelledby="fprof-contact-heading">
            <div className="fprof-card-head">
              <h3 id="fprof-contact-heading">Nomor WhatsApp &amp; Email</h3>
            </div>

            <div className="fprof-row">
              <div className="fprof-label-stack">
                <span className="fprof-split-label">Nomor WhatsApp</span>
                {hasVerifiedWhatsapp ? (
                  <span className="fprof-subnote">Tidak bisa diubah</span>
                ) : null}
              </div>
              <div className="fprof-split-right">
                <span
                  className={`fprof-split-value tabular-num${hasVerifiedWhatsapp ? '' : ' fprof-muted'}`}
                >
                  {displayWhatsapp}
                </span>
                {!hasVerifiedWhatsapp ? (
                  <button
                    type="button"
                    className="fprof-edit-link"
                    onClick={() => {
                      setSavedNotice(false);
                      setErrors({});
                      setProfileServerError(null);
                      setEditPanel('contact');
                    }}
                  >
                    Ubah
                  </button>
                ) : null}
              </div>
            </div>

            <div className="fprof-row">
              <span className="fprof-split-label">Email</span>
              <div className="fprof-split-right">
                <span className={`fprof-split-value${email ? '' : ' fprof-muted'}`}>
                  {email || 'Belum diatur'}
                </span>
                <button
                  type="button"
                  className="fprof-edit-link"
                  onClick={() => {
                    setSavedNotice(false);
                    setErrors({});
                    setProfileServerError(null);
                    setEditPanel('contact');
                  }}
                >
                  Ubah
                </button>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Subsheet Ubah Info Profil */}
      {editPanel === 'info' ? (
        <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
          <button
            className="feature-subsheet-scrim"
            type="button"
            disabled={profileBusy}
            onClick={() => setEditPanel(null)}
            aria-label="Tutup ubah info profil"
          />
          <motion.div
            className="feature-subsheet-panel"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={spring}
          >
            <div className="feature-subsheet-head">
              <div>
                <span className="feature-eyebrow">Data Member</span>
                <h3>Ubah Info Profil</h3>
              </div>
              <button
                className="icon-btn"
                type="button"
                disabled={profileBusy}
                onClick={() => setEditPanel(null)}
                aria-label="Tutup"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form
              className="feature-form"
              onSubmit={(event) => void handleSubmit(event)}
              noValidate
            >
              <div className="feature-field">
                <label className="field-label" htmlFor="profile-full-name">
                  <span>Nama lengkap</span>
                </label>
                <input
                  id="profile-full-name"
                  className="field-input"
                  type="text"
                  value={fullName}
                  onChange={(event) => {
                    setFullName(event.target.value);
                    setProfileServerError(null);
                  }}
                  aria-invalid={Boolean(errors.fullName)}
                  disabled={profileBusy}
                />
                {errors.fullName ? (
                  <p className="feature-field-error" role="alert">
                    {errors.fullName}
                  </p>
                ) : null}
              </div>

              <div className="feature-field">
                <label className="field-label" htmlFor="profile-birth-date">
                  <span>Tanggal lahir</span>
                </label>
                <input
                  id="profile-birth-date"
                  className="field-input tabular-num"
                  type="date"
                  value={birthDate}
                  onChange={(event) => {
                    setBirthDate(event.target.value);
                    setProfileServerError(null);
                  }}
                  aria-invalid={Boolean(errors.birthDate)}
                  disabled={profileBusy}
                />
                {errors.birthDate ? (
                  <p className="feature-field-error" role="alert">
                    {errors.birthDate}
                  </p>
                ) : null}
              </div>

              <div className="feature-field">
                <span className="field-label">Jenis kelamin</span>
                <div
                  className="fprof-gender-group"
                  role="radiogroup"
                  aria-label="Pilih jenis kelamin"
                >
                  {(['Laki-laki', 'Perempuan'] as const).map((option) => (
                    <button
                      key={option}
                      type="button"
                      role="radio"
                      aria-checked={gender === option}
                      className={`fprof-gender-btn${gender === option ? ' is-selected' : ''}`}
                      disabled={profileBusy}
                      onClick={() => setGender((curr) => (curr === option ? '' : option))}
                    >
                      {option}
                    </button>
                  ))}
                </div>
              </div>

              {profileServerError ? (
                <p className="form-error" role="alert">
                  {profileServerError}
                </p>
              ) : null}

              <motion.button
                className="btn-primary btn-block"
                type="submit"
                disabled={profileBusy}
                whileTap={profileBusy ? undefined : tap}
                transition={quick}
              >
                {profileBusy ? 'Menyimpan...' : 'Simpan Perubahan'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      ) : null}

      {/* Subsheet Ubah Email (dan Nomor WhatsApp hanya jika belum terisi) */}
      {editPanel === 'contact' ? (
        <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
          <button
            className="feature-subsheet-scrim"
            type="button"
            disabled={profileBusy}
            onClick={() => setEditPanel(null)}
            aria-label="Tutup ubah kontak"
          />
          <motion.div
            className="feature-subsheet-panel"
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 20, opacity: 0 }}
            transition={spring}
          >
            <div className="feature-subsheet-head">
              <div>
                <span className="feature-eyebrow">Kontak Member</span>
                <h3>{hasVerifiedWhatsapp ? 'Ubah Email' : 'Ubah Nomor WhatsApp & Email'}</h3>
              </div>
              <button
                className="icon-btn"
                type="button"
                disabled={profileBusy}
                onClick={() => setEditPanel(null)}
                aria-label="Tutup"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <form
              className="feature-form"
              onSubmit={(event) => void handleSubmit(event)}
              noValidate
            >
              {!hasVerifiedWhatsapp ? (
                <div className="feature-field">
                  <label className="field-label" htmlFor="profile-whatsapp">
                    <span>Nomor WhatsApp</span>
                  </label>
                  <input
                    id="profile-whatsapp"
                    className="field-input tabular-num"
                    type="tel"
                    inputMode="tel"
                    placeholder="081234567890"
                    value={whatsapp}
                    onChange={(event) => {
                      setWhatsapp(event.target.value);
                      setProfileServerError(null);
                    }}
                    aria-invalid={Boolean(errors.whatsapp)}
                    disabled={profileBusy}
                  />
                  {errors.whatsapp ? (
                    <p className="feature-field-error" role="alert">
                      {errors.whatsapp}
                    </p>
                  ) : null}
                </div>
              ) : null}

              <div className="feature-field">
                <label className="field-label" htmlFor="profile-email">
                  <span>Email</span>
                </label>
                <input
                  id="profile-email"
                  className="field-input"
                  type="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    setProfileServerError(null);
                  }}
                  placeholder="nama@email.com"
                  aria-invalid={Boolean(errors.email)}
                  disabled={profileBusy}
                />
                {errors.email ? (
                  <p className="feature-field-error" role="alert">
                    {errors.email}
                  </p>
                ) : null}
              </div>

              {profileServerError ? (
                <p className="form-error" role="alert">
                  {profileServerError}
                </p>
              ) : null}

              <motion.button
                className="btn-primary btn-block"
                type="submit"
                disabled={profileBusy}
                whileTap={profileBusy ? undefined : tap}
                transition={quick}
              >
                {profileBusy ? 'Menyimpan...' : 'Simpan Perubahan'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      ) : null}
    </motion.div>
  );
}
