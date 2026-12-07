import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Camera, CheckCircle2, Eye, EyeOff, KeyRound, X } from 'lucide-react';
import { apiErrorMessage } from '../../lib/api';
import { quick, spring, tap } from '../../lib/motion';
import { useMemberStore } from '../../state/MemberStore';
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
type ActiveEditPanel = 'profile' | 'password' | null;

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
  onChangePassword,
  onClose,
}: UserProfileScreenProps) {
  const store = useMemberStore();
  const initialName =
    profile.fullName && !/^beta\s+tester$/i.test(profile.fullName.trim())
      ? profile.fullName
      : store.user.fullName;
  const initialWhatsapp = profile.whatsapp.trim() || store.user.phone;

  const [fullName, setFullName] = useState(initialName);
  const [whatsapp, setWhatsapp] = useState(initialWhatsapp);
  const [email, setEmail] = useState(profile.email);
  const [birthDate, setBirthDate] = useState(profile.birthDate);
  const [editPanel, setEditPanel] = useState<ActiveEditPanel>(null);
  const [avatarNotice, setAvatarNotice] = useState<string | null>(null);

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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (editPanel) {
        setEditPanel(null);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [editPanel, onClose]);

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
      setEditPanel(null);
    } catch (cause) {
      setPasswordServerError(apiErrorMessage(cause));
    } finally {
      setPasswordBusy(false);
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

        <div className="floy-container">
          <section className="fprof-avatar-section" aria-label="Foto dan identitas member">
            <div className="fprof-avatar-ring">
              <span>{initials || 'BS'}</span>
              <button
                type="button"
                className="fprof-camera-btn"
                onClick={() =>
                  setAvatarNotice('Foto profil member menggunakan inisial terverifikasi akun Anda.')
                }
                aria-label="Ubah foto profil"
              >
                <Camera size={13} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
            <h2>{fullName}</h2>
            <div className="fprof-member-meta">
              <span>{store.user.tierLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="mono">{memberCode || store.user.memberCode}</span>
            </div>
          </section>

          {avatarNotice ? (
            <div className="feature-inline-success" role="status">
              <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>{avatarNotice}</span>
            </div>
          ) : null}

          {savedNotice ? (
            <div className="feature-inline-success" role="status">
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Perubahan profil Anda berhasil disimpan.</span>
            </div>
          ) : null}

          {passwordSavedNotice ? (
            <div className="feature-inline-success" role="status">
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Kata sandi akun berhasil diperbarui.</span>
            </div>
          ) : null}

          {/* Read-Only Clean Split Attribute Rows */}
          <section className="fprof-split-card" aria-label="Data pribadi member">
            <div className="fprof-split-row">
              <span className="fprof-split-label">Nama Lengkap</span>
              <div className="fprof-split-right">
                <span className="fprof-split-value">{fullName}</span>
                <button
                  type="button"
                  className="fprof-edit-link"
                  onClick={() => {
                    setSavedNotice(false);
                    setEditPanel('profile');
                  }}
                >
                  Ubah
                </button>
              </div>
            </div>

            <div className="fprof-split-row">
              <span className="fprof-split-label">Nomor WhatsApp</span>
              <div className="fprof-split-right">
                <span className="fprof-split-value tabular-num">{whatsapp}</span>
                <button
                  type="button"
                  className="fprof-edit-link"
                  onClick={() => {
                    setSavedNotice(false);
                    setEditPanel('profile');
                  }}
                >
                  Ubah
                </button>
              </div>
            </div>

            <div className="fprof-split-row">
              <span className="fprof-split-label">Email</span>
              <div className="fprof-split-right">
                <span className="fprof-split-value">{email || 'Belum diatur'}</span>
                <button
                  type="button"
                  className="fprof-edit-link"
                  onClick={() => {
                    setSavedNotice(false);
                    setEditPanel('profile');
                  }}
                >
                  Ubah
                </button>
              </div>
            </div>

            <div className="fprof-split-row">
              <span className="fprof-split-label">Tanggal Lahir</span>
              <div className="fprof-split-right">
                <span className="fprof-split-value tabular-num">
                  {formatBirthDateDisplay(birthDate)}
                </span>
                <button
                  type="button"
                  className="fprof-edit-link"
                  onClick={() => {
                    setSavedNotice(false);
                    setEditPanel('profile');
                  }}
                >
                  Ubah
                </button>
              </div>
            </div>

            <div className="fprof-split-row">
              <span className="fprof-split-label">Nomor Member</span>
              <div className="fprof-split-right">
                <span className="fprof-split-value mono">
                  {memberCode || store.user.memberCode}
                </span>
              </div>
            </div>

            {onChangePassword ? (
              <div className="fprof-split-row">
                <span className="fprof-split-label">Kata Sandi</span>
                <div className="fprof-split-right">
                  <span className="fprof-split-value">••••••••</span>
                  <button
                    type="button"
                    className="fprof-edit-link"
                    onClick={() => {
                      setPasswordSavedNotice(false);
                      setEditPanel('password');
                    }}
                  >
                    Ubah
                  </button>
                </div>
              </div>
            ) : null}
          </section>
        </div>
      </div>

      {/* Edit Profile Subsheet */}
      {editPanel === 'profile' ? (
        <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
          <button
            className="feature-subsheet-scrim"
            type="button"
            disabled={profileBusy}
            onClick={() => setEditPanel(null)}
            aria-label="Tutup ubah profil"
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
                <h3>Ubah Profil Saya</h3>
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
                  <span>Nama Lengkap</span>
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
                <label className="field-label" htmlFor="profile-whatsapp">
                  <span>Nomor WhatsApp</span>
                </label>
                <input
                  id="profile-whatsapp"
                  className="field-input tabular-num"
                  type="tel"
                  inputMode="tel"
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

              <div className="feature-field">
                <label className="field-label" htmlFor="profile-email">
                  <span>Email (opsional)</span>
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

              <div className="feature-field">
                <label className="field-label" htmlFor="profile-birth-date">
                  <span>Tanggal Lahir</span>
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
                {profileBusy ? 'Menyimpan…' : 'Simpan Perubahan'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      ) : null}

      {/* Edit Password Subsheet */}
      {editPanel === 'password' && onChangePassword ? (
        <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
          <button
            className="feature-subsheet-scrim"
            type="button"
            disabled={passwordBusy}
            onClick={() => setEditPanel(null)}
            aria-label="Tutup ubah kata sandi"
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
                <span className="feature-eyebrow">Keamanan Akun</span>
                <h3>
                  <KeyRound size={15} strokeWidth={1.75} aria-hidden="true" /> Ubah Kata Sandi
                </h3>
              </div>
              <button
                className="icon-btn"
                type="button"
                disabled={passwordBusy}
                onClick={() => setEditPanel(null)}
                aria-label="Tutup"
              >
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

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
                      setPasswordServerError(null);
                    }}
                    aria-invalid={Boolean(passwordErrors.currentPassword)}
                    disabled={passwordBusy}
                  />
                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowCurrent((prev) => !prev)}
                    aria-label="Tampilkan atau sembunyikan kata sandi saat ini"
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
                      setPasswordServerError(null);
                    }}
                    aria-invalid={Boolean(passwordErrors.newPassword)}
                    disabled={passwordBusy}
                  />
                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowNew((prev) => !prev)}
                    aria-label="Tampilkan atau sembunyikan kata sandi baru"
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
                      setPasswordServerError(null);
                    }}
                    aria-invalid={Boolean(passwordErrors.confirmPassword)}
                    disabled={passwordBusy}
                  />
                  <button
                    className="password-toggle"
                    type="button"
                    onClick={() => setShowConfirm((prev) => !prev)}
                    aria-label="Tampilkan atau sembunyikan konfirmasi kata sandi"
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

              <motion.button
                className="btn-primary btn-block"
                type="submit"
                disabled={passwordBusy}
                whileTap={passwordBusy ? undefined : tap}
                transition={quick}
              >
                {passwordBusy ? 'Menyimpan…' : 'Simpan Kata Sandi Baru'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      ) : null}
    </motion.div>
  );
}
