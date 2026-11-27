import { motion } from 'framer-motion';
import { ArrowRight, Bell, X } from 'lucide-react';
import { spring } from '../../lib/motion';

interface NoticeSheetProps {
  onOpenOrders: () => void;
  onClose: () => void;
}

export default function NoticeSheet({ onOpenOrders, onClose }: NoticeSheetProps) {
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
        className="sheet-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="notice-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="notice-sheet-title">Notifikasi</h2>
            <p>Kabar akun dan pesanan di perangkat ini.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="sheet-body">
          <div className="notice-empty">
            <span className="notice-empty-ico">
              <Bell size={20} aria-hidden="true" />
            </span>
            <h3>Belum ada notifikasi</h3>
            <p>
              Tidak ada kabar baru untuk akun ini. Status pesanan selalu bisa dibuka kapan saja dari
              Riwayat Pesanan.
            </p>
          </div>
          <button className="btn-primary btn-block" type="button" onClick={onOpenOrders}>
            Lihat riwayat pesanan
            <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
