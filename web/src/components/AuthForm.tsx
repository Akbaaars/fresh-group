import { useState, type FormEvent } from 'react';
import { OTPInput, REGEXP_ONLY_DIGITS } from 'input-otp';
import { Eye, EyeOff, MessageCircle } from 'lucide-react';
import { z } from 'zod';
import { apiErrorMessage, loginWithPassword, registerMember } from '../lib/api';
import { memberFromProfile, type Session } from '../lib/session';
import '../styles/account-auth-wave3.css';

const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'Masukkan 6 digit kode verifikasi.');

const phoneInputSchema = z
  .string()
  .trim()
  .min(1, 'Nomor WhatsApp wajib diisi.')
  .refine(
    (value) => {
      const digits = value.replace(/\D/g, '');
      const local = digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
      return /^08\d{8,11}$/.test(local);
    },
    { message: 'Masukkan nomor WhatsApp Indonesia yang valid.' },
  );

const loginFormSchema = z.object({
  phoneNumber: phoneInputSchema,
  password: z
    .string()
    .min(1, 'Kata sandi wajib diisi.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
});

const registerFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Nama lengkap minimal 2 karakter.')
    .max(80, 'Nama lengkap maksimal 80 karakter.'),
  phoneNumber: phoneInputSchema,
  password: z
    .string()
    .min(6, 'Kata sandi minimal 6 karakter.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
});

export type AuthMode = 'login' | 'register';

interface AuthFormProps {
  mode?: AuthMode;
  onModeChange?: (mode: AuthMode) => void;
  activeBranchName?: string;
  activeBranchWhatsapp?: string;
  onSuccess: (session: Session) => void;
  showHeading?: boolean;
}

