import { useState, type FormEvent } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, ShieldCheck, X } from 'lucide-react';
import { apiErrorMessage, requestOtp, verifyOtp, type RequestOtpResult } from '../lib/api';
import { spring } from '../lib/motion';
import type { Session } from '../lib/session';

const DEMO_PHONE = '081274001122';

interface LoginSheetProps {
  onClose: () => void;
  onSuccess: (session: Session) => void;
}

export default function LoginSheet({ onClose, onSuccess }: LoginSheetProps) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState(DEMO_PHONE);
  const [code, setCode] = useState('');
  const [request, setRequest] = useState<RequestOtpResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const sendOtp = async () => {
    setBusy(true);
    setError(null);
    try {
      const result = await requestOtp(phone);
      setRequest(result);
      setCode('');
      setStep('code');
    } catch (cause) {
      setError(apiErrorMessage(cause));
    } finally {
      setBusy(false);
    }
  };

  const handlePhone = (event: FormEvent) => {
    event.preventDefault();
    void sendOtp();
  };

  const handleCode = async (event: FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const result = await verifyOtp(phone, code);
      onSuccess({
        token: result.access_token,
        expiresAt: Date.now() + result.expires_in * 1000,
        member: {
          id: result.member.id,
          name: result.member.full_name,
          memberCode: result.member.member_code,
          phoneMasked: result.member.phone_masked,
          points: result.member.points_balance,
        },
      });
    } catch (cause) {
      setError(apiErrorMessage(cause));
      setBusy(false);
    }
  };

  return (
    <div className="sheet-layer">
      <motion.button
        className="sheet-scrim"
        type="button"
        onClick={onClose}
        aria-label="Tutup"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.18 }}
      />
      <motion.div
        className="sheet-panel login-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="login-title">
              {step === 'phone' ? 'Masuk ke Fresh Group' : 'Masukkan kode OTP'}
            </h2>
            <p>
              {step === 'phone'
                ? 'Gunakan nomor WhatsApp yang terdaftar sebagai member.'
                : `Kode dikirim ke ${request?.masked_phone ?? phone}.`}
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body">
          {step === 'phone' ? (
            <form className="login-form" onSubmit={handlePhone}>
              <label className="field-label" htmlFor="login-phone">
                Nomor WhatsApp
              </label>
              <input
                id="login-phone"
                className="field-input"
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="08xxxxxxxxxx"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
              />
              <button
                className="text-link login-demo"
                type="button"
                onClick={() => {
                  setPhone(DEMO_PHONE);
                  setError(null);
                }}
              >
                Gunakan nomor demo Beta Tester (0812-7400-1122)
              </button>
              {error ? (
                <p className="form-error" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                className="btn-primary btn-block"
                type="submit"
                disabled={busy || phone.trim().length === 0}
              >
                {busy ? 'Meminta kode…' : 'Minta kode OTP'}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              <p className="login-note">
                <ShieldCheck size={13} aria-hidden="true" />
                Pengiriman WhatsApp belum aktif. Kode ditampilkan di layar sebagai mode simulasi.
              </p>
            </form>
          ) : (
            <form className="login-form" onSubmit={handleCode}>
              {request ? (
                <div className="otp-demo">
                  <span>Kode simulasi</span>
                  <strong className="mono">{request.simulated_code}</strong>
                  <small>{request.notice}</small>
                  <small>
                    Berlaku {Math.round(request.expires_in_seconds / 60)} menit, maksimal 5
                    percobaan.
                  </small>
                </div>
              ) : null}
              <label className="field-label" htmlFor="login-code">
                Kode 6 digit
              </label>
              <input
                id="login-code"
                className="field-input otp-input mono"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                placeholder="••••••"
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, '').slice(0, 6))}
                required
              />
              {error ? (
                <p className="form-error" role="alert">
                  {error}
                </p>
              ) : null}
              <button
                className="btn-primary btn-block"
                type="submit"
                disabled={busy || code.length !== 6}
              >
                {busy ? 'Memeriksa kode…' : 'Masuk'}
                <ArrowRight size={15} aria-hidden="true" />
              </button>
              <div className="login-actions">
                <button
                  className="text-link"
                  type="button"
                  onClick={() => {
                    setStep('phone');
                    setError(null);
                  }}
                >
                  <ArrowLeft size={13} aria-hidden="true" />
                  Ganti nomor
                </button>
                <button
                  className="text-link"
                  type="button"
                  onClick={() => void sendOtp()}
                  disabled={busy}
                >
                  Kirim ulang kode
                </button>
              </div>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
