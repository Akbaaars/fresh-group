import { QrCode } from 'lucide-react';
import { MEMBER } from '../data/seed';

interface MemberStripProps {
  onOpenMember: () => void;
}

export default function MemberStrip({ onOpenMember }: MemberStripProps) {
  const firstName = MEMBER.name.split(' ')[0];

  return (
    <section className="member-strip" aria-label={`Keanggotaan ${MEMBER.level}`}>
      <div className="member-hello">
        <span className="member-avatar" aria-hidden="true">
          BS
        </span>
        <div className="member-id">
          <strong>Hai, {firstName}</strong>
          <span>
            {MEMBER.level} · {MEMBER.code}
          </span>
        </div>
      </div>
      <div className="member-stats">
        <div>
          <span>Poin</span>
          <strong className="tabular">{MEMBER.points.toLocaleString('id-ID')}</strong>
        </div>
        <div>
          <span>Voucher</span>
          <strong className="tabular">{MEMBER.vouchers}</strong>
        </div>
      </div>
      <button
        className="member-qr"
        type="button"
        onClick={onOpenMember}
        aria-label={`Buka Kartu Kasir ${MEMBER.code}`}
        title="Kartu Kasir"
      >
        <QrCode size={16} aria-hidden="true" />
        <span>Kartu Kasir</span>
      </button>
    </section>
  );
}