export default function AuthForm({
  mode: controlledMode,
  onModeChange,
  activeBranchName = 'Fresh Swalayan',
  activeBranchWhatsapp = '0852-8368-5588',
  onSuccess,
  showHeading = false,
}: AuthFormProps) {
  const [internalMode, setInternalMode] = useState<AuthMode>('login');
  const mode = controlledMode ?? internalMode;

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpStatus, setOtpStatus] = useState<{ kind: 'idle' | 'ok' | 'error'; message: string }>({
    kind: 'idle',
    message: '',
  });

  const [fullName, setFullName] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const switchMode = (next: AuthMode) => {
    if (busy) return;
    if (onModeChange) {
      onModeChange(next);
    } else {
      setInternalMode(next);
    }
    setShowForgotHelp(false);
    setOtpCode('');
    setOtpStatus({ kind: 'idle', message: '' });
    setError(null);
    setFieldErrors({});
  };

  const handleVerifyOtpPreview = () => {
    const parsed = otpCodeSchema.safeParse(otpCode);
    if (!parsed.success) {
      setOtpStatus({
        kind: 'error',
        message: parsed.error.issues[0]?.message ?? 'Masukkan 6 digit kode verifikasi.',
      });
      return;
    }
    setOtpStatus({
      kind: 'ok',
      message: `Format kode ${parsed.data} valid. Verifikasi OTP WhatsApp otomatis sedang disiapkan; sementara hubungi ${activeBranchWhatsapp} untuk atur ulang kata sandi.`,
    });
  };

  const handleLogin = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = loginFormSchema.safeParse({
      phoneNumber: loginPhone,
      password: loginPassword,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setFieldErrors({});
    setBusy(true);
    try {
      const result = await loginWithPassword(parsed.data.phoneNumber, parsed.data.password);
      onSuccess({
        token: result.access_token,
        expiresAt: Date.now() + result.expires_in * 1000,
        member: memberFromProfile(result.member),
      });
    } catch (cause) {
      setError(apiErrorMessage(cause));
      setBusy(false);
    }
  };

  const handleRegister = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    const parsed = registerFormSchema.safeParse({
      fullName,
      phoneNumber: registerPhone,
      password: registerPassword,
    });
    if (!parsed.success) {
      const next: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !next[key]) next[key] = issue.message;
      }
      setFieldErrors(next);
      return;
    }

    setFieldErrors({});
    setBusy(true);
    try {
      const result = await registerMember(
        parsed.data.fullName,
        parsed.data.phoneNumber,
        parsed.data.password,
      );
      onSuccess({
        token: result.access_token,
        expiresAt: Date.now() + result.expires_in * 1000,
        member: memberFromProfile(result.member),
      });
    } catch (cause) {
      setError(apiErrorMessage(cause));
      setBusy(false);
    }
  };

  return (
    <div className="login-form-wrap">
      {showHeading ? (
        <div className="login-head">
          <h2 id="login-title">
            {mode === 'login' ? 'Masuk ke Akun Anda' : 'Daftar Member Fresh'}
          </h2>
          <p>
            {mode === 'login'
              ? 'Akses poin, voucher, dan riwayat belanja gerai Fresh'
              : 'Kode member langsung aktif setelah pendaftaran selesai'}
          </p>
        </div>
      ) : null}

      {mode === 'login' ? (
        <form className="login-form" onSubmit={(event) => void handleLogin(event)} noValidate>
          <div className="login-field-group">
            <label className="field-label" htmlFor="login-phone">
              Nomor WhatsApp
            </label>
            <input
              id="login-phone"
              className="field-input tabular"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Masukkan nomor WhatsApp"
              value={loginPhone}
              onChange={(event) => {
                setLoginPhone(event.target.value);
                if (fieldErrors.phoneNumber) {
                  setFieldErrors((prev) => ({ ...prev, phoneNumber: '' }));
                }
                if (error) setError(null);
              }}
              aria-invalid={Boolean(fieldErrors.phoneNumber)}
              disabled={busy}
              required
            />
            {fieldErrors.phoneNumber ? (
              <p className="feature-field-error" role="alert">
                {fieldErrors.phoneNumber}
              </p>
            ) : null}
          </div>

          <div className="login-field-group">
            <div className="login-label-row">
              <label className="field-label" htmlFor="login-password">
                Kata sandi
              </label>
              <button
                type="button"
                className="login-forgot-link"
                onClick={() => setShowForgotHelp((prev) => !prev)}
                aria-expanded={showForgotHelp}
              >
                Lupa kata sandi?
              </button>
            </div>
            <div className="password-field">
              <input
                id="login-password"
                className="field-input password-input"
                type={showLoginPassword ? 'text' : 'password'}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={loginPassword}
                onChange={(event) => {
                  setLoginPassword(event.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                disabled={busy}
                required
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setShowLoginPassword((prev) => !prev)}
                aria-label={showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                aria-pressed={showLoginPassword}
                disabled={busy}
              >
                {showLoginPassword ? (
                  <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <p className="feature-field-error" role="alert">
                {fieldErrors.password}
              </p>
            ) : null}
            {showForgotHelp ? (
              <div className="fotp-panel" role="region" aria-label="Verifikasi kode atur ulang">
                <div className="login-forgot-box" role="status">
                  <MessageCircle size={15} strokeWidth={1.75} aria-hidden="true" />
                  <p>
                    Hubungi layanan pelanggan {activeBranchName} via WhatsApp{' '}
                    <strong className="tabular">{activeBranchWhatsapp}</strong> untuk bantuan atur
                    ulang kata sandi akun Anda.
                  </p>
                </div>
                <div className="fotp-head">
                  <strong>Kode verifikasi 6 digit</strong>
                </div>
                <p className="fotp-desc">
                  Sudah menerima kode pemulihan dari layanan pelanggan? Masukkan 6 digit di bawah.
                </p>
                <OTPInput
                  maxLength={6}
                  pattern={REGEXP_ONLY_DIGITS}
                  value={otpCode}
                  onChange={(nextValue) => {
                    setOtpCode(nextValue);
                    if (otpStatus.kind !== 'idle') {
                      setOtpStatus({ kind: 'idle', message: '' });
                    }
                  }}
                  containerClassName="fotp-input-container"
                  aria-label="Kode verifikasi 6 digit"
                  render={({ slots }) => (
                    <div className="fotp-slots">
                      {slots.map((slot, idx) => (
                        <div
                          key={idx}
                          className={`fotp-slot${slot.isActive ? ' is-active' : ''}${slot.char ? ' is-filled' : ''}`}
                        >
                          {slot.char ?? ''}
                          {slot.hasFakeCaret ? (
                            <span className="fotp-caret" aria-hidden="true" />
                          ) : null}
                        </div>
                      ))}
                    </div>
                  )}
                />
                {otpStatus.kind !== 'idle' ? (
                  <p
                    className={`fotp-status${otpStatus.kind === 'error' ? ' fotp-status--error' : ''}`}
                    role={otpStatus.kind === 'error' ? 'alert' : 'status'}
                  >
                    {otpStatus.message}
                  </p>
                ) : null}
                <div className="fotp-actions">
                  <button
                    type="button"
                    className="fotp-verify-btn"
                    onClick={handleVerifyOtpPreview}
                    disabled={otpCode.length < 6}
                  >
                    Periksa kode
                  </button>
                  {otpCode ? (
                    <button
                      type="button"
                      className="fotp-reset-btn"
                      onClick={() => {
                        setOtpCode('');
                        setOtpStatus({ kind: 'idle', message: '' });
                      }}
                    >
                      Hapus
                    </button>
                  ) : null}
                </div>
              </div>
            ) : null}
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button className="btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Memproses masuk…' : 'Masuk'}
          </button>

          <p className="login-switch-row">
            Belum punya akun?{' '}
            <button
              className="login-switch-link"
              type="button"
              onClick={() => switchMode('register')}
              disabled={busy}
            >
              Daftar member
            </button>
          </p>
        </form>
      ) : (
        <form className="login-form" onSubmit={(event) => void handleRegister(event)} noValidate>
          <div className="login-field-group">
            <label className="field-label" htmlFor="register-name">
              Nama lengkap
            </label>
            <input
              id="register-name"
              className="field-input"
              type="text"
              autoComplete="name"
              placeholder="Masukkan nama lengkap"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                }
                if (error) setError(null);
              }}
              aria-invalid={Boolean(fieldErrors.fullName)}
              disabled={busy}
              required
            />
            {fieldErrors.fullName ? (
              <p className="feature-field-error" role="alert">
                {fieldErrors.fullName}
              </p>
            ) : null}
          </div>

          <div className="login-field-group">
            <label className="field-label" htmlFor="register-phone">
              Nomor WhatsApp
            </label>
            <input
              id="register-phone"
              className="field-input tabular"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="Masukkan nomor WhatsApp"
              value={registerPhone}
              onChange={(event) => {
                setRegisterPhone(event.target.value);
                if (fieldErrors.phoneNumber) {
                  setFieldErrors((prev) => ({ ...prev, phoneNumber: '' }));
                }
                if (error) setError(null);
              }}
              aria-invalid={Boolean(fieldErrors.phoneNumber)}
              disabled={busy}
              required
            />
            {fieldErrors.phoneNumber ? (
              <p className="feature-field-error" role="alert">
                {fieldErrors.phoneNumber}
              </p>
            ) : null}
          </div>

          <div className="login-field-group">
            <label className="field-label" htmlFor="register-password">
              Buat kata sandi
            </label>
            <div className="password-field">
              <input
                id="register-password"
                className="field-input password-input"
                type={showRegisterPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Minimal 6 karakter"
                value={registerPassword}
                onChange={(event) => {
                  setRegisterPassword(event.target.value);
                  if (fieldErrors.password) {
                    setFieldErrors((prev) => ({ ...prev, password: '' }));
                  }
                  if (error) setError(null);
                }}
                aria-invalid={Boolean(fieldErrors.password)}
                disabled={busy}
                required
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setShowRegisterPassword((prev) => !prev)}
                aria-label={
                  showRegisterPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'
                }
                aria-pressed={showRegisterPassword}
                disabled={busy}
              >
                {showRegisterPassword ? (
                  <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <p className="feature-field-error" role="alert">
                {fieldErrors.password}
              </p>
            ) : null}
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button className="btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Mendaftarkan akun…' : 'Daftar'}
          </button>

          <p className="login-switch-row">
            Sudah punya akun?{' '}
            <button
              className="login-switch-link"
              type="button"
              onClick={() => switchMode('login')}
              disabled={busy}
            >
              Masuk
            </button>
          </p>
        </form>
      )}
    </div>
  );
}
