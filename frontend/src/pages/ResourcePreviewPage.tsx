import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, BookOpen, Headphones, QrCode } from 'lucide-react';
import { FALLBACK_RESOURCES } from '../data/mockLibrary';

export function ResourcePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const item = FALLBACK_RESOURCES.find((r) => r.id === id);

  return (
    <main className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-apple-muted hover:text-ruby-700 transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>Quay lại Trang chủ</span>
      </Link>

      <div className="mt-6 rounded-xl border border-black/[0.08] bg-white p-6 sm:p-8 shadow-apple-sm">
        <div className="flex flex-col gap-6 sm:flex-row">
          {item?.cover_url && (
            <div className="h-64 w-44 shrink-0 overflow-hidden rounded-lg border border-black/10 shadow-book-3d">
              <img src={item.cover_url} alt={item.title} className="h-full w-full object-cover" />
            </div>
          )}
          <div className="space-y-3">
            <span className="inline-block rounded-md bg-ruby-50 px-2.5 py-1 text-[11.5px] font-semibold text-ruby-700">
              {item?.category_name || 'Tài nguyên thư viện'}
            </span>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-apple-ink">
              {item?.title || `Tài nguyên #${id}`}
            </h1>
            {item?.author && (
              <p className="text-[14px] text-apple-muted">
                Tác giả / Nguồn: <strong className="text-apple-ink">{item.author}</strong>
              </p>
            )}
            {item?.summary && (
              <p className="text-[14.5px] leading-relaxed text-apple-ink/85">{item.summary}</p>
            )}

            <div className="pt-3 flex flex-wrap gap-2.5">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-apple-surface px-3 py-2 text-[12.5px] font-medium text-apple-muted">
                <BookOpen className="h-4 w-4 text-ruby-700" />
                Trình đọc lật trang 3D (Chặng 3)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-apple-surface px-3 py-2 text-[12.5px] font-medium text-apple-muted">
                <QrCode className="h-4 w-4 text-ruby-700" />
                Mã QR định danh tải PNG (Chặng 3)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-apple-surface px-3 py-2 text-[12.5px] font-medium text-apple-muted">
                <Headphones className="h-4 w-4 text-ruby-700" />
                Trình phát Sách nói nổi (Chặng 3)
              </span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
