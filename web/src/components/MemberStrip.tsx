import { Award, Coins, QrCode, Ticket } from 'lucide-react';
import { MEMBER } from '../data/seed';
import { displayMemberName, type SessionMember } from '../lib/session';

interface MemberStripProps {
  member: SessionMember | null;
  onOpenMember: () => void;
  onLogin: () => void;
}

export default function MemberStrip({ member, onOpenMember, onLogin }: MemberStripProps) {
  const displayName = member ? displayMemberName(member.name) : null;
  const firstName = displayName?.split(' ')[0] ?? null;
  const initials =
    displayName
      ?.split(' ')
      .map((part) => part.charAt(0))
      .join('')
      .slice(0, 2) ?? 'FG';

  return (
    <section
      className="member-strip"
      aria-label={member ? `Keanggotaan ${MEMBER.level}` : 'Keanggotaan'}
    >
      <div className="member-top">
        <div className="member-hello">
          <span className="member-avatar" aria-hidden="true">
            {initials}
          </span>
          <div className="member-id">
            <strong>{firstName ? `Halo, ${firstName}` : 'Halo, selamat datang'}</strong>
            <span>
              {member ? `${MEMBER.level} · ${member.memberCode}` : 'Masuk untuk mengumpulkan poin'}
            </span>
          </div>
        </div>
        <button
          className="member-qr"
          type="button"
          onClick={member ? onOpenMember : onLogin}
          aria-label={member ? `Buka Kartu Kasir ${member.memberCode}` : 'Masuk ke akun member'}
          title={member ? 'Kartu Kasir' : 'Masuk'}
        >
          <QrCode size={16} strokeWidth={1.75} aria-hidden="true" />
          <span>{member ? 'Kartu Kasir' : 'Masuk'}</span>
        </button>
      </div>
      <div className="member-stats">
        <div className="member-pill">
          <span className="member-pill-label">
            <Coins size={11} strokeWidth={1.75} aria-hidden="true" />
            Fresh Poin
          </span>
          <strong className="tabular">
            {member ? member.points.toLocaleString('id-ID') : '—'}
          </strong>
        </div>
        <div className="member-pill">
          <span className="member-pill-label">
            <Ticket size={11} strokeWidth={1.75} aria-hidden="true" />
            Voucher
          </span>
          <strong className="tabular">{member ? MEMBER.vouchers : '—'}</strong>
        </div>
        <div className="member-pill">
          <span className="member-pill-label">
            <Award size={11} strokeWidth={1.75} aria-hidden="true" />
            Level
          </span>
          <strong>{member ? MEMBER.level : '—'}</strong>
        </div>
      </div>
    </section>
  );
}
