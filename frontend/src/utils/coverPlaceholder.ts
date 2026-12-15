// Pure offline SVG cover generator (zero external URLs)
export interface CoverPalette {
  bgStart: string;
  bgEnd: string;
  accent: string;
  text: string;
}

const PALETTES: CoverPalette[] = [
  { bgStart: '#8B1E1E', bgEnd: '#5B1111', accent: '#D4B475', text: '#FFFBF5' },
  { bgStart: '#1F2937', bgEnd: '#111827', accent: '#D4B475', text: '#F9FAFB' },
  { bgStart: '#7C2D12', bgEnd: '#431407', accent: '#E2C285', text: '#FFF7ED' },
  { bgStart: '#1E3A5F', bgEnd: '#0F1E33', accent: '#D4B475', text: '#F0F7FF' },
  { bgStart: '#2D3A30', bgEnd: '#162019', accent: '#D4B475', text: '#F4F7F4' },
  { bgStart: '#4A1D2E', bgEnd: '#260E17', accent: '#DEC187', text: '#FDF2F8' },
];

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapLines(text: string, maxChars: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    } else {
      current = next;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

export function generateOfflineCover(
  title: string,
  subtitle: string,
  paletteIndex = 0
): string {
  const p = PALETTES[Math.abs(paletteIndex) % PALETTES.length];
  const lines = wrapLines(title, 18, 4);
  const titleSvg = lines
    .map(
      (line, i) =>
        `<text x="36" y="${175 + i * 32}" fill="${p.text}" font-family="Georgia, serif" font-size="24" font-weight="700">${escapeXml(
          line
        )}</text>`
    )
    .join('');

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="500" viewBox="0 0 360 500">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${p.bgStart}"/>
      <stop offset="100%" stop-color="${p.bgEnd}"/>
    </linearGradient>
  </defs>
  <rect width="360" height="500" fill="url(#bg)"/>
  <rect x="0" y="0" width="16" height="500" fill="#000000" fill-opacity="0.22"/>
  <rect x="24" y="24" width="312" height="452" rx="6" fill="none" stroke="${p.accent}" stroke-opacity="0.45" stroke-width="1"/>
  <circle cx="290" cy="96" r="56" fill="none" stroke="${p.accent}" stroke-opacity="0.2" stroke-width="1"/>
  <circle cx="290" cy="96" r="36" fill="none" stroke="${p.accent}" stroke-opacity="0.28" stroke-width="1" stroke-dasharray="4 4"/>
  <text x="36" y="68" fill="${p.accent}" font-family="sans-serif" font-size="11" letter-spacing="2" font-weight="600">THƯ VIỆN SỐ</text>
  <line x1="36" y1="84" x2="96" y2="84" stroke="${p.accent}" stroke-opacity="0.7" stroke-width="1.5"/>
  ${titleSvg}
  <line x1="36" y1="418" x2="324" y2="418" stroke="${p.accent}" stroke-opacity="0.3" stroke-width="1"/>
  <text x="36" y="446" fill="${p.text}" fill-opacity="0.82" font-family="sans-serif" font-size="13">${escapeXml(
    subtitle.slice(0, 34)
  )}</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
