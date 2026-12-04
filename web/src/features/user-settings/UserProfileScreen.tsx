import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle2, Mail, Phone, UserRound, X } from 'lucide-react';
import { spring } from '../../lib/motion';
import { userProfileSchema, type UserProfileData } from './schema';

interface UserProfileScreenProps {
  profile: UserProfileData;
  memberCode: string;
  tierLabel: 'Silver' | 'Gold';
  onSave: (next: UserProfileData) => void;
  onClose: () => void;
}

type FieldErrors = Partial<Record<keyof UserProfileData, string>>;

export default function UserProfileScreen({
  profile,
  memberCode,
  tierLabel,
  onSave,
  onClose,
}: UserProfileScreenProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp);
  const [email, setEmail] = useState(profile.email);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = userProfileSchema.safeParse({
      fullName,
      whatsapp,
      email,
      birthDate,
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
    onSave(parsed.data);
    setSavedNotice(true);
  };

  return (
    <div className="sheet-layer">
      <motion.button
        className="sheet-scrim"
        type="button"
        onClick={onClose}
        aria-label="Tutup profil pengguna"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.div
        className="sheet-panel feature-sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="user-profile-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="user-profile-title">Profil Pengguna</h2>
            <p>
              Atur data akun member Anda. Perubahan nama langsung tampil pada kartu member dan
              pesanan.
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body feature-sheet-body">
          <div className="feature-identity-banner">
            <div className="feature-identity-meta">
              <span className="feature-eyebrow">{tierLabel} Member</span>
              <strong className="mono">{memberCode}</strong>
            </div>
            <span className="feature-pill-badge">Akun Terverifikasi</span>
          </div>

          {savedNotice ? (
            <div className="feature-inline-success" role="status">
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Perubahan profil Anda berhasil disimpan.</span>
            </div>
          ) : null}

          <form className="feature-form" onSubmit={handleSubmit} noValidate>
            <div className="feature-field">
              <label className="field-label" htmlFor="profile-full-name">
                <UserRound size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Nama Lengkap</span>
              </label>
              <input
                id="profile-full-name"
                className="field-input"
                type="text"
                value={fullName}
                onChange={(event) => {
                  setFullName(event.target.value);
                  setSavedNotice(false);
                }}
                placeholder="Nama lengkap Anda"
                aria-invalid={Boolean(errors.fullName)}
              />
              {errors.fullName ? (
                <p className="feature-field-error" role="alert">
                  {errors.fullName}
                </p>
              ) : null}
            </div>

            <div className="feature-field">
              <label className="field-label" htmlFor="profile-whatsapp">
                <Phone size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Nomor WhatsApp</span>
              </label>
              <input
                id="profile-whatsapp"
                className="field-input tabular"
                type="tel"
                inputMode="tel"
                value={whatsapp}
                onChange={(event) => {
                  setWhatsapp(event.target.value);
                  setSavedNotice(false);
                }}
                placeholder="0812-xxxx-xxxx"
                aria-invalid={Boolean(errors.whatsapp)}
              />
              {errors.whatsapp ? (
                <p className="feature-field-error" role="alert">
                  {errors.whatsapp}
                </p>
              ) : null}
            </div>

            <div className="feature-field">
              <label className="field-label" htmlFor="profile-email">
                <Mail size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Email (opsional)</span>
              </label>
              <input
                id="profile-email"
                className="field-input"
                type="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setSavedNotice(false);
                }}
                placeholder="nama@email.com"
                aria-invalid={Boolean(errors.email)}
              />
              {errors.email ? (
                <p className="feature-field-error" role="alert">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className="feature-field">
              <label className="field-label" htmlFor="profile-birth-date">
                <Calendar size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Tanggal Lahir</span>
              </label>
              <input
                id="profile-birth-date"
                className="field-input tabular"
                type="date"
                value={birthDate}
                onChange={(event) => {
                  setBirthDate(event.target.value);
                  setSavedNotice(false);
                }}
                aria-invalid={Boolean(errors.birthDate)}
              />
              {errors.birthDate ? (
                <p className="feature-field-error" role="alert">
                  {errors.birthDate}
                </p>
              ) : null}
            </div>

            <div className="feature-form-actions">
              <button className="btn-primary btn-block" type="submit">
                Simpan Perubahan Profil
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
