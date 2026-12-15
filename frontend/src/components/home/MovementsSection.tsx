import { ArrowUpRight, Calendar, Flame } from 'lucide-react';
import { Resource } from '../../types/api';

interface MovementsSectionProps {
  movements: Resource[];
}

export function MovementsSection({ movements }: MovementsSectionProps) {
  const items = movements.slice(0, 5);
  if (items.length === 0) return null;

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-col gap-3 border-b border-black/[0.08] pb-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-[0.14em] text-crimson-700">
            <Flame className="h-3.5 w-3.5" />
            <span>Nhịp sống đơn vị</span>
          </div>
          <h2 className="mt-1.5 text-[24px] font-bold tracking-tight text-apple-ink sm:text-[28px]">
            Tin tức Phong trào
          </h2>
        </div>
      </div>

      <div className="divide-y divide-black/[0.06]">
        {items.map((item, idx) => (
          <div
            key={item.id}
            className="group flex w-full flex-col gap-4 py-5 text-left transition-colors hover:bg-black/[0.015] sm:flex-row sm:items-center sm:justify-between sm:gap-6 sm:rounded-lg sm:px-3"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-6">
              <div className="flex shrink-0 items-center gap-3 sm:w-44">
                <span className="font-mono text-[12px] font-medium text-apple-muted/70">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span className="inline-flex items-center gap-1 text-[12px] text-apple-muted">
                  <Calendar className="h-3.5 w-3.5 opacity-70" />
                  {item.published_at || item.publish_year}
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded bg-black/[0.04] px-2 py-0.5 text-[11px] font-semibold text-apple-ink/80">
                    {item.category_name || 'Phong trào'}
                  </span>
                  <h3 className="truncate text-[16px] font-semibold tracking-tight text-apple-ink transition-colors group-hover:text-crimson-700 sm:text-[17px]">
                    {item.title}
                  </h3>
                </div>
                <p className="mt-1 line-clamp-1 text-[13.5px] text-apple-muted">
                  {item.summary}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-4 self-end sm:self-center">
              {item.cover_url && (
                <div className="hidden h-12 w-20 overflow-hidden rounded-md border border-black/[0.06] bg-apple-gray sm:block">
                  <img
                    src={item.cover_url}
                    alt={item.title}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                  />
                </div>
              )}
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-black/[0.08] text-apple-muted transition-all group-hover:border-crimson-700/30 group-hover:bg-crimson-700 group-hover:text-white">
                <ArrowUpRight className="h-4 w-4" />
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
