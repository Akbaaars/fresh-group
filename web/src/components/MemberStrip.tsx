import { motion } from 'framer-motion';
import { Barcode, ChevronRight, Coins, Crown, Ticket } from 'lucide-react';
import { quick, tap } from '../lib/motion';
import {
  displayMemberName,
  memberTierLabel,
  normalizeMemberTier,
  type SessionMember,
} from '../lib/session';
import AnimatedNumber from './AnimatedNumber';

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
  const topClass = `member-top ${tierCode === 'SILVER' ? 'member-top--silver' : 'member-top--gold is-foil-shimmer'}`;

  return (
    <section
      className="member-strip"
      aria-label={member ? `Keanggotaan ${tierLabel} Member` : 'Keanggotaan'}
    >
      <motion.button
        className={topClass}
        type="button"
        onClick={openMemberOrLogin}
        aria-label={member ? `Buka keanggotaan ${tierLabel} Member` : 'Masuk ke akun member Fresh'}
        whileTap={{ scale: 0.99 }}
        transition={quick}
      >
        <span className="member-greeting">
          {firstName ? `Hai, ${firstName}` : 'Hai, selamat datang'}
        </span>
        <span className="member-tier-meta">
          <Crown size={14} strokeWidth={1.75} aria-hidden="true" />
          <span>
            {member ? (
              <>
                <strong>{tierLabel}</strong> Member
              </>
            ) : (
              'Masuk Member'
            )}
          </span>
          <ChevronRight size={14} strokeWidth={1.75} aria-hidden="true" />
        </span>
      </motion.button>
      <div className="member-stats member-stats--three">
        <motion.button
          className="member-pill"
          type="button"
          onClick={openPointsOrLogin}
          aria-label={`Fresh Poin: ${member ? member.points.toLocaleString('id-ID') : 'Masuk untuk lihat'}`}
          whileTap={tap}
          transition={quick}
        >
          <span className="member-pill-label">Fresh Poin</span>
          <span className="member-pill-val">
            <Coins size={13} strokeWidth={1.75} className="mp-ico-loyalty" aria-hidden="true" />
            <strong className="tabular">
              {member ? <AnimatedNumber value={member.points} /> : '—'}
            </strong>
          </span>
        </motion.button>
        <motion.button
          className="member-pill"
          type="button"
          onClick={openVouchersOrLogin}
          aria-label={`Voucher: ${vouchers !== null ? vouchers : 'Masuk untuk lihat'}`}
          whileTap={tap}
          transition={quick}
        >
          <span className="member-pill-label">Voucher</span>
          <span className="member-pill-val">
            <Ticket size={13} strokeWidth={1.75} className="mp-ico-loyalty" aria-hidden="true" />
            <strong className="tabular">
              {vouchers !== null ? <AnimatedNumber value={vouchers} /> : '—'}
            </strong>
          </span>
        </motion.button>
        <motion.button
          className="member-pill member-pill--barcode"
          type="button"
          onClick={openMemberOrLogin}
          aria-label={
            member ? `Buka barcode member ${member.memberCode}` : 'Masuk untuk buka barcode member'
          }
          title="Barcode member"
          whileTap={tap}
          transition={quick}
        >
          <span className="member-pill-val">
            <Barcode size={16} strokeWidth={1.75} className="mp-ico-fresh" aria-hidden="true" />
            <strong>Barcode</strong>
          </span>
        </motion.button>
      </div>
    </section>
  );
}
