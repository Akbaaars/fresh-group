import { useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { spring } from '../lib/motion';
import type { Session } from '../lib/session';
import AuthForm, { type AuthMode } from './AuthForm';

interface LoginSheetProps {
  onClose: () => void;
  onSuccess: (session: Session) => void;
}

export default function LoginSheet({ onClose, onSuccess }: LoginSheetProps) {
  const [mode, setMode] = useState<AuthMode>('login');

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
              {mode === 'login' ? 'Masuk ke Akun Anda' : 'Daftar Member Fresh'}
            </h2>
            <p>
              {mode === 'login'
                ? 'Akses poin, voucher, dan riwayat belanja gerai Fresh'
                : 'Kode member langsung aktif setelah pendaftaran selesai'}
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">
          <AuthForm mode={mode} onModeChange={setMode} onSuccess={onSuccess} />
        </div>
      </motion.div>
    </div>
  );
}
