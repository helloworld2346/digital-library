export function TopHeaderBanner() {
  return (
    <div className="relative overflow-hidden bg-gradient-to-r from-[#6E0C11] via-[#961920] to-[#630A0F] text-white">
      {/* Fine Tech Coordinate Grid + Ambient Gold Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-35"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(253, 224, 71, 0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(253, 224, 71, 0.06) 1px, transparent 1px), radial-gradient(circle at 20% 50%, rgba(245, 158, 11, 0.16), transparent 42%), radial-gradient(circle at 80% 50%, rgba(245, 158, 11, 0.14), transparent 42%)",
          backgroundSize: "28px 28px, 28px 28px, 100% 100%, 100% 100%",
        }}
      />

      {/* Center Heritage Trong Dong + Holographic Hexagonal Matrix & Starburst Nodes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2"
      >
        {/* Radiant Golden Core Halo */}
        <div className="absolute left-1/2 top-1/2 h-[360px] w-[360px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(253,224,71,0.22)_0%,rgba(245,158,11,0.08)_45%,transparent_72%)]" />

        <img
          src="/assets/trong-dong.png"
          alt=""
          className="relative h-[680px] w-[680px] sm:h-[800px] sm:w-[800px] select-none object-contain opacity-[0.3] mix-blend-screen"
        />

        {/* Outer Counter-Rotating Tech Arc & Hexagonal Frame */}
        <svg
          className="absolute left-1/2 top-1/2 h-[420px] w-[420px] -translate-x-1/2 -translate-y-1/2 text-[#FDE047]"
          viewBox="0 0 240 240"
          fill="none"
        >
          {/* Hexagonal Hologram Frame 1 */}
          <polygon
            points="120,8 217,64 217,176 120,232 23,176 23,64"
            stroke="#FDE047"
            strokeOpacity="0.28"
            strokeWidth="1"
          />
          {/* Rotated Hexagonal Hologram Frame 2 (12-point Star Matrix) */}
          <polygon
            points="120,8 217,64 217,176 120,232 23,176 23,64"
            stroke="#F59E0B"
            strokeOpacity="0.24"
            strokeWidth="1"
            transform="rotate(30 120 120)"
          />

          {/* Bright Rotating Energy Arcs */}
          <g className="origin-center animate-[spin_28s_linear_infinite]">
            <circle
              cx="120"
              cy="120"
              r="96"
              stroke="#FDE047"
              strokeOpacity="0.5"
              strokeWidth="1.4"
              strokeDasharray="48 28 14 28"
            />
            <circle cx="120" cy="24" r="2.8" fill="#FFFBEB" />
            <circle cx="216" cy="120" r="2.4" fill="#FDE047" />
            <circle cx="120" cy="216" r="2.8" fill="#FFFBEB" />
            <circle cx="24" cy="120" r="2.4" fill="#FDE047" />
          </g>

          {/* 12-Point Glowing Starburst Nodes */}
          <g opacity="0.75">
            <circle cx="120" cy="8" r="2.5" fill="#FDE047" />
            <circle cx="217" cy="64" r="2.2" fill="#FDE047" />
            <circle cx="217" cy="176" r="2.2" fill="#FDE047" />
            <circle cx="120" cy="232" r="2.5" fill="#FDE047" />
            <circle cx="23" cy="176" r="2.2" fill="#FDE047" />
            <circle cx="23" cy="64" r="2.2" fill="#FDE047" />
          </g>
        </svg>
      </div>

      {/* Left Detailed Multi-Bus PCB Circuit & Data Pulse */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 hidden h-full w-[340px] text-[#FCD34D]/30 lg:block"
        viewBox="0 0 340 160"
        fill="none"
        preserveAspectRatio="xMinYMid slice"
      >
        <path d="M0 24H98L122 48H214" stroke="currentColor" strokeWidth="1.2" />
        <path
          d="M0 32H92L116 56H188"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />
        <path
          d="M0 78H64L84 58H156"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <path
          d="M0 116H82L104 94H198"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M0 134H112L134 112H232"
          stroke="currentColor"
          strokeOpacity="0.6"
          strokeWidth="1"
        />

        <path
          d="M0 24H98L122 48H214"
          stroke="#FDE047"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="16 260"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="16"
            to="-260"
            dur="3.2s"
            repeatCount="indefinite"
          />
        </path>
        <path
          d="M0 116H82L104 94H198"
          stroke="#FDE047"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="14 260"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="14"
            to="-260"
            dur="4s"
            repeatCount="indefinite"
          />
        </path>

        <rect
          x="214"
          y="45"
          width="6"
          height="6"
          rx="1"
          fill="#FDE047"
          fillOpacity="0.85"
        />
        <rect
          x="198"
          y="91"
          width="6"
          height="6"
          rx="1"
          fill="#FDE047"
          fillOpacity="0.75"
        />
        <circle cx="156" cy="58" r="2.5" fill="#FDE047" fillOpacity="0.8" />
        <circle cx="232" cy="112" r="2.5" fill="#FDE047" fillOpacity="0.65" />
      </svg>

      {/* Right Detailed Multi-Bus PCB Circuit & Data Pulse */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute right-0 top-0 hidden h-full w-[340px] text-[#FCD34D]/30 lg:block"
        viewBox="0 0 340 160"
        fill="none"
        preserveAspectRatio="xMaxYMid slice"
      >
        <path
          d="M340 24H242L218 48H126"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M340 32H248L224 56H152"
          stroke="currentColor"
          strokeOpacity="0.55"
          strokeWidth="0.9"
        />
        <path
          d="M340 78H276L256 58H184"
          stroke="currentColor"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <path
          d="M340 116H258L236 94H142"
          stroke="currentColor"
          strokeWidth="1.2"
        />
        <path
          d="M340 134H228L206 112H108"
          stroke="currentColor"
          strokeOpacity="0.6"
          strokeWidth="1"
        />

        <path
          d="M340 24H242L218 48H126"
          stroke="#FDE047"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="16 260"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="16"
            to="-260"
            dur="3.5s"
            repeatCount="indefinite"
          />
        </path>
        <path
          d="M340 116H258L236 94H142"
          stroke="#FDE047"
          strokeWidth="2"
          strokeLinecap="round"
          strokeDasharray="14 260"
        >
          <animate
            attributeName="stroke-dashoffset"
            from="14"
            to="-260"
            dur="3.8s"
            repeatCount="indefinite"
          />
        </path>

        <rect
          x="120"
          y="45"
          width="6"
          height="6"
          rx="1"
          fill="#FDE047"
          fillOpacity="0.85"
        />
        <rect
          x="136"
          y="91"
          width="6"
          height="6"
          rx="1"
          fill="#FDE047"
          fillOpacity="0.75"
        />
        <circle cx="184" cy="58" r="2.5" fill="#FDE047" fillOpacity="0.8" />
        <circle cx="108" cy="112" r="2.5" fill="#FDE047" fillOpacity="0.65" />
      </svg>

      {/* Double Gold Decorative Border Frame with Corner Accents (Taller Height) */}
      <div className="relative z-10 mx-auto max-w-[1440px] px-3 py-4 sm:px-6 sm:py-5 lg:px-10 lg:py-6">
        <div className="relative border border-[#D4AF37]/65 bg-black/[0.08] px-5 py-5 backdrop-blur-[1px] sm:px-8 sm:py-6 lg:py-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[4px] border border-[#D4AF37]/30"
          />

          {/* Gold Tech Corner Brackets */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -left-[1px] -top-[1px] h-4 w-4 border-l-2 border-t-2 border-[#FDE047]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-[1px] -top-[1px] h-4 w-4 border-r-2 border-t-2 border-[#FDE047]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[1px] -left-[1px] h-4 w-4 border-b-2 border-l-2 border-[#FDE047]"
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-[1px] -right-[1px] h-4 w-4 border-b-2 border-r-2 border-[#FDE047]"
          />

          <div className="relative flex flex-col items-center justify-between gap-4 md:flex-row md:gap-8">
            {/* Left: Larger Unit Emblem & Title */}
            <div className="flex items-center gap-4 sm:gap-5">
              <div className="relative shrink-0">
                <div
                  aria-hidden="true"
                  className="absolute -inset-2 rounded-full bg-[#FDE047]/20 blur-md"
                />
                <img
                  src="/assets/logo-su-doan-5.png"
                  alt="Logo Sư đoàn 5"
                  className="relative h-16 w-16 object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.5)] sm:h-20 sm:w-20 lg:h-[92px] lg:w-[92px]"
                />
              </div>
              <div className="text-center md:text-left">
                <p className="banner-drop-1 text-[11.5px] font-semibold uppercase tracking-[0.22em] text-[#FDE68A]/95 sm:text-[13px]">
                  Sư đoàn 5 - Quân khu 7
                </p>
                <h1 className="banner-drop-2 mt-1 font-serif text-2xl font-bold uppercase tracking-wide text-[#FCD34D] drop-shadow-[0_2px_4px_rgba(0,0,0,0.45)] sm:text-[28px] lg:text-[32px]">
                  Thư viện số điện tử
                </h1>
              </div>
            </div>

            {/* Right: Ho Chi Minh Quote */}
            <div className="max-w-xl text-center md:text-right">
              <blockquote className="font-serif text-[14px] italic leading-relaxed text-[#FFF8E7] sm:text-[16px] lg:text-[17.5px]">
                “Bất luận làm công việc gì cũng cần phải đọc.
                <br className="hidden sm:inline" /> Đọc để nâng cao trình độ, để
                làm việc tốt hơn.”
              </blockquote>
              <p className="mt-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#FDE68A]/90">
                — Chủ tịch Hồ Chí Minh —
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
