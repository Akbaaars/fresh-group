import { useState, type FormEvent } from 'react';
import { ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { z } from 'zod';
import { apiErrorMessage, loginWithPassword, registerMember } from '../lib/api';
import { memberFromProfile, type Session } from '../lib/session';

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

type AuthMode = 'login' | 'register';

interface AuthFormProps {
  onSuccess: (session: Session) => void;
  showHeading?: boolean;
}

export default function AuthForm({ onSuccess, showHeading = false }: AuthFormProps) {
  const [mode, setMode] = useState<AuthMode>('login');

  const [loginPhone, setLoginPhone] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  const [fullName, setFullName] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const switchMode = (next: AuthMode) => {
    if (busy) return;
    setMode(next);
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
          <h2 id="login-title">Selamat Datang di Fresh Swalayan</h2>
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

          <button className="btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Memproses masuk…' : 'Masuk'}
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>

          <div className="login-divider" aria-hidden="true">
            <span>atau</span>
          </div>

          <button
            className="login-quick-btn btn-block"
            type="button"
            onClick={() => switchMode('register')}
            disabled={busy}
          >
            Daftar
          </button>

          <p className="login-note">
            <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
            Kata sandi Anda disimpan terenkripsi untuk melindungi akun member.
          </p>
        </form>
      ) : (
        <form className="login-form" onSubmit={(event) => void handleRegister(event)} noValidate>
          <div className="login-field-group">
            <label className="field-label" htmlFor="register-name">
              Nama Lengkap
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

          <button className="btn-primary btn-block" type="submit" disabled={busy}>
            {busy ? 'Mendaftarkan akun…' : 'Daftar'}
            <ArrowRight size={15} strokeWidth={1.75} aria-hidden="true" />
          </button>

          <div className="login-divider" aria-hidden="true">
            <span>atau</span>
          </div>

          <button
            className="login-quick-btn btn-block"
            type="button"
            onClick={() => switchMode('login')}
            disabled={busy}
          >
            Masuk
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
