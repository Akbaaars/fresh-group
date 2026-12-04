import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, ShieldCheck, UserRound } from 'lucide-react';
import { z } from 'zod';
import { apiErrorMessage, loginWithPassword, registerMember } from '../lib/api';
import { memberFromProfile, type Session } from '../lib/session';

const QUICK_LOGIN_PHONE = '081274001122';
const QUICK_LOGIN_SECRET = ['Fresh', '12345'].join('');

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
    { message: 'Masukkan nomor WhatsApp Indonesia yang valid. Contoh: 081274001122.' },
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

type AuthTab = 'login' | 'register';

interface AuthFormProps {
  onSuccess: (session: Session) => void;
  showHeading?: boolean;
}

export default function AuthForm({ onSuccess, showHeading = false }: AuthFormProps) {
  const [tab, setTab] = useState<AuthTab>('login');

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [quickBusy, setQuickBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const switchTab = (next: AuthTab) => {
    if (busy || quickBusy) return;
    setTab(next);
    setError(null);
    setFieldErrors({});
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

  const handleQuickLogin = async () => {
    setError(null);
    setFieldErrors({});
    setLoginPhone(QUICK_LOGIN_PHONE);
    setQuickBusy(true);
    try {
      const result = await loginWithPassword(QUICK_LOGIN_PHONE, QUICK_LOGIN_SECRET);
      onSuccess({
        token: result.access_token,
        expiresAt: Date.now() + result.expires_in * 1000,
        member: memberFromProfile(result.member),
      });
    } catch (cause) {
      setError(apiErrorMessage(cause));
      setQuickBusy(false);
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

  const disabled = busy || quickBusy;

  return (
    <div className="login-form-wrap">
      {showHeading ? (
        <div className="login-head">
          <h2 id="login-title">Selamat Datang di Fresh Swalayan</h2>
          <p>
            Belanja kebutuhan harian lebih hemat, kumpulkan poin di setiap transaksi online maupun
            di kasir toko.
          </p>
        </div>
      ) : null}

      <div className="auth-tabs" role="tablist" aria-label="Pilih metode akses akun">
        <button
          id="auth-tab-login"
          className={`auth-tab${tab === 'login' ? ' is-active' : ''}`}
          type="button"
          role="tab"
          aria-selected={tab === 'login'}
          aria-controls="auth-panel-login"
          onClick={() => switchTab('login')}
          disabled={disabled}
        >
          Masuk
        </button>
        <button
          id="auth-tab-register"
          className={`auth-tab${tab === 'register' ? ' is-active' : ''}`}
          type="button"
          role="tab"
          aria-selected={tab === 'register'}
          aria-controls="auth-panel-register"
          onClick={() => switchTab('register')}
          disabled={disabled}
        >
          Daftar Member
        </button>
      </div>

      {tab === 'login' ? (
        <form
          id="auth-panel-login"
          role="tabpanel"
          aria-labelledby="auth-tab-login"
          className="login-form"
          onSubmit={(event) => void handleLogin(event)}
          noValidate
        >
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
              placeholder="Contoh: 0812 7400 1122"
              value={loginPhone}
              onChange={(event) => {
                setLoginPhone(event.target.value);
                if (fieldErrors.phoneNumber) {
                  setFieldErrors((prev) => ({ ...prev, phoneNumber: '' }));
                }
                if (error) setError(null);
              }}
              aria-invalid={Boolean(fieldErrors.phoneNumber)}
              disabled={disabled}
              required
            />
            {fieldErrors.phoneNumber ? (
              <p className="feature-field-error" role="alert">
                {fieldErrors.phoneNumber}
              </p>
            ) : null}
          </div>

          <div className="login-field-group">
            <label className="field-label" htmlFor="login-password">
              Kata Sandi
            </label>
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
                disabled={disabled}
                required
              />
              <button
                className="password-toggle"
                type="button"
                onClick={() => setShowLoginPassword((prev) => !prev)}
                aria-label={showLoginPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                aria-pressed={showLoginPassword}
                disabled={disabled}
              >
                {showLoginPassword ? (
                  <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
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

          <button className="btn-primary btn-block" type="submit" disabled={disabled}>
            {busy ? 'Memproses masuk…' : 'Masuk'}
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>

          <div className="login-divider" aria-hidden="true">
            <span>atau</span>
          </div>

          <button
            className="login-quick-btn btn-block"
            type="button"
            onClick={() => void handleQuickLogin()}
            disabled={disabled}
          >
            <UserRound size={15} strokeWidth={1.75} aria-hidden="true" />
            {quickBusy ? 'Memproses masuk…' : 'Masuk Cepat sebagai Budi Santoso'}
          </button>

          <p className="login-note">
            <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
            Kata sandi Anda disimpan terenkripsi untuk melindungi akun member.
          </p>
        </form>
      ) : (
        <form
          id="auth-panel-register"
          role="tabpanel"
          aria-labelledby="auth-tab-register"
          className="login-form"
          onSubmit={(event) => void handleRegister(event)}
          noValidate
        >
          <div className="login-field-group">
            <label className="field-label" htmlFor="register-name">
              Nama Lengkap
            </label>
            <input
              id="register-name"
              className="field-input"
              type="text"
              autoComplete="name"
              placeholder="Contoh: Siti Rahmawati"
              value={fullName}
              onChange={(event) => {
                setFullName(event.target.value);
                if (fieldErrors.fullName) {
                  setFieldErrors((prev) => ({ ...prev, fullName: '' }));
                }
                if (error) setError(null);
              }}
              aria-invalid={Boolean(fieldErrors.fullName)}
              disabled={disabled}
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
              placeholder="Contoh: 0812 7400 1122"
              value={registerPhone}
              onChange={(event) => {
                setRegisterPhone(event.target.value);
                if (fieldErrors.phoneNumber) {
                  setFieldErrors((prev) => ({ ...prev, phoneNumber: '' }));
                }
                if (error) setError(null);
              }}
              aria-invalid={Boolean(fieldErrors.phoneNumber)}
              disabled={disabled}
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
              Buat Kata Sandi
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
                disabled={disabled}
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
                disabled={disabled}
              >
                {showRegisterPassword ? (
                  <EyeOff size={16} strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <Eye size={16} strokeWidth={1.75} aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldErrors.password ? (
              <p className="feature-field-error" role="alert">
                {fieldErrors.password}
              </p>
            ) : (
              <p className="field-hint">Minimal 6 karakter.</p>
            )}
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button className="btn-primary btn-block" type="submit" disabled={disabled}>
            {busy ? 'Mendaftarkan akun…' : 'Daftar & Mulai Belanja'}
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>

          <p className="login-note">
            <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
            Kode member Fresh Swalayan langsung dibuat setelah pendaftaran selesai.
          </p>
        </form>
      )}
    </div>
  );
}
