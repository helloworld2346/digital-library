export function CircuitDivider({
  idPrefix = 'circuit',
  className = 'mt-2 h-[22px] w-full overflow-visible',
}: {
  idPrefix?: string;
  className?: string;
}) {
  const leftId = `${idPrefix}-trace-left`;
  const rightId = `${idPrefix}-trace-right`;

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 320 22"
      fill="none"
      className={className}
    >
      <defs>
        <linearGradient
          id={leftId}
          x1="160"
          y1="11"
          x2="6"
          y2="5"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#B91C1C" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#D97706" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0.1" />
        </linearGradient>
        <linearGradient
          id={rightId}
          x1="160"
          y1="11"
          x2="314"
          y2="5"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#B91C1C" stopOpacity="0.72" />
          <stop offset="55%" stopColor="#D97706" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#D97706" stopOpacity="0.1" />
        </linearGradient>
      </defs>

      {/* Left Primary & Secondary Stepped PCB Traces */}
      <path
        d="M160 11 L118 11 L111 5 L52 5 L46 9 L8 9"
        stroke={`url(#${leftId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M142 11 L135 17 L76 17 L70 13 L26 13"
        stroke="#D97706"
        strokeOpacity="0.3"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Right Primary & Secondary Stepped PCB Traces */}
      <path
        d="M160 11 L202 11 L209 5 L268 5 L274 9 L312 9"
        stroke={`url(#${rightId})`}
        strokeWidth="1.25"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M178 11 L185 17 L244 17 L250 13 L294 13"
        stroke="#D97706"
        strokeOpacity="0.3"
        strokeWidth="0.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Micro Tick Marks / Bus Pins */}
      <line x1="90" y1="2.5" x2="90" y2="7.5" stroke="#B91C1C" strokeOpacity="0.32" strokeWidth="1" />
      <line x1="86" y1="2.5" x2="86" y2="7.5" stroke="#B91C1C" strokeOpacity="0.22" strokeWidth="1" />
      <line x1="230" y1="2.5" x2="230" y2="7.5" stroke="#B91C1C" strokeOpacity="0.32" strokeWidth="1" />
      <line x1="234" y1="2.5" x2="234" y2="7.5" stroke="#B91C1C" strokeOpacity="0.22" strokeWidth="1" />

      {/* Intermediate & Endpoint Via Pads */}
      <circle cx="118" cy="11" r="1.8" fill="#FFFFFF" stroke="#B91C1C" strokeOpacity="0.65" strokeWidth="1" />
      <circle cx="202" cy="11" r="1.8" fill="#FFFFFF" stroke="#B91C1C" strokeOpacity="0.65" strokeWidth="1" />
      <circle cx="52" cy="5" r="1.6" fill="#FFFFFF" stroke="#D97706" strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="268" cy="5" r="1.6" fill="#FFFFFF" stroke="#D97706" strokeOpacity="0.55" strokeWidth="1" />
      <circle cx="8" cy="9" r="1.75" fill="#D97706" fillOpacity="0.45" />
      <circle cx="312" cy="9" r="1.75" fill="#D97706" fillOpacity="0.45" />
      <circle cx="26" cy="13" r="1.3" fill="#D97706" fillOpacity="0.35" />
      <circle cx="294" cy="13" r="1.3" fill="#D97706" fillOpacity="0.35" />

      {/* Center Emitter IC Node */}
      <rect
        x="154.5"
        y="5.5"
        width="11"
        height="11"
        rx="2"
        transform="rotate(45 160 11)"
        fill="#FFFFFF"
        stroke="#B91C1C"
        strokeOpacity="0.35"
        strokeWidth="1"
      />
      <rect
        x="157"
        y="8"
        width="6"
        height="6"
        rx="1"
        transform="rotate(45 160 11)"
        fill="#B91C1C"
      />

      {/* Primary Center-Outward Dotlights */}
      <circle r="2.2" fill="#B91C1C">
        <animateMotion
          dur="2.8s"
          repeatCount="indefinite"
          path="M160 11 L118 11 L111 5 L52 5 L46 9 L8 9"
        />
        <animate
          attributeName="opacity"
          values="0;1;1;0"
          keyTimes="0;0.12;0.82;1"
          dur="2.8s"
          repeatCount="indefinite"
        />
      </circle>
      <circle r="2.2" fill="#D97706">
        <animateMotion
          dur="2.8s"
          repeatCount="indefinite"
          path="M160 11 L202 11 L209 5 L268 5 L274 9 L312 9"
        />
        <animate
          attributeName="opacity"
          values="0;1;1;0"
          keyTimes="0;0.12;0.82;1"
          dur="2.8s"
          repeatCount="indefinite"
        />
      </circle>

      {/* Secondary Staggered Center-Outward Dotlights */}
      <circle r="1.6" fill="#D97706">
        <animateMotion
          dur="2.8s"
          begin="1.35s"
          repeatCount="indefinite"
          path="M142 11 L135 17 L76 17 L70 13 L26 13"
        />
        <animate
          attributeName="opacity"
          values="0;0.9;0.9;0"
          keyTimes="0;0.15;0.82;1"
          dur="2.8s"
          begin="1.35s"
          repeatCount="indefinite"
        />
      </circle>
      <circle r="1.6" fill="#B91C1C">
        <animateMotion
          dur="2.8s"
          begin="1.35s"
          repeatCount="indefinite"
          path="M178 11 L185 17 L244 17 L250 13 L294 13"
        />
        <animate
          attributeName="opacity"
          values="0;0.9;0.9;0"
          keyTimes="0;0.15;0.82;1"
          dur="2.8s"
          begin="1.35s"
          repeatCount="indefinite"
        />
      </circle>
    </svg>
  );
}
