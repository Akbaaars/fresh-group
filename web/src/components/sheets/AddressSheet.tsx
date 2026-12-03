import { motion } from 'framer-motion';
import { LogIn, MapPin, X } from 'lucide-react';
import { MEMBER } from '../../data/seed';
import { spring } from '../../lib/motion';
import { displayMemberName } from '../../lib/session';
import type { SessionMember } from '../../lib/session';

interface AddressSheetProps {
  member: SessionMember | null;
  onLogin: () => void;
  onClose: () => void;
}

export default function AddressSheet({ member, onLogin, onClose }: AddressSheetProps) {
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
        aria-labelledby="address-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="address-sheet-title">Alamat tersimpan</h2>
            <p>Alamat pengiriman yang terdaftar di akun ini.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">
          {member ? (
            <>
              <div className="address-card">
                <span className="pb-ico">
                  <MapPin size={15} aria-hidden="true" />
                </span>
                <div>
                  <strong>{displayMemberName(member.name)}</strong>
                  <p>
                    {MEMBER.phone} · {MEMBER.address}
                  </p>
                </div>
              </div>
              <p className="sheet-hint">
                Alamat tidak terikat cabang. Cabang yang mengantar dipilih saat Anda membuat
                pesanan, dan harga serta ongkir mengikuti cabang tersebut.
              </p>
              <button className="btn-primary btn-block" type="button" onClick={onClose}>
                Tutup
              </button>
            </>
          ) : (
            <>
              <p className="sheet-hint">
                Alamat tersimpan hanya tersedia untuk akun yang masuk. Masuk dengan kode verifikasi
                untuk melihat alamat pengiriman Anda.
              </p>
              <button className="btn-primary btn-block" type="button" onClick={onLogin}>
                <LogIn size={14} aria-hidden="true" />
                Masuk
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
