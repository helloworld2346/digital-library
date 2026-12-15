import { ChevronLeft, ChevronRight } from 'lucide-react';

interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  compact?: boolean;
}

function buildPageNumbers(current: number, total: number): Array<number | 'ellipsis'> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: Array<number | 'ellipsis'> = [1];
  if (current > 3) pages.push('ellipsis');

  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  for (let p = start; p <= end; p++) {
    pages.push(p);
  }

  if (current < total - 2) pages.push('ellipsis');
  pages.push(total);
  return pages;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  compact = false,
}: PaginationProps) {
  if (totalItems === 0) return null;

  const startItem = (page - 1) * pageSize + 1;
  const endItem = Math.min(page * pageSize, totalItems);
  const pages = buildPageNumbers(page, totalPages);

  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-3 ${
        compact ? 'text-[12px]' : 'text-[13px]'
      }`}
    >
      <p className="text-apple-muted">
        Hiển thị <strong className="font-semibold text-apple-ink">{startItem}–{endItem}</strong>{' '}
        trong tổng số <strong className="font-semibold text-apple-ink">{totalItems}</strong> mục
      </p>

      <nav aria-label="Phân trang" className="flex items-center gap-1">
        <button
          type="button"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Trang trước"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-ink transition-colors hover:border-ruby-700/30 hover:text-ruby-700 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {pages.map((entry, idx) =>
          entry === 'ellipsis' ? (
            <span key={`e-${idx}`} className="px-1.5 text-apple-muted">
              …
            </span>
          ) : (
            <button
              key={entry}
              type="button"
              onClick={() => onPageChange(entry)}
              aria-current={entry === page ? 'page' : undefined}
              className={`inline-flex h-8 min-w-[32px] items-center justify-center rounded-lg px-2 font-medium transition-all ${
                entry === page
                  ? 'bg-ruby-700 text-white shadow-apple-sm'
                  : 'border border-black/[0.08] bg-white text-apple-ink hover:border-ruby-700/30 hover:text-ruby-700'
              }`}
            >
              {entry}
            </button>
          )
        )}

        <button
          type="button"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Trang sau"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-ink transition-colors hover:border-ruby-700/30 hover:text-ruby-700 disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </nav>
    </div>
  );
}
