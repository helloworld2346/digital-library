import { useEffect, useMemo, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import type * as pdfjsLib from "pdfjs-dist";
import {
  ArrowLeft,
  BookOpen,
  Download,
  FileText,
  Headphones,
  List,
  Loader2,
  Minus,
  Moon,
  Pause,
  Plus,
  Radio,
  Sun,
  X,
} from "lucide-react";
import { useBookPages, useResourceDetail, useResources } from "../api/library";
import {
  FlipBook3D,
  type FlipBook3DHandle,
  type ReaderPage,
  type ReaderTheme,
} from "../components/reader/FlipBook3D";
import { useAudioStore } from "../store/audioStore";
import { buildSpeechTextForResource } from "../utils/ttsEngine";
import {
  extractCleanTextFromPdfUrl,
  getPdfOutlineEntries,
  hasBrokenVietnameseSpacing,
  isPdfUrl,
  openPdfDocumentFromUrl,
  parseChapterPdfMeta,
  renderPdfPageToBlobUrl,
  resolveChapterStartPdfPage,
  type PdfOutlineEntry,
} from "../utils/pdfBookExtractor";
import type { BookChapter, BookPage, Resource } from "../types/api";

const FONT_SIZES = [13.5, 14.5, 16, 17.5, 19.5] as const;

interface TocEntry {
  id: string;
  chapterNumber: number;
  title: string;
  targetPageIndex: number;
  displayPageLabel: string;
}

const DESK_THEME: Record<
  ReaderTheme,
  {
    deskStyle: React.CSSProperties;
    patternOpacity: string;
    bar: string;
    text: string;
    muted: string;
    control: string;
    glowClass: string;
  }
> = {
  light: {
    deskStyle: {
      background:
        "radial-gradient(ellipse 80% 65% at 50% 42%, #FAF9F6 0%, #E7EAEF 58%, #D8DEE7 100%)",
    },
    patternOpacity: "opacity-[0.22]",
    bar: "bg-white/88 border-black/[0.08] text-apple-ink",
    text: "text-apple-ink",
    muted: "text-apple-muted",
    control:
      "border-black/[0.1] bg-white/95 text-apple-ink hover:border-ruby-700/35",
    glowClass: "bg-ruby-700/[0.04]",
  },
  sepia: {
    deskStyle: {
      background:
        "radial-gradient(ellipse 82% 68% at 50% 42%, #EFE2CA 0%, #DEC8A6 56%, #C5AA83 100%)",
    },
    patternOpacity: "opacity-[0.18]",
    bar: "bg-[#F8F1E3]/90 border-[#BFA886]/60 text-[#35281C]",
    text: "text-[#35281C]",
    muted: "text-[#6F5B44]",
    control:
      "border-[#C2AB89]/75 bg-[#FAF5EB] text-[#35281C] hover:border-[#9A2B1F]/40",
    glowClass: "bg-amber-900/[0.07]",
  },
  dark: {
    deskStyle: {
      background:
        "radial-gradient(ellipse 76% 64% at 50% 40%, #24222D 0%, #14161D 56%, #0A0B0F 100%)",
    },
    patternOpacity: "opacity-[0.12]",
    bar: "bg-[#161820]/90 border-white/[0.08] text-[#E5E5EA]",
    text: "text-[#E5E5EA]",
    muted: "text-[#9A9AA4]",
    control:
      "border-white/[0.12] bg-[#21242E] text-[#E5E5EA] hover:border-amber-300/40",
    glowClass: "bg-amber-400/[0.06]",
  },
};

function paginateBookContent(
  resource: Resource,
  chapters: BookChapter[],
  rawPages: BookPage[],
  fontSize: number,
): { pages: ReaderPage[]; chapterStartPage: Record<number, number> } {
  const charsPerPage = Math.round(760 * Math.pow(15.5 / fontSize, 1.35));
  const pages: ReaderPage[] = [
    {
      pageNumber: 0,
      isCoverPage: true,
      paragraphs: [],
    },
  ];
  const chapterStartPage: Record<number, number> = {};
  let pageCounter = 1;

  if (chapters.length > 0) {
    for (const ch of chapters) {
      chapterStartPage[ch.chapter_number] = pages.length;
      const { cleanText } = parseChapterPdfMeta(ch.content);
      const rawParas = cleanText
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean);

      const blocks: string[] = [];
      for (const p of rawParas) {
        if (p.length <= charsPerPage) {
          blocks.push(p);
        } else {
          const sentences = p.match(/[^.!?]+[.!?]+|[^.!?]+$/g) || [p];
          let acc = "";
          for (const s of sentences) {
            if ((acc + " " + s).trim().length > charsPerPage * 0.84 && acc) {
              blocks.push(acc.trim());
              acc = s.trim();
            } else {
              acc = (acc + " " + s).trim();
            }
          }
          if (acc) blocks.push(acc);
        }
      }

      let currentParas: string[] = [];
      let currentLen = 0;
      let isFirstOfChapter = true;

      for (const block of blocks) {
        const effectiveCap = isFirstOfChapter
          ? Math.round(charsPerPage * 0.74)
          : charsPerPage;
        if (
          currentParas.length > 0 &&
          currentLen + block.length > effectiveCap
        ) {
          pages.push({
            pageNumber: pageCounter++,
            chapterNumber: ch.chapter_number,
            chapterTitle: ch.title,
            isChapterStart: isFirstOfChapter,
            paragraphs: currentParas,
          });
          currentParas = [block];
          currentLen = block.length;
          isFirstOfChapter = false;
        } else {
          currentParas.push(block);
          currentLen += block.length + 34;
        }
      }

      if (currentParas.length > 0) {
        pages.push({
          pageNumber: pageCounter++,
          chapterNumber: ch.chapter_number,
          chapterTitle: ch.title,
          isChapterStart: isFirstOfChapter,
          paragraphs: currentParas,
        });
      }
    }
  } else if (rawPages.length > 0) {
    for (const rp of rawPages) {
      pages.push({
        pageNumber: pageCounter++,
        paragraphs: rp.content
          .split(/\n{2,}/)
          .map((p) => p.trim())
          .filter(Boolean),
      });
    }
  } else {
    const fallbackText = [resource.summary, resource.content]
      .filter(Boolean)
      .join("\n\n");
    pages.push({
      pageNumber: pageCounter++,
      chapterTitle: resource.title,
      isChapterStart: true,
      paragraphs: fallbackText
        ? fallbackText.split(/\n{2,}/).filter(Boolean)
        : ["Nội dung ấn phẩm đang được cập nhật trên hệ thống Thư viện Số."],
    });
  }

  return { pages, chapterStartPage };
}

