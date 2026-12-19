import { useEffect } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  BookOpen,
  Building2,
  Calendar,
  ChevronRight,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  Film,
  Flame,
  Headphones,
  Layers,
  ListOrdered,
  Pause,
  Play,
  Radio,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { useResourceDetail, useResources } from "../api/library";
import { BookQrCard } from "../components/book/BookQrCard";
import { useAudioStore } from "../store/audioStore";
import { formatDuration } from "../data/mockLibrary";

import {
  hasBrokenVietnameseSpacing,
  isAutoChunkChapterTitle,
  isPdfUrl,
  parseChapterPdfMeta,
  resolveChapterStartPdfPage,
} from "../utils/pdfBookExtractor";
import { SECTIONS, type Resource } from "../types/api";

function formatDateVi(iso?: string | null): string {
  if (!iso) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function SameCategorySection({
  categoryName,
  items,
  onSelect,
}: {
  categoryName?: string;
  items: Resource[];
  onSelect: (id: string) => void;
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className="pt-12 border-t border-black/[0.08]">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ruby-700">
            Cùng chuyên mục {categoryName ? `- ${categoryName}` : ""}
          </p>
          <h2 className="mt-1 text-[22px] font-semibold tracking-tight text-apple-ink">
            Sách cùng thể loại
          </h2>
        </div>
        <span className="rounded-md bg-apple-surface px-2.5 py-1 text-[12px] font-medium text-apple-muted">
          {Math.min(items.length, 4)} ấn phẩm liên quan
        </span>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.slice(0, 4).map((book) => (
          <button
            key={book.id}
            type="button"
            onClick={() => onSelect(book.id)}
            className="group flex flex-col overflow-hidden rounded-xl border border-black/[0.08] bg-white text-left shadow-apple-sm transition-all duration-300 ease-apple hover:-translate-y-1 hover:border-ruby-700/25 hover:shadow-apple-md"
          >
            {/* Elevated Cover Showcase Stage */}
            <div className="relative flex items-center justify-center bg-gradient-to-b from-apple-surface to-[#FAFAFC] px-6 py-6 border-b border-black/[0.05]">
              <div className="relative h-48 w-32 overflow-hidden rounded-r-md rounded-l-[2px] border border-black/10 bg-white shadow-[0_12px_24px_-8px_rgba(0,0,0,0.22)] transition-transform duration-300 ease-apple group-hover:-translate-y-1 group-hover:scale-[1.03]">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 z-10 w-2 bg-gradient-to-r from-black/30 via-white/15 to-transparent"
                />
                {book.cover_url ? (
                  <img
                    src={book.cover_url}
                    alt={book.title}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center bg-ruby-50 text-ruby-700">
                    <BookOpen className="h-7 w-7 opacity-45" />
                  </div>
                )}
              </div>
            </div>

            {/* Book Metadata & Excerpt */}
            <div className="flex flex-1 flex-col p-4">
              <div className="flex items-center justify-between gap-2 text-[11px]">
                <span className="truncate font-semibold text-ruby-700">
                  {book.category_name || "Thư viện"}
                </span>
                {book.publish_year && (
                  <span className="shrink-0 font-mono text-apple-muted">
                    {book.publish_year}
                  </span>
                )}
              </div>

              <h3 className="mt-1.5 line-clamp-2 font-serif text-[16px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                {book.title}
              </h3>

              <p className="mt-1 truncate text-[12.5px] font-medium text-apple-muted">
                {book.author}
              </p>

              {book.summary && (
                <p className="mt-2 line-clamp-2 text-[12.5px] leading-relaxed text-apple-muted/90">
                  {book.summary}
                </p>
              )}

              <div className="mt-auto pt-3.5 flex items-center justify-between border-t border-black/[0.05] text-[12px]">
                <span className="inline-flex items-center gap-1 text-apple-muted">
                  <Eye className="h-3.5 w-3.5" />
                  {book.view_count.toLocaleString("vi-VN")}
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-ruby-700">
                  <span>Chi tiết</span>
                  <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

function SuggestedBooksSection({
  items,
  onSelect,
}: {
  items: Resource[];
  onSelect: (id: string) => void;
}) {
  if (!items || items.length === 0) return null;

  return (
    <section className="rounded-xl border border-black/[0.08] bg-apple-surface/75 p-6 sm:p-8">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ruby-700">
            Tuyển chọn dành cho bạn đọc
          </p>
          <h2 className="mt-1 text-[22px] font-semibold tracking-tight text-apple-ink">
            Gợi ý sách
          </h2>
        </div>
        <p className="text-[12.5px] text-apple-muted">
          Dựa trên ấn phẩm nổi bật và lượt đọc cao trong thư viện
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {items.slice(0, 6).map((book) => (
          <button
            key={book.id}
            type="button"
            onClick={() => onSelect(book.id)}
            className="group flex items-stretch gap-4 rounded-xl border border-black/[0.07] bg-white p-4 text-left shadow-apple-sm transition-all duration-300 ease-apple hover:-translate-y-0.5 hover:border-ruby-700/25 hover:shadow-apple-md"
          >
            <div className="relative h-32 w-[88px] shrink-0 overflow-hidden rounded-r-md rounded-l-[2px] border border-black/10 bg-apple-surface shadow-sm">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 left-0 z-10 w-1.5 bg-gradient-to-r from-black/25 to-transparent"
              />
              {book.cover_url ? (
                <img
                  src={book.cover_url}
                  alt={book.title}
                  className="h-full w-full object-cover transition-transform duration-500 ease-apple group-hover:scale-[1.04]"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-ruby-50 text-ruby-700">
                  <BookOpen className="h-6 w-6 opacity-45" />
                </div>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col">
              <span className="truncate text-[11px] font-semibold text-ruby-700">
                {book.category_name || "Gợi ý đọc"}
              </span>
              <h3 className="mt-1 line-clamp-2 font-serif text-[15.5px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                {book.title}
              </h3>
              <p className="mt-1 truncate text-[12px] text-apple-muted">
                {book.author}
              </p>
              {book.summary && (
                <p className="mt-1.5 line-clamp-2 text-[12px] leading-relaxed text-apple-muted/85">
                  {book.summary}
                </p>
              )}
              <div className="mt-auto pt-2 flex items-center justify-between text-[11.5px] text-apple-muted">
                <span className="inline-flex items-center gap-1">
                  <Eye className="h-3 w-3" />
                  {book.view_count.toLocaleString("vi-VN")} lượt xem
                </span>
                <ChevronRight className="h-3.5 w-3.5 text-ruby-700 opacity-70 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100" />
              </div>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}

export function ResourcePreviewPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: detail, isLoading } = useResourceDetail(id);
  const { data: audioCatalog = [] } = useResources({
    section: "audio",
    limit: 12,
  });
  const { data: suggestedBooksForVideo = [] } = useResources({
    section: "books",
    limit: 5,
    enabled: detail?.resource?.section === "videos",
  });

  const activeTrack = useAudioStore((s) => s.activeTrack);
  const isPlaying = useAudioStore((s) => s.isPlaying);
  const playTrack = useAudioStore((s) => s.playTrack);
  const pauseForVideo = useAudioStore((s) => s.pauseForVideo);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [id]);

  if (isLoading) {
    return (
      <main className="mx-auto max-w-[1320px] px-4 py-10 sm:px-6 lg:px-10">
        <div className="h-6 w-40 rounded-lg bg-apple-surface animate-pulse" />
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-4 h-96 rounded-xl bg-apple-surface animate-pulse" />
          <div className="lg:col-span-8 h-96 rounded-xl bg-apple-surface animate-pulse" />
        </div>
      </main>
    );
  }

  if (!detail || !detail.resource) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-20 text-center sm:px-6">
        <div className="rounded-xl border border-black/[0.08] bg-white p-10 shadow-apple-sm">
          <BookOpen className="mx-auto h-10 w-10 text-ruby-700/70" />
          <h1 className="mt-4 text-xl font-semibold text-apple-ink">
            Không tìm thấy tài nguyên yêu cầu
          </h1>
          <p className="mt-2 text-[14px] text-apple-muted">
            Tài nguyên có thể đã được di chuyển hoặc chưa xuất bản trên hệ
            thống.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-ruby-700 px-4 py-2.5 text-[13.5px] font-medium text-white hover:bg-ruby-800 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại Trang chủ</span>
          </Link>
        </div>
      </main>
    );
  }

  const { resource, chapters, page_count, same_category, suggested } = detail;
  const sectionMeta = SECTIONS.find((s) => s.key === resource.section);
  const isBook = resource.section === "books";
  const isDoc = resource.section === "documents";
  const isAudio = resource.section === "audio";
  const isVideo = resource.section === "videos";
  const isMovement = resource.section === "movements";

  // Match real recorded audio file first; otherwise fall back to offline TTS voice reader
  const matchedAudio = resource.audio_url
    ? resource
    : audioCatalog.find(
        (a) =>
          Boolean(a.audio_url) &&
          a.title
            .toLowerCase()
            .includes(resource.title.toLowerCase().slice(0, 14)),
      );

  const hasRecordedAudio = Boolean(matchedAudio?.audio_url);
  const isThisAudioPlaying =
    isPlaying &&
    ((matchedAudio && activeTrack?.id === matchedAudio.id) ||
      activeTrack?.id === resource.id);

  const handleListenAudio = () => {
    if (matchedAudio && matchedAudio.audio_url) {
      const playlist = audioCatalog.length > 0 ? audioCatalog : [matchedAudio];
      playTrack(matchedAudio, playlist);
    }
  };

  return (
    <main
      className="relative overflow-hidden pb-20"
      style={{
        backgroundColor: '#F7F8FA',
        backgroundImage:
          'radial-gradient(rgba(15, 23, 42, 0.055) 1px, transparent 1px), radial-gradient(circle at 12% 10%, rgba(185, 28, 28, 0.055), transparent 40%), radial-gradient(circle at 88% 25%, rgba(217, 119, 6, 0.065), transparent 42%)',
        backgroundSize: '24px 24px, 100% 100%, 100% 100%',
      }}
    >
      {/* Subtle Heritage Trong Dong Watermark */}
      <img
        src="/assets/trong-dong.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -right-32 top-14 h-[460px] w-[460px] select-none object-contain opacity-[0.045]"
      />

      {/* Subtle Top Breadcrumb Band */}
      <div className="relative z-10 border-b border-black/[0.06] bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-10">
          <nav
            className="flex items-center gap-2 text-[13px] text-apple-muted"
            aria-label="Điều hướng"
          >
            <Link to="/" className="hover:text-ruby-700 transition-colors">
              Trang chủ
            </Link>
            <ChevronRight className="h-3.5 w-3.5 opacity-60" />
            <Link
              to={`/library/${resource.section}`}
              className="hover:text-ruby-700 transition-colors"
            >
              {sectionMeta?.label || resource.section}
            </Link>
            {resource.category_name && (
              <>
                <ChevronRight className="h-3.5 w-3.5 opacity-60" />
                <span className="font-medium text-apple-ink truncate max-w-[220px]">
                  {resource.category_name}
                </span>
              </>
            )}
          </nav>

          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-1.5 text-[13px] font-medium text-apple-muted hover:text-ruby-700 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại</span>
          </button>
        </div>
      </div>

      <div className="mx-auto max-w-[1320px] px-4 pt-8 sm:px-6 lg:px-10">
        {/* ======================== BOOK DETAIL LAYOUT ======================== */}
        {isBook && (
          <>
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
              {/* Left Column: 3D Book Cover Showcase */}
              <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-5">
                <div className="flex items-center justify-center rounded-xl border border-black/[0.08] bg-gradient-to-b from-apple-surface to-white p-7 sm:p-8">
                  <div className="book-perspective">
                    <div className="book-3d-card book-3d-tilted relative h-[320px] w-[224px] rounded-r-lg rounded-l-[3px] shadow-book-3d">
                      {/* Spine depth highlight */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-0 left-0 z-10 w-3 rounded-l-[3px] bg-gradient-to-r from-black/35 via-white/15 to-transparent"
                      />
                      {/* Page block edge effect */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-y-1.5 -right-2 -z-10 w-3 rounded-r-sm border-y border-r border-black/15 bg-gradient-to-r from-[#ece8df] via-[#f9f7f2] to-[#e2ddd2]"
                      />
                      {resource.cover_url ? (
                        <img
                          src={resource.cover_url}
                          alt={resource.title}
                          className="h-full w-full rounded-r-lg rounded-l-[3px] object-cover border border-black/10"
                        />
                      ) : (
                        <div className="flex h-full w-full flex-col items-center justify-center rounded-r-lg rounded-l-[3px] bg-ruby-800 p-6 text-center text-white">
                          <BookOpen className="h-10 w-10 text-amber-200" />
                          <p className="mt-3 font-serif text-base font-semibold">
                            {resource.title}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Desktop QR Card under cover on xl, or in sidebar */}
                <div className="hidden lg:block">
                  <BookQrCard resource={resource} />
                </div>
              </div>

              {/* Right Column: Publishing Info, Primary CTAs, Summary, Chapters */}
              <div className="lg:col-span-8 xl:col-span-9 space-y-6">
                <div className="rounded-xl border border-black/[0.08] bg-white p-6 sm:p-8 shadow-apple-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-ruby-50 px-2.5 py-1 text-[11.5px] font-semibold text-ruby-700">
                      <BookOpen className="h-3.5 w-3.5" />
                      {resource.category_name || "Sách điện tử"}
                    </span>
                    {resource.is_featured && (
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2.5 py-1 text-[11.5px] font-semibold text-amber-800">
                        <Sparkles className="h-3.5 w-3.5" />
                        Ấn phẩm nổi bật
                      </span>
                    )}
                  </div>

                  <h1 className="mt-3.5 font-serif text-2xl sm:text-[34px] font-semibold leading-[1.2] tracking-tight text-apple-ink">
                    {resource.title}
                  </h1>

                  {/* Publishing Metadata Grid */}
                  <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl border border-black/[0.06] bg-apple-surface/60 p-4 sm:grid-cols-4">
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-apple-muted">
                        Tác giả
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-semibold text-apple-ink">
                        {resource.author || "Đang cập nhật"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-apple-muted">
                        Nhà xuất bản
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-semibold text-apple-ink">
                        {resource.publisher || "Thư viện Sư đoàn 5"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-apple-muted">
                        Năm xuất bản
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-semibold text-apple-ink">
                        {resource.publish_year || "2025"}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] font-medium uppercase tracking-wider text-apple-muted">
                        Thống kê
                      </p>
                      <p className="mt-0.5 text-[13.5px] font-semibold text-apple-ink">
                        {resource.view_count.toLocaleString("vi-VN")} lượt xem
                      </p>
                    </div>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate(`/read/${resource.id}`)}
                      className="inline-flex items-center gap-2 rounded-lg bg-ruby-700 px-5 py-3 text-[14px] font-semibold text-white shadow-apple-sm hover:bg-ruby-800 transition-all ease-apple hover:-translate-y-0.5"
                    >
                      <BookOpen className="h-4 w-4" />
                      <span>Đọc sách ngay</span>
                    </button>

                    {hasRecordedAudio && (
                      <button
                        type="button"
                        onClick={handleListenAudio}
                        className={`inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-[14px] font-semibold transition-all ${
                          isThisAudioPlaying
                            ? "border-emerald-600/30 bg-emerald-50 text-emerald-800"
                            : "border-black/[0.12] bg-white text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700"
                        }`}
                      >
                        {isThisAudioPlaying ? (
                          <Pause className="h-4 w-4" />
                        ) : (
                          <Headphones className="h-4 w-4 text-ruby-700" />
                        )}
                        <span>
                          {isThisAudioPlaying ? "Đang phát sách nói" : "Nghe sách nói"}
                        </span>
                      </button>
                    )}

                    {resource.file_url && (
                      <a
                        href={resource.file_url}
                        download
                        className="inline-flex items-center gap-2 rounded-lg border border-black/[0.1] bg-apple-surface/80 px-4 py-3 text-[13.5px] font-medium text-apple-ink hover:bg-apple-surface transition-colors"
                      >
                        <Download className="h-4 w-4" />
                        <span>Tải bản gốc</span>
                      </a>
                    )}
                  </div>

                  {/* Summary / Synopsis */}
                  <div className="mt-7 border-t border-black/[0.06] pt-6">
                    <h2 className="text-[14px] font-semibold uppercase tracking-wider text-apple-muted">
                      Giới thiệu nội dung
                    </h2>
                    <p className="mt-2.5 text-[15px] leading-[1.75] text-apple-ink/90 whitespace-pre-line">
                      {resource.summary ||
                        "Ấn phẩm điện tử chính thống thuộc hệ thống Thư viện Số Sư đoàn 5 - Quân khu 7."}
                    </p>
                    {resource.content && (
                      <p className="mt-3 text-[14.5px] leading-[1.75] text-apple-muted whitespace-pre-line">
                        {resource.content}
                      </p>
                    )}
                  </div>
                </div>

                {/* Table of Contents (Only shown when book genuinely has built-in / authored chapters) */}
                {(() => {
                  const visibleChapters = isPdfUrl(resource.file_url)
                    ? chapters.filter(
                        (ch) =>
                          !isAutoChunkChapterTitle(ch.title) &&
                          !hasBrokenVietnameseSpacing(ch.title),
                      )
                    : chapters;

                  if (visibleChapters.length === 0) return null;

                  return (
                    <div className="rounded-xl border border-black/[0.08] bg-white p-6 sm:p-7 shadow-apple-sm">
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-black/[0.06]">
                        <div className="flex items-center gap-2">
                          <ListOrdered className="h-4 w-4 text-ruby-700" />
                          <h2 className="text-[17px] font-semibold text-apple-ink">
                            Mục lục chương
                          </h2>
                        </div>
                        <span className="text-[12.5px] text-apple-muted">
                          {visibleChapters.length} mục -{" "}
                          {Math.max(page_count, visibleChapters.length * 2)} trang
                          đọc 3D
                        </span>
                      </div>

                      <div className="mt-2 divide-y divide-black/[0.06]">
                        {visibleChapters.map((ch) => {
                          const { cleanText } = parseChapterPdfMeta(ch.content);
                          const startPdfPage = resolveChapterStartPdfPage(ch);
                          const previewSnippet = hasBrokenVietnameseSpacing(
                            cleanText,
                          )
                            ? ""
                            : cleanText.replace(/\s+/g, " ").slice(0, 120);
                          return (
                            <button
                              key={ch.id}
                              type="button"
                              onClick={() =>
                                navigate(
                                  `/read/${resource.id}?chapter=${ch.chapter_number}`,
                                )
                              }
                              className="group flex w-full items-center justify-between gap-4 py-3.5 px-2 rounded-lg text-left hover:bg-apple-surface/80 transition-colors"
                            >
                              <div className="flex items-baseline gap-3 min-w-0">
                                <span className="shrink-0 rounded bg-ruby-50 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-ruby-700">
                                  {startPdfPage
                                    ? `Tr. ${startPdfPage}`
                                    : `Chương ${ch.chapter_number}`}
                                </span>
                                <div className="min-w-0">
                                  <p className="truncate text-[14.5px] font-medium text-apple-ink group-hover:text-ruby-700 transition-colors">
                                    {ch.title}
                                  </p>
                                  {previewSnippet && (
                                    <p className="mt-0.5 line-clamp-1 text-[12.5px] text-apple-muted">
                                      {previewSnippet}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-apple-muted group-hover:text-ruby-700">
                                <span>Đọc</span>
                                <ChevronRight className="h-4 w-4" />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}

                {/* Mobile/Tablet QR Card */}
                <div className="lg:hidden">
                  <BookQrCard resource={resource} />
                </div>
              </div>
            </div>

            {/* Redesigned Recommendations: Same Category + Curated Suggestions (Sách mới hidden per user request) */}
            <div className="mt-14 space-y-12">
              <SameCategorySection
                categoryName={resource.category_name}
                items={same_category}
                onSelect={(nextId) => navigate(`/resource/${nextId}`)}
              />
              <SuggestedBooksSection
                items={suggested}
                onSelect={(nextId) => navigate(`/resource/${nextId}`)}
              />
            </div>
          </>
        )}

        {/* ======================== NON-BOOK RESOURCE DETAIL LAYOUT ======================== */}
        {!isBook && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-6">
              <article className="rounded-xl border border-black/[0.08] bg-white p-6 sm:p-8 shadow-apple-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-md bg-ruby-50 px-2.5 py-1 text-[11.5px] font-semibold text-ruby-700">
                    {isDoc && <FileText className="h-3.5 w-3.5" />}
                    {isAudio && <Headphones className="h-3.5 w-3.5" />}
                    {isVideo && <Film className="h-3.5 w-3.5" />}
                    {isMovement && <Flame className="h-3.5 w-3.5" />}
                    {resource.category_name || sectionMeta?.label}
                  </span>
                  {resource.doc_number && (
                    <span className="rounded-md bg-apple-surface px-2.5 py-1 font-mono text-[12px] font-semibold text-apple-ink">
                      Số: {resource.doc_number}
                    </span>
                  )}
                </div>

                <h1 className="mt-4 font-serif text-2xl sm:text-3xl font-semibold leading-snug text-apple-ink">
                  {resource.title}
                </h1>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-black/[0.06] py-3 text-[13px] text-apple-muted">
                  {resource.author && (
                    <span className="inline-flex items-center gap-1.5">
                      <UserIcon className="h-3.5 w-3.5" />
                      {resource.author}
                    </span>
                  )}
                  {resource.issuing_agency && (
                    <span className="inline-flex items-center gap-1.5">
                      <Building2 className="h-3.5 w-3.5" />
                      {resource.issuing_agency}
                    </span>
                  )}
                  {(resource.issued_date || resource.published_at) && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5" />
                      {formatDateVi(
                        resource.issued_date || resource.published_at,
                      )}
                    </span>
                  )}
                  {resource.duration_seconds > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <Clock className="h-3.5 w-3.5" />
                      {formatDuration(resource.duration_seconds)}
                    </span>
                  )}
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="h-3.5 w-3.5" />
                    {resource.view_count.toLocaleString("vi-VN")} lượt xem
                  </span>
                </div>

                {/* Video Player (auto-pauses background audiobook) */}
                {isVideo && (
                  <div className="mt-6 overflow-hidden rounded-xl border border-black/[0.1] bg-[#0E1626]">
                    {resource.video_url ? (
                      <video
                        src={resource.video_url}
                        poster={resource.cover_url || undefined}
                        controls
                        onPlay={() => pauseForVideo()}
                        className="aspect-video w-full bg-black"
                      />
                    ) : (
                      <div className="relative aspect-video w-full flex flex-col items-center justify-center text-white p-6">
                        {resource.cover_url && (
                          <img
                            src={resource.cover_url}
                            alt={resource.title}
                            className="absolute inset-0 h-full w-full object-cover opacity-35"
                          />
                        )}
                        <div className="relative z-10 text-center max-w-md">
                          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-ruby-700 text-white shadow-apple-lg">
                            <Play className="h-6 w-6 fill-current ml-0.5" />
                          </div>
                          <p className="mt-4 text-[14px] font-medium">
                            Video mẫu đang ở chế độ xem trước nội bộ
                          </p>
                          <p className="mt-1 text-[12.5px] text-white/75">
                            Quản trị viên có thể tải lên tệp .mp4 / .webm trong
                            trang Quản trị để phát trực tiếp hỗ trợ tua nhanh.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Audio Trigger Panel */}
                {isAudio && (
                  <div className="mt-6 flex flex-col gap-4 rounded-xl border border-black/[0.08] bg-[#0D2E2C] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4 min-w-0">
                      {resource.cover_url && (
                        <img
                          src={resource.cover_url}
                          alt={resource.title}
                          className="h-16 w-16 shrink-0 rounded-lg object-cover border border-white/15"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                          Phát sách nói trong nền
                        </p>
                        <p className="mt-0.5 truncate text-[15px] font-semibold">
                          {resource.title}
                        </p>
                        <p className="text-[12.5px] text-white/70">
                          {resource.author} - Thời lượng{" "}
                          {formatDuration(resource.duration_seconds)}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        playTrack(
                          resource,
                          audioCatalog.length > 0 ? audioCatalog : [resource],
                        )
                      }
                      className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-ruby-700 px-4 py-2.5 text-[13.5px] font-semibold text-white hover:bg-ruby-600 transition-colors"
                    >
                      {activeTrack?.id === resource.id && isPlaying ? (
                        <>
                          <Pause className="h-4 w-4 fill-current" />
                          <span>Tạm dừng</span>
                        </>
                      ) : (
                        <>
                          <Play className="h-4 w-4 fill-current" />
                          <span>Phát trong nền</span>
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* Movement Hero Cover */}
                {isMovement && resource.cover_url && (
                  <div className="mt-6 overflow-hidden rounded-xl border border-black/[0.08] bg-apple-surface">
                    <img
                      src={resource.cover_url}
                      alt={resource.title}
                      className="max-h-[420px] w-full object-cover"
                    />
                  </div>
                )}

                {/* Summary & Full Body Content (Documents = Summary + PDF-only; Movements = Summary + Article) */}
                <div className="mt-6 space-y-4">
                  {/* Offline TTS Quick Listen Bar for Documents & Movements */}
                  {(isDoc || isMovement) && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-indigo-600/15 bg-indigo-50/50 px-4 py-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-600 text-white">
                          <Radio className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-apple-ink">
                            {isDoc
                              ? "Nghe đọc tóm tắt văn bản (Giọng đọc Offline)"
                              : "Nghe bài viết phong trào (Giọng đọc Offline)"}
                          </p>
                          <p className="text-[11.5px] text-apple-muted">
                            Chuyển trực tiếp nội dung số thành giọng đọc trong
                            nền, có thể vừa nghe vừa duyệt trang
                          </p>
                        </div>
                      </div>
                      {hasRecordedAudio && (
                        <button
                          type="button"
                          onClick={handleListenAudio}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3.5 py-2 text-[12.5px] font-semibold transition-colors ${
                            isThisAudioPlaying
                              ? "bg-emerald-600 text-white hover:bg-emerald-700"
                              : "bg-ruby-700 text-white hover:bg-ruby-800"
                          }`}
                        >
                          {isThisAudioPlaying ? (
                            <>
                              <Pause className="h-3.5 w-3.5 fill-current" />
                              <span>Tạm dừng</span>
                            </>
                          ) : (
                            <>
                              <Play className="h-3.5 w-3.5 fill-current" />
                              <span>Nghe ngay</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  )}

                  {resource.summary && (
                    <div className="rounded-xl bg-apple-surface/80 p-4 sm:p-5 border border-black/[0.05]">
                      {isDoc && (
                        <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
                          Tóm tắt nội dung văn bản
                        </p>
                      )}
                      <p className="text-[15px] font-medium leading-relaxed text-apple-ink whitespace-pre-line">
                        {resource.summary}
                      </p>
                    </div>
                  )}

                  {!isDoc &&
                    (resource.content ? (
                      <div className="text-[15px] leading-[1.8] text-apple-ink/90 whitespace-pre-line">
                        {resource.content}
                      </div>
                    ) : (
                      <div className="space-y-3 text-[15px] leading-[1.8] text-apple-ink/85">
                        <p>
                          Tài nguyên này được lưu trữ và phổ biến chính thức
                          trên hệ thống Cổng Thư viện Số điện tử Sư đoàn 5 -
                          Quân khu 7 phục vụ tra cứu nhanh trong mạng nội bộ.
                        </p>
                        {isMovement && (
                          <p>
                            Hoạt động nằm trong chuỗi phong trào thi đua quyết
                            thắng, góp phần xây dựng môi trường văn hóa đọc lành
                            mạnh, lan tỏa tinh thần tự học và sáng tạo chuyển
                            đổi số tại đơn vị.
                          </p>
                        )}
                      </div>
                    ))}
                </div>

                {/* Document PDF Viewer (Primary reading mode for Công văn / Nghị quyết / Chỉ thị) */}
                {isDoc && (
                  <div className="mt-6 space-y-3 border-t border-black/[0.06] pt-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="inline-flex items-center gap-2 text-[14.5px] font-semibold text-apple-ink">
                        <Layers className="h-4 w-4 text-ruby-700" />
                        Toàn văn văn bản (PDF)
                      </span>
                      {resource.file_url && (
                        <div className="flex flex-wrap items-center gap-2">
                          <a
                            href={resource.file_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-black/[0.1] bg-white px-3.5 py-2 text-[12.5px] font-medium text-apple-ink hover:border-ruby-700/35 hover:text-ruby-700 transition-colors"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                            <span>Mở toàn màn hình</span>
                          </a>
                          <a
                            href={resource.file_url}
                            download
                            className="inline-flex items-center gap-1.5 rounded-lg bg-ruby-700 px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-ruby-800 transition-colors"
                          >
                            <Download className="h-3.5 w-3.5" />
                            <span>Tải PDF</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {resource.file_url ? (
                      resource.file_url.toLowerCase().includes(".pdf") ||
                      resource.file_url.startsWith("blob:") ? (
                        <iframe
                          src={resource.file_url}
                          title={resource.title}
                          className="h-[680px] w-full rounded-xl border border-black/[0.1] bg-apple-surface"
                        />
                      ) : (
                        <div className="rounded-xl border border-black/[0.08] bg-apple-surface/60 p-6 text-center">
                          <FileText className="mx-auto h-8 w-8 text-ruby-700/75" />
                          <p className="mt-2 text-[14px] font-medium text-apple-ink">
                            Tệp văn bản đã sẵn sàng tải xuống
                          </p>
                          <p className="mt-1 text-[12.5px] text-apple-muted">
                            Khuyến nghị Quản trị viên tải tệp định dạng .pdf để
                            hiển thị xem trực tiếp ngay trong trang.
                          </p>
                        </div>
                      )
                    ) : (
                      <div className="rounded-xl border border-dashed border-black/[0.14] bg-apple-surface/50 p-8 text-center">
                        <FileText className="mx-auto h-9 w-9 text-ruby-700/60" />
                        <p className="mt-3 text-[14.5px] font-semibold text-apple-ink">
                          Chưa đính kèm tệp PDF chính thức
                        </p>
                        <p className="mx-auto mt-1 max-w-md text-[12.5px] leading-relaxed text-apple-muted">
                          Văn bản mẫu đang hiển thị phần tóm tắt. Quản trị viên
                          có thể vào mục Quản trị để đính kèm tệp PDF gốc cho
                          đọc trực tiếp tại đây.
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </article>
            </div>

            {/* Right Sidebar: QR Card + Related Items */}
            <aside className="lg:col-span-4 space-y-6">
              <BookQrCard resource={resource} />

              {resource.section === "videos" &&
                suggestedBooksForVideo.length > 0 && (
                  <div className="rounded-lg border border-black/[0.08] bg-white p-5 shadow-apple-sm">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-apple-ink">
                        <BookOpen className="h-4 w-4 text-ruby-700" />
                        <span>Gợi ý sách nên đọc</span>
                      </h3>
                      <Link
                        to="/library/books"
                        className="text-[12px] font-medium text-ruby-700 hover:underline"
                      >
                        Tủ sách
                      </Link>
                    </div>
                    <div className="mt-3 divide-y divide-black/[0.06]">
                      {suggestedBooksForVideo.map((book) => (
                        <button
                          key={book.id}
                          type="button"
                          onClick={() => navigate(`/resource/${book.id}`)}
                          className="group flex w-full items-center gap-3 py-2.5 text-left"
                        >
                          <div className="h-[58px] w-[42px] shrink-0 overflow-hidden rounded-[4px] border border-black/[0.08] bg-apple-surface">
                            <img
                              src={book.cover_url}
                              alt={book.title}
                              className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10.5px] font-semibold uppercase tracking-wider text-ruby-700">
                              {book.category_name || "Sách"}
                            </p>
                            <p className="line-clamp-2 text-[13px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                              {book.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11.5px] text-apple-muted">
                              {book.author}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

              {resource.section !== "videos" && same_category.length > 0 && (
                <div className="rounded-lg border border-black/[0.08] bg-white p-5 shadow-apple-sm">
                  <h3 className="text-[15px] font-semibold text-apple-ink">
                    Cùng chuyên mục{" "}
                    {resource.category_name || sectionMeta?.label}
                  </h3>
                  <div className="mt-3 divide-y divide-black/[0.06]">
                    {same_category.slice(0, 5).map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => navigate(`/resource/${rel.id}`)}
                        className="group block w-full py-3 text-left"
                      >
                        <p className="line-clamp-2 text-[13.5px] font-medium text-apple-ink group-hover:text-ruby-700 transition-colors">
                          {rel.title}
                        </p>
                        <p className="mt-1 text-[12px] text-apple-muted">
                          {rel.doc_number ? `${rel.doc_number} - ` : ""}
                          {rel.author}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}

        {/* Horizontal Same-Category Video Grid for Video Detail Pages */}
        {resource.section === "videos" && same_category.length > 0 && (
          <section className="mt-8 border-t border-black/[0.08] pt-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h3 className="text-[17px] font-bold tracking-tight text-apple-ink">
                Cùng chuyên mục{" "}
                {resource.category_name || sectionMeta?.label}
              </h3>
              <Link
                to="/library/videos"
                className="text-[13px] font-semibold text-ruby-700 hover:underline"
              >
                Xem tất cả video
              </Link>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {same_category.slice(0, 4).map((rel) => (
                <button
                  key={rel.id}
                  type="button"
                  onClick={() => navigate(`/resource/${rel.id}`)}
                  className="group flex flex-col overflow-hidden rounded-lg border border-black/[0.08] bg-white text-left shadow-apple-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-ruby-700/35 hover:shadow-apple-md"
                >
                  <div className="relative aspect-[16/9] w-full overflow-hidden bg-black">
                    {rel.cover_url ? (
                      <img
                        src={rel.cover_url}
                        alt={rel.title}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-white/40">
                        <Film className="h-6 w-6" />
                      </div>
                    )}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/25">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/65 text-white ring-1 ring-white/40 transition-transform group-hover:scale-110 group-hover:bg-ruby-700">
                        <Play className="ml-0.5 h-4 w-4 fill-white" />
                      </span>
                    </div>
                    {rel.duration_seconds ? (
                      <span className="absolute bottom-1.5 right-1.5 rounded bg-black/80 px-1.5 py-0.5 font-mono text-[10px] text-white">
                        {formatDuration(rel.duration_seconds)}
                      </span>
                    ) : null}
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <span className="text-[10.5px] font-semibold uppercase tracking-wider text-ruby-700">
                      {rel.category_name || "Video"}
                    </span>
                    <p className="mt-1 line-clamp-2 text-[13.5px] font-semibold leading-snug text-apple-ink group-hover:text-ruby-700 transition-colors">
                      {rel.title}
                    </p>
                    <p className="mt-auto pt-2 text-[11.5px] text-apple-muted">
                      {rel.author}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
