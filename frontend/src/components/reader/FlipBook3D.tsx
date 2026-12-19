import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import { PageFlip } from 'page-flip';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export type ReaderTheme = 'light' | 'sepia' | 'dark';

export interface ReaderPage {
  pageNumber: number;
  chapterNumber?: number;
  chapterTitle?: string;
  isChapterStart?: boolean;
  isCoverPage?: boolean;
  isEndPage?: boolean;
  isPdfPage?: boolean;
  pdfPageNumber?: number;
  paragraphs: string[];
}

export interface FlipBook3DHandle {
  flipToPage: (pageIndex: number) => void;
  flipNext: () => void;
  flipPrev: () => void;
}

interface FlipBook3DProps {
  bookTitle: string;
  author: string;
  coverUrl?: string;
  pages: ReaderPage[];
  pdfPageImages?: Record<number, string>;
  pageAspectRatio?: number;
  currentPage: number;
  fontSize: number;
  theme: ReaderTheme;
  onPageChange: (pageIndex: number) => void;
}

const THEME_STYLES: Record<
  ReaderTheme,
  {
    paper: string;
    paperBorder: string;
    text: string;
    muted: string;
    chapterAccent: string;
    spineLeft: string;
    spineRight: string;
    divider: string;
    cornerHint: string;
    pdfFilter: string;
  }
> = {
  light: {
    paper: 'bg-[#FFFFFF]',
    paperBorder: 'border-black/[0.09]',
    text: 'text-[#1D1D1F]',
    muted: 'text-[#6E6E73]',
    chapterAccent: 'text-ruby-700',
    spineLeft: 'bg-gradient-to-l from-black/[0.11] via-black/[0.035] to-transparent',
    spineRight: 'bg-gradient-to-r from-black/[0.10] via-black/[0.03] to-transparent',
    divider: 'border-black/[0.07]',
    cornerHint: 'text-black/30',
    pdfFilter: '',
  },
  sepia: {
    paper: 'bg-[#FAF3E6]',
    paperBorder: 'border-[#C8B89A]/65',
    text: 'text-[#35281C]',
    muted: 'text-[#7C6851]',
    chapterAccent: 'text-[#9A2B1F]',
    spineLeft: 'bg-gradient-to-l from-[#543E24]/18 via-[#543E24]/06 to-transparent',
    spineRight: 'bg-gradient-to-r from-[#543E24]/15 via-[#543E24]/05 to-transparent',
    divider: 'border-[#C8B89A]/45',
    cornerHint: 'text-[#7C6851]/50',
    pdfFilter: 'sepia-[0.22] contrast-[0.97] brightness-[0.97]',
  },
  dark: {
    paper: 'bg-[#1C1E24]',
    paperBorder: 'border-white/[0.09]',
    text: 'text-[#E5E5EA]',
    muted: 'text-[#8E8E93]',
    chapterAccent: 'text-amber-300',
    spineLeft: 'bg-gradient-to-l from-black/55 via-black/22 to-transparent',
    spineRight: 'bg-gradient-to-r from-black/48 via-black/18 to-transparent',
    divider: 'border-white/[0.08]',
    cornerHint: 'text-white/25',
    pdfFilter: 'brightness-[0.86] contrast-[1.04]',
  },
};