export function BookReaderPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const flipBookRef = useRef<FlipBook3DHandle>(null);
  const initialChapterHandledRef = useRef<string | null>(null);

  const { data: detail, isLoading } = useResourceDetail(id);
  const { data: rawPages = [] } = useBookPages(id);
  const { data: audioCatalog = [] } = useResources({
    section: "audio",
    limit: 12,
  });

  const [theme, setTheme] = useState<ReaderTheme>("light");
  const [fontSizeIdx, setFontSizeIdx] = useState(2); // 16px default (text books only)
  const [currentPage, setCurrentPage] = useState(0);
  const [tocOpen, setTocOpen] = useState(false);
  const [preparingTts, setPreparingTts] = useState(false);

  // Original PDF 3D rendering state
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderedUrlsRef = useRef<Record<number, string>>({});
  const inFlightPagesRef = useRef<Set<number>>(new Set());
  const [pdfTotalPages, setPdfTotalPages] = useState(0);
  const [pdfAspectRatio, setPdfAspectRatio] = useState<number | undefined>(
    undefined,
  );
  const [pdfOutline, setPdfOutline] = useState<PdfOutlineEntry[]>([]);
  const [pdfPageImages, setPdfPageImages] = useState<Record<number, string>>(
    {},
  );
  const [pdfLoading, setPdfLoading] = useState(false);
  const [pdfLoadFailed, setPdfLoadFailed] = useState(false);

  const activeTrack = useAudioStore((s) => s.activeTrack);
  const isPlaying = useAudioStore((s) => s.isPlaying);
  const playTrack = useAudioStore((s) => s.playTrack);
  const playTtsResource = useAudioStore((s) => s.playTtsResource);

  const fontSize = FONT_SIZES[fontSizeIdx];
  const resource = detail?.resource;
  const chapters = detail?.chapters ?? [];

  const hasOriginalPdf = Boolean(
    resource && isPdfUrl(resource.file_url) && !pdfLoadFailed,
  );

  // Determine Cover Case:
  // Case 1: PDF Page 1 already IS the cover ("-p1cover" filename or no separate cover uploaded) -> start directly at PDF Page 1
  // Case 2: Separate cover image uploaded/generated -> prepend synthetic Cover Sheet before PDF Page 1
  const prependSeparateCover = useMemo(() => {
    if (!resource || !hasOriginalPdf) return false;
    if (!resource.cover_url) return false;
    if (resource.cover_url.toLowerCase().includes("-p1cover")) return false;
    // Also check if first chapter explicitly starts at page 2+ (indicates Page 1 was PDF cover)
    if (chapters.length > 0) {
      const firstPdfPage = resolveChapterStartPdfPage(chapters[0]);
      if (firstPdfPage && firstPdfPage >= 2) return false;
    }
    return true;
  }, [resource, hasOriginalPdf, chapters]);

  // Open original PDF document when available
  useEffect(() => {
    if (!resource || !isPdfUrl(resource.file_url)) {
      setPdfTotalPages(0);
      setPdfOutline([]);
      setPdfPageImages({});
      setPdfAspectRatio(undefined);
      setPdfLoading(false);
      setPdfLoadFailed(false);
      return;
    }

    let cancelled = false;
    setPdfLoading(true);
    setPdfLoadFailed(false);
    setPdfTotalPages(0);
    setPdfOutline([]);
    setPdfPageImages({});
    inFlightPagesRef.current.clear();

    const revokeAll = () => {
      Object.values(renderedUrlsRef.current).forEach((url) => {
        if (url.startsWith("blob:")) URL.revokeObjectURL(url);
      });
      renderedUrlsRef.current = {};
    };

    revokeAll();

    const pdfUrl = resource.file_url;
    if (!pdfUrl) return;

    openPdfDocumentFromUrl(pdfUrl)
      .then(async (pdf) => {
        if (cancelled) {
          await pdf.destroy();
          return;
        }
        pdfDocRef.current = pdf;
        const total = pdf.numPages;

        // Read Page 1 dimensions + embedded PDF Outline immediately
        const [firstPage, outline] = await Promise.all([
          pdf.getPage(1),
          getPdfOutlineEntries(pdf),
        ]);
        if (cancelled) return;

        const vp = firstPage.getViewport({ scale: 1 });
        if (vp.width > 0 && vp.height > 0) {
          setPdfAspectRatio(vp.width / vp.height);
        }
        setPdfOutline(outline);
        setPdfTotalPages(total);
        setPdfLoading(false);
      })
      .catch(() => {
        if (!cancelled) {
          setPdfLoadFailed(true);
          setPdfLoading(false);
        }
      });

    return () => {
      cancelled = true;
      inFlightPagesRef.current.clear();
      const doc = pdfDocRef.current;
      pdfDocRef.current = null;
      if (doc) {
        doc.destroy().catch(() => {});
      }
      revokeAll();
    };
  }, [resource?.id, resource?.file_url]);

  // Prioritized on-demand PDF page renderer around the user's current spread
  useEffect(() => {
    const pdf = pdfDocRef.current;
    if (!pdf || pdfTotalPages === 0 || !hasOriginalPdf) return;

    let cancelled = false;
    const coverOffset = prependSeparateCover ? 1 : 0;
    const activePdfPage = Math.max(1, currentPage + 1 - coverOffset);

    // Build prioritized render queue: current spread first, then next 6, then prev 4, then nearby
    const candidates: number[] = [];
    const pushIfValid = (p: number) => {
      if (p >= 1 && p <= pdfTotalPages && !candidates.includes(p)) {
        candidates.push(p);
      }
    };

    pushIfValid(activePdfPage);
    pushIfValid(activePdfPage + 1);
    pushIfValid(activePdfPage + 2);
    pushIfValid(activePdfPage + 3);
    pushIfValid(activePdfPage - 1);
    pushIfValid(activePdfPage - 2);
    for (let d = 4; d <= 10; d++) {
      pushIfValid(activePdfPage + d);
    }
    for (let d = 3; d <= 6; d++) {
      pushIfValid(activePdfPage - d);
    }

    const renderQueue = async () => {
      for (const pageNum of candidates) {
        if (cancelled || pdfDocRef.current !== pdf) return;
        if (
          renderedUrlsRef.current[pageNum] ||
          inFlightPagesRef.current.has(pageNum)
        ) {
          continue;
        }
        inFlightPagesRef.current.add(pageNum);
        try {
          const blobUrl = await renderPdfPageToBlobUrl(pdf, pageNum, 900);
          if (cancelled || pdfDocRef.current !== pdf) {
            if (blobUrl.startsWith("blob:")) URL.revokeObjectURL(blobUrl);
            return;
          }
          renderedUrlsRef.current[pageNum] = blobUrl;
          setPdfPageImages((prev) => ({ ...prev, [pageNum]: blobUrl }));
        } catch {
          // Ignore single page render failure
        } finally {
          inFlightPagesRef.current.delete(pageNum);
        }
      }
    };

    renderQueue();
    return () => {
      cancelled = true;
    };
  }, [pdfTotalPages, currentPage, hasOriginalPdf, prependSeparateCover]);

  // Build ReaderPage[] + TOC entries for BOTH Original PDF mode and Text-Book mode
  const { pages, tocItems, chapterStartPage } = useMemo(() => {
    if (!resource) {
      return {
        pages: [] as ReaderPage[],
        tocItems: [] as TocEntry[],
        chapterStartPage: {} as Record<number, number>,
      };
    }

    // Mode 1: Original PDF Pages preserved 100% intact inside 3D FlipBook
    if (hasOriginalPdf && pdfTotalPages > 0) {
      const pdfPages: ReaderPage[] = [];
      const coverOffset = prependSeparateCover ? 1 : 0;

      if (prependSeparateCover) {
        pdfPages.push({
          pageNumber: 0,
          isCoverPage: true,
          paragraphs: [],
        });
      }

      for (let p = 1; p <= pdfTotalPages; p++) {
        pdfPages.push({
          pageNumber: p,
          isPdfPage: true,
          pdfPageNumber: p,
          paragraphs: [],
        });
      }

      const map: Record<number, number> = {};
      const items: TocEntry[] = [];

      // Check whether saved DB chapters are clean or have legacy broken spacing
      const hasLegacyBrokenChapters = chapters.some(
        (c) =>
          hasBrokenVietnameseSpacing(c.title) ||
          hasBrokenVietnameseSpacing(c.content),
      );

      if (
        pdfOutline.length >= 2 &&
        (chapters.length === 0 || hasLegacyBrokenChapters)
      ) {
        pdfOutline.forEach((entry, idx) => {
          const targetIdx = Math.min(
            pdfPages.length - 1,
            Math.max(0, entry.pageNumber - 1 + coverOffset),
          );
          const chNum = idx + 1;
          map[chNum] = targetIdx;
          items.push({
            id: `outline-${chNum}`,
            chapterNumber: chNum,
            title: entry.title,
            targetPageIndex: targetIdx,
            displayPageLabel: `Tr. ${entry.pageNumber}`,
          });
        });
      } else if (chapters.length > 0) {
        chapters.forEach((ch, idx) => {
          const resolvedPdfPage = resolveChapterStartPdfPage(ch);
          const fallbackPdfPage = Math.max(
            1,
            Math.min(
              pdfTotalPages,
              Math.round((idx / Math.max(1, chapters.length)) * pdfTotalPages) +
                1,
            ),
          );
          const pdfPageNum = resolvedPdfPage
            ? Math.min(pdfTotalPages, Math.max(1, resolvedPdfPage))
            : fallbackPdfPage;
          const targetIdx = Math.min(
            pdfPages.length - 1,
            Math.max(0, pdfPageNum - 1 + coverOffset),
          );
          map[ch.chapter_number] = targetIdx;
          items.push({
            id: ch.id,
            chapterNumber: ch.chapter_number,
            title: ch.title,
            targetPageIndex: targetIdx,
            displayPageLabel: `Tr. ${pdfPageNum}`,
          });
        });
      } else if (pdfOutline.length > 0) {
        pdfOutline.forEach((entry, idx) => {
          const targetIdx = Math.min(
            pdfPages.length - 1,
            Math.max(0, entry.pageNumber - 1 + coverOffset),
          );
          const chNum = idx + 1;
          map[chNum] = targetIdx;
          items.push({
            id: `outline-${chNum}`,
            chapterNumber: chNum,
            title: entry.title,
            targetPageIndex: targetIdx,
            displayPageLabel: `Tr. ${entry.pageNumber}`,
          });
        });
      }

      return { pages: pdfPages, tocItems: items, chapterStartPage: map };
    }

    // Mode 2: Standard Text Book (for seeded or manually-authored books without PDF)
    const result = paginateBookContent(resource, chapters, rawPages, fontSize);
    const items: TocEntry[] = chapters.map((ch) => {
      const startIdx = result.chapterStartPage[ch.chapter_number] ?? 1;
      return {
        id: ch.id,
        chapterNumber: ch.chapter_number,
        title: ch.title,
        targetPageIndex: startIdx,
        displayPageLabel: `Tr. ${startIdx + 1}`,
      };
    });
    return {
      pages: result.pages,
      tocItems: items,
      chapterStartPage: result.chapterStartPage,
    };
  }, [
    resource,
    hasOriginalPdf,
    pdfTotalPages,
    prependSeparateCover,
    pdfOutline,
    chapters,
    rawPages,
    fontSize,
  ]);

  // Animated auto-flip to requested ?chapter=N or ?page=P when opening book from TOC link
  useEffect(() => {
    const chapterParam = Number(searchParams.get("chapter"));
    const pageParam = Number(searchParams.get("page"));
    const key = `${id}-${chapterParam}-${pageParam}-${pages.length}`;
    if (pages.length === 0 || initialChapterHandledRef.current === key) return;

    let targetIdx: number | null = null;
    if (chapterParam && chapterStartPage[chapterParam] !== undefined) {
      targetIdx = chapterStartPage[chapterParam];
    } else if (pageParam && Number.isFinite(pageParam) && pageParam >= 1) {
      const coverOffset = hasOriginalPdf && prependSeparateCover ? 1 : 0;
      targetIdx = Math.min(
        pages.length - 1,
        Math.max(0, pageParam - 1 + coverOffset),
      );
    }

    if (targetIdx !== null) {
      initialChapterHandledRef.current = key;
      const timer = window.setTimeout(() => {
        flipBookRef.current?.flipToPage(targetIdx!);
      }, 280);
      return () => window.clearTimeout(timer);
    }
  }, [
    id,
    searchParams,
    chapterStartPage,
    pages.length,
    hasOriginalPdf,
    prependSeparateCover,
  ]);

  // Clamp page index if page list shrinks
  useEffect(() => {
    if (pages.length > 0 && currentPage >= pages.length) {
      setCurrentPage(Math.max(0, pages.length - 1));
    }
  }, [currentPage, pages.length]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape" && tocOpen) setTocOpen(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [tocOpen]);

  const handleSelectChapter = (targetPageIndex: number) => {
    setTocOpen(false);
    window.setTimeout(() => {
      flipBookRef.current?.flipToPage(targetPageIndex);
    }, 120);
  };

  const desk = DESK_THEME[theme];

  if (
    isLoading ||
    (resource && isPdfUrl(resource.file_url) && pdfLoading && !pdfLoadFailed)
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E7EAEF]">
        <div className="text-center">
          <BookOpen className="mx-auto h-8 w-8 text-ruby-700 animate-pulse" />
          <p className="mt-3 text-[13.5px] font-medium text-apple-muted">
            {pdfLoading
              ? "Đang nạp bản PDF gốc vào trình đọc lật trang 3D..."
              : "Đang mở trình đọc lật trang 3D..."}
          </p>
        </div>
      </div>
    );
  }

  if (!resource) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#E7EAEF] p-6 text-center">
        <p className="text-lg font-semibold text-apple-ink">
          Không tìm thấy cuốn sách này
        </p>
        <Link
          to="/"
          className="mt-4 inline-flex items-center gap-2 rounded-lg bg-ruby-700 px-4 py-2 text-[13.5px] font-medium text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Về Trang chủ</span>
        </Link>
      </div>
    );
  }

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

  const handleListenBook = async () => {
    if (matchedAudio && matchedAudio.audio_url) {
      playTrack(
        matchedAudio,
        audioCatalog.length > 0 ? audioCatalog : [matchedAudio],
      );
      return;
    }

    // For PDF books: always prefer clean Vietnamese text extracted with fixed glyph spacing
    const needsFreshPdfText =
      isPdfUrl(resource.file_url) &&
      (chapters.length === 0 ||
        chapters.some((c) => hasBrokenVietnameseSpacing(c.content)));

    if (needsFreshPdfText && resource.file_url) {
      setPreparingTts(true);
      try {
        const cleanPdfText = await extractCleanTextFromPdfUrl(
          resource.file_url,
          {
            skipFirstPage: !prependSeparateCover,
          },
        );
        const intro = [
          resource.title + ".",
          resource.author ? `Tác giả: ${resource.author}.` : "",
          cleanPdfText || resource.summary || "",
        ]
          .filter(Boolean)
          .join("\n\n");
        playTtsResource(resource, intro);
      } catch {
        const fallbackText = buildSpeechTextForResource(resource, chapters);
        playTtsResource(resource, fallbackText);
      } finally {
        setPreparingTts(false);
      }
      return;
    }

    const speechText = buildSpeechTextForResource(resource, chapters);
    playTtsResource(resource, speechText);
  };

  const leftPage = pages[currentPage];
  const rightPage = pages[currentPage + 1];

  // Determine currently active TOC chapter based on currentPage
  let activeTocId: string | null = null;
  let activeChapterTitle = hasOriginalPdf
    ? `Bản PDF gốc - ${pdfTotalPages} trang`
    : rightPage?.chapterTitle || leftPage?.chapterTitle || "Trang bìa";

  if (tocItems.length > 0) {
    for (const item of tocItems) {
      if (item.targetPageIndex <= currentPage + 1) {
        activeTocId = item.id;
        activeChapterTitle = item.title;
      }
    }
  }

  const maxPageIdx = Math.max(1, pages.length - 1);
  const progressPct = Math.min(
    100,
    Math.round(((currentPage + 1) / Math.max(1, pages.length)) * 100),
  );

  return (
    <div
      style={desk.deskStyle}
      className="relative flex min-h-screen flex-col overflow-x-clip transition-all duration-300"
    >
      {/* Architectural Subtle Dot-Matrix + Ambient Reading Lamp Backdrop */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-0 ${desk.patternOpacity}`}
        style={{
          backgroundImage:
            theme === "dark"
              ? "radial-gradient(rgba(255,255,255,0.22) 1px, transparent 1px)"
              : "radial-gradient(rgba(29,29,31,0.2) 1px, transparent 1px)",
          backgroundSize: "26px 26px",
        }}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed left-1/2 top-1/2 h-[540px] w-[860px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl ${desk.glowClass}`}
      />

      {/* Glassmorphism Reader Top Toolbar */}
      <header
        className={`sticky top-0 z-30 border-b backdrop-blur-xl transition-colors duration-300 ${desk.bar}`}
      >
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between gap-3 px-4 sm:px-6">
          {/* Left: Return to Book Detail + Title */}
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(`/resource/${resource.id}`)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12.5px] font-medium transition-colors ${desk.control}`}
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">Giới thiệu sách</span>
            </button>

            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold leading-tight">
                {resource.title}
              </p>
              <p className={`truncate text-[11px] ${desk.muted}`}>
                {activeChapterTitle}
              </p>
            </div>
          </div>

          {/* Right: TOC, Original PDF badge or Font Size A-/A+, 3 Reading Themes, Audio/TTS */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* TOC Toggle */}
            <button
              type="button"
              onClick={() => setTocOpen(true)}
              className={`inline-flex h-8.5 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${desk.control}`}
            >
              <List className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Mục lục</span>
            </button>

            {/* Show Original PDF badge + Download when displaying original PDF; A-/A+ for text books */}
            {hasOriginalPdf ? (
              <a
                href={resource.file_url}
                download
                title="Tải tệp PDF gốc về máy"
                className={`hidden sm:inline-flex h-8.5 items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] font-medium transition-colors ${desk.control}`}
              >
                <FileText className="h-3.5 w-3.5 text-ruby-700" />
                <span className="hidden lg:inline">PDF gốc</span>
                <Download className="h-3 w-3 opacity-70" />
              </a>
            ) : (
              <div
                className={`inline-flex h-8.5 items-center rounded-lg border overflow-hidden ${desk.control}`}
              >
                <button
                  type="button"
                  disabled={fontSizeIdx <= 0}
                  onClick={() => setFontSizeIdx((i) => Math.max(0, i - 1))}
                  aria-label="Giảm cỡ chữ"
                  title="Giảm cỡ chữ"
                  className="flex h-full items-center gap-0.5 px-2 py-1.5 text-[12px] font-semibold hover:bg-black/[0.06] disabled:opacity-35 transition-colors"
                >
                  <span>A</span>
                  <Minus className="h-3 w-3" />
                </button>
                <span className={`px-1 font-mono text-[10.5px] ${desk.muted}`}>
                  {fontSize}px
                </span>
                <button
                  type="button"
                  disabled={fontSizeIdx >= FONT_SIZES.length - 1}
                  onClick={() =>
                    setFontSizeIdx((i) =>
                      Math.min(FONT_SIZES.length - 1, i + 1),
                    )
                  }
                  aria-label="Tăng cỡ chữ"
                  title="Tăng cỡ chữ"
                  className="flex h-full items-center gap-0.5 px-2 py-1.5 text-[12px] font-semibold hover:bg-black/[0.06] disabled:opacity-35 transition-colors"
                >
                  <span>A</span>
                  <Plus className="h-3 w-3" />
                </button>
              </div>
            )}

            {/* 3 Reading Themes: Trắng tinh / Sepia / Ban đêm */}
            <div
              role="group"
              aria-label="Chế độ nền đọc"
              className={`inline-flex items-center gap-1 rounded-lg border p-0.5 ${desk.control}`}
            >
              <button
                type="button"
                onClick={() => setTheme("light")}
                title="Trắng tinh"
                className={`flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors ${
                  theme === "light"
                    ? "bg-ruby-700 text-white"
                    : "hover:bg-black/[0.06]"
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Trắng</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("sepia")}
                title="Giấy dịu mắt Sepia"
                className={`flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors ${
                  theme === "sepia"
                    ? "bg-[#8F5B28] text-white"
                    : "hover:bg-black/[0.06]"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-full border border-current bg-[#F2E5CE]" />
                <span className="hidden lg:inline">Sepia</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme("dark")}
                title="Chế độ ban đêm"
                className={`flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors ${
                  theme === "dark"
                    ? "bg-amber-400 text-[#101114]"
                    : "hover:bg-black/[0.06]"
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Đêm</span>
              </button>
            </div>

            {/* Background Audiobook / Offline TTS Voice Reader Button */}
            <button
              type="button"
              disabled={preparingTts}
              onClick={handleListenBook}
              title={
                hasRecordedAudio
                  ? "Vừa đọc vừa nghe sách nói trong nền"
                  : "Chuyển nội dung sách thành giọng đọc tự động (Offline)"
              }
              className={`inline-flex h-8.5 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium disabled:opacity-60 transition-colors ${
                isThisAudioPlaying
                  ? "bg-emerald-600 text-white"
                  : hasRecordedAudio
                    ? "bg-ruby-700 text-white hover:bg-ruby-800"
                    : "bg-indigo-600 text-white hover:bg-indigo-700"
              }`}
            >
              {preparingTts ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : isThisAudioPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : hasRecordedAudio ? (
                <Headphones className="h-3.5 w-3.5" />
              ) : (
                <Radio className="h-3.5 w-3.5" />
              )}
              <span className="hidden xl:inline">
                {preparingTts
                  ? "Đang chuẩn bị..."
                  : isThisAudioPlaying
                    ? "Đang phát"
                    : hasRecordedAudio
                      ? "Sách nói"
                      : "Đọc tự động"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Interactive Press-and-Hold Drag-to-Flip 3D Book Stage */}
      <main className="relative z-10 mx-auto flex w-full max-w-[1080px] flex-1 flex-col justify-center px-3 py-4 sm:px-6 sm:py-5">
        <FlipBook3D
          ref={flipBookRef}
          bookTitle={resource.title}
          author={resource.author}
          coverUrl={resource.cover_url}
          pages={pages}
          pdfPageImages={hasOriginalPdf ? pdfPageImages : undefined}
          pageAspectRatio={hasOriginalPdf ? pdfAspectRatio : undefined}
          currentPage={currentPage}
          fontSize={fontSize}
          theme={theme}
          onPageChange={setCurrentPage}
        />

        {/* Progress Scrubber & Interactive Hints */}
        <div className="mx-auto mt-5 w-full max-w-[880px] pb-16">
          <div className="flex flex-wrap items-center justify-between gap-3 text-[11.5px]">
            <span className={desk.muted}>
              Nhấn giữ và kéo trang để lật 3D, hoặc bấm mũi tên / phím{" "}
              <kbd className="rounded border border-current/20 px-1.5 py-0.5 font-mono text-[10.5px]">
                ←
              </kbd>{" "}
              <kbd className="rounded border border-current/20 px-1.5 py-0.5 font-mono text-[10.5px]">
                →
              </kbd>
            </span>
            <span className={`font-mono font-medium ${desk.text}`}>
              Trang {currentPage + 1}
              {rightPage
                ? `-${Math.min(pages.length, currentPage + 2)}`
                : ""} / {pages.length} ({progressPct}%)
            </span>
          </div>

          <div
            role="slider"
            aria-label="Tiến độ đọc sách"
            aria-valuemin={1}
            aria-valuemax={pages.length}
            aria-valuenow={currentPage + 1}
            tabIndex={0}
            onClick={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const ratio = Math.min(
                1,
                Math.max(0, (e.clientX - rect.left) / rect.width),
              );
              const target = Math.round(ratio * maxPageIdx);
              flipBookRef.current?.flipToPage(target);
            }}
            className={`mt-2 h-1.5 w-full cursor-pointer overflow-hidden rounded-full ${
              theme === "dark" ? "bg-white/12" : "bg-black/10"
            }`}
          >
            <div
              style={{ width: `${progressPct}%` }}
              className="h-full rounded-full bg-ruby-700 transition-all duration-300 ease-apple"
            />
          </div>
        </div>
      </main>

      {/* Table of Contents Slide-Over Drawer (Animated Flip to Chapter / PDF Page) */}
      {tocOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-start"
          role="dialog"
          aria-modal="true"
          aria-label="Mục lục sách"
        >
          <div
            onClick={() => setTocOpen(false)}
            className="fixed inset-0 bg-black/35 backdrop-blur-[2px]"
          />
          <aside className="relative z-10 flex h-full w-full max-w-sm flex-col bg-white text-apple-ink shadow-apple-lg">
            <div className="flex items-center justify-between border-b border-black/[0.08] px-5 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ruby-700">
                  Mục lục sách - Tự động lật trang
                </p>
                <h2 className="mt-0.5 line-clamp-1 text-[15px] font-semibold text-apple-ink">
                  {resource.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-lg text-apple-muted hover:bg-apple-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-3 space-y-1">
              <button
                type="button"
                onClick={() => handleSelectChapter(0)}
                className={`flex w-full items-center justify-between rounded-lg px-3.5 py-2.5 text-left text-[13.5px] transition-colors ${
                  currentPage === 0
                    ? "bg-ruby-50 font-semibold text-ruby-700"
                    : "hover:bg-apple-surface"
                }`}
              >
                <span>Trang bìa &amp; Khởi đầu</span>
                <span className="font-mono text-[11.5px] text-apple-muted">
                  Trang 1
                </span>
              </button>

              {tocItems.map((item) => {
                const isActive = activeTocId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectChapter(item.targetPageIndex)}
                    className={`flex w-full items-start justify-between gap-3 rounded-lg px-3.5 py-2.5 text-left transition-colors ${
                      isActive
                        ? "bg-ruby-50 font-semibold text-ruby-700"
                        : "hover:bg-apple-surface"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-ruby-700/80">
                        Mục {item.chapterNumber}
                      </p>
                      <p className="mt-0.5 text-[13.5px] leading-snug">
                        {item.title}
                      </p>
                    </div>
                    <span className="shrink-0 font-mono text-[11.5px] text-apple-muted mt-0.5">
                      {item.displayPageLabel}
                    </span>
                  </button>
                );
              })}

              {tocItems.length === 0 && (
                <p className="px-3.5 py-4 text-[12.5px] text-apple-muted">
                  Tệp PDF này chưa có mục lục nhúng. Đồng chí có thể kéo thanh
                  tiến độ bên dưới để chuyển nhanh tới bất kỳ trang nào.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
