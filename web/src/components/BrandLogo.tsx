import { useId } from 'react';

export interface BrandLogoProps {
  variant?: 'mark' | 'lockup' | 'on-dark';
  size?: 'sm' | 'md' | 'lg';
  showSublabel?: boolean;
  className?: string;
}

const MARK_SIZE_PX: Record<NonNullable<BrandLogoProps['size']>, number> = {
  sm: 28,
  md: 36,
  lg: 48,
};

const LOCKUP_HEIGHT_PX: Record<NonNullable<BrandLogoProps['size']>, number> = {
  sm: 28,
  md: 36,
  lg: 46,
};

export function BrandLogo({
  variant = 'lockup',
  size = 'md',
  showSublabel = false,
  className,
}: BrandLogoProps) {
  const uid = useId().replace(/:/g, '');
  const leafGradId = `${uid}-leaf`;
  const redGradId = `${uid}-red`;
  const orangeGradId = `${uid}-orange`;
  const sproutGradId = `${uid}-sprout`;
  const wordGradId = `${uid}-word`;

  if (variant === 'mark') {
    const px = MARK_SIZE_PX[size];
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 120 120"
        width={px}
        height={px}
        fill="none"
        role="img"
        aria-label="Fresh Swalayan Group"
        className={className}
      >
        <defs>
          <linearGradient
            id={leafGradId}
            x1="58"
            y1="10"
            x2="94"
            y2="34"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#4CAF2C" />
            <stop offset="60%" stopColor="#2E7D1E" />
            <stop offset="100%" stopColor="#1B4F11" />
          </linearGradient>
          <linearGradient
            id={redGradId}
            x1="18"
            y1="36"
            x2="48"
            y2="98"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#D7192D" />
            <stop offset="100%" stopColor="#B31122" />
          </linearGradient>
          <linearGradient
            id={orangeGradId}
            x1="74"
            y1="34"
            x2="100"
            y2="98"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#F5820B" />
            <stop offset="100%" stopColor="#D96A00" />
          </linearGradient>
          <linearGradient
            id={sproutGradId}
            x1="48"
            y1="42"
            x2="68"
            y2="108"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#4CAF2C" />
            <stop offset="55%" stopColor="#2E7D1E" />
            <stop offset="100%" stopColor="#1B4F11" />
          </linearGradient>
        </defs>
        <path
          d="M58.8 31.8C60.8 18.8 72.2 13.4 92.6 11C89 25.2 80.2 33.2 66.2 31.2C63.2 30.8 60.8 31.1 58.8 31.8Z"
          fill={`url(#${leafGradId})`}
        />
        <path
          d="M56.2 38.4C40.4 31.2 21.4 42.2 20.6 64.6C19.8 86.8 36.2 98.4 52.6 93.8C40.8 92.2 29.4 82.4 30 64.6C30.6 47.4 42.6 37.2 56.2 38.4Z"
          fill={`url(#${redGradId})`}
        />
        <path
          d="M61 38.4C76.8 31.2 95.8 42.2 96.6 64.6C97.4 86.8 81 98.4 64.6 93.8C76.4 92.2 87.8 82.4 87.2 64.6C86.6 47.4 74.6 37.2 61 38.4Z"
          fill={`url(#${orangeGradId})`}
        />
        <path
          d="M64.2 41.4C67.4 49 65 57.8 57.8 62.2C54.6 64.2 53.4 66.6 53 69C49.4 62.2 52.6 54.2 59 49.8C61.4 48.2 63 45.4 64.2 41.4Z"
          fill={`url(#${sproutGradId})`}
        />
        <path
          d="M70.6 62.4C73 68.8 70.4 75.6 64.6 79.2C62.4 80.6 61.4 82.2 61 84C58.6 78.4 61.4 72.4 66.6 68.8C68.4 67.4 69.8 65.2 70.6 62.4Z"
          fill={`url(#${leafGradId})`}
        />
        <path
          d="M46.8 61.2C56.6 69.6 62 83.2 66 105.4C58.2 98.6 54 88.6 52.6 75.6C51.8 69.8 50 65.2 46.8 61.2Z"
          fill={`url(#${sproutGradId})`}
        />
      </svg>
    );
  }

  const isDark = variant === 'on-dark';
  const heightPx = LOCKUP_HEIGHT_PX[size];
  const viewBoxHeight = showSublabel ? 76 : 72;
  const viewBoxWidth = 264;
  const widthPx = Math.round((heightPx * viewBoxWidth) / viewBoxHeight);
  const wordmarkOffsetY = showSublabel ? -4 : 0;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${viewBoxWidth} ${viewBoxHeight}`}
      width={widthPx}
      height={heightPx}
      fill="none"
      role="img"
      aria-label="Fresh Swalayan Group"
      className={className}
    >
      <defs>
        <linearGradient
          id={leafGradId}
          x1="58"
          y1="10"
          x2="94"
          y2="34"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4CAF2C" />
          <stop offset="60%" stopColor="#2E7D1E" />
          <stop offset="100%" stopColor="#1B4F11" />
        </linearGradient>
        <linearGradient
          id={redGradId}
          x1="18"
          y1="36"
          x2="48"
          y2="98"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#D7192D" />
          <stop offset="100%" stopColor="#B31122" />
        </linearGradient>
        <linearGradient
          id={orangeGradId}
          x1="74"
          y1="34"
          x2="100"
          y2="98"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F5820B" />
          <stop offset="100%" stopColor="#D96A00" />
        </linearGradient>
        <linearGradient
          id={sproutGradId}
          x1="48"
          y1="42"
          x2="68"
          y2="108"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4CAF2C" />
          <stop offset="55%" stopColor="#2E7D1E" />
          <stop offset="100%" stopColor="#1B4F11" />
        </linearGradient>
        <linearGradient
          id={wordGradId}
          x1="78"
          y1="18"
          x2="78"
          y2="52"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#F5820B" />
          <stop offset="100%" stopColor="#D96A00" />
        </linearGradient>
      </defs>

      {isDark ? (
        <rect x="3" y={showSublabel ? 6 : 4} width="64" height="64" rx="18" fill="#FAFAF9" />
      ) : null}

      <g
        transform={
          isDark
            ? `translate(8 ${showSublabel ? 11 : 9}) scale(0.45)`
            : `translate(2 ${showSublabel ? 4 : 2}) scale(0.566667)`
        }
      >
        <path
          d="M58.8 31.8C60.8 18.8 72.2 13.4 92.6 11C89 25.2 80.2 33.2 66.2 31.2C63.2 30.8 60.8 31.1 58.8 31.8Z"
          fill={`url(#${leafGradId})`}
        />
        <path
          d="M56.2 38.4C40.4 31.2 21.4 42.2 20.6 64.6C19.8 86.8 36.2 98.4 52.6 93.8C40.8 92.2 29.4 82.4 30 64.6C30.6 47.4 42.6 37.2 56.2 38.4Z"
          fill={`url(#${redGradId})`}
        />
        <path
          d="M61 38.4C76.8 31.2 95.8 42.2 96.6 64.6C97.4 86.8 81 98.4 64.6 93.8C76.4 92.2 87.8 82.4 87.2 64.6C86.6 47.4 74.6 37.2 61 38.4Z"
          fill={`url(#${orangeGradId})`}
        />
        <path
          d="M64.2 41.4C67.4 49 65 57.8 57.8 62.2C54.6 64.2 53.4 66.6 53 69C49.4 62.2 52.6 54.2 59 49.8C61.4 48.2 63 45.4 64.2 41.4Z"
          fill={`url(#${sproutGradId})`}
        />
        <path
          d="M70.6 62.4C73 68.8 70.4 75.6 64.6 79.2C62.4 80.6 61.4 82.2 61 84C58.6 78.4 61.4 72.4 66.6 68.8C68.4 67.4 69.8 65.2 70.6 62.4Z"
          fill={`url(#${leafGradId})`}
        />
        <path
          d="M46.8 61.2C56.6 69.6 62 83.2 66 105.4C58.2 98.6 54 88.6 52.6 75.6C51.8 69.8 50 65.2 46.8 61.2Z"
          fill={`url(#${sproutGradId})`}
        />
      </g>

      <g
        transform={`translate(0 ${wordmarkOffsetY})`}
        fill={isDark ? '#FFFFFF' : `url(#${wordGradId})`}
      >
        <path d="M78 19H103.5V25.2H85.4V31.4H100.8V37.4H85.4V51H78V19Z" />
        <path d="M111.5 19H127.2C134.8 19 139.6 22.9 139.6 29.4C139.6 34.1 136.8 37.6 132.1 39L140.4 51H131.7L124.5 40H118.9V51H111.5V19ZM126.4 33.9C130.1 33.9 132.2 32.3 132.2 29.4C132.2 26.6 130.1 25.1 126.4 25.1H118.9V33.9H126.4Z" />
        <path d="M148 19H174.5V25.1H155.4V31.7H171.8V37.6H155.4V44.9H175V51H148V19Z" />
        <path d="M182.8 40.9H190.2C190.7 44.1 193.2 45.7 197.4 45.7C201.1 45.7 203.4 44.2 203.4 41.9C203.4 39.7 201.6 38.7 196.2 37.7L193.5 37.2C186.5 35.9 183.4 32.8 183.4 28.1C183.4 22.2 188.6 18.4 196.4 18.4C204.2 18.4 209.6 22.1 210.1 28.3H202.8C202.3 25.5 200.1 24.1 196.4 24.1C193 24.1 190.8 25.4 190.8 27.6C190.8 29.6 192.4 30.6 197.4 31.5L200.2 32C207.7 33.4 211 36.4 211 41.3C211 47.6 205.5 51.6 197.2 51.6C188.5 51.6 183.1 47.5 182.8 40.9Z" />
        <path d="M219.5 19H226.9V31.6H242.1V19H249.5V51H242.1V37.8H226.9V51H219.5V19Z" />
      </g>

      {showSublabel ? (
        <text
          x="79"
          y="63"
          fill={isDark ? '#E2F4D8' : '#2E7D1E'}
          fontFamily="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif"
          fontSize="10.5"
          fontWeight="700"
          letterSpacing="2.4"
        >
          SWALAYAN GROUP
        </text>
      ) : null}
    </svg>
  );
}

export default BrandLogo;
