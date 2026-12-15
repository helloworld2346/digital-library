import { useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, TrendingUp } from 'lucide-react';
import { useResources } from '../../api/library';

export function MostReadBooks() {
  const navigate = useNavigate();
  const { data: books = [] } = useResources({ section: 'books', limit: 24 });

  if (books.length === 0) return null;

  const topBooks = [...books]
    .sort((a, b) => (b.view_count || 0) - (a.view_count || 0))
    .slice(0, 6);

  return (
    <section className="border-b border-black/[0.06] bg-white py-14">
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-ruby-700">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Bảng xếp hạng bạn đọc</span>
            </p>
            <h2 className="mt-1 text-2xl font-semibold tracking-tight text-apple-ink">
              Sách đọc nhiều nhất
            </h2>
          </div>

          <button
            type="button"
            onClick={() => navigate('/library/books?sort=views')}
            className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-ruby-700 hover:text-ruby-800 transition-colors"
          >
            <span>Xem toàn bộ bảng xếp hạng</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topBooks.map((book, idx) => {
            const rank = idx + 1;
            const isTopThree = rank <= 3;

            return (
              <button
                key={book.id}
                type="button"
                onClick={() => navigate(`/resource/${book.id}`)}
                className="group relative flex items-center gap-4 rounded-xl border border-black/[0.08] bg-apple-surface/40 p-3.5 text-left shadow-apple-sm transition-all duration-200 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/25 hover:bg-white hover:shadow-apple-md"
              >
                {/* Rank number */}
                <div
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg font-serif text-base font-bold ${
                    rank === 1
                      ? 'bg-ruby-700 text-amber-200 shadow-sm'
                      : isTopThree
                        ? 'bg-ruby-50 text-ruby-700 border border-ruby-700/15'
                        : 'bg-black/[0.05] text-apple-muted'
                  }`}
                >
                  {String(rank).padStart(2, '0')}
                </div>

                {/* Book Cover Thumbnail */}
                <div className="h-[88px] w-[64px] shrink-0 overflow-hidden rounded-md border border-black/[0.08] bg-white shadow-sm">
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="h-full w-full object-cover transition-transform duration-300 ease-apple group-hover:scale-[1.05]"
                  />
                </div>

                {/* Metadata */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-ruby-700">
                    {book.category_name || 'Sách nổi bật'}
                  </p>
                  <h3 className="mt-0.5 line-clamp-2 text-[14px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                    {book.title}
                  </h3>
                  <p className="mt-1 truncate text-[12px] text-apple-muted">{book.author}</p>
                  <div className="mt-1.5 inline-flex items-center gap-1 text-[11.5px] font-medium text-apple-muted">
                    <Eye className="h-3.5 w-3.5 text-ruby-700/80" />
                    <span>{(book.view_count || 0).toLocaleString('vi-VN')} lượt đọc</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
