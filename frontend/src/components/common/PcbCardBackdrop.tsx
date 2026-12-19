import { useId } from 'react';

export function PcbCardBackdrop() {
  const uid = useId().replace(/:/g, '');
  const gradId = `pcb-bg-${uid}`;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      viewBox="0 0 260 420"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#B91C1C" stopOpacity="0.1" />
          <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.12" />
          <stop offset="100%" stopColor="#B91C1C" stopOpacity="0.06" />
        </linearGradient>
      </defs>

      {/* Subtle diagonal PCB traces from bottom-left to top-right */}
      <path d="M-10 380 L75 295 V210 L145 140 H220 L270 90" stroke={`url(#${gradId})`} strokeWidth="1.2" />
      <path d="M20 425 L105 340 H165 L225 280 V185 L275 135" stroke={`url(#${gradId})`} strokeWidth="1" />
      <path d="M-10 260 L55 195 H115 L175 135 V45 L220 0" stroke={`url(#${gradId})`} strokeWidth="0.9" strokeDasharray="4 4" />

      {/* Quiet background signal pulses */}
      <path
        d="M-10 380 L75 295 V210 L145 140 H220 L270 90"
        stroke="#D97706"
        strokeOpacity="0.28"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeDasharray="14 340"
      >
        <animate attributeName="stroke-dashoffset" from="14" to="-340" dur="5.5s" repeatCount="indefinite" />
      </path>
      <path
        d="M20 425 L105 340 H165 L225 280 V185 L275 135"
        stroke="#B91C1C"
        strokeOpacity="0.24"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="12 340"
      >
        <animate attributeName="stroke-dashoffset" from="12" to="-340" dur="6.8s" repeatCount="indefinite" />
      </path>

      {/* Subtle PCB pads & vias */}
      <rect x="72" y="207" width="6" height="6" rx="1" fill="#B91C1C" fillOpacity="0.12" />
      <rect x="142" y="137" width="6" height="6" rx="1" fill="#D4AF37" fillOpacity="0.18" />
      <circle cx="165" cy="340" r="3" fill="#FFFDF7" stroke="#D4AF37" strokeOpacity="0.25" strokeWidth="1.2" />
      <circle cx="115" cy="195" r="2.5" fill="#B91C1C" fillOpacity="0.15" />
    </svg>
  );
}
