import { motion } from 'framer-motion';
import { History, ShieldCheck, ShoppingBasket, Sparkles } from 'lucide-react';
import { LOGO_IMAGE } from '../data/seed';
import { spring } from '../lib/motion';
import type { Session } from '../lib/session';
import OtpForm from './OtpForm';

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
          <span>Fresh Group</span>
        </div>

        <h1 className="gate-title">Masuk dulu, belanja jadi gampang.</h1>
        <p className="gate-copy">
          Keranjang, poin, dan riwayat pesanan tersimpan di akun member—bukan di perangkat ini.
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
              <strong>Keranjang menempel di akun</strong>
              <span>Isi keranjang tetap sama saat kamu masuk dari perangkat lain.</span>
            </div>
          </li>
          <li>
            <Sparkles size={17} strokeWidth={1.75} aria-hidden="true" />
            <div>
              <strong>Poin dan promo ikut akun</strong>
              <span>Semua cabang memakai satu keanggotaan yang sama.</span>
            </div>
          </li>
          <li>
            <History size={17} strokeWidth={1.75} aria-hidden="true" />
            <div>
              <strong>Riwayat pesanan aman</strong>
              <span>Pesanan tersimpan di server, bisa dibuka kapan saja.</span>
            </div>
          </li>
        </ul>

        <OtpForm onSuccess={onSuccess} />

        <p className="gate-foot">
          <ShieldCheck size={13} strokeWidth={1.75} aria-hidden="true" />
          Hanya nomor WhatsApp member terdaftar yang bisa masuk.
        </p>
      </motion.div>
    </div>
  );
}
