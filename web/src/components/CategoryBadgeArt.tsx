import { useId } from 'react';

export type CategoryArtKey =
  | 'sembako'
  | 'makanan'
  | 'susu-minum'
  | 'buah-segar'
  | 'sayuran'
  | 'perawatan-diri'
  | 'rumah-tangga'
  | 'default';

export interface CategoryBadgeArtProps {
  category: string;
  size?: number;
  className?: string;
  label?: string;
}

export function resolveCategoryArtKey(category: string): CategoryArtKey {
  const normalized = category
    .trim()
    .toLowerCase()
    .replace(/&/g, ' ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

  if (
    normalized === 'cat-01' ||
    normalized.includes('sembako') ||
    normalized.includes('bahan-pokok')
  ) {
    return 'sembako';
  }
  if (
    normalized === 'cat-02' ||
    normalized.includes('makanan') ||
    normalized.includes('mi-instan')
  ) {
    return 'makanan';
  }
  if (normalized === 'cat-03' || normalized.includes('susu') || normalized.includes('minum')) {
    return 'susu-minum';
  }
  if (normalized === 'cat-04' || normalized.includes('buah')) {
    return 'buah-segar';
  }
  if (normalized === 'cat-05' || normalized.includes('sayur')) {
    return 'sayuran';
  }
  if (normalized === 'cat-06' || normalized.includes('perawatan')) {
    return 'perawatan-diri';
  }
  if (
    normalized === 'cat-07' ||
    normalized.includes('rumah-tangga') ||
    normalized.includes('kebersihan')
  ) {
    return 'rumah-tangga';
  }
  return 'default';
}

export function CategoryBadgeArt({ category, size = 56, className, label }: CategoryBadgeArtProps) {
  const uid = useId().replace(/:/g, '');
  const key = resolveCategoryArtKey(category);

  const tileBgId = `${uid}-tile-bg`;
  const tileSpecId = `${uid}-tile-spec`;
  const g1 = `${uid}-g1`;
  const g2 = `${uid}-g2`;
  const g3 = `${uid}-g3`;
  const g4 = `${uid}-g4`;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 56 56"
      width={size}
      height={size}
      fill="none"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={className}
    >
      <defs>
        <linearGradient id={tileBgId} x1="6" y1="4" x2="50" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F8FDF5" />
          <stop offset="55%" stopColor="#F2FAEE" />
          <stop offset="100%" stopColor="#E6F5DD" />
        </linearGradient>
        <radialGradient id={tileSpecId} cx="0.28" cy="0.22" r="0.65">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.82" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>

        {key === 'sembako' && (
          <>
            <linearGradient id={g1} x1="12" y1="18" x2="36" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF7EB" />
              <stop offset="55%" stopColor="#FFD48A" />
              <stop offset="100%" stopColor="#D96A00" />
            </linearGradient>
            <linearGradient id={g2} x1="32" y1="16" x2="45" y2="44" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5820B" />
              <stop offset="100%" stopColor="#B35400" />
            </linearGradient>
            <linearGradient id={g3} x1="18" y1="12" x2="29" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4CAF2C" />
              <stop offset="100%" stopColor="#2E7D1E" />
            </linearGradient>
          </>
        )}

        {key === 'makanan' && (
          <>
            <linearGradient id={g1} x1="12" y1="26" x2="44" y2="46" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5820B" />
              <stop offset="65%" stopColor="#D96A00" />
              <stop offset="100%" stopColor="#8F4300" />
            </linearGradient>
            <linearGradient id={g2} x1="15" y1="17" x2="41" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF7EB" />
              <stop offset="100%" stopColor="#FFD48A" />
            </linearGradient>
            <linearGradient id={g3} x1="28" y1="13" x2="40" y2="24" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4CAF2C" />
              <stop offset="100%" stopColor="#2E7D1E" />
            </linearGradient>
          </>
        )}

        {key === 'susu-minum' && (
          <>
            <linearGradient id={g1} x1="12" y1="14" x2="32" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="65%" stopColor="#F5F5F4" />
              <stop offset="100%" stopColor="#D6D3D1" />
            </linearGradient>
            <linearGradient id={g2} x1="14" y1="10" x2="31" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4CAF2C" />
              <stop offset="100%" stopColor="#2E7D1E" />
            </linearGradient>
            <linearGradient id={g3} x1="33" y1="18" x2="45" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD48A" />
              <stop offset="50%" stopColor="#F5820B" />
              <stop offset="100%" stopColor="#D96A00" />
            </linearGradient>
          </>
        )}

        {key === 'buah-segar' && (
          <>
            <radialGradient id={g1} cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#F04454" />
              <stop offset="55%" stopColor="#D7192D" />
              <stop offset="100%" stopColor="#990F1E" />
            </radialGradient>
            <radialGradient id={g2} cx="0.35" cy="0.3" r="0.7">
              <stop offset="0%" stopColor="#FFD48A" />
              <stop offset="48%" stopColor="#F5820B" />
              <stop offset="100%" stopColor="#D96A00" />
            </radialGradient>
            <linearGradient id={g3} x1="22" y1="9" x2="35" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4CAF2C" />
              <stop offset="100%" stopColor="#1B4F11" />
            </linearGradient>
          </>
        )}

        {key === 'sayuran' && (
          <>
            <linearGradient id={g1} x1="14" y1="19" x2="36" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5820B" />
              <stop offset="65%" stopColor="#D96A00" />
              <stop offset="100%" stopColor="#B35400" />
            </linearGradient>
            <radialGradient id={g2} cx="0.35" cy="0.3" r="0.72">
              <stop offset="0%" stopColor="#6EC44B" />
              <stop offset="55%" stopColor="#2E7D1E" />
              <stop offset="100%" stopColor="#1B4F11" />
            </radialGradient>
            <linearGradient id={g3} x1="26" y1="14" x2="43" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4CAF2C" />
              <stop offset="100%" stopColor="#1B4F11" />
            </linearGradient>
          </>
        )}

        {key === 'perawatan-diri' && (
          <>
            <linearGradient id={g1} x1="16" y1="19" x2="38" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="60%" stopColor="#E2F4D8" />
              <stop offset="100%" stopColor="#C6E9B2" />
            </linearGradient>
            <linearGradient id={g2} x1="22" y1="10" x2="34" y2="21" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4CAF2C" />
              <stop offset="100%" stopColor="#2E7D1E" />
            </linearGradient>
            <linearGradient id={g3} x1="33" y1="26" x2="45" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD48A" />
              <stop offset="100%" stopColor="#F5820B" />
            </linearGradient>
          </>
        )}

        {key === 'rumah-tangga' && (
          <>
            <linearGradient id={g1} x1="14" y1="20" x2="35" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#6EC44B" />
              <stop offset="55%" stopColor="#2E7D1E" />
              <stop offset="100%" stopColor="#1B4F11" />
            </linearGradient>
            <linearGradient id={g2} x1="19" y1="10" x2="36" y2="20" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FAFAF9" />
              <stop offset="100%" stopColor="#D6D3D1" />
            </linearGradient>
            <linearGradient id={g3} x1="32" y1="30" x2="46" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFD48A" />
              <stop offset="60%" stopColor="#F5820B" />
              <stop offset="100%" stopColor="#D96A00" />
            </linearGradient>
            <linearGradient id={g4} x1="38" y1="12" x2="46" y2="22" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FFF7EB" />
              <stop offset="100%" stopColor="#F5820B" />
            </linearGradient>
          </>
        )}

        {key === 'default' && (
          <>
            <linearGradient id={g1} x1="12" y1="22" x2="44" y2="45" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4CAF2C" />
              <stop offset="100%" stopColor="#1B4F11" />
            </linearGradient>
            <linearGradient id={g2} x1="18" y1="12" x2="38" y2="25" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#F5820B" />
              <stop offset="100%" stopColor="#D96A00" />
            </linearGradient>
          </>
        )}
      </defs>

      {/* Crisp #F2FAEE rounded-13px tile with subtle specular sheen */}
      <rect
        x="0.75"
        y="0.75"
        width="54.5"
        height="54.5"
        rx="13"
        fill={`url(#${tileBgId})`}
        stroke="#E2F4D8"
        strokeWidth="1.25"
      />
      <rect x="2" y="2" width="52" height="52" rx="12" fill={`url(#${tileSpecId})`} />

      {/* Warm ambient ground shadow */}
      <ellipse cx="28" cy="45.5" rx="15.5" ry="3.2" fill="#1B4F11" fillOpacity="0.12" />

      {key === 'sembako' && (
        <g>
          {/* Clay woven rice sack */}
          <path
            d="M17.5 17.5C15.5 14 17 11.5 23 11.5C29 11.5 30.5 14 28.5 17.5Z"
            fill={`url(#${g1})`}
          />
          <rect x="17.5" y="16.5" width="11" height="3.2" rx="1.6" fill={`url(#${g3})`} />
          <path
            d="M16.2 19.2C12.8 23.8 11.5 31.8 12.6 38.4C13.4 42.6 17.6 44.5 23.2 44.5C28.8 44.5 32.8 42.6 33.6 38.4C34.7 31.8 33.4 23.8 30 19.2H16.2Z"
            fill={`url(#${g1})`}
          />
          {/* Specular clay highlight on sack */}
          <path
            d="M17.2 22.8C15.2 26.8 14.8 32.4 15.6 37.2"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          {/* Rice emblem badge on sack */}
          <circle cx="23.2" cy="31.5" r="5.5" fill="#FAFAF9" fillOpacity="0.88" />
          <path
            d="M23.2 27.6C24.8 29.3 25 31.6 23.2 34.4C21.4 31.6 21.6 29.3 23.2 27.6Z"
            fill="#2E7D1E"
          />
          {/* Cooking oil bottle beside sack */}
          <rect x="35.5" y="15" width="5" height="3.5" rx="1.4" fill="#2E7D1E" />
          <path
            d="M35.4 18.5H40.6L42.8 23.5V41.5C42.8 43.2 41.4 44.5 39.7 44.5H36.3C34.6 44.5 33.2 43.2 33.2 41.5V23.5L35.4 18.5Z"
            fill={`url(#${g2})`}
          />
          <path
            d="M35.6 24.5V39"
            stroke="#FFF7EB"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
        </g>
      )}

      {key === 'makanan' && (
        <g>
          {/* Chopsticks */}
          <path d="M30 12L44 19.5" stroke="#78716C" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M28 15.5L43 22.5" stroke="#57534E" strokeWidth="2.2" strokeLinecap="round" />
          {/* Noodle mound */}
          <ellipse cx="28" cy="26.5" rx="13.5" ry="6.2" fill={`url(#${g2})`} />
          <path
            d="M18.5 26C20.5 23.5 23.5 23.5 25.5 25.5C27.5 27.5 30.5 27.5 32.5 25.2C34.2 23.5 36.2 23.8 37.5 25.5"
            stroke="#D96A00"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
          {/* Fresh bokchoy garnish */}
          <path
            d="M31.5 24.2C32.2 19.4 36.6 17.6 40.5 18.8C39.6 22.8 36.2 25.4 31.5 24.2Z"
            fill={`url(#${g3})`}
          />
          {/* Red chili slice accent */}
          <circle cx="22.5" cy="23.8" r="2.2" fill="#D7192D" />
          {/* Warm orange clay bowl */}
          <path
            d="M12.5 27.2H43.5C43.2 36.8 36.8 43.2 28 43.2C19.2 43.2 12.8 36.8 12.5 27.2Z"
            fill={`url(#${g1})`}
          />
          <rect x="21" y="42.2" width="14" height="2.8" rx="1.4" fill="#8F4300" />
          {/* Bowl specular sheen */}
          <path
            d="M16.2 31C16.8 34.8 19.2 37.8 22.6 39.2"
            stroke="#FFF7EB"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeOpacity="0.6"
          />
        </g>
      )}

      {key === 'susu-minum' && (
        <g>
          {/* Milk carton */}
          <path d="M16.5 13H28.5L31.5 19.5H13.5L16.5 13Z" fill={`url(#${g2})`} />
          <rect x="16.5" y="10.8" width="12" height="2.8" rx="1.2" fill="#2E7D1E" />
          <rect x="13.5" y="19.5" width="18" height="25" rx="3.2" fill={`url(#${g1})`} />
          {/* Carton green band & drop */}
          <rect x="13.5" y="27.5" width="18" height="8" fill="#E2F4D8" />
          <path
            d="M22.5 29C24.2 31 24.5 32.6 22.5 34.2C20.5 32.6 20.8 31 22.5 29Z"
            fill="#2E7D1E"
          />
          {/* Specular highlight on carton */}
          <path
            d="M16.4 22.5V41"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          {/* Chilled juice bottle */}
          <rect x="35.8" y="16.5" width="5.4" height="3.2" rx="1.3" fill="#D7192D" />
          <path
            d="M35.8 19.7H41.2L43.2 24.4V41.5C43.2 43.2 41.8 44.5 40.1 44.5H36.9C35.2 44.5 33.8 43.2 33.8 41.5V24.4L35.8 19.7Z"
            fill={`url(#${g3})`}
          />
          <path
            d="M36.3 25.5V39.5"
            stroke="#FFFFFF"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
        </g>
      )}

      {key === 'buah-segar' && (
        <g>
          {/* Fresh leaf on top */}
          <path
            d="M25.5 18.8C26 13.4 30.8 10.6 37.5 10.8C36 15.8 31.8 19.2 25.5 18.8Z"
            fill={`url(#${g3})`}
          />
          {/* Clay red apple */}
          <path
            d="M25 20.2C18.5 18.2 12.2 23.2 12.8 31.6C13.4 39.2 18.2 44.4 23.4 43.8C24.6 43.7 25.4 43.2 26.2 43.2C27 43.2 27.8 43.7 29 43.8C34.2 44.4 39 39.2 39.6 31.6C40.2 23.2 33.9 18.2 27.4 20.2C26.6 20.5 25.8 20.5 25 20.2Z"
            fill={`url(#${g1})`}
          />
          {/* Apple specular highlight */}
          <ellipse
            cx="19.5"
            cy="27.2"
            rx="2.6"
            ry="5"
            transform="rotate(-18 19.5 27.2)"
            fill="#FFFFFF"
            fillOpacity="0.45"
          />
          {/* Sunny orange half in front-right */}
          <circle cx="36.5" cy="36.5" r="8.2" fill={`url(#${g2})`} />
          <circle cx="36.5" cy="36.5" r="6" fill="#FFF7EB" fillOpacity="0.92" />
          <path
            d="M36.5 31.5V41.5M31.5 36.5H41.5M33 33L40 40M40 33L33 40"
            stroke="#F5820B"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
          <circle cx="36.5" cy="36.5" r="1.4" fill="#FFF7EB" />
        </g>
      )}

      {key === 'sayuran' && (
        <g>
          {/* Leafy broccoli / cabbage cluster behind */}
          <circle cx="34.5" cy="24.5" r="7.5" fill={`url(#${g2})`} />
          <circle cx="27.5" cy="22.5" r="6.2" fill={`url(#${g2})`} />
          <circle cx="38" cy="31.5" r="6.4" fill={`url(#${g3})`} />
          <path
            d="M28.5 33.5H36.5L35 43.5C34.8 44.2 34.2 44.6 33.4 44.6H31.6C30.8 44.6 30.2 44.2 30 43.5L28.5 33.5Z"
            fill="#C6E9B2"
          />
          {/* Carrot frond */}
          <path
            d="M17.2 19.5C14.8 14.5 16.5 11.2 20.5 12.2C20.8 15.2 19.6 17.8 17.2 19.5Z"
            fill="#4CAF2C"
          />
          <path
            d="M19.8 19.8C20.2 14.2 24 12.2 27.2 14.2C25.6 17.4 23 19.2 19.8 19.8Z"
            fill="#2E7D1E"
          />
          {/* Soft-3D carrot */}
          <path
            d="M14.2 23.2C14.8 19.2 20.6 18 23.4 21.4L30.8 40.8C31.5 42.6 29.8 44.4 28 43.6L16.2 32.8C14.4 30.6 13.7 26.8 14.2 23.2Z"
            fill={`url(#${g1})`}
          />
          <path
            d="M17.2 24.4L23.5 35.8"
            stroke="#FFF7EB"
            strokeWidth="2"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />
          <path
            d="M18.8 25.5L21.8 24.2M21.4 30.6L24.2 29.4"
            stroke="#8F4300"
            strokeWidth="1.3"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
        </g>
      )}

      {key === 'perawatan-diri' && (
        <g>
          {/* Pump dispenser head */}
          <path
            d="M20.5 12.5H31.5C32.5 12.5 33.2 13.2 33.2 14.2V15.4H24.2V19.5H21.2V14.2C21.2 13.2 20.9 12.5 20.5 12.5Z"
            fill={`url(#${g2})`}
          />
          <rect x="20.2" y="18.5" width="9.6" height="3.2" rx="1.4" fill="#2E7D1E" />
          {/* Soft-3D clay lotion bottle */}
          <rect x="14.5" y="21.2" width="21" height="23.3" rx="6.5" fill={`url(#${g1})`} />
          <path
            d="M18 25V40.2"
            stroke="#FFFFFF"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeOpacity="0.85"
          />
          {/* Botanical leaf emblem on bottle */}
          <path
            d="M22.5 35.5C22.8 30.8 26.5 28.4 30.8 28.8C29.8 33.2 26.6 35.8 22.5 35.5Z"
            fill="#2E7D1E"
          />
          {/* Warm orange soap bar / accent */}
          <rect x="32.5" y="32.8" width="11.5" height="11.5" rx="4.2" fill={`url(#${g3})`} />
          <path
            d="M35.5 36H40.5"
            stroke="#FFF7EB"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
          {/* Clean bubble */}
          <circle cx="40.5" cy="22.5" r="3.4" fill="#FFFFFF" stroke="#C6E9B2" strokeWidth="1.3" />
          <circle cx="35.5" cy="17" r="2" fill="#FFFFFF" stroke="#C6E9B2" strokeWidth="1.1" />
        </g>
      )}

      {key === 'rumah-tangga' && (
        <g>
          {/* Spray nozzle */}
          <path
            d="M18.5 12.8H29.8C31.4 12.8 32.6 13.8 32.8 15.3L33 17H21.2V20.5H18.5V12.8Z"
            fill={`url(#${g2})`}
          />
          <rect x="29.8" y="13.4" width="3.8" height="3.2" rx="1" fill="#F5820B" />
          <path d="M27.5 17L29.5 20.2" stroke="#78716C" strokeWidth="1.8" strokeLinecap="round" />
          {/* Spray bottle body */}
          <path
            d="M17.8 20.5H27.2L30.8 26.8V41C30.8 43 29.2 44.5 27.2 44.5H17.8C15.8 44.5 14.2 43 14.2 41V26.8L17.8 20.5Z"
            fill={`url(#${g1})`}
          />
          <rect
            x="17.5"
            y="29"
            width="10"
            height="8.5"
            rx="2.2"
            fill="#F2FAEE"
            fillOpacity="0.92"
          />
          <path
            d="M17.2 24.2L16.8 39.2"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeOpacity="0.45"
          />
          {/* Warm orange cleaning sponge */}
          <rect x="31.5" y="33.5" width="13" height="11" rx="3.4" fill={`url(#${g3})`} />
          <rect x="31.5" y="33.5" width="13" height="3.2" rx="1.6" fill="#2E7D1E" />
          <circle cx="35.5" cy="40.2" r="1.1" fill="#B35400" fillOpacity="0.45" />
          <circle cx="40.2" cy="39.5" r="1.2" fill="#B35400" fillOpacity="0.45" />
          {/* Clean sparkle */}
          <path
            d="M40.5 14.5L41.6 17.6L44.7 18.7L41.6 19.8L40.5 22.9L39.4 19.8L36.3 18.7L39.4 17.6L40.5 14.5Z"
            fill={`url(#${g4})`}
          />
        </g>
      )}

      {key === 'default' && (
        <g>
          {/* Fallback Fresh shopping basket */}
          <path
            d="M19 24L24 14.5H32L37 24"
            stroke={`url(#${g2})`}
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M13 24.5H43L40.2 41.2C39.8 43.2 38.1 44.5 36.1 44.5H19.9C17.9 44.5 16.2 43.2 15.8 41.2L13 24.5Z"
            fill={`url(#${g1})`}
          />
          <path
            d="M21 29.5V39M28 29.5V39M35 29.5V39"
            stroke="#F2FAEE"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />
        </g>
      )}
    </svg>
  );
}

export default CategoryBadgeArt;
