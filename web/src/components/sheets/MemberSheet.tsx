import { X } from 'lucide-react';
import { LOGO_IMAGE, MEMBER } from '../../data/seed';

interface MemberSheetProps {
  onClose: () => void;
}

export default function MemberSheet({ onClose }: MemberSheetProps) {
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
          <div className="kasir-card">
            <div className="kasir-top">
              <img src={LOGO_IMAGE} alt="" />
              <div>
                <strong>Fresh Swalayan</strong>
                <span>{MEMBER.level}</span>
              </div>
              <span className="kasir-level">Gold</span>
            </div>
            <p className="kasir-name">{MEMBER.name}</p>
            <p className="kasir-code mono">{MEMBER.code}</p>
            <div className="barcode" aria-hidden="true" />
            <div className="kasir-stats">
              <div>
                <span>Poin</span>
                <strong className="tabular">{MEMBER.points.toLocaleString('id-ID')}</strong>
              </div>
              <div>
                <span>Voucher</span>
                <strong className="tabular">{MEMBER.vouchers}</strong>
              </div>
            </div>
          </div>
          <p className="kasir-hint">
            Mode layar terang dan riwayat poin tersedia di layar Akun tahap berikutnya.
          </p>
          <button className="btn-primary btn-block" type="button" onClick={onClose}>
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
