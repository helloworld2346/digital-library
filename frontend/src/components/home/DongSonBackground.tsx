import { useEffect, useRef } from 'react';

export function DongSonBackground() {
  const drumRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    let rafId = 0;
    let mouseX = 0;
    let mouseY = 0;
    let scrollY = 0;

    const applyTransform = () => {
      if (drumRef.current) {
        drumRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY + scrollY}px, 0)`;
      }
      if (gridRef.current) {
        gridRef.current.style.transform = `translate3d(${-mouseX * 0.35}px, ${-mouseY * 0.35 + scrollY * 0.25}px, 0)`;
      }
    };

    const handleMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 16;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 12;
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyTransform);
    };

    const handleScroll = () => {
      scrollY = Math.min(window.scrollY * 0.12, 64);
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(applyTransform);
    };

    window.addEventListener('mousemove', handleMove, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      {/* Rich modern Ruby/Crimson gradient canvas */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'linear-gradient(125deg, #8F1515 0%, #A91B1B 42%, #7D1111 78%, #5E0C0C 100%)',
        }}
      />

      {/* Warm subtle ambient spotlight behind 3D showcase */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 75% 48%, rgba(251, 191, 36, 0.18) 0%, rgba(220, 38, 38, 0.08) 38%, rgba(0, 0, 0, 0) 70%)',
        }}
      />

      {/* Tech Dot Grid Layer (Parallax Slow) */}
      <svg
        ref={gridRef}
        className="absolute -inset-6 h-[calc(100%+48px)] w-[calc(100%+48px)] opacity-[0.22]"
        style={{ willChange: 'transform' }}
      >
        <defs>
          <pattern id="hero-tech-dots" width="28" height="28" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="1" fill="#FDE68A" fillOpacity="0.45" />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#hero-tech-dots)" />
      </svg>

      {/* Authentic Đông Sơn Bronze Drum (True transparent PNG — zero square artifact) */}
      <div
        ref={drumRef}
        className="absolute -right-24 -top-24 h-[560px] w-[560px] md:-right-16 md:-top-20 md:h-[720px] md:w-[720px]"
        style={{ willChange: 'transform' }}
      >
        <img
          src="/assets/trong-dong.png"
          alt=""
          className="h-full w-full object-contain opacity-[0.30]"
        />
      </div>

      {/* Subtle secondary left watermark ring for depth */}
      <div className="absolute -bottom-36 -left-36 h-[440px] w-[440px] opacity-[0.12]">
        <img
          src="/assets/trong-dong.png"
          alt=""
          className="h-full w-full object-contain"
        />
      </div>

      {/* Top hairline highlight */}
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-amber-200/35 to-transparent" />
    </div>
  );
}
