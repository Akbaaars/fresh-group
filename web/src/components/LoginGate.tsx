import { motion } from 'framer-motion';
import { ShieldCheck } from 'lucide-react';
import { LOGO_IMAGE } from '../data/seed';
import { spring } from '../lib/motion';
import type { Session } from '../lib/session';
import AuthForm from './AuthForm';

interface LoginGateProps {
  notice?: string | null;
  onSuccess: (session: Session) => void;
}

export default function LoginGate({ notice, onSuccess }: LoginGateProps) {
  return (
    <div className="login-gate">
      <motion.div
        className="gate-card"
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={spring}
      >
        <div className="gate-brand">
          <img className="gate-logo" src={LOGO_IMAGE} alt="" width={34} height={34} />
          <span>Fresh Swalayan</span>
        </div>

        <h1 className="gate-title">Selamat Datang di Fresh Swalayan</h1>

        {notice ? (
          <p className="gate-notice" role="status">
            {notice}
          </p>
        ) : null}

        <AuthForm onSuccess={onSuccess} />

        <p className="gate-foot">
          <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
          Gunakan satu akun member untuk belanja online maupun mengumpulkan poin di kasir toko.
        </p>
      </motion.div>
    </div>
  );
}
