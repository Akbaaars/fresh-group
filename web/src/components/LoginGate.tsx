import { useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { LOGO_IMAGE } from '../data/seed';
import { spring } from '../lib/motion';
import { HOME_PATH, navigatePath } from '../lib/router';
import type { Session } from '../lib/session';
import AuthForm, { type AuthMode } from './AuthForm';

interface LoginGateProps {
  notice?: string | null;
  onSuccess: (session: Session) => void;
}

export default function LoginGate({ notice, onSuccess }: LoginGateProps) {
  const [mode, setMode] = useState<AuthMode>('login');
  const [backNotice, setBackNotice] = useState<string | null>(null);

  const handleBack = () => {
    if (mode === 'register') {
      setMode('login');
      setBackNotice(null);
      return;
    }
    if (window.history.length > 1) {
      navigatePath(HOME_PATH);
    }
    setBackNotice('Masuk atau daftar akun member untuk membuka Beranda dan berbelanja.');
  };

  return (
    <div className="login-gate">
      <div className="login-gate-shell">
        <header className="login-topbar">
          <button
            type="button"
            className="login-topbar-back"
            onClick={handleBack}
            aria-label={mode === 'register' ? 'Kembali ke Masuk' : 'Kembali ke Beranda'}
          >
            <ArrowLeft size={20} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </header>

        <motion.div
          className="gate-card"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={spring}
        >
          <div className="gate-brand">
            <img className="gate-logo" src={LOGO_IMAGE} alt="" width={36} height={36} />
            <span>Fresh Swalayan</span>
          </div>

          <h1 className="gate-title">
            {mode === 'login' ? 'Masuk ke Akun Anda' : 'Daftar Member Fresh'}
          </h1>
          <p className="gate-copy">
            {mode === 'login'
              ? 'Akses poin, voucher, dan riwayat belanja gerai Fresh'
              : 'Kode member langsung aktif setelah pendaftaran selesai'}
          </p>

          {notice || backNotice ? (
            <p className="gate-notice" role="status">
              {notice ?? backNotice}
            </p>
          ) : null}

          <AuthForm
            mode={mode}
            onModeChange={(next) => {
              setMode(next);
              setBackNotice(null);
            }}
            onSuccess={onSuccess}
          />
        </motion.div>
      </div>
    </div>
  );
}
