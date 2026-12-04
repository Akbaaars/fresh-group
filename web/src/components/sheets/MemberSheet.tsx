import { motion } from 'framer-motion';
import { QrCode, X } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { LOGO_IMAGE } from '../../data/seed';
import { spring } from '../../lib/motion';
import {
  displayMemberName,
  memberTierLabel,
  normalizeMemberTier,
  type SessionMember,
} from '../../lib/session';
import Barcode from '../Barcode';

interface MemberSheetProps {
  member: SessionMember | null;
  onLogin: () => void;
  onClose: () => void;
}

export default function MemberSheet({ member, onLogin, onClose }: MemberSheetProps) {
  const tierCode = normalizeMemberTier(member?.tier);
  const tierLabel = memberTierLabel(member?.tier);
  const vouchers = member ? (member.voucherCount ?? 0) : 0;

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
        className="sheet-panel member-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-sheet-title"
        initial={{ y: 36, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 28, opacity: 0 }}
        transition={spring}
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="member-sheet-title">Kartu Member Digital</h2>
            <p>
              Tunjukkan QR Code atau Barcode ini kepada kasir untuk mengidentifikasi akun Member
              Fresh Anda.
            </p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">
          {member ? (
            <>
              <motion.div
                className="kasir-card"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...spring, delay: 0.05 }}
              >
                <div
                  className={`kasir-band ${tierCode === 'SILVER' ? 'kasir-band--silver' : 'kasir-band--gold'}`}
                >
                  <span className="kasir-logo-pill">
                    <img src={LOGO_IMAGE} alt="" />
                  </span>
                  <div className="kasir-band-text">
                    <strong>Fresh Swalayan</strong>
                    <span>Kartu Kasir</span>
                  </div>
                  <span
                    className={`kasir-level ${tierCode === 'SILVER' ? 'kasir-level--silver' : 'kasir-level--gold'}`}
                  >
                    {tierLabel}
                  </span>
                </div>
                <div className="kasir-body">
                  <p className="kasir-name">{displayMemberName(member.name)}</p>
                  <p className="kasir-code mono">{member.memberCode}</p>
                  <div className="kasir-scan">
                    <div className="kasir-qr">
                      <QRCodeSVG
                        value={member.memberCode}
                        size={140}
                        level="M"
                        marginSize={0}
                        bgColor="#ffffff"
                        fgColor="#1c1917"
                        role="img"
                        aria-label={`QR member ${member.memberCode}`}
                      />
                    </div>
                    <Barcode value={member.memberCode} />
                  </div>
                  <p className="kasir-scan-hint">Tunjukkan QR atau barcode kepada kasir.</p>
                  <div className="kasir-stats">
                    <div>
                      <span>Fresh Poin</span>
                      <strong className="tabular">{member.points.toLocaleString('id-ID')}</strong>
                    </div>
                    <div>
                      <span>Voucher</span>
                      <strong className="tabular">{vouchers}</strong>
                    </div>
                  </div>
                </div>
              </motion.div>
              <p className="kasir-hint">
                Tunjukkan kartu ini kepada kasir untuk menggunakan keanggotaan Anda.
              </p>
              <button className="btn-primary btn-block" type="button" onClick={onClose}>
                Selesai
              </button>
            </>
          ) : (
            <>
              <div className="kasir-guest">
                <span className="kasir-guest-ico">
                  <QrCode size={22} aria-hidden="true" />
                </span>
                <h3>Kartu Kasir butuh akun</h3>
                <p>Masuk dengan kode verifikasi untuk menampilkan kartu member dan poin Anda.</p>
              </div>
              <button className="btn-primary btn-block" type="button" onClick={onLogin}>
                Masuk
              </button>
              <button className="text-link kasir-guest-cancel" type="button" onClick={onClose}>
                Nanti saja
              </button>
            </>
          )}
        </div>
      </motion.div>
    </div>
  );
}
