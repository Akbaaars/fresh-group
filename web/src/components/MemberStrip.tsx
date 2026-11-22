import { QrCode } from 'lucide-react';
import { MEMBER } from '../data/seed';
import type { SessionMember } from '../lib/session';

interface MemberStripProps {
  member: SessionMember | null;
  onOpenMember: () => void;
  onLogin: () => void;
}

export default function MemberStrip({ member, onOpenMember, onLogin }: MemberStripProps) {
  const firstName = member?.name.split(' ')[0] ?? null;
  const initials =
    member?.name
      .split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2) ?? 'FG';

  return (
    <section className="member-strip" aria-label={`Keanggotaan ${MEMBER.level}`}>
      <div className="member-hello">
        <span className="member-avatar" aria-hidden="true">
          {initials}
        </span>
        <div className="member-id">
          <strong>{firstName ? `Hai, ${firstName}` : 'Hai, Selamat datang'}</strong>
          <span>
            {member ? `${MEMBER.level} · ${member.memberCode}` : 'Masuk untuk mengumpulkan poin'}
          </span>
        </div>
      </div>
      <div className="member-stats">
        <div>
          <span>Poin</span>
          <strong className="tabular">
            {member ? member.points.toLocaleString('id-ID') : '—'}
          </strong>
        </div>
        <div>
          <span>Voucher</span>
          <strong className="tabular">{member ? MEMBER.vouchers : '—'}</strong>
        </div>
      </div>
      <button
        className="member-qr"
        type="button"
        onClick={member ? onOpenMember : onLogin}
        aria-label={member ? `Buka Kartu Kasir ${member.memberCode}` : 'Masuk ke akun member'}
        title={member ? 'Kartu Kasir' : 'Masuk'}
      >
        <QrCode size={16} aria-hidden="true" />
        <span>{member ? 'Kartu Kasir' : 'Masuk'}</span>
      </button>
    </section>
  );
}
