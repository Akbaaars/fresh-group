import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  Phone,
  UserRound,
  X,
} from 'lucide-react';
import { apiErrorMessage } from '../../lib/api';
import { spring } from '../../lib/motion';
import {
  changePasswordFormSchema,
  userProfileSchema,
  type ChangePasswordFormData,
  type UserProfileData,
} from './schema';

interface UserProfileScreenProps {
  profile: UserProfileData;
  memberCode: string;
  tierLabel: 'Silver' | 'Gold';
  onSave: (next: UserProfileData) => Promise<void> | void;
  onChangePassword?: (currentPassword: string, newPassword: string) => Promise<void>;
  onClose: () => void;
}

type FieldErrors = Partial<Record<keyof UserProfileData, string>>;
type PasswordFieldErrors = Partial<Record<keyof ChangePasswordFormData, string>>;

export default function UserProfileScreen({
  profile,
  memberCode,
  tierLabel,
  onSave,
  onChangePassword,
  onClose,
}: UserProfileScreenProps) {
  const [fullName, setFullName] = useState(profile.fullName);
  const [whatsapp, setWhatsapp] = useState(profile.whatsapp);
  const [email, setEmail] = useState(profile.email);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [profileServerError, setProfileServerError] = useState<string | null>(null);
  const [profileBusy, setProfileBusy] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [passwordErrors, setPasswordErrors] = useState<PasswordFieldErrors>({});
  const [passwordServerError, setPasswordServerError] = useState<string | null>(null);
  const [passwordSavedNotice, setPasswordSavedNotice] = useState(false);
  const [passwordBusy, setPasswordBusy] = useState(false);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setProfileServerError(null);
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
    setProfileBusy(true);
    try {
      await onSave(parsed.data);
      setSavedNotice(true);
    } catch (cause) {
      setSavedNotice(false);
      setProfileServerError(apiErrorMessage(cause));
    } finally {
      setProfileBusy(false);
    }
  };

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!onChangePassword) return;

    setPasswordServerError(null);
    setPasswordSavedNotice(false);

    const parsed = changePasswordFormSchema.safeParse({
      currentPassword,
      newPassword,
      confirmPassword,
    });
    if (!parsed.success) {
      const nextErrors: PasswordFieldErrors = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ChangePasswordFormData | undefined;
        if (key && !nextErrors[key]) nextErrors[key] = issue.message;
      }
      setPasswordErrors(nextErrors);
      return;
    }

    setPasswordErrors({});
    setPasswordBusy(true);
    try {
      await onChangePassword(parsed.data.currentPassword, parsed.data.newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
      setPasswordSavedNotice(true);
    } catch (cause) {
      setPasswordServerError(apiErrorMessage(cause));
    } finally {
      setPasswordBusy(false);
    }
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
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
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

          <form className="feature-form" onSubmit={(event) => void handleSubmit(event)} noValidate>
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
                  setProfileServerError(null);
                }}
                placeholder="Nama lengkap Anda"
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
                  setProfileServerError(null);
                }}
                placeholder="0812-xxxx-xxxx"
                aria-invalid={Boolean(errors.whatsapp)}
                disabled={profileBusy}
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

            {profileServerError ? (
              <p className="form-error" role="alert">
                {profileServerError}
              </p>
            ) : null}

            <div className="feature-form-actions">
              <button className="btn-primary btn-block" type="submit" disabled={profileBusy}>
                {profileBusy ? 'Menyimpan…' : 'Simpan Perubahan Profil'}
              </button>
            </div>
          </form>

          {onChangePassword ? (
            <section
              className="feature-password-section"
              aria-labelledby="profile-password-heading"
            >
              <div className="feature-subsection-head">
                <h3 id="profile-password-heading">
                  <KeyRound size={15} strokeWidth={1.75} aria-hidden="true" />
                  <span>Ubah Kata Sandi</span>
                </h3>
                <p>
                  Gunakan kata sandi baru minimal 6 karakter untuk menjaga keamanan akun member
                  Anda.
                </p>
              </div>

              {passwordSavedNotice ? (
                <div className="feature-inline-success" role="status">
                  <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
                  <span>Kata sandi berhasil diperbarui.</span>
                </div>
              ) : null}

              <form
                className="feature-form"
                onSubmit={(event) => void handlePasswordSubmit(event)}
                noValidate
              >
                <div className="feature-field">
                  <label className="field-label" htmlFor="profile-current-password">
                    <span>Kata Sandi Saat Ini</span>
                  </label>
                  <div className="password-field">
                    <input
                      id="profile-current-password"
                      className="field-input password-input"
                      type={showCurrent ? 'text' : 'password'}
                      autoComplete="current-password"
                      placeholder="Masukkan kata sandi saat ini"
                      value={currentPassword}
                      onChange={(event) => {
                        setCurrentPassword(event.target.value);
                        setPasswordSavedNotice(false);
                        setPasswordServerError(null);
                      }}
                      aria-invalid={Boolean(passwordErrors.currentPassword)}
                      disabled={passwordBusy}
                    />
                    <button
                      className="password-toggle"
                      type="button"
                      onClick={() => setShowCurrent((prev) => !prev)}
                      aria-label={
                        showCurrent
                          ? 'Sembunyikan kata sandi saat ini'
                          : 'Tampilkan kata sandi saat ini'
                      }
                      aria-pressed={showCurrent}
                      disabled={passwordBusy}
                    >
                      {showCurrent ? (
                        <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.currentPassword ? (
                    <p className="feature-field-error" role="alert">
                      {passwordErrors.currentPassword}
                    </p>
                  ) : null}
                </div>

                <div className="feature-field">
                  <label className="field-label" htmlFor="profile-new-password">
                    <span>Kata Sandi Baru</span>
                  </label>
                  <div className="password-field">
                    <input
                      id="profile-new-password"
                      className="field-input password-input"
                      type={showNew ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Minimal 6 karakter"
                      value={newPassword}
                      onChange={(event) => {
                        setNewPassword(event.target.value);
                        setPasswordSavedNotice(false);
                        setPasswordServerError(null);
                      }}
                      aria-invalid={Boolean(passwordErrors.newPassword)}
                      disabled={passwordBusy}
                    />
                    <button
                      className="password-toggle"
                      type="button"
                      onClick={() => setShowNew((prev) => !prev)}
                      aria-label={
                        showNew ? 'Sembunyikan kata sandi baru' : 'Tampilkan kata sandi baru'
                      }
                      aria-pressed={showNew}
                      disabled={passwordBusy}
                    >
                      {showNew ? (
                        <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.newPassword ? (
                    <p className="feature-field-error" role="alert">
                      {passwordErrors.newPassword}
                    </p>
                  ) : null}
                </div>

                <div className="feature-field">
                  <label className="field-label" htmlFor="profile-confirm-password">
                    <span>Konfirmasi Kata Sandi Baru</span>
                  </label>
                  <div className="password-field">
                    <input
                      id="profile-confirm-password"
                      className="field-input password-input"
                      type={showConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      placeholder="Ulangi kata sandi baru"
                      value={confirmPassword}
                      onChange={(event) => {
                        setConfirmPassword(event.target.value);
                        setPasswordSavedNotice(false);
                        setPasswordServerError(null);
                      }}
                      aria-invalid={Boolean(passwordErrors.confirmPassword)}
                      disabled={passwordBusy}
                    />
                    <button
                      className="password-toggle"
                      type="button"
                      onClick={() => setShowConfirm((prev) => !prev)}
                      aria-label={
                        showConfirm
                          ? 'Sembunyikan konfirmasi kata sandi'
                          : 'Tampilkan konfirmasi kata sandi'
                      }
                      aria-pressed={showConfirm}
                      disabled={passwordBusy}
                    >
                      {showConfirm ? (
                        <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                      ) : (
                        <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                      )}
                    </button>
                  </div>
                  {passwordErrors.confirmPassword ? (
                    <p className="feature-field-error" role="alert">
                      {passwordErrors.confirmPassword}
                    </p>
                  ) : null}
                </div>

                {passwordServerError ? (
                  <p className="form-error" role="alert">
                    {passwordServerError}
                  </p>
                ) : null}

                <div className="feature-form-actions">
                  <button className="btn-secondary btn-block" type="submit" disabled={passwordBusy}>
                    {passwordBusy ? 'Menyimpan kata sandi…' : 'Simpan Kata Sandi Baru'}
                  </button>
                </div>
              </form>
            </section>
          ) : null}
        </div>
      </motion.div>
    </div>
  );
}
