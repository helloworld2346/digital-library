import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, QrCode } from 'lucide-react';
import type { Resource, Section } from '../../types/api';

const SECTION_LABEL: Record<Section, string> = {
  books: 'Sách',
  documents: 'Văn bản',
  videos: 'Video',
  audio: 'Sách nói',
  movements: 'Phong trào',
};

interface BookQrCardProps {
  resource: Resource;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  if (lines.length === maxLines) {
    const last = lines[maxLines - 1];
    if (ctx.measureText(last).width > maxWidth) {
      let trimmed = last;
      while (trimmed.length > 3 && ctx.measureText(trimmed + '...').width > maxWidth) {
        trimmed = trimmed.slice(0, -1);
      }
      lines[maxLines - 1] = trimmed + '...';
    }
  }
  return lines;
}

function buildBookQrPayload(resource: Resource, shareUrl: string): string {
  const typeLabel = SECTION_LABEL[resource.section] || 'Tài liệu';
  const lines: string[] = [
    'THƯ VIỆN SỐ - SƯ ĐOÀN 5 - QUÂN KHU 7',
    `${typeLabel}: ${resource.title.trim()}`,
  ];
  if (resource.author?.trim()) {
    lines.push(`Tác giả: ${resource.author.trim()}`);
  }
  if (resource.category_name?.trim()) {
    lines.push(`Thể loại: ${resource.category_name.trim()}`);
  }
  const pubParts = [resource.publisher?.trim(), resource.publish_year ? String(resource.publish_year) : ''].filter(
    Boolean
  );
  if (pubParts.length > 0) {
    lines.push(`NXB: ${pubParts.join(' - ')}`);
  }
  if (resource.summary?.trim()) {
    const cleanSummary = resource.summary.replace(/\s+/g, ' ').trim();
    const shortSummary =
      cleanSummary.length > 130 ? `${cleanSummary.slice(0, 127).trim()}...` : cleanSummary;
    lines.push(`Tóm tắt: ${shortSummary}`);
  }
  lines.push(`Link nội bộ: ${shareUrl}`);
  return lines.join('\n');
}

