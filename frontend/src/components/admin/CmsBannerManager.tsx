import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BookOpen,
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Plus,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  DEFAULT_SITE_SETTINGS,
  useSiteSettingsStore,
  type UnitBannerTheme,
} from '../../store/siteSettingsStore';
import { uploadMediaFile, useSaveResource } from '../../api/admin';
import type { Resource } from '../../types/api';

const THEME_OPTIONS: { value: UnitBannerTheme; label: string; preview: string }[] = [
  {
    value: 'ruby',
    label: 'Đỏ truyền thống',
    preview: 'linear-gradient(120deg, #6E0E0E 0%, #991B1B 48%, #7F1212 100%)',
  },
  {
    value: 'slate',
    label: 'Xanh đen hiện đại',
    preview: 'linear-gradient(120deg, #111827 0%, #1E293B 50%, #0F172A 100%)',
  },
  {
    value: 'emerald',
    label: 'Xanh quân đội',
    preview: 'linear-gradient(120deg, #064E3B 0%, #0F5132 50%, #0B3B2D 100%)',
  },
];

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

  const [unitBannerVisible, setUnitBannerVisible] = useState(settings.unitBannerVisible);
  const [unitBannerBadge, setUnitBannerBadge] = useState(settings.unitBannerBadge);
  const [unitBannerTitle, setUnitBannerTitle] = useState(settings.unitBannerTitle);
  const [unitBannerSlogan, setUnitBannerSlogan] = useState(settings.unitBannerSlogan);
  const [unitBannerDescription, setUnitBannerDescription] = useState(
    settings.unitBannerDescription
  );
  const [unitBannerImageUrl, setUnitBannerImageUrl] = useState(settings.unitBannerImageUrl);
  const [unitBannerTheme, setUnitBannerTheme] = useState<UnitBannerTheme>(
    settings.unitBannerTheme
  );

  const [bookSearch, setBookSearch] = useState('');
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [togglingBookId, setTogglingBookId] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 2600);
  };

  // Ordered Hero Featured Books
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
          cover_url: book.cover_url,
          file_url: book.file_url,
          audio_url: book.audio_url,
          is_featured: nextFeatured,
        },
      });

      const currentOrder = featuredBooks.map((b) => b.id);
      if (nextFeatured) {
        setHeroFeaturedBookOrder([...currentOrder.filter((id) => id !== book.id), book.id]);
        flashNotice(`Đã đưa "${book.title}" lên Hero Banner`);
      } else {
        setHeroFeaturedBookOrder(currentOrder.filter((id) => id !== book.id));
        flashNotice(`Đã gỡ "${book.title}" khỏi Hero Banner`);
      }
    } finally {
      setTogglingBookId(null);
    }
  };

  const handleMoveFeatured = (index: number, delta: -1 | 1) => {
    const ids = featuredBooks.map((b) => b.id);
    const target = index + delta;
    if (target < 0 || target >= ids.length) return;
    const copy = [...ids];
    [copy[index], copy[target]] = [copy[target], copy[index]];
    setHeroFeaturedBookOrder(copy);
    flashNotice('Đã cập nhật thứ tự hiển thị sách trên Hero Banner');
  };

  const handleUploadBannerImage = async (file: File) => {
    setUploadingBanner(true);
    try {
      const res = await uploadMediaFile('covers', file);
      setUnitBannerImageUrl(res.url);
      updateSettings({ unitBannerImageUrl: res.url });
      flashNotice('Đã tải lên ảnh Banner đơn vị mới');
    } finally {
      setUploadingBanner(false);
    }
  };

  const handleSaveAllSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSec = Math.min(15, Math.max(3, Number(heroAutoPlaySeconds) || 6.5));
    updateSettings({
      heroQuote: heroQuote.trim() || DEFAULT_SITE_SETTINGS.heroQuote,
      heroQuoteAuthor: heroQuoteAuthor.trim() || DEFAULT_SITE_SETTINGS.heroQuoteAuthor,
      heroAutoPlaySeconds: parsedSec,
      unitBannerVisible,
      unitBannerBadge: unitBannerBadge.trim() || DEFAULT_SITE_SETTINGS.unitBannerBadge,
      unitBannerTitle: unitBannerTitle.trim() || DEFAULT_SITE_SETTINGS.unitBannerTitle,
      unitBannerSlogan: unitBannerSlogan.trim() || DEFAULT_SITE_SETTINGS.unitBannerSlogan,
      unitBannerDescription:
        unitBannerDescription.trim() || DEFAULT_SITE_SETTINGS.unitBannerDescription,
      unitBannerImageUrl: unitBannerImageUrl.trim() || DEFAULT_SITE_SETTINGS.unitBannerImageUrl,
      unitBannerTheme,
    });
    flashNotice('Đã lưu toàn bộ cấu hình Banner & Trang chủ thành công');
  };

  const handleResetDefaults = () => {
    if (!window.confirm('Khôi phục toàn bộ nội dung Banner và câu trích dẫn về mặc định?')) return;
    resetDefaults();
    setHeroQuote(DEFAULT_SITE_SETTINGS.heroQuote);
    setHeroQuoteAuthor(DEFAULT_SITE_SETTINGS.heroQuoteAuthor);
    setHeroAutoPlaySeconds(String(DEFAULT_SITE_SETTINGS.heroAutoPlaySeconds));
    setUnitBannerVisible(DEFAULT_SITE_SETTINGS.unitBannerVisible);
    setUnitBannerBadge(DEFAULT_SITE_SETTINGS.unitBannerBadge);
    setUnitBannerTitle(DEFAULT_SITE_SETTINGS.unitBannerTitle);
    setUnitBannerSlogan(DEFAULT_SITE_SETTINGS.unitBannerSlogan);
    setUnitBannerDescription(DEFAULT_SITE_SETTINGS.unitBannerDescription);
    setUnitBannerImageUrl(DEFAULT_SITE_SETTINGS.unitBannerImageUrl);
    setUnitBannerTheme(DEFAULT_SITE_SETTINGS.unitBannerTheme);
    flashNotice('Đã khôi phục cấu hình Banner mặc định');
  };

  const activeGradient =
    THEME_OPTIONS.find((t) => t.value === unitBannerTheme)?.preview || THEME_OPTIONS[0].preview;

  return (
    <div className="space-y-6">
      {savedNotice && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800 shadow-apple-sm">
          <Check className="h-4 w-4 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* ================= BLOCK 1: HERO BANNER FEATURED BOOKS ================= */}
      <section className="rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-black/[0.06] pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
              <Sparkles className="h-3.5 w-3.5" />
              <span>Hero Banner 3D đầu trang</span>
            </div>
            <h2 className="mt-1 text-[18px] font-semibold text-apple-ink">
              Sách nổi bật trình diễn trên Hero Banner
            </h2>
            <p className="text-[12.5px] text-apple-muted">
              Chọn các đầu sách tiêu biểu để hiển thị trên khung 3D Trống đồng và sắp xếp thứ tự xoay vòng (tối đa 6 cuốn).
            </p>
          </div>
          <span className="rounded-md bg-amber-50 px-2.5 py-1 text-[12px] font-semibold text-amber-800">
            Đang hiển thị: {featuredBooks.length} cuốn
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Currently Featured List (Reorderable) */}
          <div className="lg:col-span-7 space-y-2.5">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-apple-muted">
              Danh sách đang trình diễn (theo thứ tự)
            </p>

            {featuredBooks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-black/[0.15] bg-apple-surface/50 py-10 text-center text-[13px] text-apple-muted">
                Chưa có cuốn sách nào được chọn lên Hero Banner. Chọn sách ở cột bên phải để thêm.
              </div>
            ) : (
              <div className="space-y-2">
                {featuredBooks.map((book, idx) => (
                  <div
                    key={book.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-black/[0.08] bg-apple-surface/40 p-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-ruby-700 font-mono text-[11.5px] font-bold text-white">
                        {idx + 1}
                      </span>
                      {book.cover_url ? (
                        <img
                          src={book.cover_url}
                          alt={book.title}
                          className="h-12 w-9 shrink-0 rounded object-cover border border-black/10"
                        />
                      ) : (
                        <div className="flex h-12 w-9 shrink-0 items-center justify-center rounded bg-ruby-50 text-ruby-700">
                          <BookOpen className="h-4 w-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-[13.5px] font-semibold text-apple-ink">
                          {book.title}
                        </p>
                        <p className="truncate text-[12px] text-apple-muted">
                          {book.author} - {book.category_name || 'Sách điện tử'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMoveFeatured(idx, -1)}
                        title="Đẩy lên trước"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-black/[0.08] bg-white text-apple-muted hover:text-ruby-700 disabled:opacity-35"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === featuredBooks.length - 1}
                        onClick={() => handleMoveFeatured(idx, 1)}
                        title="Đẩy xuống sau"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-black/[0.08] bg-white text-apple-muted hover:text-ruby-700 disabled:opacity-35"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={togglingBookId === book.id}
                        onClick={() => handleToggleFeatured(book, false)}
                        title="Gỡ khỏi Hero Banner"
                        className="flex h-7 w-7 items-center justify-center rounded-md border border-black/[0.08] bg-white text-apple-muted hover:bg-ruby-50 hover:text-ruby-700 disabled:opacity-40"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Add Books to Hero Banner */}
          <div className="lg:col-span-5 flex flex-col rounded-xl border border-black/[0.08] bg-apple-surface/40 p-4">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-apple-muted">
              Thêm sách khác lên Hero Banner
            </p>
            <div className="relative mt-2.5">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-apple-muted" />
              <input
                type="text"
                value={bookSearch}
                onChange={(e) => setBookSearch(e.target.value)}
                placeholder="Tìm tên sách hoặc tác giả..."
                className="h-9 w-full rounded-lg border border-black/[0.1] bg-white pl-8 pr-3 text-[12.5px] focus:border-ruby-700/40 focus:outline-none"
              />
            </div>

            <div className="mt-3 max-h-64 space-y-1.5 overflow-y-auto pr-1">
              {nonFeaturedBooks.length === 0 ? (
                <p className="py-6 text-center text-[12.5px] text-apple-muted">
                  Không còn đầu sách nào phù hợp.
                </p>
              ) : (
                nonFeaturedBooks.map((book) => (
                  <div
                    key={book.id}
                    className="flex items-center justify-between gap-2.5 rounded-lg border border-black/[0.06] bg-white px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-medium text-apple-ink">{book.title}</p>
                      <p className="truncate text-[11.5px] text-apple-muted">{book.author}</p>
                    </div>
                    <button
                      type="button"
                      disabled={togglingBookId === book.id}
                      onClick={() => handleToggleFeatured(book, true)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-md bg-ruby-50 px-2.5 py-1 text-[11.5px] font-semibold text-ruby-700 hover:bg-ruby-700 hover:text-white transition-colors disabled:opacity-40"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Đưa lên</span>
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </section>

      {/* ================= BLOCK 2: HERO QUOTE & UNIT BANNER EDITOR ================= */}
      <form onSubmit={handleSaveAllSettings} className="space-y-6">
        {/* Hero Quote Config */}
        <section className="rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm">
          <h2 className="text-[17px] font-semibold text-apple-ink">
            Trích dẫn &amp; Tốc độ chuyển Hero Banner
          </h2>
          <p className="mt-0.5 text-[12.5px] text-apple-muted">
            Chỉnh sửa câu trích dẫn nổi bật hiển thị phía trên tiêu đề sách ở đầu trang chủ.
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
                Nội dung câu trích dẫn
              </label>
              <textarea
                rows={2}
                value={heroQuote}
                onChange={(e) => setHeroQuote(e.target.value)}
                className="w-full rounded-lg border border-black/[0.12] px-3 py-2 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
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
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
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
        </section>

        {/* Unit Banner Editor + Live Preview */}
        <section className="rounded-xl border border-black/[0.08] bg-white p-5 sm:p-6 shadow-apple-sm space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-black/[0.06] pb-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
                <ImageIcon className="h-3.5 w-3.5" />
                <span>Banner giới thiệu đơn vị &amp; Slogan</span>
              </div>
              <h2 className="mt-1 text-[18px] font-semibold text-apple-ink">
                Tùy chỉnh Banner ngang trang chủ
              </h2>
            </div>

            <button
              type="button"
              onClick={() => setUnitBannerVisible((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[12.5px] font-semibold transition-colors ${
                unitBannerVisible
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-black/[0.1] bg-apple-surface text-apple-muted'
              }`}
            >
              {unitBannerVisible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{unitBannerVisible ? 'Đang hiển thị trên trang chủ' : 'Đang ẩn khỏi trang chủ'}</span>
            </button>
          </div>

          {/* Live Mini Preview */}
          <div
            className={`relative overflow-hidden rounded-xl border border-black/15 p-5 text-white transition-opacity ${
              unitBannerVisible ? 'opacity-100' : 'opacity-45'
            }`}
            style={{ background: activeGradient }}
          >
            <img
              src="/assets/trong-dong.png"
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute -right-12 -top-12 h-52 w-52 object-contain opacity-20"
            />
            <div className="relative z-10 grid grid-cols-1 items-center gap-5 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-2.5">
                <div className="flex items-center gap-3">
                  <img
                    src="/assets/logo-su-doan-5.png"
                    alt="Logo Sư đoàn 5"
                    className="h-11 w-11 shrink-0 object-contain"
                  />
                  <div>
                    <p className="inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-widest text-amber-300">
                      <Award className="h-3 w-3" />
                      {unitBannerBadge}
                    </p>
                    <p className="text-[16px] font-bold leading-tight text-white">
                      {unitBannerTitle}
                    </p>
                  </div>
                </div>
                <p className="rounded-md border border-amber-200/25 bg-black/20 px-3 py-2 font-serif text-[14px] italic text-amber-100">
                  &ldquo;{unitBannerSlogan}&rdquo;
                </p>
                <p className="text-[12px] leading-relaxed text-white/80 line-clamp-2">
                  {unitBannerDescription}
                </p>
              </div>

              <div className="lg:col-span-5">
                <div className="aspect-[16/9] w-full overflow-hidden rounded-lg border border-amber-200/30 bg-black/25">
                  <img
                    src={unitBannerImageUrl || '/assets/unit-banner.jpg'}
                    alt="Xem trước ảnh Banner"
                    className="h-full w-full object-cover"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
                Nhãn truyền thống (Eyebrow)
              </label>
              <input
                type="text"
                value={unitBannerBadge}
                onChange={(e) => setUnitBannerBadge(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/[0.12] px-3 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
                Tiêu đề Banner đơn vị
              </label>
              <input
                type="text"
                value={unitBannerTitle}
                onChange={(e) => setUnitBannerTitle(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/[0.12] px-3 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
                Câu Slogan truyền thống
              </label>
              <input
                type="text"
                value={unitBannerSlogan}
                onChange={(e) => setUnitBannerSlogan(e.target.value)}
                className="h-10 w-full rounded-lg border border-black/[0.12] px-3 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
                Mô tả giới thiệu ngắn
              </label>
              <textarea
                rows={2}
                value={unitBannerDescription}
                onChange={(e) => setUnitBannerDescription(e.target.value)}
                className="w-full rounded-lg border border-black/[0.12] px-3 py-2 text-[13.5px] focus:border-ruby-700/45 focus:outline-none"
              />
            </div>

            {/* Banner Image Upload & Path */}
            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-medium text-apple-ink mb-1">
                Ảnh minh họa Banner (tỷ lệ 16:9)
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  value={unitBannerImageUrl}
                  onChange={(e) => setUnitBannerImageUrl(e.target.value)}
                  placeholder="/assets/unit-banner.jpg"
                  className="h-10 flex-1 min-w-[220px] rounded-lg border border-black/[0.12] px-3 text-[13px] focus:border-ruby-700/45 focus:outline-none"
                />
                <label className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-lg border border-ruby-700/30 bg-ruby-50 px-3.5 text-[13px] font-semibold text-ruby-700 hover:bg-ruby-100 transition-colors">
                  <Upload className="h-4 w-4" />
                  <span>{uploadingBanner ? 'Đang tải ảnh...' : 'Tải ảnh Banner mới'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploadingBanner}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadBannerImage(f);
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Theme Palette Selector */}
            <div className="md:col-span-2">
              <label className="block text-[12.5px] font-medium text-apple-ink mb-2">
                Tông màu nền Banner
              </label>
              <div className="flex flex-wrap gap-3">
                {THEME_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setUnitBannerTheme(opt.value)}
                    className={`flex items-center gap-2.5 rounded-lg border px-3.5 py-2 text-[13px] font-medium transition-all ${
                      unitBannerTheme === opt.value
                        ? 'border-ruby-700 bg-ruby-50/70 text-ruby-800 shadow-apple-sm'
                        : 'border-black/[0.1] bg-white text-apple-ink hover:bg-apple-surface'
                    }`}
                  >
                    <span
                      style={{ background: opt.preview }}
                      className="h-5 w-8 rounded border border-black/15"
                    />
                    <span>{opt.label}</span>
                  </button>
                ))}
              </div>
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
              <span>Lưu cấu hình Banner &amp; Trang chủ</span>
            </button>
          </div>
        </section>
      </form>
    </div>
  );
}
