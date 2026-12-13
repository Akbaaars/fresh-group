import { useId } from 'react';

export interface FreshIllustrationProps {
  width?: number;
  height?: number;
  className?: string;
  label?: string;
}

export type MemberTier = 'starter' | 'regular' | 'silver' | 'gold';

export interface TierMedallionProps {
  tier: MemberTier;
  size?: number;
  className?: string;
  label?: string;
}

export function EmptyCartArt({
  width = 180,
  height = 120,
  className,
  label,
}: FreshIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const basketGrad = `${uid}-basket`;
  const rimGrad = `${uid}-rim`;
  const leafGrad = `${uid}-leaf`;
  const appleGrad = `${uid}-apple`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 120"
      width={width}
      height={height}
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <defs>
        <linearGradient
          id={basketGrad}
          x1="48"
          y1="54"
          x2="128"
          y2="104"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4CAF2C" />
          <stop offset="58%" stopColor="#2E7D1E" />
          <stop offset="100%" stopColor="#1B4F11" />
        </linearGradient>
        <linearGradient
          id={rimGrad}
          x1="42"
          y1="48"
          x2="138"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F5820B" />
          <stop offset="100%" stopColor="#D96A00" />
        </linearGradient>
        <linearGradient
          id={leafGrad}
          x1="94"
          y1="16"
          x2="114"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6EC44B" />
          <stop offset="100%" stopColor="#2E7D1E" />
        </linearGradient>
        <radialGradient id={appleGrad} cx="0.35" cy="0.3" r="0.7">
          <stop offset="0%" stopColor="#F04454" />
          <stop offset="65%" stopColor="#D7192D" />
          <stop offset="100%" stopColor="#B31122" />
        </radialGradient>
      </defs>

      {/* Soft warm stone studio backdrop */}
      <ellipse cx="90" cy="68" rx="64" ry="42" fill="#F2FAEE" />
      <circle cx="38" cy="40" r="8" fill="#FFF7EB" />
      <circle cx="144" cy="36" r="5.5" fill="#E2F4D8" />
      <ellipse cx="90" cy="105" rx="46" ry="6.5" fill="#1B4F11" fillOpacity="0.11" />

      {/* Dashed motion trail suggesting items ready to drop in */}
      <path
        d="M84 22C84 30 86 35 88 41"
        stroke="#C6E9B2"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="3 4"
      />
      <circle cx="72" cy="30" r="7.5" fill={`url(#${appleGrad})`} />
      <ellipse cx="69.5" cy="28" rx="1.8" ry="3" fill="#FFFFFF" fillOpacity="0.45" />
      <path
        d="M96 27C98 19.5 105.5 16.5 114.5 17.5C112 24.5 105.2 28.8 96 27Z"
        fill={`url(#${leafGrad})`}
      />

      {/* Basket handle */}
      <path
        d="M62 52L76 28H104L118 52"
        stroke="#A8A29E"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="78" y="25" width="24" height="6" rx="3" fill="#57534E" />

      {/* Basket body */}
      <path
        d="M46 54H134L126.8 94.6C125.9 99.4 121.7 103 116.8 103H63.2C58.3 103 54.1 99.4 53.2 94.6L46 54Z"
        fill={`url(#${basketGrad})`}
      />
      {/* Top warm orange rim */}
      <rect x="42" y="48" width="96" height="9.5" rx="4.75" fill={`url(#${rimGrad})`} />
      <path
        d="M49 51.2H112"
        stroke="#FFF7EB"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.55"
      />

      {/* Ventilated basket ribs */}
      <rect x="64" y="66" width="5.5" height="26" rx="2.75" fill="#F2FAEE" fillOpacity="0.82" />
      <rect x="78.5" y="66" width="5.5" height="26" rx="2.75" fill="#F2FAEE" fillOpacity="0.82" />
      <rect x="93" y="66" width="5.5" height="26" rx="2.75" fill="#F2FAEE" fillOpacity="0.82" />
      <rect x="107.5" y="66" width="5.5" height="26" rx="2.75" fill="#F2FAEE" fillOpacity="0.82" />
    </svg>
  );
}

