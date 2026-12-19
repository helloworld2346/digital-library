import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  useSiteSettingsStore,
} from '../../store/siteSettingsStore';
import { useSaveResource } from '../../api/admin';
import type { Resource } from '../../types/api';
import { confirmAction } from '../../store/confirmStore';
import { recordAuditLog } from '../../store/auditLogStore';

interface CmsBannerManagerProps {
  allBooks: Resource[];
}

export function CmsBannerManager({ allBooks }: CmsBannerManagerProps) {
  const { settings, updateSettings, setHeroFeaturedBookOrder, resetDefaults } =
    useSiteSettingsStore();
  const saveResource = useSaveResource();

  const [heroQuote, setHeroQuote] = useState(settings.heroQuote);
  const [heroQuoteAuthor, setHeroQuoteAuthor] = useState(settings.heroQuoteAuthor);
  const [heroAutoPlaySeconds, setHeroAutoPlaySeconds] = useState(
    String(settings.heroAutoPlaySeconds)
  );

  const [bookSearch, setBookSearch] = useState('');
  const [togglingBookId, setTogglingBookId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  // Ordered Featured Books
  const featuredBooks = useMemo(() => {
    const featured = allBooks.filter((b) => b.is_featured);
    const order = settings.heroFeaturedBookIds;
    if (!order || order.length === 0) return featured;
    const rank = new Map(order.map((id, idx) => [id, idx]));
    return [...featured].sort((a, b) => {
      const ra = rank.has(a.id) ? rank.get(a.id)! : 999;
      const rb = rank.has(b.id) ? rank.get(b.id)! : 999;
      return ra - rb;
    });
  }, [allBooks, settings.heroFeaturedBookIds]);

  const nonFeaturedBooks = useMemo(() => {
    const q = bookSearch.trim().toLowerCase();
    return allBooks.filter((b) => {
      if (b.is_featured) return false;
      if (!q) return true;
      return (
        b.title.toLowerCase().includes(q) ||
        b.author.toLowerCase().includes(q) ||
        (b.category_name || '').toLowerCase().includes(q)
      );
    });
  }, [allBooks, bookSearch]);

  const handleToggleFeatured = async (book: Resource, nextFeatured: boolean) => {
    const ok = await confirmAction({
      title: nextFeatured ? 'Đưa sách vào nổi bật?' : 'Gỡ sách khỏi nổi bật?',
      message: nextFeatured
        ? `Xác nhận đưa "${book.title}" vào danh sách nổi bật?`
        : `Xác nhận gỡ "${book.title}" khỏi danh sách nổi bật?`,
      confirmLabel: nextFeatured ? 'Đưa vào nổi bật' : 'Gỡ nổi bật',
      tone: nextFeatured ? 'primary' : 'danger',
    });
    if (!ok) return;

    setTogglingBookId(book.id);
    try {
      await saveResource.mutateAsync({
        payload: {
          id: book.id,
          section: book.section,
          category_id: book.category_id,
          title: book.title,
          summary: book.summary,
          content: book.content,
          author: book.author,
          publisher: book.publisher,
          publish_year: book.publish_year,
          doc_number: book.doc_number,
          issued_date: book.issued_date,
          issuing_agency: book.issuing_agency,
          cover_url: book.cover_url,
          file_url: book.file_url,
          audio_url: book.audio_url,
          video_url: book.video_url,
          duration_seconds: book.duration_seconds,
          is_featured: nextFeatured,
        },
      });
      const currentOrder = settings.heroFeaturedBookIds.filter((id) => id !== book.id);
      if (nextFeatured) {
        setHeroFeaturedBookOrder([...currentOrder, book.id]);
      } else {
        setHeroFeaturedBookOrder(currentOrder);
      }
      recordAuditLog(
        'TOGGLE',
        'resource',
        book.title,
        nextFeatured ? 'Đưa vào danh sách sách nổi bật' : 'Gỡ khỏi danh sách sách nổi bật'
      );
      flashNotice(
        nextFeatured
          ? `Đã đưa "${book.title}" vào danh sách nổi bật`
          : `Đã gỡ "${book.title}" khỏi danh sách nổi bật`
      );
    } finally {
      setTogglingBookId(null);
    }
  };

  const handleMoveFeatured = async (index: number, delta: -1 | 1) => {
    const ids = featuredBooks.map((b) => b.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    const bookTitle = featuredBooks[index]?.title || 'Sách nổi bật';
    const ok = await confirmAction({
      title: 'Đổi thứ tự sách nổi bật?',
      message: `Di chuyển "${bookTitle}" ${delta === -1 ? 'lên trước' : 'xuống sau'} trong danh sách nổi bật?`,
    });
    if (!ok) return;
    const copy = [...ids];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setHeroFeaturedBookOrder(copy);
    recordAuditLog('UPDATE', 'settings', bookTitle, `Đổi thứ tự hiển thị sách nổi bật`);
    flashNotice('Đã cập nhật thứ tự hiển thị sách nổi bật');
  };

  const handleSaveAllSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await confirmAction({
      title: 'Lưu cấu hình câu trích dẫn?',
      message: 'Xác nhận áp dụng nội dung câu trích dẫn và thời gian chuyển đổi mới?',
      confirmLabel: 'Lưu cấu hình',
    });
    if (!ok) return;
    const parsedSec = Math.min(15, Math.max(3, Number(heroAutoPlaySeconds) || 6.5));
    updateSettings({
      heroQuote: heroQuote.trim() || DEFAULT_SITE_SETTINGS.heroQuote,
      heroQuoteAuthor: heroQuoteAuthor.trim() || DEFAULT_SITE_SETTINGS.heroQuoteAuthor,
      heroAutoPlaySeconds: parsedSec,
    });
    recordAuditLog('SETTINGS', 'settings', 'Câu trích dẫn & Nổi bật', 'Cập nhật nội dung trích dẫn trang chủ');
    flashNotice('Đã lưu cấu hình câu trích dẫn thành công');
  };

  const handleResetDefaults = async () => {
    const ok = await confirmAction({
      title: 'Khôi phục cấu hình mặc định?',
      message: 'Khôi phục nội dung câu trích dẫn về mặc định ban đầu?',
      confirmLabel: 'Khôi phục',
      tone: 'danger',
    });
    if (!ok) return;
    resetDefaults();
    setHeroQuote(DEFAULT_SITE_SETTINGS.heroQuote);
    setHeroQuoteAuthor(DEFAULT_SITE_SETTINGS.heroQuoteAuthor);
    setHeroAutoPlaySeconds(String(DEFAULT_SITE_SETTINGS.heroAutoPlaySeconds));
    recordAuditLog('RESET', 'settings', 'Câu trích dẫn & Nổi bật', 'Khôi phục cấu hình mặc định');
    flashNotice('Đã khôi phục cấu hình mặc định');
  };

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800 shadow-apple-sm">
          <Check className="h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* ================= BLOCK 1: FEATURED BOOKS ================= */}
      <section className="rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Quản lý ấn phẩm nổi bật</span>
            </div>
            <h2 className="mt-1 text-[18px] font-semibold text-apple-ink">
              Sách nổi bật ({featuredBooks.length})
            </h2>
            <p className="mt-0.5 text-[13px] text-apple-muted">
              Chọn các đầu sách ưu tiên và sắp xếp thứ tự hiển thị nổi bật trên trang chủ.
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Active Featured Order */}
          <div className="lg:col-span-6 space-y-2.5">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-apple-muted">
              Thứ tự đang hiển thị
            </p>
            {featuredBooks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/[0.15] bg-apple-surface/40 p-6 text-center text-[13px] text-apple-muted">
                Chưa có sách nào được đánh dấu nổi bật. Hãy thêm từ danh sách bên phải.
              </div>
            ) : (
              <div className="space-y-2">
                {featuredBooks.map((book, idx) => (
                  <div
                    key={book.id}
                    className="flex items-center gap-3 rounded-xl border border-ruby-700/15 bg-ruby-50/40 p-2.5"
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ruby-700 font-mono text-[11px] font-bold text-white">
                      {idx + 1}
                    </span>
                    <div className="h-12 w-9 shrink-0 overflow-hidden rounded border border-black/10 bg-white">
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={book.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-ruby-700/50">
                          <BookOpen className="h-4 w-4" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-semibold text-apple-ink">
                        {book.title}
                      </p>
                      <p className="truncate text-[11.5px] text-apple-muted">{book.author}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveFeatured(idx, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-black/[0.08] bg-white text-apple-ink disabled:opacity-35 hover:text-ruby-700"
                        title="Đưa lên trước"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === featuredBooks.length - 1}
                        onClick={() => handleMoveFeatured(idx, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-black/[0.08] bg-white text-apple-ink disabled:opacity-35 hover:text-ruby-700"
                        title="Đưa xuống sau"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={togglingBookId === book.id}
                        onClick={() => handleToggleFeatured(book, false)}
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-red-200 bg-white text-red-600 hover:bg-red-50 disabled:opacity-40"
                        title="Gỡ khỏi nổi bật"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Picker from All Books */}
          <div className="lg:col-span-6 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[12px] font-semibold uppercase tracking-wider text-apple-muted">
                Thêm sách từ kho ({nonFeaturedBooks.length})
              </p>
              <div className="relative w-52">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-muted" />
                <input
                  type="text"
                  value={bookSearch}
                  onChange={(e) => setBookSearch(e.target.value)}
                  placeholder="Tìm sách để thêm..."
                  className="h-8 w-full rounded-lg border border-black/[0.1] bg-white pl-8 pr-2.5 text-[12px] focus:border-ruby-700/40 focus:outline-none"
                />
              </div>
            </div>

            <div className="max-h-[300px] overflow-y-auto space-y-1.5 rounded-xl border border-black/[0.08] bg-apple-surface/40 p-2">
              {nonFeaturedBooks.length === 0 ? (
                <p className="py-8 text-center text-[12.5px] text-apple-muted">
                  Tất cả sách phù hợp đã được đưa vào danh sách nổi bật.
                </p>
              ) : (
                nonFeaturedBooks.map((book) => (
                  <div
                    key={book.id}
                    className="flex items-center gap-3 rounded-lg border border-black/[0.06] bg-white p-2"
                  >
                    <div className="h-10 w-8 shrink-0 overflow-hidden rounded border border-black/10 bg-apple-surface">
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={book.title}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-ruby-700/50">
                          <BookOpen className="h-3.5 w-3.5" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12.5px] font-medium text-apple-ink">
                        {book.title}
                      </p>
                      <p className="truncate text-[11px] text-apple-muted">
                        {book.category_name || 'Sách'} - {book.author}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={togglingBookId === book.id}
                      onClick={() => handleToggleFeatured(book, true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-ruby-700 px-2.5 py-1.5 text-[11.5px] font-semibold text-white hover:bg-ruby-800 disabled:opacity-40"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ================= BLOCK 2: QUOTE SETTINGS ================= */}
      <form onSubmit={handleSaveAllSettings}>
        <section className="rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm space-y-4">
          <div className="border-b border-black/[0.06] pb-3.5">
            <h2 className="text-[17px] font-semibold text-apple-ink">
              Câu trích dẫn về văn hóa đọc
            </h2>
            <p className="text-[12.5px] text-apple-muted">
              Quản lý câu trích dẫn và thời gian tự động chuyển mục nổi bật.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-6">
              <label className="mb-1.5 block text-[12.5px] font-medium text-apple-ink">
                Nội dung câu trích dẫn
              </label>
              <textarea
                rows={2}
                value={heroQuote}
                onChange={(e) => setHeroQuote(e.target.value)}
                className="w-full rounded-lg border border-black/[0.12] px-3 py-2 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-4">
              <label className="mb-1.5 block text-[12.5px] font-medium text-apple-ink">
                Tác giả trích dẫn
              </label>
              <input
                type="text"
                value={heroQuoteAuthor}
                onChange={(e) => setHeroQuoteAuthor(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/[0.12] px-3 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="mb-1.5 block text-[12.5px] font-medium text-apple-ink">
                Tự chuyển (giây)
              </label>
              <input
                type="number"
                step="0.5"
                min={3}
                max={15}
                value={heroAutoPlaySeconds}
                onChange={(e) => setHeroAutoPlaySeconds(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/[0.12] px-3 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>
          </div>

          {/* Save & Reset Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/[0.06] pt-4">
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3.5 py-2 text-[13px] font-medium text-apple-muted hover:text-ruby-700 transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Khôi phục mặc định</span>
            </button>

            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg bg-ruby-700 px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 transition-colors"
            >
              <Save className="h-4 w-4" />
              <span>Lưu cấu hình</span>
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