function PageSheetContent({
  page,
  side,
  bookTitle,
  author,
  coverUrl,
  initialPdfUrl,
  fontSize,
  theme,
}: {
  page: ReaderPage;
  side: 'left' | 'right';
  bookTitle: string;
  author: string;
  coverUrl?: string;
  initialPdfUrl?: string;
  fontSize: number;
  theme: ReaderTheme;
}) {
  const styles = THEME_STYLES[theme];

  // Original PDF Page Sheet — preserves 100% original PDF typography, layout & graphics
  if (page.isPdfPage && page.pdfPageNumber) {
    return (
      <div
        className={`relative flex h-full w-full items-center justify-center overflow-hidden select-none border bg-white ${styles.paperBorder}`}
      >
        <img
          data-pdf-page={page.pdfPageNumber}
          src={initialPdfUrl || undefined}
          alt={`${bookTitle} - Trang ${page.pdfPageNumber}`}
          draggable={false}
          className={`h-full w-full object-contain bg-white transition-opacity duration-200 ${styles.pdfFilter} ${
            initialPdfUrl ? 'opacity-100' : 'opacity-0'
          }`}
        />

        {/* Subtle paper loading placeholder until this PDF page finishes rendering */}
        <div
          data-pdf-placeholder={page.pdfPageNumber}
          className={`pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-white/95 text-[#6E6E73] transition-opacity duration-200 ${
            initialPdfUrl ? 'opacity-0' : 'opacity-100'
          }`}
        >
          <span className="h-5 w-5 rounded-full border-2 border-ruby-700/25 border-t-ruby-700 animate-spin" />
          <span className="mt-2 font-mono text-[11px]">Trang {page.pdfPageNumber}</span>
        </div>

        {/* Realistic Center Spine Gutter Shadow over PDF page edge */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 z-10 w-8 ${
            side === 'left' ? `right-0 ${styles.spineLeft}` : `left-0 ${styles.spineRight}`
          }`}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden select-none border ${styles.paper} ${styles.paperBorder} ${styles.text} px-5 py-4 sm:px-7 sm:py-6`}
    >
      {/* Realistic Center Spine Gutter Shadow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 w-9 ${
          side === 'left' ? `right-0 ${styles.spineLeft}` : `left-0 ${styles.spineRight}`
        }`}
      />

      {/* Running Header */}
      <div
        className={`relative z-10 flex items-center justify-between gap-3 border-b pb-2 text-[10.5px] tracking-wide ${styles.divider} ${styles.muted}`}
      >
        <span className="truncate font-medium">
          {side === 'left' ? bookTitle : page.chapterTitle || 'Thư viện Số - Sư đoàn 5'}
        </span>
        {!page.isCoverPage && !page.isEndPage && (
          <span className="shrink-0 font-mono text-[10.5px]">Tr. {page.pageNumber}</span>
        )}
      </div>

      {/* Page Body */}
      <div className="relative z-10 flex-1 overflow-hidden py-3.5">
        {page.isEndPage ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-5 opacity-80">
            <img
              src="/assets/logo-su-doan-5.png"
              alt="Biểu trưng Sư đoàn 5"
              className="h-12 w-12 object-contain opacity-85"
            />
            <p className="mt-3.5 font-serif text-[17px] font-semibold">Hết sách</p>
            <p className={`mt-1.5 text-[12px] leading-relaxed ${styles.muted}`}>
              Cảm ơn đồng chí đã đọc ấn phẩm trên Cổng Thư viện Số điện tử Sư đoàn 5 - Quân khu 7.
            </p>
          </div>
        ) : page.isCoverPage ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-3">
            {coverUrl && (
              <div className="mb-4 h-48 w-36 overflow-hidden rounded-lg border border-black/15 shadow-apple-md">
                <img
                  src={coverUrl}
                  alt={bookTitle}
                  draggable={false}
                  className="h-full w-full object-cover"
                />
              </div>
            )}
            <p
              className={`text-[10px] font-semibold uppercase tracking-[0.18em] ${styles.chapterAccent}`}
            >
              Thư viện Số - Sư đoàn 5
            </p>
            <h1 className="mt-2 font-serif text-lg sm:text-[20px] font-semibold leading-snug">
              {bookTitle}
            </h1>
            <p className={`mt-1.5 text-[13px] ${styles.muted}`}>{author}</p>
            <p className={`mt-5 text-[11px] ${styles.muted}`}>
              Nhấn giữ và kéo trang để lật sách 3D
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {page.isChapterStart && page.chapterTitle && (
              <div className={`mb-3 pb-2 border-b ${styles.divider}`}>
                {page.chapterNumber && (
                  <p
                    className={`text-[10px] font-semibold uppercase tracking-[0.15em] ${styles.chapterAccent}`}
                  >
                    Chương {page.chapterNumber}
                  </p>
                )}
                <h2 className="mt-1 font-serif text-[17px] sm:text-[19px] font-semibold leading-snug">
                  {page.chapterTitle}
                </h2>
              </div>
            )}

            <div
              style={{ fontSize: `${fontSize}px`, lineHeight: 1.7 }}
              className="font-serif space-y-2.5 text-justify"
            >
              {page.paragraphs.map((para, i) => (
                <p key={i} className="indent-4 first:indent-0">
                  {para}
                </p>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Page Footer */}
      <div className={`relative z-10 flex items-center justify-between text-[10.5px] ${styles.muted}`}>
        <span className="font-mono">
          {side === 'left' && !page.isCoverPage && !page.isEndPage ? page.pageNumber : ''}
        </span>
        <span className={`text-[9.5px] ${styles.cornerHint}`}>
          {side === 'left' ? 'Nhấn giữ kéo sang phải để lật lui' : 'Nhấn giữ kéo sang trái để lật tới'}
        </span>
        <span className="font-mono">
          {side === 'right' && !page.isCoverPage && !page.isEndPage ? page.pageNumber : ''}
        </span>
      </div>
    </div>
  );
}

export const FlipBook3D = forwardRef<FlipBook3DHandle, FlipBook3DProps>(function FlipBook3D(
  {
    bookTitle,
    author,
    coverUrl,
    pages,
    pdfPageImages,
    pageAspectRatio,
    currentPage,
    fontSize,
    theme,
    onPageChange,
  },
  ref
) {
  const stageRef = useRef<HTMLDivElement>(null);
  const templateRef = useRef<HTMLDivElement>(null);
  const pageFlipRef = useRef<PageFlip | null>(null);
  const latestPageRef = useRef<number>(currentPage);
  const latestPdfImagesRef = useRef<Record<number, string>>(pdfPageImages || {});
  const onPageChangeRef = useRef(onPageChange);
  const [orientation, setOrientation] = useState<'landscape' | 'portrait'>('landscape');

  onPageChangeRef.current = onPageChange;
  latestPageRef.current = currentPage;
  latestPdfImagesRef.current = pdfPageImages || {};

  // Ensure an even number of sheets so 2-page desktop spreads stay balanced
  const paddedPages = useMemo<ReaderPage[]>(() => {
    if (pages.length === 0) return [];
    if (pages.length % 2 === 0) return pages;
    return [
      ...pages,
      {
        pageNumber: pages.length,
        isEndPage: true,
        paragraphs: [],
      },
    ];
  }, [pages]);

  const isPdfMode = useMemo(() => paddedPages.some((p) => p.isPdfPage), [paddedPages]);

  // Compute comfortable page dimensions — enlarged for original PDF pages so text is crisp & readable
  const { pageWidth, pageHeight } = useMemo(() => {
    const baseHeight = isPdfMode ? 580 : 500;
    if (pageAspectRatio && Number.isFinite(pageAspectRatio)) {
      const clampedRatio = Math.min(0.86, Math.max(0.64, pageAspectRatio));
      return {
        pageWidth: Math.round(baseHeight * clampedRatio),
        pageHeight: baseHeight,
      };
    }
    return isPdfMode ? { pageWidth: 435, pageHeight: 580 } : { pageWidth: 390, pageHeight: 500 };
  }, [pageAspectRatio, isPdfMode]);

  useImperativeHandle(
    ref,
    () => ({
      flipToPage(targetIdx: number) {
        const pf = pageFlipRef.current;
        if (!pf) return;
        const maxIdx = Math.max(0, paddedPages.length - 1);
        const clamped = Math.min(Math.max(0, targetIdx), maxIdx);
        const cur = pf.getCurrentPageIndex();
        const mode = pf.getOrientation();

        const target = mode === 'landscape' ? clamped - (clamped % 2) : clamped;
        const curNormalized = mode === 'landscape' ? cur - (cur % 2) : cur;
        if (target === curNormalized) {
          onPageChangeRef.current(target);
          return;
        }
        try {
          pf.flip(target, 'top');
        } catch {
          pf.turnToPage(target);
          onPageChangeRef.current(target);
        }
      },
      flipNext() {
        const pf = pageFlipRef.current;
        if (!pf) return;
        pf.flipNext('top');
      },
      flipPrev() {
        const pf = pageFlipRef.current;
        if (!pf) return;
        pf.flipPrev('top');
      },
    }),
    [paddedPages.length]
  );

  // Mount / remount StPageFlip cleanly into an imperative host element so React DOM never conflicts
  useEffect(() => {
    const stage = stageRef.current;
    const template = templateRef.current;
    if (!stage || !template || paddedPages.length === 0) return;

    const bookHost = document.createElement('div');
    bookHost.className = 'mx-auto w-full';
    stage.innerHTML = '';
    stage.appendChild(bookHost);

    const sourceItems = Array.from(template.children) as HTMLElement[];
    const clonedItems = sourceItems.map((el) => {
      const clone = el.cloneNode(true) as HTMLElement;
      clone.style.display = 'block';
      return clone;
    });

    // Hydrate any already-rendered PDF images immediately onto the clones
    const currentImages = latestPdfImagesRef.current;
    clonedItems.forEach((clone) => {
      const img = clone.querySelector<HTMLImageElement>('img[data-pdf-page]');
      if (!img) return;
      const pNum = Number(img.getAttribute('data-pdf-page'));
      const url = currentImages[pNum];
      if (url) {
        img.src = url;
        img.classList.remove('opacity-0');
        img.classList.add('opacity-100');
        const placeholder = clone.querySelector<HTMLElement>(`[data-pdf-placeholder="${pNum}"]`);
        if (placeholder) {
          placeholder.classList.remove('opacity-100');
          placeholder.classList.add('opacity-0');
        }
      }
    });

    const startPage = Math.min(Math.max(0, latestPageRef.current), paddedPages.length - 1);

    const pf = new PageFlip(bookHost, {
      width: pageWidth,
      height: pageHeight,
      size: 'stretch',
      minWidth: isPdfMode ? 300 : 260,
      maxWidth: isPdfMode ? Math.max(580, pageWidth + 30) : Math.max(465, pageWidth + 20),
      minHeight: isPdfMode ? 380 : 340,
      maxHeight: isPdfMode ? Math.max(600, pageHeight + 20) : Math.max(520, pageHeight + 20),
      startPage,
      drawShadow: true,
      maxShadowOpacity: theme === 'dark' ? 0.56 : 0.3,
      flippingTime: 740,
      usePortrait: true,
      startZIndex: 10,
      autoSize: true,
      showCover: false,
      mobileScrollSupport: false,
      clickEventForward: false,
      useMouseEvents: true,
      swipeDistance: 28,
      // Disable hover corner preview AND single-click flip — require press-and-hold drag
      showPageCorners: false,
      disableFlipByClick: true,
    });

    // Enforce strict press-and-hold drag to flip: prevent corner click-release without dragging
    const internalPf = pf as unknown as {
      isUserTouch: boolean;
      isUserMove: boolean;
      getFlipController: () => { stopMove: () => void };
      userStop: (pos: unknown, isSwipe?: boolean) => void;
    };
    internalPf.userStop = (_pos, isSwipe = false) => {
      if (internalPf.isUserTouch) {
        internalPf.isUserTouch = false;
        if (!isSwipe && internalPf.isUserMove) {
          internalPf.getFlipController().stopMove();
        }
      }
    };

    pf.on('flip', (e) => {
      const idx = typeof e.data === 'number' ? e.data : Number(e.data) || 0;
      latestPageRef.current = idx;
      onPageChangeRef.current(idx);
    });

    pf.on('changeOrientation', (e) => {
      if (e.data === 'portrait' || e.data === 'landscape') {
        setOrientation(e.data);
      }
    });

    pf.on('init', (e) => {
      if (typeof e.data === 'object' && e.data && 'mode' in e.data) {
        setOrientation(e.data.mode);
      }
    });

    pf.loadFromHTML(clonedItems);
    pageFlipRef.current = pf;

    return () => {
      pageFlipRef.current = null;
      try {
        pf.destroy();
      } catch {
        // ignore if already removed
      }
      stage.innerHTML = '';
    };
  }, [paddedPages, fontSize, theme, bookTitle, author, coverUrl, pageWidth, pageHeight]);

  // Patch newly rendered PDF page images into the live PageFlip DOM in-place (zero remount!)
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage || !pdfPageImages) return;

    const imgs = stage.querySelectorAll<HTMLImageElement>('img[data-pdf-page]');
    imgs.forEach((img) => {
      const pNum = Number(img.getAttribute('data-pdf-page'));
      const url = pdfPageImages[pNum];
      if (url && img.getAttribute('src') !== url) {
        img.src = url;
        img.classList.remove('opacity-0');
        img.classList.add('opacity-100');
        const placeholder = stage.querySelector<HTMLElement>(`[data-pdf-placeholder="${pNum}"]`);
        if (placeholder) {
          placeholder.classList.remove('opacity-100');
          placeholder.classList.add('opacity-0');
        }
      }
    });
  }, [pdfPageImages]);

  // Keyboard ← / → support
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        pageFlipRef.current?.flipNext('top');
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        pageFlipRef.current?.flipPrev('top');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const canGoPrev = currentPage > 0;
  const canGoNext =
    orientation === 'landscape'
      ? currentPage + 2 < paddedPages.length
      : currentPage + 1 < paddedPages.length;

  return (
    <div className={`relative mx-auto w-full ${isPdfMode ? 'max-w-[1180px]' : 'max-w-[960px]'}`}>
      {/* Hidden React template rendered cleanly, then cloned into PageFlip host */}
      <div ref={templateRef} className="hidden" aria-hidden="true">
        {paddedPages.map((page, idx) => (
          <div key={`tpl-p-${idx}-${page.pageNumber}`} className="h-full w-full overflow-hidden">
            <PageSheetContent
              page={page}
              side={idx % 2 === 0 ? 'left' : 'right'}
              bookTitle={bookTitle}
              author={author}
              coverUrl={coverUrl}
              initialPdfUrl={
                page.pdfPageNumber ? latestPdfImagesRef.current[page.pdfPageNumber] : undefined
              }
              fontSize={fontSize}
              theme={theme}
            />
          </div>
        ))}
      </div>

      {/* Interactive StPageFlip Book Stage */}
      <div className="relative flex items-center justify-center px-0 md:px-11">
        <div
          ref={stageRef}
          className={`pageflip-book-shell w-full cursor-grab active:cursor-grabbing ${
            isPdfMode
              ? 'max-w-[1090px] min-h-[500px] sm:min-h-[650px]'
              : 'max-w-[880px] min-h-[420px] sm:min-h-[520px]'
          }`}
        />

        {/* Floating Prev / Next Controls */}
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => pageFlipRef.current?.flipPrev('top')}
          aria-label="Lật trang trước"
          className="hidden md:flex absolute left-0 top-1/2 z-30 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/[0.1] bg-white/95 text-apple-ink shadow-apple-md hover:bg-ruby-700 hover:text-white disabled:opacity-25 disabled:pointer-events-none transition-all"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => pageFlipRef.current?.flipNext('top')}
          aria-label="Lật trang tiếp theo"
          className="hidden md:flex absolute right-0 top-1/2 z-30 h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-black/[0.1] bg-white/95 text-apple-ink shadow-apple-md hover:bg-ruby-700 hover:text-white disabled:opacity-25 disabled:pointer-events-none transition-all"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Mobile Bottom Nav Controls */}
      <div className="mt-4 flex items-center justify-between gap-3 md:hidden">
        <button
          type="button"
          disabled={!canGoPrev}
          onClick={() => pageFlipRef.current?.flipPrev('top')}
          className="inline-flex items-center gap-1 rounded-lg border border-black/[0.1] bg-white px-3.5 py-2 text-[13px] font-medium text-apple-ink disabled:opacity-40"
        >
          <ChevronLeft className="h-4 w-4" />
          <span>Trang trước</span>
        </button>
        <span className="text-[12px] font-mono opacity-75">
          {currentPage + 1} / {paddedPages.length}
        </span>
        <button
          type="button"
          disabled={!canGoNext}
          onClick={() => pageFlipRef.current?.flipNext('top')}
          className="inline-flex items-center gap-1 rounded-lg bg-ruby-700 px-3.5 py-2 text-[13px] font-medium text-white disabled:opacity-40"
        >
          <span>Trang sau</span>
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
});
