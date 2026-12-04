import { Barcode, ChevronRight, Coins, Crown, Ticket } from 'lucide-react';
import {
  displayMemberName,
  memberTierLabel,
  normalizeMemberTier,
  type SessionMember,
} from '../lib/session';

interface MemberStripProps {
  member: SessionMember | null;
  onOpenMember: () => void;
  onOpenPoints?: () => void;
  onOpenVouchers?: () => void;
  onLogin: () => void;
}

export default function MemberStrip({
  member,
  onOpenMember,
  onOpenPoints,
  onOpenVouchers,
  onLogin,
}: MemberStripProps) {
  const displayName = member ? displayMemberName(member.name) : null;
  const firstName = displayName?.split(' ')[0] ?? null;
  const tierCode = normalizeMemberTier(member?.tier);
  const tierLabel = memberTierLabel(member?.tier);
  const vouchers = member ? (member.voucherCount ?? 0) : null;
  const openMemberOrLogin = member ? onOpenMember : onLogin;
  const openPointsOrLogin = member ? (onOpenPoints ?? onOpenMember) : onLogin;
  const openVouchersOrLogin = member ? (onOpenVouchers ?? onOpenMember) : onLogin;
  const topClass = `member-top ${tierCode === 'SILVER' ? 'member-top--silver' : 'member-top--gold'}`;

  return (
    <section
      className="member-strip"
      aria-label={member ? `Keanggotaan ${tierLabel} Member` : 'Keanggotaan'}
    >
      <button
        className={topClass}
        type="button"
        onClick={openMemberOrLogin}
        aria-label={member ? `Buka keanggotaan ${tierLabel} Member` : 'Masuk ke akun member Fresh'}
      >
        <span className="member-greeting">
          {firstName ? `Hai, ${firstName}` : 'Hai, selamat datang'}
        </span>
        <span className="member-tier-meta">
          <Crown size={14} strokeWidth={2} aria-hidden="true" />
          <span>
            {member ? (
              <>
                <strong>{tierLabel}</strong> Member
              </>
            ) : (
              'Masuk Member'
            )}
          </span>
          <ChevronRight size={14} strokeWidth={2} aria-hidden="true" />
        </span>
      </button>
      <div className="member-stats member-stats--three">
        <button
          className="member-pill"
          type="button"
          onClick={openPointsOrLogin}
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
          onClick={openVouchersOrLogin}
          aria-label={`Voucher: ${vouchers !== null ? vouchers : 'Masuk untuk lihat'}`}
        >
          <span className="member-pill-label">Voucher</span>
          <span className="member-pill-val">
            <Ticket size={13} strokeWidth={1.75} className="mp-ico-loyalty" aria-hidden="true" />
            <strong className="tabular">{vouchers !== null ? vouchers : '—'}</strong>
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
