import { useId } from 'react';

const CIRCUIT_PATH = 'M0 10 H52 L60 3 H198 L205 8 H292';

export function TechHeaderLine() {
  const uid = useId().replace(/:/g, '');
  const gradId = `tech-grad-${uid}`;
  const glowId = `tech-glow-${uid}`;

  return (
    <div className="relative mt-2 flex h-4 w-full items-center" aria-hidden="true">
      <svg
        className="h-[16px] w-full overflow-visible"
        viewBox="0 0 300 16"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B91C1C" />
            <stop offset="22%" stopColor="#D4AF37" />
            <stop offset="78%" stopColor="#D4AF37" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#D4AF37" stopOpacity="0.28" />
          </linearGradient>

          <filter id={glowId} x="-30%" y="-120%" width="160%" height="340%">
            <feGaussianBlur stdDeviation="1.8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Secondary lower & upper branching PCB traces */}
        <path
          d="M0 13.5 H40 L46 10"
          stroke="#B91C1C"
          strokeOpacity="0.35"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M14 13.5 L18 15.5 H68 L74 11.5"
          stroke="#D4AF37"
          strokeOpacity="0.35"
          strokeWidth="0.9"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M72 3 L78 8 H138 L143 5.5 H176"
          stroke="#D4AF37"
          strokeOpacity="0.4"
          strokeWidth="0.9"
          strokeDasharray="2.5 2.5"
          vectorEffect="non-scaling-stroke"
        />
        <path
          d="M218 8 L224 12.5 H268"
          stroke="#D4AF37"
          strokeOpacity="0.32"
          strokeWidth="0.9"
          vectorEffect="non-scaling-stroke"
        />

        {/* Microchip solder pads & hollow PCB vias */}
        <rect x="50" y="8.6" width="3.4" height="2.6" fill="#B91C1C" fillOpacity="0.7" />
        <rect x="136" y="6.7" width="3" height="2.4" fill="#D4AF37" fillOpacity="0.6" />
        <rect x="196" y="1.7" width="3.2" height="2.5" fill="#D4AF37" fillOpacity="0.75" />
        <rect x="268" y="11.2" width="3" height="2.4" fill="#D4AF37" fillOpacity="0.5" />
        <circle cx="74" cy="11.5" r="1.4" fill="#FFFDF7" stroke="#D4AF37" strokeWidth="0.9" />
        <circle cx="176" cy="5.5" r="1.4" fill="#FFFDF7" stroke="#D4AF37" strokeWidth="0.9" />

        {/* Main stepped tech circuit trace */}
        <path
          d={CIRCUIT_PATH}
          stroke={`url(#${gradId})`}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />

        {/* Glowing amber-gold dot light riding along the exact circuit path */}
        <path
          d={CIRCUIT_PATH}
          stroke="#F59E0B"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="6 330"
          vectorEffect="non-scaling-stroke"
          filter={`url(#${glowId})`}
        >
          <animate
            attributeName="stroke-dashoffset"
            values="6;-296;6"
            keyTimes="0;0.5;1"
            calcMode="spline"
            keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
            dur="3.6s"
            repeatCount="indefinite"
          />
        </path>

        {/* Bright white-gold core of the moving dot light */}
        <path
          d={CIRCUIT_PATH}
          stroke="#FFFBEB"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeDasharray="2 334"
          vectorEffect="non-scaling-stroke"
        >
          <animate
            attributeName="stroke-dashoffset"
            values="4;-298;4"
            keyTimes="0;0.5;1"
            calcMode="spline"
            keySplines="0.45 0 0.55 1;0.45 0 0.55 1"
            dur="3.6s"
            repeatCount="indefinite"
          />
        </path>
      </svg>

      {/* Right pulsing double-ring terminal node */}
      <span className="relative flex h-3 w-3 shrink-0 items-center justify-center">
        <span className="absolute h-2.5 w-2.5 animate-ping rounded-full bg-[#F59E0B]/35" />
        <span className="relative h-1.5 w-1.5 rounded-full bg-[#D4AF37] ring-2 ring-[#D4AF37]/35" />
      </span>
    </div>
  );
}
