'use client';

/**
 * Custom geometric AgriMart brand mark combining an architectural "A" crop-furrow
 * frame with a twin rising sprout in AgriMart's ink-navy and saffron palette.
 */
export default function BrandLogo({ className = 'w-9 h-9', showBadge = true }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {showBadge && (
        <>
          <rect width="40" height="40" rx="11" fill="#0B1B30" />
          <rect
            x="0.75"
            y="0.75"
            width="38.5"
            height="38.5"
            rx="10.25"
            stroke="white"
            strokeOpacity="0.1"
            strokeWidth="1.5"
          />
        </>
      )}

      {/* Architectural "A" furrow legs & horizon */}
      <path
        d="M10.5 30.5L17.6 17.8M29.5 30.5L22.4 17.8"
        stroke="#FFFFFF"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.2 26.2C17.8 24.5 22.2 24.5 25.8 26.2"
        stroke="#FFFFFF"
        strokeWidth="2.4"
        strokeLinecap="round"
      />

      {/* Rising sprout stem */}
      <path
        d="M20 24.8V13.8"
        stroke="#FF9F43"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Left leaf */}
      <path
        d="M20 16.4C15.8 16.4 13 13.6 13.2 9.4C17.4 9.2 20 12 20 16.4Z"
        fill="#E27B12"
      />

      {/* Right leaf */}
      <path
        d="M20 14.4C20 10.4 22.8 7.6 27 7.8C27.2 12 24.4 14.8 20 14.4Z"
        fill="#FF9F43"
      />
    </svg>
  );
}
