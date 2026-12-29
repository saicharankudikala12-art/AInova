import { useId } from 'react';

interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = 'h-8 w-8' }: BrandMarkProps) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="4" y1="4" x2="36" y2="36" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="55%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="11"
        fill="#0d1226"
        stroke={`url(#${gradId})`}
        strokeWidth="1.5"
      />
      <path
        d="M20 7.5L23.5 16.5L32.5 20L23.5 23.5L20 32.5L16.5 23.5L7.5 20L16.5 16.5L20 7.5Z"
        fill={`url(#${gradId})`}
      />
      <circle cx="20" cy="20" r="2.2" fill="#f8fafc" />
    </svg>
  );
}
