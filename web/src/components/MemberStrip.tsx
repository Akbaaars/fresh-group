import { Barcode, ChevronRight, Coins, Crown, Stamp, Star, Ticket } from 'lucide-react';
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
  const tier = member ? (member.tier ?? MEMBER.level) : MEMBER.level;
  const vouchers = member ? (member.voucherCount ?? MEMBER.vouchers) : null;
  const freshStar = member ? (member.freshStar ?? MEMBER.freshStar) : null;
  const stamp = member ? (member.stamp ?? MEMBER.stamp) : null;
  const openMemberOrLogin = member ? onOpenMember : onLogin;

  return (
    <section className="member-strip" aria-label={member ? `Keanggotaan ${tier}` : 'Keanggotaan'}>
      <button
        className="member-top"
        type="button"
        onClick={openMemberOrLogin}
        aria-label={member ? `Buka keanggotaan ${tier}` : 'Masuk ke akun member Fresh'}
      >
        <span className="member-greeting">
          {firstName ? `Hai, ${firstName}` : 'Hai, selamat datang'}
        </span>
        <span className="member-tier-meta">
          <Crown size={14} strokeWidth={2} aria-hidden="true" />
          <span>
            {member ? (
              <>
                <strong>{tier}</strong> Member
              </>
            ) : (
              'Masuk Member'
            )}
          </span>
          <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
        </span>
      </button>

      <div className="member-stats">
        <button
          className="member-pill"
          type="button"
          onClick={openMemberOrLogin}
          aria-label={`Fresh Poin: ${member ? member.points.toLocaleString('id-ID') : 'Masuk untuk lihat'}`}
        >
          <span className="member-pill-label">Fresh Poin</span>
          <span className="member-pill-val">
            <Coins size={13} strokeWidth={1.75} className="mp-ico-loyalty" aria-hidden="true" />
            <strong className="tabular">
              {member ? member.points.toLocaleString('id-ID') : '—'}
            </strong>
          </span>
        </button>

        <button
          className="member-pill"
          type="button"
          onClick={openMemberOrLogin}
          aria-label={`Voucher: ${vouchers !== null ? vouchers : 'Masuk untuk lihat'}`}
        >
          <span className="member-pill-label">Voucher</span>
          <span className="member-pill-val">
            <Ticket size={13} strokeWidth={1.75} className="mp-ico-loyalty" aria-hidden="true" />
            <strong className="tabular">{vouchers !== null ? vouchers : '—'}</strong>
          </span>
        </button>

        <button
          className="member-pill"
          type="button"
          onClick={openMemberOrLogin}
          aria-label={`Fresh Star: ${freshStar !== null ? freshStar.toLocaleString('id-ID') : 'Masuk untuk lihat'}`}
        >
          <span className="member-pill-label">Fresh Star</span>
          <span className="member-pill-val">
            <Star size={13} strokeWidth={1.75} className="mp-ico-loyalty" aria-hidden="true" />
            <strong className="tabular">
              {freshStar !== null ? freshStar.toLocaleString('id-ID') : '—'}
            </strong>
          </span>
        </button>

        <button
          className="member-pill"
          type="button"
          onClick={openMemberOrLogin}
          aria-label={`Stamp: ${stamp !== null ? stamp : 'Masuk untuk lihat'}`}
        >
          <span className="member-pill-label">Stamp</span>
          <span className="member-pill-val">
            <Stamp size={13} strokeWidth={1.75} className="mp-ico-fresh" aria-hidden="true" />
            <strong className="tabular">{stamp !== null ? stamp : '—'}</strong>
          </span>
        </button>

        <button
          className="member-pill member-pill--barcode"
          type="button"
          onClick={openMemberOrLogin}
          aria-label={
            member ? `Buka barcode member ${member.memberCode}` : 'Masuk untuk buka barcode member'
          }
          title="Barcode member"
        >
          <span className="member-pill-val">
            <Barcode size={16} strokeWidth={1.75} className="mp-ico-fresh" aria-hidden="true" />
            <strong>Barcode</strong>
          </span>
        </button>
      </div>
    </section>
  );
}
