import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Eye,
  EyeOff,
  KeyRound,
  MapPin,
  X,
} from 'lucide-react';
import { apiErrorMessage } from '../../lib/api';
import { quick, spring, tap } from '../../lib/motion';
import { changePasswordFormSchema, type ChangePasswordFormData } from './schema';

export interface AccountSettingsScreenProps {
  addressCount: number;
  onOpenAddressList: () => void;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onLogout: () => void;
  onClose: () => void;
}

type PasswordFieldErrors = Partial<Record<keyof ChangePasswordFormData, string>>;

export default function AccountSettingsScreen({
  addressCount,
  onOpenAddressList,
  onChangePassword,
  onLogout,
  onClose,
}: AccountSettingsScreenProps) {
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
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
      if (passwordModalOpen) {
        if (!passwordBusy) setPasswordModalOpen(false);
        return;
      }
      onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [passwordModalOpen, passwordBusy, onClose]);

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault();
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
      setPasswordModalOpen(false);
    } catch (cause) {
      setPasswordServerError(apiErrorMessage(cause));
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <motion.div
      className="cb-screen"
      role="dialog"
      aria-modal="true"
      aria-labelledby="account-settings-title"
      initial={{ opacity: 0, x: 18 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 18 }}
      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
    >
      <header className="cb-header">
        <div className="cb-header-inner">
          <button
            type="button"
            className="cb-close-btn"
            onClick={onClose}
            aria-label="Kembali dari Pengaturan Akun"
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
          <h1 id="account-settings-title" className="cb-header-title">
            Pengaturan Akun
          </h1>
        </div>
      </header>

      <div className="cb-body aset-body">
        <div className="cb-container aset-container">
          {passwordSavedNotice ? (
            <div className="feature-inline-success" role="status">
              <CheckCircle2 size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Kata sandi akun berhasil diperbarui</span>
            </div>
          ) : null}

          <section className="aset-list" aria-label="Menu pengaturan akun">
            <button
              type="button"
              className="aset-row"
              onClick={() => {
                setPasswordSavedNotice(false);
                setPasswordServerError(null);
                setPasswordErrors({});
                setPasswordModalOpen(true);
              }}
            >
              <span className="aset-row-left">
                <span className="aset-row-ico" aria-hidden="true">
                  <KeyRound size={18} strokeWidth={1.75} />
                </span>
                <span className="aset-row-text">
                  <strong>Ubah Kata Sandi</strong>
                  <small>Perbarui kata sandi masuk akun Anda</small>
                </span>
              </span>
              <ChevronRight
                size={17}
                strokeWidth={1.75}
                className="aset-row-chev"
                aria-hidden="true"
              />
            </button>

            <button type="button" className="aset-row" onClick={onOpenAddressList}>
              <span className="aset-row-left">
                <span className="aset-row-ico" aria-hidden="true">
                  <MapPin size={18} strokeWidth={1.75} />
                </span>
                <span className="aset-row-text">
                  <strong>Daftar Alamat</strong>
                  <small className="tabular-num">
                    {addressCount > 0
                      ? `${addressCount} alamat tersimpan`
                      : 'Belum ada alamat tersimpan'}
                  </small>
                </span>
              </span>
              <ChevronRight
                size={17}
                strokeWidth={1.75}
                className="aset-row-chev"
                aria-hidden="true"
              />
            </button>
          </section>

          <div className="aset-logout-wrap">
            <button type="button" className="aset-logout-btn" onClick={onLogout}>
              Keluar
            </button>
          </div>
        </div>
      </div>

      {passwordModalOpen ? (
        <div className="feature-subsheet-layer" role="dialog" aria-modal="true">
          <button
            className="feature-subsheet-scrim"
            type="button"
            disabled={passwordBusy}
            onClick={() => setPasswordModalOpen(false)}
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
                <h3>Ubah Kata Sandi</h3>
              </div>
              <button
                className="icon-btn"
                type="button"
                disabled={passwordBusy}
                onClick={() => setPasswordModalOpen(false)}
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
                <label className="field-label" htmlFor="settings-current-password">
                  <span>Kata sandi saat ini</span>
                </label>
                <div className="password-field">
                  <input
                    id="settings-current-password"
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
                <label className="field-label" htmlFor="settings-new-password">
                  <span>Kata sandi baru</span>
                </label>
                <div className="password-field">
                  <input
                    id="settings-new-password"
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
                <label className="field-label" htmlFor="settings-confirm-password">
                  <span>Konfirmasi kata sandi baru</span>
                </label>
                <div className="password-field">
                  <input
                    id="settings-confirm-password"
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
                {passwordBusy ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
              </motion.button>
            </form>
          </motion.div>
        </div>
      ) : null}
    </motion.div>
  );
}