export function EmptyOrdersArt({
  width = 180,
  height = 120,
  className,
  label,
}: FreshIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const bagGrad = `${uid}-bag`;
  const paperGrad = `${uid}-paper`;
  const sealGrad = `${uid}-seal`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 120"
      width={width}
      height={height}
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <defs>
        <linearGradient
          id={bagGrad}
          x1="48"
          y1="36"
          x2="108"
          y2="102"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#6EC44B" />
          <stop offset="55%" stopColor="#2E7D1E" />
          <stop offset="100%" stopColor="#1B4F11" />
        </linearGradient>
        <linearGradient
          id={paperGrad}
          x1="88"
          y1="22"
          x2="136"
          y2="96"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F5F5F4" />
        </linearGradient>
        <linearGradient
          id={sealGrad}
          x1="108"
          y1="70"
          x2="134"
          y2="96"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F5820B" />
          <stop offset="100%" stopColor="#D96A00" />
        </linearGradient>
      </defs>

      <ellipse cx="90" cy="66" rx="64" ry="42" fill="#FFF7EB" />
      <circle cx="145" cy="42" r="7" fill="#E2F4D8" />
      <ellipse cx="90" cy="105" rx="48" ry="6.5" fill="#1C1917" fillOpacity="0.09" />

      {/* Grocery bag on left */}
      <path
        d="M64 38V31C64 25.5 68.5 21 74 21C79.5 21 84 25.5 84 31V38"
        stroke="#D96A00"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <rect x="46" y="37" width="56" height="64" rx="10" fill={`url(#${bagGrad})`} />
      <path
        d="M53 45V93"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeOpacity="0.32"
      />
      {/* Leaf emblem on bag */}
      <circle cx="74" cy="69" r="13" fill="#F2FAEE" fillOpacity="0.92" />
      <path d="M69 73.5C69.8 66.8 74.8 63.2 81.2 63.8C79.6 70.2 75 74.2 69 73.5Z" fill="#2E7D1E" />

      {/* Crisp receipt sheet on right */}
      <path
        d="M90 25C90 22.8 91.8 21 94 21H130C132.2 21 134 22.8 134 25V97L128.5 93L123 97L117.5 93L112 97L106.5 93L101 97L95.5 93L90 97V25Z"
        fill={`url(#${paperGrad})`}
        stroke="#E7E5E4"
        strokeWidth="1.5"
      />
      <rect x="99" y="32" width="26" height="4.5" rx="2.25" fill="#2E7D1E" />
      <rect x="99" y="43" width="22" height="3.2" rx="1.6" fill="#D6D3D1" />
      <rect x="99" y="51" width="26" height="3.2" rx="1.6" fill="#E7E5E4" />
      <rect x="99" y="59" width="18" height="3.2" rx="1.6" fill="#E7E5E4" />
      <line
        x1="99"
        y1="69"
        x2="125"
        y2="69"
        stroke="#E7E5E4"
        strokeWidth="1.4"
        strokeDasharray="3 3"
      />

      {/* Warm orange seal badge */}
      <circle cx="122" cy="83" r="12" fill={`url(#${sealGrad})`} />
      <path
        d="M117.2 83L120.4 86.2L127 79.6"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EmptySearchArt({
  width = 180,
  height = 120,
  className,
  label,
}: FreshIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const ringGrad = `${uid}-ring`;
  const handleGrad = `${uid}-handle`;
  const cardGrad = `${uid}-card`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 120"
      width={width}
      height={height}
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <defs>
        <linearGradient
          id={ringGrad}
          x1="60"
          y1="22"
          x2="112"
          y2="76"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4CAF2C" />
          <stop offset="100%" stopColor="#1B4F11" />
        </linearGradient>
        <linearGradient
          id={handleGrad}
          x1="106"
          y1="68"
          x2="132"
          y2="96"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F5820B" />
          <stop offset="100%" stopColor="#D96A00" />
        </linearGradient>
        <linearGradient
          id={cardGrad}
          x1="36"
          y1="36"
          x2="108"
          y2="96"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F5F5F4" />
        </linearGradient>
      </defs>

      <ellipse cx="90" cy="64" rx="64" ry="42" fill="#F2FAEE" />
      <circle cx="142" cy="36" r="6" fill="#FFF7EB" />
      <ellipse cx="88" cy="105" rx="45" ry="6" fill="#1C1917" fillOpacity="0.09" />

      {/* Product shelf card behind */}
      <rect
        x="42"
        y="34"
        width="68"
        height="64"
        rx="12"
        fill={`url(#${cardGrad})`}
        stroke="#E7E5E4"
        strokeWidth="1.5"
      />
      <rect x="52" y="45" width="22" height="22" rx="6" fill="#F2FAEE" />
      <path d="M59 58.5C59.5 53.8 63 51.2 67.5 51.8C66.4 56.2 63.2 59 59 58.5Z" fill="#4CAF2C" />
      <rect x="80" y="48" width="20" height="4" rx="2" fill="#D6D3D1" />
      <rect x="80" y="56" width="14" height="3.5" rx="1.75" fill="#E7E5E4" />
      <rect x="52" y="75" width="48" height="4" rx="2" fill="#E7E5E4" />
      <rect x="52" y="83" width="32" height="4" rx="2" fill="#E7E5E4" />

      {/* Magnifying glass */}
      <path
        d="M111 71L132 92"
        stroke={`url(#${handleGrad})`}
        strokeWidth="9"
        strokeLinecap="round"
      />
      <circle
        cx="93"
        cy="53"
        r="24"
        fill="#FAFAF9"
        fillOpacity="0.92"
        stroke={`url(#${ringGrad})`}
        strokeWidth="6"
      />
      {/* Lens specular arc */}
      <path
        d="M79 44C81.5 38.8 86.8 35.5 93 35.5"
        stroke="#C6E9B2"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Subtle empty indicator inside lens */}
      <circle cx="88" cy="54" r="2.3" fill="#A8A29E" />
      <circle cx="98" cy="54" r="2.3" fill="#A8A29E" />
      <path d="M88 61.5H98" stroke="#A8A29E" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

export function OfflineErrorArt({
  width = 180,
  height = 120,
  className,
  label,
}: FreshIllustrationProps) {
  const uid = useId().replace(/:/g, '');
  const storeGrad = `${uid}-store`;
  const badgeGrad = `${uid}-badge`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 180 120"
      width={width}
      height={height}
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <defs>
        <linearGradient
          id={storeGrad}
          x1="48"
          y1="48"
          x2="128"
          y2="100"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#F5F5F4" />
        </linearGradient>
        <linearGradient
          id={badgeGrad}
          x1="112"
          y1="68"
          x2="138"
          y2="94"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#D7192D" />
          <stop offset="100%" stopColor="#B31122" />
        </linearGradient>
      </defs>

      <ellipse cx="90" cy="66" rx="64" ry="42" fill="#F5F5F4" />
      <ellipse cx="90" cy="105" rx="48" ry="6" fill="#1C1917" fillOpacity="0.09" />

      {/* Signal waves above store (muted warm stone) */}
      <path
        d="M72 28C82 19 98 19 108 28"
        stroke="#D6D3D1"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <path
        d="M79 35C85 29.5 95 29.5 101 35"
        stroke="#A8A29E"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
      <line
        x1="74"
        y1="21"
        x2="106"
        y2="41"
        stroke="#D7192D"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Storefront body */}
      <rect
        x="52"
        y="55"
        width="76"
        height="45"
        rx="8"
        fill={`url(#${storeGrad})`}
        stroke="#E7E5E4"
        strokeWidth="1.5"
      />
      {/* Store door & window */}
      <rect x="64" y="70" width="22" height="30" rx="4" fill="#E2F4D8" />
      <rect
        x="92"
        y="70"
        width="24"
        height="17"
        rx="4"
        fill="#FFF7EB"
        stroke="#FFD48A"
        strokeWidth="1.2"
      />

      {/* Fresh striped awning */}
      <path d="M48 47H132L128 60H52L48 47Z" fill="#2E7D1E" />
      <path d="M62 47H76L74 60H62V47Z" fill="#F5820B" />
      <path d="M90 47H104L104 60H90V47Z" fill="#F5820B" />
      <path d="M118 47H132L128 60H116L118 47Z" fill="#4CAF2C" />

      {/* Alert badge */}
      <circle
        cx="126"
        cy="84"
        r="13"
        fill={`url(#${badgeGrad})`}
        stroke="#FAFAF9"
        strokeWidth="2.5"
      />
      <rect x="124.5" y="77.2" width="3" height="8.2" rx="1.5" fill="#FFFFFF" />
      <circle cx="126" cy="89.4" r="1.7" fill="#FFFFFF" />
    </svg>
  );
}

