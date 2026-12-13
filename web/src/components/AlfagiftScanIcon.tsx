interface AlfagiftScanIconProps {
  size?: number;
  className?: string;
}

export function AlfagiftScanIcon({ size = 20, className }: AlfagiftScanIconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      {/* 4 corner viewfinder brackets (Alfagift scanner silhouette) */}
      <path d="M3.5 8V5.8A2.3 2.3 0 0 1 5.8 3.5H8" />
      <path d="M16 3.5h2.2a2.3 2.3 0 0 1 2.3 2.3V8" />
      <path d="M20.5 16v2.2a2.3 2.3 0 0 1-2.3 2.3H16" />
      <path d="M8 20.5H5.8a2.3 2.3 0 0 1-2.3-2.3V16" />
      {/* Barcode bars inside frame */}
      <path d="M7.5 8v8" strokeWidth={1.8} />
      <path d="M10.5 8v8" strokeWidth={1.5} />
      <path d="M13.5 8v8" strokeWidth={2.1} />
      <path d="M16.5 8v8" strokeWidth={1.5} />
      {/* Crisp center laser scan beam */}
      <path d="M4.5 12h15" strokeWidth={1.9} />
    </svg>
  );
}

export default AlfagiftScanIcon;
