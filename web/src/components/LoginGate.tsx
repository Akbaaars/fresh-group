import { motion } from 'framer-motion';
import { History, ShieldCheck, ShoppingBasket, Sparkles } from 'lucide-react';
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
          <img className="gate-logo" src={LOGO_IMAGE} alt="" />
          <span>Fresh Swalayan</span>
        </div>

        <h1 className="gate-title">Selamat Datang di Fresh Swalayan</h1>
        <p className="gate-copy">
          Belanja kebutuhan harian lebih hemat, kumpulkan poin di setiap transaksi online maupun di
          kasir toko.
        </p>

        {notice ? (
          <p className="gate-notice" role="status">
            {notice}
          </p>
        ) : null}

        <ul className="gate-points">
          <li>
            <ShoppingBasket size={17} strokeWidth={1.75} aria-hidden="true" />
            <div>
              <strong>Keranjang tersimpan di akun Anda</strong>
              <span>Lanjutkan belanja dari perangkat yang Anda gunakan.</span>
            </div>
          </li>
          <li>
            <Sparkles size={17} strokeWidth={1.75} aria-hidden="true" />
            <div>
              <strong>Poin dan promo dalam satu akun</strong>
              <span>Gunakan keanggotaan Fresh di seluruh cabang.</span>
            </div>
          </li>
          <li>
            <History size={17} strokeWidth={1.75} aria-hidden="true" />
            <div>
              <strong>Riwayat pesanan tersimpan</strong>
              <span>Lihat kembali pesanan Anda setelah masuk.</span>
            </div>
          </li>
        </ul>

        <AuthForm onSuccess={onSuccess} />

        <p className="gate-foot">
          <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
          Gunakan satu akun member untuk belanja online maupun mengumpulkan poin di kasir toko.
        </p>
      </motion.div>
    </div>
  );
}
