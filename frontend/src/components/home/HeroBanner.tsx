import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, BookOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import { DongSonBackground } from './DongSonBackground';
import { useResources } from '../../api/library';
import { useUIStore } from '../../store/uiStore';
import { useSiteSettingsStore } from '../../store/siteSettingsStore';

function getCircularOffset(index: number, active: number, total: number): number {
  let diff = (index - active) % total;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function HeroBanner() {
  const navigate = useNavigate();
  const openDrawer = useUIStore((s) => s.openDrawer);
  const settings = useSiteSettingsStore((s) => s.settings);
  const { data: rawFeaturedBooks = [] } = useResources({
    section: 'books',
    featured: true,
    limit: 12,
  });

  const featuredBooks = useMemo(() => {
    const order = settings.heroFeaturedBookIds;
    if (!order || order.length === 0) return rawFeaturedBooks.slice(0, 6);
    const rank = new Map(order.map((id, idx) => [id, idx]));
    return [...rawFeaturedBooks]
      .sort((a, b) => {
        const ra = rank.has(a.id) ? rank.get(a.id)! : 999;
        const rb = rank.has(b.id) ? rank.get(b.id)! : 999;
        return ra - rb;
      })
      .slice(0, 6);
  }, [rawFeaturedBooks, settings.heroFeaturedBookIds]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const count = featuredBooks.length;
  const safeIndex = count > 0 ? activeIndex % count : 0;

  useEffect(() => {
    if (count <= 1 || isPaused) return;
    const ms = Math.max(3000, Math.round((settings.heroAutoPlaySeconds || 6.5) * 1000));
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, ms);
    return () => window.clearInterval(timer);
  }, [count, isPaused, settings.heroAutoPlaySeconds]);

  const handlePrev = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  };

  const handleNext = () => {
    if (count <= 1) return;
    setActiveIndex((prev) => (prev + 1) % count);
  };

  return (
    <section
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className="relative overflow-hidden border-b border-black/15 text-white"
    >
      <DongSonBackground />

      <div className="relative z-10 mx-auto max-w-[1440px] px-4 py-12 sm:px-6 md:py-16 lg:px-10">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          {/* Left: Prominent Ho Chi Minh Quote + Smooth Crossfading Book Info */}
          <div className="lg:col-span-7 space-y-6">
            {/* Highlighted Quote from Chủ tịch Hồ Chí Minh */}
            <blockquote className="relative max-w-2xl rounded-xl border border-amber-200/30 bg-black/20 px-6 py-4 shadow-apple-sm backdrop-blur-md">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -top-2.5 left-3.5 font-serif text-4xl leading-none text-amber-300/75 select-none"
              >
                &ldquo;
              </span>
              <p className="px-4 font-serif text-[15px] italic leading-relaxed text-amber-50 sm:text-[16px]">
                {settings.heroQuote}
              </p>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 right-4 font-serif text-4xl leading-none text-amber-300/75 select-none"
              >
                &rdquo;
              </span>
              <footer className="mt-2 pl-4 flex items-center gap-2 text-[11.5px] font-semibold uppercase tracking-wider text-amber-300">
                <span className="h-px w-5 bg-amber-300/60" />
                <span>{settings.heroQuoteAuthor}</span>
              </footer>
            </blockquote>

            {/* Stacked Crossfade Text Container (Zero Remount Stutter / Zero Layout Shift) */}
            {count > 0 ? (
              <div className="grid">
                {featuredBooks.map((book, idx) => {
                  const isActive = idx === safeIndex;
                  return (
                    <div
                      key={book.id}
                      aria-hidden={!isActive}
                      style={{
                        gridArea: '1 / 1',
                        transform: isActive
                          ? 'translate3d(0, 0, 0)'
                          : 'translate3d(0, 12px, 0)',
                        opacity: isActive ? 1 : 0,
                        transition:
                          'transform 0.58s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
                        willChange: 'transform, opacity',
                      }}
                      className={`space-y-4 ${
                        isActive ? 'pointer-events-auto relative z-10' : 'pointer-events-none select-none'
                      }`}
                    >
                      <p className="text-[12px] font-semibold uppercase tracking-widest text-amber-200/95">
                        {book.category_name || 'Sách chọn lọc'}
                        {book.publish_year ? ` - ${book.publish_year}` : ''}
                      </p>

                      <h1 className="font-serif text-3xl font-semibold leading-[1.18] tracking-tight text-white sm:text-4xl lg:text-[42px] drop-shadow-sm">
                        {book.title}
                      </h1>

                      <p className="max-w-xl text-[15px] leading-relaxed text-white/85">
                        {book.summary}
                      </p>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] text-white/80">
                        <span>
                          Tác giả:{' '}
                          <strong className="font-semibold text-white">{book.author}</strong>
                        </span>
                        {book.publisher && (
                          <span className="text-amber-100/80">- {book.publisher}</span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3 pt-2">
                        <button
                          type="button"
                          tabIndex={isActive ? 0 : -1}
                          onClick={() => navigate(`/resource/${book.id}`)}
                          className="inline-flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-[14px] font-semibold text-ruby-800 shadow-apple-md transition-all duration-200 ease-apple hover:bg-amber-50 hover:shadow-apple-lg"
                        >
                          <span>Giới thiệu &amp; Đọc sách</span>
                          <ArrowRight className="h-4 w-4" />
                        </button>

                        <button
                          type="button"
                          tabIndex={isActive ? 0 : -1}
                          onClick={() => openDrawer('books')}
                          className="inline-flex items-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-[14px] font-medium text-white backdrop-blur-md transition-all duration-200 ease-apple hover:bg-white/20"
                        >
                          <BookOpen className="h-4 w-4 text-amber-200" />
                          <span>Khám phá tủ sách</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="h-64 animate-pulse rounded-xl bg-white/10" />
            )}

            {/* Slide Controls */}
            {count > 1 && (
              <div className="flex items-center gap-4 pt-1">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label="Sách trước"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label="Sách tiếp theo"
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/20 bg-white/10 text-white backdrop-blur-sm transition-colors hover:bg-white/20"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {featuredBooks.map((book, idx) => (
                    <button
                      key={book.id}
                      type="button"
                      aria-label={`Chọn ${book.title}`}
                      onClick={() => setActiveIndex(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 ease-apple ${
                        idx === safeIndex
                          ? 'w-7 bg-amber-300'
                          : 'w-2 bg-white/30 hover:bg-white/55'
                      }`}
                    />
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Ultra-Smooth 3D Book Showcase Stack */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="book-perspective relative flex h-[430px] w-full max-w-[440px] items-center justify-center">
              {/* Warm ambient glow behind active book */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-72 w-72 rounded-full bg-amber-300/15 blur-3xl"
              />
              {/* Soft ground shadow beneath active book */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-3 h-8 w-60 rounded-full bg-black/45 blur-xl"
              />

              {featuredBooks.map((book, idx) => {
                const rel = getCircularOffset(idx, safeIndex, count);
                const isCurrent = rel === 0;
                const isRight = rel === 1;
                const isLeft = rel === -1;

                let transform = 'translate3d(0px, 24px, -120px) scale(0.72) rotateY(0deg)';
                let opacity = 0;
                let zIndex = 5;
                let pointerEvents: 'auto' | 'none' = 'none';

                if (isCurrent) {
                  transform = 'translate3d(0px, 0px, 48px) scale(1) rotateY(-12deg)';
                  opacity = 1;
                  zIndex = 30;
                  pointerEvents = 'auto';
                } else if (isRight) {
                  transform = 'translate3d(96px, 14px, -34px) scale(0.85) rotateY(-22deg)';
                  opacity = 0.74;
                  zIndex = 20;
                  pointerEvents = 'auto';
                } else if (isLeft) {
                  transform = 'translate3d(-92px, 16px, -44px) scale(0.83) rotateY(10deg)';
                  opacity = 0.58;
                  zIndex = 15;
                  pointerEvents = 'auto';
                } else if (rel > 1) {
                  transform = 'translate3d(146px, 24px, -110px) scale(0.72) rotateY(-28deg)';
                  opacity = 0;
                  zIndex = 5;
                } else {
                  transform = 'translate3d(-142px, 24px, -110px) scale(0.72) rotateY(22deg)';
                  opacity = 0;
                  zIndex = 5;
                }

                return (
                  <button
                    key={book.id}
                    type="button"
                    tabIndex={isCurrent ? 0 : -1}
                    onClick={() =>
                      isCurrent ? navigate(`/resource/${book.id}`) : setActiveIndex(idx)
                    }
                    style={{ transform, opacity, zIndex, pointerEvents }}
                    className="book-3d-card absolute h-[386px] w-[274px] overflow-hidden rounded-xl border border-white/30 bg-white ring-1 ring-white/20 shadow-[0_30px_70px_-14px_rgba(0,0,0,0.62)] focus:outline-none"
                  >
                    <img
                      src={book.cover_url}
                      alt={book.title}
                      className="h-full w-full object-cover"
                    />
                    {/* Realistic book spine reflection */}
                    <div className="pointer-events-none absolute inset-y-0 left-0 w-3.5 bg-gradient-to-r from-black/30 via-white/20 to-transparent" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