export function BookQrCard({ resource }: BookQrCardProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);

  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/resource/${resource.id}`
      : `/resource/${resource.id}`;

  const qrPayload = buildBookQrPayload(resource, shareUrl);

  useEffect(() => {
    let active = true;
    QRCode.toDataURL(qrPayload, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#1D1D1F',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });

    return () => {
      active = false;
    };
  }, [qrPayload]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(qrPayload);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors in restricted contexts
    }
  };

  const handleDownloadPrintablePng = async () => {
    setDownloading(true);
    try {
      const qrHiRes = await QRCode.toDataURL(qrPayload, {
        width: 560,
        margin: 2,
        errorCorrectionLevel: 'M',
        color: {
          dark: '#1D1D1F',
          light: '#FFFFFF',
        },
      });

      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('QR image load failed'));
        img.src = qrHiRes;
      });

      const W = 720;
      const H = 940;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // White sticker card background
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, W, H);

      // Hairline outer frame for cutting/sticking
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
      ctx.lineWidth = 4;
      ctx.strokeRect(18, 18, W - 36, H - 36);

      // Crimson top header bar
      ctx.fillStyle = '#B91C1C';
      ctx.fillRect(18, 18, W - 36, 118);

      // Subtle bronze accent strip under header
      ctx.fillStyle = '#C49A4A';
      ctx.fillRect(18, 136, W - 36, 6);

      // Header text
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.font = '700 28px "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('THƯ VIỆN SỐ ĐIỆN TỬ', W / 2, 72);

      ctx.fillStyle = '#FDE68A';
      ctx.font = '600 18px "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif';
      ctx.fillText('SƯ ĐOÀN 5 - QUÂN KHU 7', W / 2, 108);

      // QR container box
      const qrSize = 440;
      const qrX = (W - qrSize) / 2;
      const qrY = 182;
      ctx.fillStyle = '#FFFFFF';
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.1)';
      ctx.lineWidth = 2;
      ctx.fillRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
      ctx.strokeRect(qrX - 16, qrY - 16, qrSize + 32, qrSize + 32);
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

      // Book Title (wrapped up to 2 lines)
      ctx.fillStyle = '#1D1D1F';
      ctx.font = '700 24px "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif';
      const titleLines = wrapCanvasText(ctx, resource.title, W - 110, 2);
      let cursorY = 696;
      for (const line of titleLines) {
        ctx.fillText(line, W / 2, cursorY);
        cursorY += 34;
      }

      // Author / Category
      ctx.fillStyle = '#6E6E73';
      ctx.font = '500 19px "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif';
      const metaLine = [resource.author, resource.category_name].filter(Boolean).join(' - ');
      if (metaLine) {
        const metaWrapped = wrapCanvasText(ctx, metaLine, W - 110, 1);
        ctx.fillText(metaWrapped[0], W / 2, cursorY + 10);
      }

      // Footer instruction
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(64, 830);
      ctx.lineTo(W - 64, 830);
      ctx.stroke();

      ctx.fillStyle = '#B91C1C';
      ctx.font = '600 18px "Be Vietnam Pro", -apple-system, BlinkMacSystemFont, sans-serif';
      const typeLabelLower = (SECTION_LABEL[resource.section] || 'tài liệu').toLowerCase();
      ctx.fillText(`Quét mã QR để xem nhanh thông tin ${typeLabelLower} & đường link nội bộ`, W / 2, 868);

      ctx.fillStyle = '#6E6E73';
      ctx.font = '500 14px monospace';
      ctx.fillText(`MÃ ĐỊNH DANH: ${resource.id.toUpperCase()}`, W / 2, 898);

      const pngUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = pngUrl;
      a.download = `QR-${resource.slug || resource.id}.png`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloading(false);
    }
  };

  const typeLabelLower = (SECTION_LABEL[resource.section] || 'tài liệu').toLowerCase();

  return (
    <div className="rounded-lg border border-black/[0.08] bg-white p-4 sm:p-5 shadow-apple-sm">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-ruby-50 text-ruby-700">
            <QrCode className="h-4 w-4" />
          </div>
          <div>
            <p className="text-[12.5px] font-semibold text-apple-ink">
              Mã QR thông tin {typeLabelLower}
            </p>
            <p className="text-[11px] text-apple-muted">Quét xem nhanh thông tin &amp; link nội bộ</p>
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-col items-center rounded-lg border border-black/[0.08] bg-apple-surface/40 p-4 shadow-apple-sm">
        <div className="text-center pb-2.5 mb-2.5 w-full border-b border-black/[0.06]">
          <p className="text-[10.5px] font-bold tracking-wider text-ruby-700 uppercase">
            Thư viện Số - Sư đoàn 5
          </p>
        </div>

        {qrDataUrl ? (
          <img
            src={qrDataUrl}
            alt={`Mã QR cho ${resource.title}`}
            className="h-40 w-40 rounded-md"
          />
        ) : (
          <div className="h-40 w-40 rounded-md bg-apple-surface animate-pulse" />
        )}

        <p className="mt-2.5 line-clamp-1 text-center text-[11.5px] font-medium text-apple-ink">
          {resource.title}
        </p>
        <p className="mt-0.5 font-mono text-[10.5px] text-apple-muted truncate max-w-full">
          ID: {resource.id}
        </p>
      </div>

      <div className="mt-3 flex items-center gap-2">
        <button
          type="button"
          onClick={handleDownloadPrintablePng}
          disabled={downloading || !qrDataUrl}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-ruby-700 px-3 py-2 text-[12.5px] font-medium text-white shadow-apple-sm hover:bg-ruby-800 disabled:opacity-60 transition-colors"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{downloading ? 'Đang tạo PNG...' : 'Tải mã QR (PNG)'}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyLink}
          title={`Sao chép thông tin ${typeLabelLower} & đường link`}
          aria-label={`Sao chép thông tin ${typeLabelLower} và đường link`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-black/[0.08] bg-white text-apple-muted hover:border-ruby-700/30 hover:text-ruby-700 transition-colors"
        >
          {copied ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-4 w-4" />}
        </button>
      </div>
    </div>
  );
}
