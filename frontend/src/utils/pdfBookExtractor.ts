import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.js?url';
import type { BookChapter } from '../types/api';

// 100% Offline local Vite-bundled worker — zero external CDN
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface GeneratedCoverResult {
  dataUrl: string;
  file: File;
}

export interface PdfExtractionResult {
  chapters: BookChapter[];
  totalPages: number;
  extractedPages: number;
  method: 'outline' | 'none';
  isScannedLikely: boolean;
}

export interface PdfOutlineEntry {
  title: string;
  pageNumber: number; // 1-based
}

interface TextItemLike {
  str?: string;
  transform?: number[];
  width?: number;
  height?: number;
  hasEOL?: boolean;
}

interface PositionedGlyphRun {
  str: string;
  x: number;
  y: number;
  width: number;
  fontSize: number;
}

const PDF_PAGE_MARKER_RE = /^\[\[PDF_PAGE:(\d+)\]\]\s*/;

export function encodeChapterWithPdfPage(pdfPage: number, cleanText: string): string {
  const safePage = Math.max(1, Math.floor(pdfPage));
  const body = cleanText.trim();
  return body ? `[[PDF_PAGE:${safePage}]]\n${body}` : `[[PDF_PAGE:${safePage}]]`;
}

export function parseChapterPdfMeta(content?: string | null): {
  pdfPage: number | null;
  cleanText: string;
} {
  if (!content) return { pdfPage: null, cleanText: '' };
  const match = content.match(PDF_PAGE_MARKER_RE);
  if (!match) {
    return { pdfPage: null, cleanText: content };
  }
  const parsed = Number(match[1]);
  return {
    pdfPage: Number.isFinite(parsed) && parsed >= 1 ? parsed : null,
    cleanText: content.slice(match[0].length).trim(),
  };
}

/**
 * Extracts a 1-based PDF page number from a chapter's metadata marker or title like "(Trang 7 - 12)".
 */
export function resolveChapterStartPdfPage(chapter: BookChapter): number | null {
  const meta = parseChapterPdfMeta(chapter.content);
  if (meta.pdfPage) return meta.pdfPage;
  const titleMatch = chapter.title.match(/\(Trang\s+(\d+)/i);
  if (titleMatch) {
    const num = Number(titleMatch[1]);
    if (Number.isFinite(num) && num >= 1) return num;
  }
  return null;
}

export function isPdfUrl(url?: string | null): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('blob:')) return true;
  const withoutQuery = trimmed.split(/[?#]/)[0].toLowerCase();
  return withoutQuery.endsWith('.pdf');
}

/**
 * Detects legacy auto-chunked titles ("Phần 1 (Trang 1 - 6)") created before built-in-only TOC mode.
 */
export function isAutoChunkChapterTitle(title?: string | null): boolean {
  if (!title) return false;
  return /^(Phần|Phan)\s+\d+\s*\(Trang\s+\d+/i.test(title.trim());
}

/**
 * Detects legacy chapters saved before the horizontal-gap PDF extractor fix,
 * where Vietnamese accented characters were split by stray spaces ("N ộ i dung").
 */
export function hasBrokenVietnameseSpacing(text?: string | null): boolean {
  if (!text || text.length < 24) return false;
  const matches = text.match(/(?:^|\s)[a-zA-ZÀ-ỹ]\s+[à-ỹÀ-Ỹ]/g);
  return Boolean(matches && matches.length >= 4);
}

async function dataUrlToFile(dataUrl: string, fileName: string, mime = 'image/jpeg'): Promise<File> {
  const res = await fetch(dataUrl);
  const blob = await res.blob();
  return new File([blob], fileName, { type: mime });
}

/**
 * Case 1: Page 1 of the uploaded PDF is already the book cover.
 * Renders Page 1 to a sharp JPEG cover image directly in the browser (100% offline).
 */
export async function renderPdfFirstPageAsCover(file: File): Promise<GeneratedCoverResult> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  try {
    const page = await pdf.getPage(1);
    const baseViewport = page.getViewport({ scale: 1 });
    const targetWidth = 640;
    const scale = Math.min(2.5, Math.max(0.8, targetWidth / Math.max(1, baseViewport.width)));
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Không khởi tạo được canvas vẽ ảnh bìa.');
    }

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const safeBase =
      file.name.replace(/\.pdf$/i, '').replace(/[^a-zA-Z0-9-_]+/g, '-').slice(0, 36) || 'book';
    // "-p1cover" suffix lets the 3D reader know Page 1 of the PDF is already the cover
    const coverFile = await dataUrlToFile(dataUrl, `${safeBase}-p1cover.jpg`, 'image/jpeg');
    return { dataUrl, file: coverFile };
  } finally {
    await pdf.destroy();
  }
}