interface TierPalette {
  outerStart: string;
  outerEnd: string;
  ringStroke: string;
  innerStart: string;
  innerEnd: string;
  crestFill: string;
  accentFill: string;
  defaultLabel: string;
}

const TIER_PALETTES: Record<MemberTier, TierPalette> = {
  starter: {
    outerStart: '#6EC44B',
    outerEnd: '#2E7D1E',
    ringStroke: '#E2F4D8',
    innerStart: '#F2FAEE',
    innerEnd: '#C6E9B2',
    crestFill: '#2E7D1E',
    accentFill: '#4CAF2C',
    defaultLabel: 'Tier Starter Fresh Member',
  },
  regular: {
    outerStart: '#2E7D1E',
    outerEnd: '#1B4F11',
    ringStroke: '#9DDA7D',
    innerStart: '#E2F4D8',
    innerEnd: '#9DDA7D',
    crestFill: '#1B4F11',
    accentFill: '#2E7D1E',
    defaultLabel: 'Tier Regular Fresh Member',
  },
  silver: {
    outerStart: '#D6D3D1',
    outerEnd: '#78716C',
    ringStroke: '#FAFAF9',
    innerStart: '#FAFAF9',
    innerEnd: '#E7E5E4',
    crestFill: '#57534E',
    accentFill: '#A8A29E',
    defaultLabel: 'Tier Silver Fresh Member',
  },
  gold: {
    outerStart: '#FFD48A',
    outerEnd: '#D96A00',
    ringStroke: '#FFF7EB',
    innerStart: '#FFF7EB',
    innerEnd: '#FFD48A',
    crestFill: '#B35400',
    accentFill: '#F5820B',
    defaultLabel: 'Tier Gold Fresh Member',
  },
};

