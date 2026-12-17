import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { z } from 'zod';
import { ApiError, apiErrorMessage, loginWithPassword } from '../../lib/api';
import { LOGIN_PATH, navigatePath } from '../../lib/router';
import { memberFromProfile, type Session } from '../../lib/session';
import { BrandLogo } from '../BrandLogo';
import './cms.css';

const MEMBER_CODE_PATTERN = /^FG[A-Z0-9-]{4,18}$/;

function isValidCmsIdentifier(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 32) return false;
  const digits = trimmed.replace(/\D/g, '');
  const localPhone = digits.startsWith('62') ? `0${digits.slice(2)}` : digits;
  if (/^08\d{8,12}$/.test(localPhone)) return true;
  return MEMBER_CODE_PATTERN.test(trimmed.toUpperCase());
}

const cmsLoginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'ID staf atau nomor WhatsApp wajib diisi.')
    .refine(isValidCmsIdentifier, {
      message: 'Gunakan ID staf (contoh: FGH-2026-0001) atau nomor WhatsApp (08...).',
    }),
  password: z
    .string()
    .min(1, 'Kata sandi wajib diisi.')
    .max(128, 'Kata sandi maksimal 128 karakter.'),
});

interface CmsLoginScreenProps {
  notice?: string | null;
  onSuccess: (session: Session) => void;
}

export default function CmsLoginScreen({ notice, onSuccess }: CmsLoginScreenProps) {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{ identifier?: string; password?: string }>({});

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;

    setError(null);
    const parsed = cmsLoginSchema.safeParse({ identifier, password });
    if (!parsed.success) {
      const nextErrors: { identifier?: string; password?: string } = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (field === 'identifier' && !nextErrors.identifier) {
          nextErrors.identifier = issue.message;
        }
        if (field === 'password' && !nextErrors.password) {
          nextErrors.password = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setBusy(true);
    try {
      const result = await loginWithPassword(parsed.data.identifier, parsed.data.password);
      const member = memberFromProfile(result.member);
      if (
        member.role !== 'hq_admin' &&
        member.role !== 'branch_admin' &&
        member.role !== 'courier'
      ) {
        setError(
          'Akun pelanggan tidak memiliki akses ke portal operasional. Silakan masuk melalui halaman pelanggan.',
        );
        setBusy(false);
        return;
      }

      onSuccess({
        token: result.access_token,
        expiresAt: Date.now() + result.expires_in * 1000,
        member,
      });
    } catch (cause) {
      if (cause instanceof ApiError && cause.status === 401) {
        setError('ID staf, nomor WhatsApp, atau kata sandi salah');
      } else {
        setError(apiErrorMessage(cause));
      }
      setBusy(false);
    }
  };

  return (
    <div className="cms-shell cms-auth-page">
      <main className="cms-auth-container">
        <div className="cms-auth-card">
          <div className="cms-auth-brand">
            <BrandLogo variant="mark" size="md" className="cms-auth-logo-svg" />
            <div>
              <div className="cms-brand-title">Fresh Group CMS</div>
              <div className="cms-brand-sub">Portal HQ Pusat, Admin Cabang &amp; Kurir</div>
            </div>
          </div>

          <div className="cms-auth-head">
            <h1 className="cms-auth-title">Masuk ke CMS</h1>
            <p className="cms-auth-desc">
              Masuk dengan akun staf HQ, admin cabang, atau kurir. Halaman tujuan disesuaikan
              otomatis berdasarkan peran akun.
            </p>
          </div>

          {notice ? (
            <div className="cms-auth-notice" role="status">
              <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>{notice}</span>
            </div>
          ) : null}

          {error ? (
            <div className="cms-auth-error" role="alert">
              <AlertCircle size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>{error}</span>
            </div>
          ) : null}

          <form className="cms-auth-form" onSubmit={handleSubmit} noValidate>
            <div className="cms-auth-field">
              <label htmlFor="cms-identifier" className="cms-auth-label">
                ID Staf atau Nomor WhatsApp
              </label>
              <input
                id="cms-identifier"
                name="identifier"
                type="text"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="FGH-2026-0001 atau 0812..."
                value={identifier}
                onChange={(event) => {
                  setIdentifier(event.target.value);
                  if (fieldErrors.identifier) {
                    setFieldErrors((prev) => ({ ...prev, identifier: undefined }));
                  }
                  if (error) setError(null);
                }}
                disabled={busy}
                aria-invalid={Boolean(fieldErrors.identifier)}
                aria-describedby={fieldErrors.identifier ? 'cms-identifier-err' : undefined}
                className={`cms-auth-input cms-tabular${fieldErrors.identifier ? ' is-error' : ''}`}
              />
              {fieldErrors.identifier ? (
                <p id="cms-identifier-err" className="cms-error-text" role="alert">
                  {fieldErrors.identifier}
                </p>
              ) : null}
            </div>

            <div className="cms-auth-field">
              <label htmlFor="cms-password" className="cms-auth-label">
                Kata Sandi
              </label>
              <div className="cms-auth-pw-wrap">
                <input
                  id="cms-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    if (fieldErrors.password) {
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }
                    if (error) setError(null);
                  }}
                  disabled={busy}
                  aria-invalid={Boolean(fieldErrors.password)}
                  aria-describedby={fieldErrors.password ? 'cms-password-err' : undefined}
                  className={`cms-auth-input cms-auth-pw-input${fieldErrors.password ? ' is-error' : ''}`}
                />
                <button
                  type="button"
                  className="cms-auth-pw-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                  disabled={busy}
                >
                  {showPassword ? (
                    <EyeOff size={18} strokeWidth={1.75} aria-hidden="true" />
                  ) : (
                    <Eye size={18} strokeWidth={1.75} aria-hidden="true" />
                  )}
                </button>
              </div>
              {fieldErrors.password ? (
                <p id="cms-password-err" className="cms-error-text" role="alert">
                  {fieldErrors.password}
                </p>
              ) : null}
            </div>

            <button type="submit" className="cms-auth-submit" disabled={busy}>
              {busy ? (
                <>
                  <Loader2 size={16} strokeWidth={2} className="cms-spin" aria-hidden="true" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                'Masuk ke CMS'
              )}
            </button>
          </form>

          <div className="cms-auth-divider" />

          <div className="cms-auth-meta">
            <span>Akses internal untuk HQ Pusat, Admin Cabang, dan Kurir.</span>
          </div>
        </div>

        <div className="cms-auth-footer">
          <button
            type="button"
            className="cms-auth-back-link"
            onClick={() => navigatePath(LOGIN_PATH)}
          >
            <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
            <span>Kembali ke halaman masuk pelanggan</span>
          </button>
        </div>
      </main>
    </div>
  );
}
