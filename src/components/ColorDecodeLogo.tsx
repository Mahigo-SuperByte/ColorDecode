import React from 'react';

interface ColorDecodeLogoProps {
  size?: number;
  showWordmark?: boolean;
  className?: string;
}

export const ColorDecodeLogo: React.FC<ColorDecodeLogoProps> = ({
  size = 32,
  showWordmark = true,
  className = '',
}) => {
  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 32 32"
        width={size}
        height={size}
        aria-hidden="true"
        className="shrink-0 drop-shadow-[0_2px_6px_rgba(79,70,229,0.22)]"
      >
        <rect width="32" height="32" rx="7" fill="#0F172A" />
        <rect x="4" y="4" width="7" height="7" rx="1.4" fill="#00E5FF" />
        <rect x="12.5" y="4" width="7" height="7" rx="1.4" fill="#EF4444" />
        <rect x="21" y="4" width="7" height="7" rx="1.4" fill="#FACC15" />
        <rect x="4" y="12.5" width="7" height="7" rx="1.4" fill="#22C55E" />
        <rect x="12.5" y="12.5" width="7" height="7" rx="1.4" fill="#FFFFFF" />
        <rect x="21" y="12.5" width="7" height="7" rx="1.4" fill="#E879F9" />
        <rect x="4" y="21" width="7" height="7" rx="1.4" fill="#38BDF8" />
        <rect x="12.5" y="21" width="7" height="7" rx="1.4" fill="#FACC15" />
        <rect x="21" y="21" width="7" height="7" rx="1.4" fill="#00E5FF" />
      </svg>
      {showWordmark && (
        <span className="font-[family-name:var(--font-display)] text-[19px] sm:text-[21px] font-extrabold tracking-[-0.03em] leading-none whitespace-nowrap">
          <span className="brand-gradient-text">Color</span>
          <span className="text-[#0F172A]">Decode</span>
        </span>
      )}
    </span>
  );
};
