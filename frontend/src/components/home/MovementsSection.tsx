import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  Eye,
  Flame,
  User,
} from 'lucide-react';
import type { Resource } from '../../types/api';

interface MovementsSectionProps {
  movements: Resource[];
}

function formatDateVi(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

const CARDS_PER_VIEW = 3;

export function MovementsSection({ movements }: MovementsSectionProps) {
  const navigate = useNavigate();
  const [activeCat, setActiveCat] = useState<string>('all');
  const [pageIdx, setPageIdx] = useState(0);

  const categories = useMemo(() => {
    return Array.from(
      new Set(movements.map((m) => m.category_name).filter((v): v is string => Boolean(v)))
    );
  }, [movements]);

  const filtered = useMemo(() => {
    if (activeCat === 'all') return movements;
    return movements.filter((m) => m.category_name === activeCat);
  }, [movements, activeCat]);

  if (movements.length === 0) return null;

  const totalPages = Math.max(1, Math.ceil(filtered.length / CARDS_PER_VIEW));
  const safePage = Math.min(pageIdx, totalPages - 1);
  const visibleItems = filtered.slice(
    safePage * CARDS_PER_VIEW,
    safePage * CARDS_PER_VIEW + CARDS_PER_VIEW
  );

  const handleCategoryChange = (cat: string) => {
    setActiveCat(cat);
    setPageIdx(0);
  };

  return (
    <section className="border-t border-black/[0.06] bg-white py-16 sm:py-20">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        {/* Clean Editorial Header Row */}
        <div className="flex flex-col gap-5 border-b border-black/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.16em] text-ruby-700">
              <Flame className="h-3.5 w-3.5" />
              <span>Bản tin đơn vị</span>
            </div>
            <h2 className="mt-1.5 font-serif text-3xl sm:text-[34px] font-semibold tracking-tight text-apple-ink">
              Tin tức Phong trào
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Clean Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-apple-surface p-1">
              <button
                type="button"
                onClick={() => handleCategoryChange('all')}
                className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-all ${
                  activeCat === 'all'
                    ? 'bg-white text-apple-ink shadow-apple-sm font-semibold'
                    : 'text-apple-muted hover:text-apple-ink'
                }`}
              >
                Tất cả
              </button>
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-all ${
                    activeCat === cat
                      ? 'bg-white text-apple-ink shadow-apple-sm font-semibold'
                      : 'text-apple-muted hover:text-apple-ink'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-1 pl-1">
                <button
                  type="button"
                  disabled={safePage === 0}
                  onClick={() => setPageIdx((p) => Math.max(0, p - 1))}
                  aria-label="Trang tin trước"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/[0.09] bg-white text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700 disabled:opacity-35 transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => setPageIdx((p) => Math.min(totalPages - 1, p + 1))}
                  aria-label="Trang tin tiếp theo"
                  className="flex h-9 w-9 items-center justify-center rounded-lg border border-black/[0.09] bg-white text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700 disabled:opacity-35 transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => navigate('/library/movements')}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-black/[0.09] bg-white px-3.5 text-[13px] font-semibold text-ruby-700 hover:border-ruby-700/35 hover:bg-ruby-50/60 transition-colors"
            >
              <span>Mở kho tin</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Crisp 3-Column Equal Editorial Press Grid (Borderless Photo + Clean Typography) */}
        <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <article key={item.id} className="group flex flex-col">
              <button
                type="button"
                onClick={() => navigate(`/resource/${item.id}`)}
                className="flex flex-1 flex-col text-left focus:outline-none"
              >
                {/* Clean Frameless 16:10 Photography */}
                <div className="aspect-[16/10] w-full overflow-hidden rounded-xl border border-black/[0.07] bg-apple-surface">
                  {item.cover_url ? (
                    <img
                      src={item.cover_url}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 ease-apple group-hover:scale-[1.04]"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center bg-apple-surface text-ruby-700/35">
                      <Flame className="h-10 w-10" />
                    </div>
                  )}
                </div>

                {/* Eyebrow Metadata */}
                <div className="mt-4 flex flex-wrap items-center gap-2 text-[11.5px]">
                  <span className="font-semibold uppercase tracking-wider text-ruby-700">
                    {item.category_name || 'Phong trào'}
                  </span>
                  <span className="text-apple-muted">-</span>
                  <span className="inline-flex items-center gap-1 text-apple-muted">
                    <Calendar className="h-3 w-3" />
                    {formatDateVi(item.published_at)}
                  </span>
                </div>

                {/* Editorial Serif Headline */}
                <h3 className="mt-2 line-clamp-2 font-serif text-[20px] font-semibold leading-[1.32] tracking-tight text-apple-ink transition-colors group-hover:text-ruby-700">
                  {item.title}
                </h3>

                {/* Excerpt */}
                <p className="mt-2.5 line-clamp-3 text-[13.5px] leading-[1.68] text-apple-muted">
                  {item.summary}
                </p>

                {/* Minimal Hairline Footer */}
                <div className="mt-auto pt-4">
                  <div className="flex items-center justify-between border-t border-black/[0.07] pt-3 text-[12px] text-apple-muted">
                    <div className="flex items-center gap-3 min-w-0">
                      {item.author && (
                        <span className="inline-flex items-center gap-1 truncate">
                          <User className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{item.author}</span>
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1 shrink-0">
                        <Eye className="h-3.5 w-3.5" />
                        {item.view_count.toLocaleString('vi-VN')}
                      </span>
                    </div>

                    <span className="inline-flex shrink-0 items-center gap-1 font-semibold text-ruby-700">
                      <span>Đọc tiếp</span>
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1" />
                    </span>
                  </div>
                </div>
              </button>
            </article>
          ))}
        </div>

        {/* Subtle Page Indicator Bar */}
        {totalPages > 1 && (
          <div className="mt-8 flex items-center justify-center gap-1.5">
            {Array.from({ length: totalPages }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`Trang ${idx + 1}`}
                onClick={() => setPageIdx(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === safePage
                    ? 'w-7 bg-ruby-700'
                    : 'w-2 bg-black/15 hover:bg-black/30'
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