/**
 * Case 2: Page 1 of the PDF has NO cover (starts directly with content).
 * Offers an instant 100% offline Apple/Ruby typographic cover generator when admin has no separate image.
 */
export async function generateTypographicCover(
  title: string,
  author: string,
  category?: string
): Promise<GeneratedCoverResult> {
  const width = 600;
  const height = 860;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không khởi tạo được canvas tạo ảnh bìa.');
  }

  // Deep Crimson / Ruby heritage gradient backdrop
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#7F1D1D');
  grad.addColorStop(0.52, '#991B1B');
  grad.addColorStop(1, '#450A0A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Subtle book spine edge shadow on left
  const spineGrad = ctx.createLinearGradient(0, 0, 36, 0);
  spineGrad.addColorStop(0, 'rgba(0,0,0,0.42)');
  spineGrad.addColorStop(0.55, 'rgba(255,255,255,0.08)');
  spineGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = spineGrad;
  ctx.fillRect(0, 0, 36, height);

  // Refined gold hairline frame
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(42, 42, width - 84, height - 84);

  // Decorative concentric rings watermark
  ctx.save();
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.12)';
  ctx.lineWidth = 1.5;
  for (let r = 80; r <= 200; r += 30) {
    ctx.beginPath();
    ctx.arc(width - 90, height - 110, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Header badge
  ctx.fillStyle = '#FCD34D';
  ctx.font = '600 18px "Be Vietnam Pro", -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('THƯ VIỆN SỐ - SƯ ĐOÀN 5 - QUÂN KHU 7', width / 2, 112);

  if (category) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.font = '500 16px "Be Vietnam Pro", -apple-system, sans-serif';
    ctx.fillText(category.toUpperCase(), width / 2, 148);
  }

  // Gold accent divider
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(width / 2 - 48, 178, 96, 3);

  // Wrapped book title
  const cleanTitle = (title || 'Ấn phẩm Thư viện Số').trim();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 40px "Newsreader", Georgia, serif';
  const words = cleanTitle.split(/\s+/);
  const lines: string[] = [];
  let currentLine = '';
  const maxWidth = width - 132;

  for (const w of words) {
    const test = currentLine ? `${currentLine} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && currentLine) {
      lines.push(currentLine);
      currentLine = w;
    } else {
      currentLine = test;
    }
  }
  if (currentLine) lines.push(currentLine);

  const visibleLines = lines.slice(0, 6);
  const lineHeight = 54;
  const startY = Math.max(255, 420 - ((visibleLines.length - 1) * lineHeight) / 2);
  visibleLines.forEach((line, idx) => {
    ctx.fillText(line, width / 2, startY + idx * lineHeight);
  });

  // Author at bottom
  ctx.fillStyle = 'rgba(254, 243, 199, 0.92)';
  ctx.font = '500 22px "Be Vietnam Pro", -apple-system, sans-serif';
  ctx.fillText(author?.trim() || 'Tư liệu nội bộ Sư đoàn 5', width / 2, height - 135);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.52)';
  ctx.font = '400 15px "Be Vietnam Pro", -apple-system, sans-serif';
  ctx.fillText('LƯU HÀNH NỘI BỘ - BẢN ĐIỆN TỬ', width / 2, height - 86);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
  const coverFile = await dataUrlToFile(dataUrl, 'generated-book-cover.jpg', 'image/jpeg');
  return { dataUrl, file: coverFile };
}

/**
 * Joins glyph runs on a single visual PDF line using actual horizontal coordinates
 * (x + width) so Vietnamese accented glyphs split across TextItems NEVER gain stray spaces.
 */
function assembleLineText(runs: PositionedGlyphRun[]): string {
  if (runs.length === 0) return '';
  const sorted = [...runs].sort((a, b) => a.x - b.x);

  let out = sorted[0].str;
  let prev = sorted[0];

  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i];
    const str = cur.str;
    if (!str) continue;

    // Pure whitespace run
    if (/^\s+$/.test(str)) {
      if (out && !out.endsWith(' ')) {
        out += ' ';
      }
      prev = cur;
      continue;
    }

    const prevEndX = prev.x + prev.width;
    const gap = cur.x - prevEndX;
    const refFontSize = Math.max(6, Math.min(prev.fontSize || 12, cur.fontSize || 12));
    // Real word space in PDF is typically >= 0.22 * fontSize; kerning/diacritic splits are <= 0.12 * fontSize
    const spaceThreshold = Math.max(1.4, refFontSize * 0.22);

    const needsSpace =
      gap > spaceThreshold &&
      out.length > 0 &&
      !out.endsWith(' ') &&
      !str.startsWith(' ') &&
      !/^[,.;:!?)\]}»”’…\u0300-\u036f]/.test(str) &&
      !/[(\[{«“‘]$/.test(out);

    out += (needsSpace ? ' ' : '') + str;
    prev = cur;
  }

  return out
    .normalize('NFC')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;:!?)\]}])/g, '$1')
    .replace(/([(\[{])\s+/g, '$1')
    .trim();
}

/**
 * Extracts clean Vietnamese paragraphs from a single PDF page using true glyph geometry.
 */
export async function extractPageText(page: pdfjsLib.PDFPageProxy): Promise<string> {
  const textContent = await page.getTextContent();
  const items = textContent.items as TextItemLike[];

  const visualLines: { y: number; fontSize: number; runs: PositionedGlyphRun[] }[] = [];

  for (const item of items) {
    const rawStr = item.str ?? '';
    if (rawStr.length === 0) continue;

    const tr = Array.isArray(item.transform) ? item.transform : [12, 0, 0, 12, 0, 0];
    const fontSize = Math.hypot(tr[0] || 0, tr[1] || 0) || Math.abs(tr[3] || 12) || 12;
    const x = tr[4] || 0;
    const y = tr[5] || 0;
    const width = typeof item.width === 'number' && item.width >= 0 ? item.width : 0;

    const run: PositionedGlyphRun = { str: rawStr, x, y, width, fontSize };

    // Find an existing line with matching vertical baseline
    const tolerance = Math.max(3, fontSize * 0.45);
    const matchingLine = visualLines.find((ln) => Math.abs(ln.y - y) <= tolerance);
    if (matchingLine) {
      matchingLine.runs.push(run);
      matchingLine.fontSize = Math.max(matchingLine.fontSize, fontSize);
    } else {
      visualLines.push({ y, fontSize, runs: [run] });
    }
  }

  if (visualLines.length === 0) return '';

  // Top-to-bottom reading order (PDF Y axis grows upward)
  visualLines.sort((a, b) => b.y - a.y);

  const assembledLines = visualLines
    .map((ln) => ({
      y: ln.y,
      fontSize: ln.fontSize,
      text: assembleLineText(ln.runs),
    }))
    .filter((ln) => ln.text.length > 0);

  if (assembledLines.length === 0) return '';

  // Remove isolated header/footer page numbers (e.g. "6", "- 12 -")
  const filteredLines = assembledLines.filter((ln, idx) => {
    const isEdge = idx === 0 || idx === assembledLines.length - 1;
    if (isEdge && /^[-–—\s]*\d{1,4}[-–—\s]*$/.test(ln.text)) {
      return false;
    }
    return true;
  });

  if (filteredLines.length === 0) return '';

  // Merge consecutive lines into natural paragraphs based on vertical gap
  const paragraphs: string[] = [];
  let acc = filteredLines[0].text;
  for (let i = 1; i < filteredLines.length; i++) {
    const prev = filteredLines[i - 1];
    const cur = filteredLines[i];
    const verticalGap = Math.abs(prev.y - cur.y);
    const lineStep = Math.max(12, prev.fontSize * 1.65);

    const startsNewHeading =
      /^(CHƯƠNG|Chương|PHẦN|Phần|BÀI|Bài|MỤC|Mục|CHAPTER|Chapter|LỜI NÓI ĐẦU|Lời nói đầu|LỜI GIỚI THIỆU|Lời giới thiệu|KẾT LUẬN|Kết luận|PHỤ LỤC|Phụ lục)\b/.test(
        cur.text
      );

    if (verticalGap > lineStep || startsNewHeading) {
      if (acc) paragraphs.push(acc);
      acc = cur.text;
    } else if (acc.endsWith('-') && !acc.endsWith(' -')) {
      acc = acc.slice(0, -1) + cur.text;
    } else {
      acc = `${acc} ${cur.text}`;
    }
  }
  if (acc) paragraphs.push(acc);

  return paragraphs
    .map((p) => p.normalize('NFC').replace(/\s{2,}/g, ' ').trim())
    .filter(Boolean)
    .join('\n\n');
}

export async function getPdfOutlineEntries(pdf: pdfjsLib.PDFDocumentProxy): Promise<PdfOutlineEntry[]> {
  try {
    const outline = await pdf.getOutline();
    if (!outline || outline.length === 0) return [];

    const results: PdfOutlineEntry[] = [];

    const walk = async (items: typeof outline, depth: number) => {
      for (const item of items) {
        const title = (item.title || '').normalize('NFC').replace(/\s+/g, ' ').trim();
        if (title) {
          try {
            let dest = item.dest;
            if (typeof dest === 'string') {
              dest = await pdf.getDestination(dest);
            }
            if (Array.isArray(dest) && dest[0]) {
              const pageIndex = await pdf.getPageIndex(dest[0]);
              results.push({ title, pageNumber: pageIndex + 1 });
            }
          } catch {
            // Ignore broken bookmark destination
          }
        }
        if (depth < 1 && item.items && item.items.length > 0) {
          await walk(item.items, depth + 1);
        }
      }
    };

    await walk(outline, 0);

    results.sort((a, b) => a.pageNumber - b.pageNumber);
    const deduped: PdfOutlineEntry[] = [];
    for (const entry of results) {
      const prev = deduped[deduped.length - 1];
      if (!prev || prev.pageNumber !== entry.pageNumber || prev.title !== entry.title) {
        deduped.push(entry);
      }
    }
    return deduped;
  } catch {
    return [];
  }
}

const FRONT_MATTER_OUTLINE_RE =
  /^(bìa|trang\s*bìa|cover|biên\s*mục|bản\s*quyền|copyright|lời\s*nói\s*đầu|lời\s*giới\s*thiệu|lời\s*nhà\s*xuất\s*bản|lời\s*tựa|mục\s*lục|table\s*of\s*contents|contents|toc|trang\s*trắng)\b/i;

const FRONT_MATTER_PAGE_RE =
  /(biên\s*mục\s*trên\s*xuất\s*bản\s*phẩm|thư\s*viện\s*quốc\s*gia|chịu\s*trách\s*nhiệm\s*xuất\s*bản|lời\s*nhà\s*xuất\s*bản|lời\s*giới\s*thiệu|lời\s*nói\s*đầu|lời\s*tựa|^mục\s*lục\b|\bisbn\b\s*[:\-]?\s*97[89])/i;

/**
 * Detects the first PDF page (1-based) where main book content begins,
 * skipping cover, blank/watermark pages, CIP cataloging, copyright, and publisher's note.
 */
export async function detectPdfMainContentStartPage(
  pdf: pdfjsLib.PDFDocumentProxy,
  outline?: PdfOutlineEntry[],
): Promise<number> {
  try {
    if (outline && outline.length > 0) {
      const firstMain = outline.find(
        (entry) => entry.pageNumber > 1 && !FRONT_MATTER_OUTLINE_RE.test(entry.title.trim()),
      );
      if (firstMain) {
        return firstMain.pageNumber;
      }
    }

    const maxScan = Math.min(pdf.numPages, 15);
    for (let p = 2; p <= maxScan; p++) {
      const page = await pdf.getPage(p);
      const content = await page.getTextContent();
      const rawText = content.items
        .map((it) => ('str' in it ? it.str : ''))
        .join(' ')
        .normalize('NFC')
        .replace(/\s+/g, ' ')
        .trim();

      // Strip common watermarks / standalone page numbers to check if page is effectively blank
      const meaningful = rawText
        .replace(/\bSTBOOK\.VN\b/gi, '')
        .replace(/^\d+\s*|\s*\d+$/g, '')
        .trim();

      if (meaningful.length < 45) {
        continue;
      }
      if (FRONT_MATTER_PAGE_RE.test(meaningful)) {
        continue;
      }
      if (meaningful.length >= 100) {
        return p;
      }
    }
  } catch {
    // Fallback to page 1 if detection fails
  }
  return 1;
}

/**
 * Extracts Table of Contents ONLY when the PDF has a built-in embedded Outline / Bookmarks (100% offline).
 * Books without a built-in PDF outline return an empty chapters array (no fake chunking or noisy guesses).
 */
export async function extractChaptersFromPdf(
  file: File,
  options: { skipFirstPage: boolean; maxPages?: number }
): Promise<PdfExtractionResult> {
  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;

  try {
    const totalPages = pdf.numPages;
    const startPage = options.skipFirstPage && totalPages > 1 ? 2 : 1;
    const maxPages = Math.min(totalPages, options.maxPages ?? 240);

    // Strictly use embedded PDF Outline / Bookmarks only
    const outline = (await getPdfOutlineEntries(pdf)).filter(
      (entry) => entry.pageNumber >= startPage && entry.pageNumber <= maxPages
    );

    if (outline.length === 0) {
      return {
        chapters: [],
        totalPages,
        extractedPages: 0,
        method: 'none',
        isScannedLikely: false,
      };
    }

    const chapters: BookChapter[] = outline.map((entry, idx) => ({
      id: `pdf-ol-${Date.now()}-${idx + 1}`,
      resource_id: '',
      chapter_number: idx + 1,
      title: entry.title,
      content: encodeChapterWithPdfPage(entry.pageNumber, ''),
      sort_order: idx + 1,
    }));

    return {
      chapters,
      totalPages,
      extractedPages: totalPages,
      method: 'outline',
      isScannedLikely: false,
    };
  } finally {
    await pdf.destroy();
  }
}

/**
 * Opens an existing PDF by URL (local LAN server or blob URL) for direct 3D FlipBook page rendering.
 */
export async function openPdfDocumentFromUrl(url: string): Promise<pdfjsLib.PDFDocumentProxy> {
  const loadingTask = pdfjsLib.getDocument({ url });
  return loadingTask.promise;
}

/**
 * Renders an exact original PDF page to a crisp JPEG Blob URL for 3D FlipBook display.
 * Caller is responsible for revoking created ObjectURLs on cleanup.
 */
export async function renderPdfPageToBlobUrl(
  pdf: pdfjsLib.PDFDocumentProxy,
  pageNumber: number,
  targetWidth = 900
): Promise<string> {
  const page = await pdf.getPage(pageNumber);
  const baseViewport = page.getViewport({ scale: 1 });
  const scale = Math.min(2.4, Math.max(1.0, targetWidth / Math.max(1, baseViewport.width)));
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không khởi tạo được canvas hiển thị trang PDF.');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  await page.render({ canvasContext: ctx, viewport }).promise;

  return new Promise<string>((resolve) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(URL.createObjectURL(blob));
        } else {
          resolve(canvas.toDataURL('image/jpeg', 0.86));
        }
      },
      'image/jpeg',
      0.86
    );
  });
}

const cleanPdfTextCache = new Map<string, string>();

/**
 * Extracts clean Vietnamese text from a PDF URL (cached in memory per URL) for accurate Offline TTS.
 */
export async function extractCleanTextFromPdfUrl(
  url: string,
  options?: { skipFirstPage?: boolean; skipFrontMatter?: boolean; maxPages?: number }
): Promise<string> {
  const mode = options?.skipFrontMatter ? 'main' : options?.skipFirstPage ? 'skip1' : 'all';
  const cacheKey = `${url}|${mode}|${options?.maxPages ?? 120}`;
  const cached = cleanPdfTextCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const pdf = await openPdfDocumentFromUrl(url);
  try {
    const total = pdf.numPages;
    let startPage = options?.skipFirstPage && total > 1 ? 2 : 1;
    if (options?.skipFrontMatter && total > 1) {
      const outline = await getPdfOutlineEntries(pdf);
      startPage = await detectPdfMainContentStartPage(pdf, outline);
    }
    const limit = Math.min(total, options?.maxPages ?? 120);
    const parts: string[] = [];
    for (let p = startPage; p <= limit; p++) {
      const page = await pdf.getPage(p);
      const txt = await extractPageText(page);
      if (txt) parts.push(txt);
    }
    const result = parts.join('\n\n').trim();
    cleanPdfTextCache.set(cacheKey, result);
    return result;
  } finally {
    await pdf.destroy();
  }
}
