import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, GripHorizontal, Sparkles } from 'lucide-react';
import { useResources } from '../../api/library';

export function BookCarousel() {
  const navigate = useNavigate();
  const { data: books = [] } = useResources({ section: 'books', limit: 12 });

  const containerRef = useRef<HTMLDivElement>(null);
  const isHoveredRef = useRef(false);
  const isDraggingRef = useRef(false);
  const dragDistanceRef = useRef(0);
  const startXRef = useRef(0);
  const startScrollLeftRef = useRef(0);
  const [draggingUI, setDraggingUI] = useState(false);

  // Duplicate items for seamless continuous right-to-left marquee
  const trackItems = books.length > 0 ? [...books, ...books] : [];

  useEffect(() => {
    const el = containerRef.current;
    if (!el || books.length === 0) return;

    let rafId = 0;
    const speed = 0.55; // smooth px per frame

    const tick = () => {
      if (!isHoveredRef.current && !isDraggingRef.current) {
        el.scrollLeft += speed;
        const half = el.scrollWidth / 2;
        if (half > 0 && el.scrollLeft >= half) {
          el.scrollLeft -= half;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [books.length]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    isDraggingRef.current = true;
    setDraggingUI(true);
    dragDistanceRef.current = 0;
    startXRef.current = e.pageX - el.offsetLeft;
    startScrollLeftRef.current = el.scrollLeft;
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current || !containerRef.current) return;
    e.preventDefault();
    const x = e.pageX - containerRef.current.offsetLeft;
    const delta = x - startXRef.current;
    dragDistanceRef.current = Math.abs(delta);
    containerRef.current.scrollLeft = startScrollLeftRef.current - delta * 1.15;
  };

  const stopDrag = () => {
    isDraggingRef.current = false;
    setDraggingUI(false);
  };

  if (books.length === 0) return null;

  return (
    <section
      className="relative overflow-hidden border-y border-white/10 py-16 text-white"
      style={{
        background:
          'linear-gradient(135deg, #14151A 0%, #1C1A21 48%, #221518 100%)',
      }}
    >
      {/* Distinct Dark Showcase Ambient Glow & Subtle Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 16% 12%, rgba(200, 30, 30, 0.24) 0%, transparent 42%), radial-gradient(circle at 86% 88%, rgba(217, 169, 82, 0.16) 0%, transparent 45%), radial-gradient(rgba(255, 255, 255, 0.06) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 26px 26px',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-widest text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Không gian trưng bày ấn phẩm mới</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
              Băng chuyền Sách Mới
            </h2>
          </div>

          <div className="flex items-center gap-4">
            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-[12px] text-white/70">
              <GripHorizontal className="h-4 w-4 text-amber-300" />
              Kéo chuột hoặc vuốt để lướt nhanh
            </span>
            <button
              type="button"
              onClick={() => navigate('/library/books')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300/30 bg-amber-300/10 px-3.5 py-1.5 text-[13px] font-medium text-amber-200 hover:bg-amber-300/20 transition-colors"
            >
              <span>Xem toàn bộ tủ sách</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Edge fade masks for sleek cinema feel */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-16 bg-gradient-to-r from-[#14151A] to-transparent lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-16 bg-gradient-to-l from-[#221518] to-transparent lg:block"
      />

      {/* Auto-scroll + Mouse Drag + Touch Swipe Track */}
      <div
        ref={containerRef}
        onMouseEnter={() => {
          isHoveredRef.current = true;
        }}
        onMouseLeave={() => {
          isHoveredRef.current = false;
          stopDrag();
        }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={stopDrag}
        onTouchStart={() => {
          isDraggingRef.current = true;
        }}
        onTouchEnd={() => {
          isDraggingRef.current = false;
        }}
        className={`relative z-10 no-scrollbar flex gap-5 overflow-x-auto px-4 sm:px-6 lg:px-10 py-3 select-none ${
          draggingUI ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        {trackItems.map((book, idx) => (
          <article
            key={`${book.id}-${idx}`}
            onClick={() => {
              if (dragDistanceRef.current > 8) return;
              navigate(`/resource/${book.id}`);
            }}
            className="group w-[198px] sm:w-[214px] shrink-0 rounded-xl border border-white/[0.1] bg-white/[0.06] p-3 backdrop-blur-md transition-all duration-300 ease-apple hover:-translate-y-1.5 hover:border-amber-300/40 hover:bg-white/[0.11] hover:shadow-[0_18px_38px_-12px_rgba(0,0,0,0.6)]"
          >
            <div className="relative aspect-[3/4.1] w-full overflow-hidden rounded-lg bg-black/30 border border-white/10">
              <img
                src={book.cover_url}
                alt={book.title}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-500 ease-apple group-hover:scale-[1.05]"
              />
              {book.publish_year && (
                <span className="absolute right-2 top-2 rounded bg-black/65 px-1.5 py-0.5 text-[10.5px] font-semibold text-amber-200 backdrop-blur-sm">
                  {book.publish_year}
                </span>
              )}
            </div>
            <div className="mt-3 space-y-1">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-amber-300/90">
                {book.category_name || 'Sách mới'}
              </p>
              <h3 className="line-clamp-2 min-h-[38px] text-[13.5px] font-semibold leading-snug text-white group-hover:text-amber-200 transition-colors">
                {book.title}
              </h3>
              <p className="truncate text-[12px] text-white/65">{book.author}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
