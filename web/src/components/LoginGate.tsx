import { motion } from 'framer-motion';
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
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={spring}
      >
        <div className="gate-brand">
          <img className="gate-logo" src={LOGO_IMAGE} alt="" width={36} height={36} />
          <span>Fresh Swalayan</span>
        </div>

        <h1 className="gate-title">Selamat Datang di Fresh Swalayan</h1>

        {notice ? (
          <p className="gate-notice" role="status">
            {notice}
          </p>
        ) : null}

        <AuthForm onSuccess={onSuccess} />
      </motion.div>
    </div>
  );
}