export function TierMedallion({ tier, size = 48, className, label }: TierMedallionProps) {
  const uid = useId().replace(/:/g, '');
  const palette = TIER_PALETTES[tier];
  const outerGrad = `${uid}-outer`;
  const innerGrad = `${uid}-inner`;
  const sheenGrad = `${uid}-sheen`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      role="img"
      aria-label={label ?? palette.defaultLabel}
      className={className}
    >
      <defs>
        <linearGradient
          id={outerGrad}
          x1="10"
          y1="6"
          x2="54"
          y2="58"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={palette.outerStart} />
          <stop offset="100%" stopColor={palette.outerEnd} />
        </linearGradient>
        <linearGradient
          id={innerGrad}
          x1="16"
          y1="14"
          x2="48"
          y2="50"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={palette.innerStart} />
          <stop offset="100%" stopColor={palette.innerEnd} />
        </linearGradient>
        <linearGradient
          id={sheenGrad}
          x1="16"
          y1="10"
          x2="42"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Soft ground shadow */}
      <ellipse cx="32" cy="59.5" rx="16" ry="2.8" fill="#1C1917" fillOpacity="0.14" />

      {/* Outer layered shield-hex medallion */}
      <path
        d="M32 4.5L54.5 14.5V34.5C54.5 46.8 44.8 55.2 32 59C19.2 55.2 9.5 46.8 9.5 34.5V14.5L32 4.5Z"
        fill={`url(#${outerGrad})`}
      />

      {/* Crisp inner bevel ring */}
      <path
        d="M32 9L50 17V34C50 43.8 42.1 50.8 32 54C21.9 50.8 14 43.8 14 34V17L32 9Z"
        fill={`url(#${innerGrad})`}
        stroke={palette.ringStroke}
        strokeWidth="1.6"
      />

      {/* Top diagonal studio sheen */}
      <path d="M32 9L50 17V26C41 25 26 28 14 34V17L32 9Z" fill={`url(#${sheenGrad})`} />

      {/* Tier-specific crisp crest emblem */}
      {tier === 'starter' && (
        <g>
          <path d="M32 41V29" stroke={palette.crestFill} strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M32 32C32.4 25.4 37 22.4 42.8 23C41.4 28.8 37.4 32.4 32 32Z"
            fill={palette.accentFill}
          />
          <path
            d="M32 34C31.6 28.8 27.6 26.2 22.8 26.8C24 31.6 27.4 34.4 32 34Z"
            fill={palette.crestFill}
          />
        </g>
      )}

      {tier === 'regular' && (
        <g>
          <path d="M32 42V25" stroke={palette.crestFill} strokeWidth="2.8" strokeLinecap="round" />
          <path
            d="M32 30.5C32.6 23.8 37.6 20.5 43.8 21.2C42.2 27.4 37.8 31 32 30.5Z"
            fill={palette.accentFill}
          />
          <path
            d="M32 35.5C31.4 29.5 26.8 26.5 21 27.2C22.4 32.8 26.6 36 32 35.5Z"
            fill={palette.crestFill}
          />
          <circle cx="32" cy="21.5" r="2.6" fill="#F5820B" />
        </g>
      )}

      {tier === 'silver' && (
        <path
          d="M32 19.5L35.4 26.7L43.3 27.7L37.5 33.2L39 41L32 37.2L25 41L26.5 33.2L20.7 27.7L28.6 26.7L32 19.5Z"
          fill={palette.crestFill}
          stroke={palette.accentFill}
          strokeWidth="1.2"
          strokeLinejoin="round"
        />
      )}

      {tier === 'gold' && (
        <g>
          <path
            d="M21 37.5L23.2 24.8L28.6 29.8L32 22L35.4 29.8L40.8 24.8L43 37.5H21Z"
            fill={palette.accentFill}
            stroke={palette.crestFill}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <rect x="21.5" y="39" width="21" height="3.2" rx="1.6" fill={palette.crestFill} />
          <circle cx="32" cy="20.2" r="2" fill="#D7192D" />
        </g>
      )}
    </svg>
  );
}
