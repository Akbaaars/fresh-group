import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { spring } from '../lib/motion';
import type { Session } from '../lib/session';
import AuthForm from './AuthForm';

interface LoginSheetProps {
  onClose: () => void;
  onSuccess: (session: Session) => void;
}

export default function LoginSheet({ onClose, onSuccess }: LoginSheetProps) {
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
            <h2 id="login-title">Selamat Datang di Fresh Swalayan</h2>
            <p>
              Belanja kebutuhan harian lebih hemat, kumpulkan poin di setiap transaksi online maupun
              di kasir toko.
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">
          <AuthForm onSuccess={onSuccess} />
        </div>
      </motion.div>
    </div>
  );
}
