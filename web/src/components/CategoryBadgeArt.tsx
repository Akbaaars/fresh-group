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

const CATEGORY_3D_ASSET: Record<Exclude<CategoryArtKey, 'default'>, string> = {
  sembako: '/assets/categories/cat-3d-sembako.jpg',
  makanan: '/assets/categories/cat-3d-makanan.jpg',
  'susu-minum': '/assets/categories/cat-3d-susu-minum.jpg',
  'buah-segar': '/assets/categories/cat-3d-buah-segar.jpg',
  sayuran: '/assets/categories/cat-3d-sayuran.jpg',
  'perawatan-diri': '/assets/categories/cat-3d-perawatan-diri.jpg',
  'rumah-tangga': '/assets/categories/cat-3d-rumah-tangga.jpg',
};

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
  const key = resolveCategoryArtKey(category);

  if (key !== 'default') {
    return (
      <img
        src={CATEGORY_3D_ASSET[key]}
        alt={label ?? ''}
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        aria-hidden={label ? undefined : true}
        className={`fcat-3d-img${className ? ` ${className}` : ''}`}
      />
    );
  }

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
      <rect
        x="0.75"
        y="0.75"
        width="54.5"
        height="54.5"
        rx="13"
        fill="#F4FBF0"
        stroke="#E2F4D8"
        strokeWidth="1.25"
      />
      <path
        d="M19 24L24 14.5H32L37 24"
        stroke="#F5820B"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M13 24.5H43L40.2 41.2C39.8 43.2 38.1 44.5 36.1 44.5H19.9C17.9 44.5 16.2 43.2 15.8 41.2L13 24.5Z"
        fill="#2E7D1E"
      />
      <path
        d="M21 29.5V39M28 29.5V39M35 29.5V39"
        stroke="#F2FAEE"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
}

export default CategoryBadgeArt;
