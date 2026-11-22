import { QrCode, X } from 'lucide-react';
import { LOGO_IMAGE, MEMBER } from '../../data/seed';
import type { SessionMember } from '../../lib/session';

interface MemberSheetProps {
  member: SessionMember | null;
  onLogin: () => void;
  onClose: () => void;
}

export default function MemberSheet({ member, onLogin, onClose }: MemberSheetProps) {
  return (
    <div className="sheet-layer">
      <button className="sheet-scrim" type="button" onClick={onClose} aria-label="Tutup" />
      <div
        className="sheet-panel member-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="member-sheet-title"
      >
        <div className="sheet-grab" aria-hidden="true" />
        <div className="sheet-head">
          <div>
            <h2 id="member-sheet-title">Kartu Kasir</h2>
            <p>Tunjukkan ke kasir saat membayar di toko.</p>
          </div>
          <button className="icon-btn" type="button" onClick={onClose} aria-label="Tutup">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="sheet-body">
          {member ? (
            <>
              <div className="kasir-card">
                <div className="kasir-top">
                  <img src={LOGO_IMAGE} alt="" />
                  <div>
                    <strong>Fresh Swalayan</strong>
                    <span>{MEMBER.level}</span>
                  </div>
                  <span className="kasir-level">Gold</span>
                </div>
                <p className="kasir-name">{member.name}</p>
                <p className="kasir-code mono">{member.memberCode}</p>
                <div className="barcode" aria-hidden="true" />
                <div className="kasir-stats">
                  <div>
                    <span>Poin</span>
                    <strong className="tabular">{member.points.toLocaleString('id-ID')}</strong>
                  </div>
                  <div>
                    <span>Voucher</span>
                    <strong className="tabular">{MEMBER.vouchers}</strong>
                  </div>
                </div>
              </div>
              <p className="kasir-hint">
                Poin diperbarui dari server setelah pesanan dibuat. Kartu ini milik akun yang sedang
                masuk di perangkat ini.
              </p>
              <button className="btn-primary btn-block" type="button" onClick={onClose}>
                Tutup
              </button>
            </>
          ) : (
            <>
              <div className="kasir-guest">
                <span className="kasir-guest-ico">
                  <QrCode size={22} aria-hidden="true" />
                </span>
                <h3>Kartu Kasir butuh akun</h3>
                <p>Masuk dengan OTP untuk menampilkan kartu member dan poin Anda di kasir.</p>
              </div>
              <button className="btn-primary btn-block" type="button" onClick={onLogin}>
                Masuk dengan OTP
              </button>
              <button className="text-link kasir-guest-cancel" type="button" onClick={onClose}>
                Nanti saja
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
