import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, GripHorizontal, Sparkles } from 'lucide-react';
import { useResources } from '../../api/library';
import { SectionHeading } from '../common/SectionHeading';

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
      className="relative overflow-hidden border-y border-amber-900/[0.08] py-9 sm:py-10 text-apple-ink"
      style={{
        background:
          'linear-gradient(135deg, #FBF7F0 0%, #F6EFE2 52%, #FBF7F0 100%)',
      }}
    >
      {/* Subtle Light Ambient Glow & Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'radial-gradient(circle at 16% 12%, rgba(185, 28, 28, 0.05) 0%, transparent 42%), radial-gradient(circle at 86% 88%, rgba(217, 169, 82, 0.07) 0%, transparent 45%), radial-gradient(rgba(0, 0, 0, 0.04) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 100%, 26px 26px',
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <SectionHeading
          eyebrow="Không gian trưng bày ấn phẩm mới"
          title="Băng chuyền Sách Mới"
          icon={<Sparkles className="h-3.5 w-3.5" />}
        />

        <div className="mt-4 mb-5 flex flex-wrap items-center justify-center gap-3">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-black/[0.08] bg-white px-3 py-1.5 text-[12px] text-apple-muted shadow-apple-sm">
            <GripHorizontal className="h-4 w-4 text-ruby-700" />
            Kéo chuột hoặc vuốt để lướt nhanh
          </span>
          <button
            type="button"
            onClick={() => navigate('/library/books')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-ruby-700/25 bg-ruby-50 px-3.5 py-1.5 text-[13px] font-medium text-ruby-700 hover:bg-ruby-100 transition-colors"
          >
            <span>Xem toàn bộ tủ sách</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Edge fade masks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 z-20 hidden w-16 bg-gradient-to-r from-[#FBF7F0] to-transparent lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden w-16 bg-gradient-to-l from-[#FBF7F0] to-transparent lg:block"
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
            className="group w-[198px] sm:w-[214px] shrink-0 rounded-lg border border-black/[0.08] bg-white p-3 shadow-apple-sm transition-all duration-300 ease-apple hover:-translate-y-1.5 hover:border-ruby-700/30 hover:shadow-apple-md"
          >
            <div className="relative aspect-[3/4.1] w-full overflow-hidden rounded-lg bg-apple-surface border border-black/[0.06]">
              <img
                src={book.cover_url}
                alt={book.title}
                draggable={false}
                className="h-full w-full object-cover transition-transform duration-500 ease-apple group-hover:scale-[1.05]"
              />
              {book.publish_year && (
                <span className="absolute right-2 top-2 rounded bg-black/65 px-1.5 py-0.5 text-[10.5px] font-semibold text-white backdrop-blur-sm">
                  {book.publish_year}
                </span>
              )}
            </div>
            <div className="mt-3 space-y-1">
              <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-ruby-700">
                {book.category_name || 'Sách mới'}
              </p>
              <h3 className="line-clamp-2 min-h-[38px] text-[13.5px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                {book.title}
              </h3>
              <p className="truncate text-[12px] text-apple-muted">{book.author}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
