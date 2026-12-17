import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Voucher } from '../data/seed';
import { displayMemberName, type SessionMember } from '../lib/session';

export type FlagshipTierId = 'fresh-starter' | 'fresh-regular' | 'fresh-silver' | 'priority-gold';

export interface MemberMissionSummary {
  completedStamps: number;
  totalStamps: number;
  claimableCount: number;
  rewardClaimed: boolean;
  rewardPointsBonus: number;
}

export interface MemberStoreUser {
  fullName: string;
  phone: string;
  memberCode: string;
  tierId: FlagshipTierId;
  tierLabel: string;
  tierMascotSrc: string;
  xp: number;
  joinedAt: string;
}

export type ClaimMissionResult =
  { ok: true; pointsBonus: number } | { ok: false; alreadyClaimed?: boolean; error: string };

export interface MemberStoreValue {
  isAuthenticated: boolean;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
  user: MemberStoreUser;
  pointsBalance: number;
  vouchers: readonly Voucher[];
  voucherCount: number;
  ordersCount: number;
  missions: MemberMissionSummary;
  storeReceiptsCount: number;
  claimMissionReward: () => Promise<ClaimMissionResult>;
}

const EMPTY_USER: MemberStoreUser = {
  fullName: 'Member Fresh',
  phone: '-',
  memberCode: '',
  tierId: 'fresh-starter',
  tierLabel: 'Fresh Starter',
  tierMascotSrc: '/assets/tiers/tier-starter.webp',
  xp: 0,
  joinedAt: '-',
};

function resolveMemberCode(member: SessionMember | null): string {
  const explicit = member?.memberCode?.trim();
  if (explicit && explicit !== '-') return explicit;
  const idSeed = member?.id?.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (idSeed && idSeed.length >= 4) {
    return `FG-${idSeed.slice(0, 8)}`;
  }
  return '';
}

const EMPTY_STORE_VALUE: MemberStoreValue = {
  isAuthenticated: false,
  loading: false,
  error: null,
  onRetry: () => undefined,
  user: EMPTY_USER,
  pointsBalance: 0,
  vouchers: [],
  voucherCount: 0,
  ordersCount: 0,
  missions: {
    completedStamps: 0,
    totalStamps: 4,
    claimableCount: 0,
    rewardClaimed: false,
    rewardPointsBonus: 500,
  },
  storeReceiptsCount: 0,
  claimMissionReward: async () => ({
    ok: false,
    error: 'Sesi member belum aktif.',
  }),
};

const MemberStoreContext = createContext<MemberStoreValue>(EMPTY_STORE_VALUE);

function formatMemberSince(raw?: string): string {
  if (!raw || !raw.trim()) return '-';
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function resolveTier(
  xpOrPoints: number,
  apiTier?: string,
  ordersCount = 0,
): {
  tierId: FlagshipTierId;
  tierLabel: string;
  tierMascotSrc: string;
} {
  if (xpOrPoints >= 10500 || apiTier?.toUpperCase().includes('GOLD')) {
    return {
      tierId: 'priority-gold',
      tierLabel: 'Priority Gold',
      tierMascotSrc: '/assets/tiers/tier-gold.webp',
    };
  }
  if (xpOrPoints >= 7500 || ordersCount >= 6 || apiTier?.toUpperCase().includes('SILVER')) {
    return {
      tierId: 'fresh-silver',
      tierLabel: 'Fresh Silver',
      tierMascotSrc: '/assets/tiers/tier-silver.webp',
    };
  }
  if (xpOrPoints >= 3000 || ordersCount >= 2 || apiTier?.toUpperCase().includes('REGULAR')) {
    return {
      tierId: 'fresh-regular',
      tierLabel: 'Fresh Regular',
      tierMascotSrc: '/assets/tiers/tier-regular.webp',
    };
  }
  return {
    tierId: 'fresh-starter',
    tierLabel: 'Fresh Starter',
    tierMascotSrc: '/assets/tiers/tier-starter.webp',
  };
}

interface MemberStoreProviderProps {
  member: SessionMember | null;
  vouchers?: readonly Voucher[];
  ordersCount?: number;
  storeReceiptsCount?: number;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  missionRewardClaimed?: boolean;
  onClaimMissionApi?: () => Promise<ClaimMissionResult>;
  children: ReactNode;
}

export function MemberStoreProvider({
  member,
  vouchers = [],
  ordersCount = 0,
  storeReceiptsCount = 0,
  loading = false,
  error = null,
  onRetry,
  missionRewardClaimed = false,
  onClaimMissionApi,
  children,
}: MemberStoreProviderProps) {
  const [localRewardClaimed, setLocalRewardClaimed] = useState(false);
  const rewardClaimed = missionRewardClaimed || localRewardClaimed;

  const claimMissionReward = useCallback(async (): Promise<ClaimMissionResult> => {
    if (!onClaimMissionApi) {
      return { ok: false, error: 'Layanan klaim misi belum tersedia.' };
    }
    const result = await onClaimMissionApi();
    if (result.ok || result.alreadyClaimed) {
      setLocalRewardClaimed(true);
    }
    return result;
  }, [onClaimMissionApi]);

  const value = useMemo<MemberStoreValue>(() => {
    const pointsBalance = Math.max(0, member?.points ?? 0);
    const completedStamps = Math.min(4, Math.max(0, member?.stamp ?? 0, ordersCount));
    const derivedXp =
      typeof member?.freshStar === 'number' && member.freshStar > 0
        ? member.freshStar * 100
        : pointsBalance + ordersCount * 100;
    const tier = resolveTier(Math.max(pointsBalance, derivedXp), member?.tier, ordersCount);

    return {
      isAuthenticated: Boolean(member),
      loading,
      error,
      onRetry: onRetry ?? (() => undefined),
      user: {
        fullName: member?.name ? displayMemberName(member.name) : EMPTY_USER.fullName,
        phone: member?.phoneNumber?.trim() || member?.phoneMasked?.trim() || '-',
        memberCode: resolveMemberCode(member),
        tierId: tier.tierId,
        tierLabel: tier.tierLabel,
        tierMascotSrc: tier.tierMascotSrc,
        xp: derivedXp,
        joinedAt: formatMemberSince(member?.memberSince),
      },
      pointsBalance,
      vouchers,
      voucherCount: vouchers.length > 0 ? vouchers.length : (member?.voucherCount ?? 0),
      ordersCount,
      missions: {
        completedStamps,
        totalStamps: 4,
        claimableCount: completedStamps >= 4 && !rewardClaimed ? 1 : 0,
        rewardClaimed,
        rewardPointsBonus: 500,
      },
      storeReceiptsCount,
      claimMissionReward,
    };
  }, [
    member,
    vouchers,
    ordersCount,
    storeReceiptsCount,
    loading,
    error,
    onRetry,
    rewardClaimed,
    claimMissionReward,
  ]);

  return <MemberStoreContext.Provider value={value}>{children}</MemberStoreContext.Provider>;
}

export function useMemberStore(): MemberStoreValue {
  return useContext(MemberStoreContext);
}
