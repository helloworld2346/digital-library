import type { BookChapter, Resource } from '../types/api';
import { parseChapterPdfMeta } from './pdfBookExtractor';

export interface TtsVoiceOption {
  voiceURI: string;
  name: string;
  lang: string;
  langLabel: string;
  isVietnamese: boolean;
  isLocal: boolean;
}

export interface ResolvedTtsVoice {
  voice: SpeechSynthesisVoice | null;
  isVietnamese: boolean;
  hasAnyVietnameseVoice: boolean;
}

// Filter out macOS / OS novelty & sound-effect voices that cannot read prose naturally
const NOVELTY_VOICE_PREFIXES = [
  'albert',
  'bad news',
  'bahh',
  'bells',
  'boing',
  'bubbles',
  'cellos',
  'eddy',
  'flo',
  'fred',
  'good news',
  'grandma',
  'grandpa',
  'jester',
  'junior',
  'kathy',
  'organ',
  'pipe organ',
  'ralph',
  'reed',
  'rocko',
  'sandy',
  'shelley',
  'superstar',
  'trinoids',
  'whisper',
  'wobble',
  'zarvox',
];

const LANG_LABELS: Record<string, string> = {
  vi: 'Tiếng Việt',
  en: 'Tiếng Anh',
  fr: 'Tiếng Pháp',
  de: 'Tiếng Đức',
  ja: 'Tiếng Nhật',
  ko: 'Tiếng Hàn',
  zh: 'Tiếng Trung',
  ru: 'Tiếng Nga',
  es: 'Tiếng Tây Ban Nha',
  it: 'Tiếng Ý',
  th: 'Tiếng Thái',
};

export function isTtsSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

function normalizeLang(lang?: string): string {
  return (lang || '').replace(/_/g, '-').trim();
}

export function isNoveltyVoice(v: SpeechSynthesisVoice): boolean {
  const lower = (v.name || '').trim().toLowerCase();
  return NOVELTY_VOICE_PREFIXES.some(
    (prefix) => lower === prefix || lower.startsWith(`${prefix} `) || lower.startsWith(`${prefix}(`)
  );
}

export function isVietnameseVoice(v: SpeechSynthesisVoice): boolean {
  const lang = normalizeLang(v.lang).toLowerCase();
  if (lang === 'vi' || lang.startsWith('vi-')) return true;
  const name = (v.name || '').toLowerCase();
  return (
    name.includes('vietnamese') ||
    name.includes('tiếng việt') ||
    /\blinh\b/.test(name) ||
    name.includes('hoaimy') ||
    name.includes('namminh') ||
    name.includes('microsoft an')
  );
}

export function formatVoiceLanguageLabel(rawLang: string): string {
  const norm = normalizeLang(rawLang);
  const base = norm.split('-')[0].toLowerCase();
  const label = LANG_LABELS[base];
  return label ? `${label} (${norm})` : norm || 'Hệ thống';
}

function scoreVietnameseVoice(v: SpeechSynthesisVoice): number {
  const name = (v.name || '').toLowerCase();
  let score = 0;
  if (v.localService) score += 50;
  if (name.includes('enhanced') || name.includes('premium') || name.includes('natural')) score += 25;
  if (/\blinh\b/.test(name) || name.includes('hoaimy') || name.includes('namminh') || name.includes('microsoft an')) {
    score += 20;
  }
  if (name.includes('google')) score += 10;
  return score;
}

/**
 * Waits for browser SpeechSynthesis voice list to populate (Chrome/Safari load voices async).
 */
export function ensureVoicesLoaded(timeoutMs = 700): Promise<SpeechSynthesisVoice[]> {
  if (!isTtsSupported()) return Promise.resolve([]);
  const existing = window.speechSynthesis.getVoices() || [];
  if (existing.length > 0) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      window.speechSynthesis.removeEventListener?.('voiceschanged', onChanged);
      resolve(window.speechSynthesis.getVoices() || []);
    };
    const onChanged = () => {
      const list = window.speechSynthesis.getVoices() || [];
      if (list.length > 0) finish();
    };
    window.speechSynthesis.addEventListener?.('voiceschanged', onChanged);
    window.setTimeout(finish, timeoutMs);
  });
}

export function listTtsVoices(): TtsVoiceOption[] {
  if (!isTtsSupported()) return [];
  const rawVoices = (window.speechSynthesis.getVoices() || []).filter((v) => !isNoveltyVoice(v));

  // Deduplicate by voiceURI
  const seen = new Set<string>();
  const uniqueVoices: SpeechSynthesisVoice[] = [];
  for (const v of rawVoices) {
    if (!seen.has(v.voiceURI)) {
      seen.add(v.voiceURI);
      uniqueVoices.push(v);
    }
  }

  uniqueVoices.sort((a, b) => {
    const aVi = isVietnameseVoice(a);
    const bVi = isVietnameseVoice(b);
    if (aVi !== bVi) return aVi ? -1 : 1;
    if (aVi && bVi) {
      const diff = scoreVietnameseVoice(b) - scoreVietnameseVoice(a);
      if (diff !== 0) return diff;
    }
    if (a.localService !== b.localService) return a.localService ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  return uniqueVoices.map((v) => {
    const lang = normalizeLang(v.lang);
    return {
      voiceURI: v.voiceURI,
      name: v.name,
      lang,
      langLabel: formatVoiceLanguageLabel(lang),
      isVietnamese: isVietnameseVoice(v),
      isLocal: Boolean(v.localService),
    };
  });
}

/**
 * Resolves the best Vietnamese voice without silently falling back to an English/foreign voice.
 */
export function resolveTtsVoice(preferredURI?: string | null): ResolvedTtsVoice {
  if (!isTtsSupported()) {
    return { voice: null, isVietnamese: false, hasAnyVietnameseVoice: false };
  }

  const voices = (window.speechSynthesis.getVoices() || []).filter((v) => !isNoveltyVoice(v));
  const viVoices = voices
    .filter((v) => isVietnameseVoice(v))
    .sort((a, b) => scoreVietnameseVoice(b) - scoreVietnameseVoice(a));

  const hasAnyVietnameseVoice = viVoices.length > 0;

  // Respect explicit user voice selection if present
  if (preferredURI) {
    const exact = voices.find((v) => v.voiceURI === preferredURI);
    if (exact) {
      return {
        voice: exact,
        isVietnamese: isVietnameseVoice(exact),
        hasAnyVietnameseVoice,
      };
    }
  }

  if (viVoices.length > 0) {
    return {
      voice: viVoices[0],
      isVietnamese: true,
      hasAnyVietnameseVoice: true,
    };
  }

  // No Vietnamese voice installed on this workstation — do NOT silently pick English/foreign voice
  return {
    voice: null,
    isVietnamese: false,
    hasAnyVietnameseVoice: false,
  };
}

/**
 * Splits long Vietnamese text into 160-220 char sentence chunks so Chrome 109+
 * never hits the ~15-second SpeechSynthesis utterance stall bug.
 */
export function splitTextIntoSpeechChunks(rawText: string): string[] {
  const cleaned = rawText
    .normalize('NFC')
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (!cleaned) return [];

  const paragraphs = cleaned
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const chunks: string[] = [];
  const MAX_LEN = 210;

  for (const para of paragraphs) {
    if (para.length <= MAX_LEN) {
      chunks.push(para);
      continue;
    }

    const sentences = para.match(/[^.!?;:]+[.!?;:]+|[^.!?;:]+$/g) || [para];
    let buffer = '';
    for (const sentence of sentences) {
      const s = sentence.trim();
      if (!s) continue;
      if ((buffer + ' ' + s).trim().length <= MAX_LEN) {
        buffer = (buffer + ' ' + s).trim();
      } else {
        if (buffer) chunks.push(buffer);
        if (s.length <= MAX_LEN) {
          buffer = s;
        } else {
          const words = s.split(' ');
          let line = '';
          for (const w of words) {
            if ((line + ' ' + w).trim().length > MAX_LEN && line) {
              chunks.push(line.trim());
              line = w;
            } else {
              line = (line + ' ' + w).trim();
            }
          }
          buffer = line.trim();
        }
      }
    }
    if (buffer) chunks.push(buffer);
  }

  return chunks;
}

/**
 * Estimates total spoken duration in seconds (~150 words/min = ~13 chars/sec in Vietnamese).
 */
export function estimateSpeechDurationSeconds(chunks: string[]): number {
  const totalChars = chunks.reduce((sum, c) => sum + c.length, 0);
  return Math.max(15, Math.round(totalChars / 13));
}

export function buildSpeechTextForResource(
  resource: Resource,
  chapters?: BookChapter[]
): string {
  const parts: string[] = [];

  if (resource.section === 'documents') {
    if (resource.doc_number) {
      parts.push(`Văn bản số ${resource.doc_number}.`);
    }
    if (resource.issuing_agency) {
      parts.push(`Cơ quan ban hành: ${resource.issuing_agency}.`);
    }
    parts.push(resource.title + '.');
    if (resource.summary) {
      parts.push('Tóm tắt nội dung: ' + resource.summary);
    }
    if (resource.content) {
      parts.push(resource.content);
    }
    return parts.join('\n\n');
  }

  parts.push(resource.title + '.');
  if (resource.author) {
    parts.push(`Tác giả: ${resource.author}.`);
  }
  if (resource.summary) {
    parts.push(resource.summary);
  }

  if (chapters && chapters.length > 0) {
    for (const ch of chapters) {
      const { cleanText } = parseChapterPdfMeta(ch.content);
      parts.push(`Chương ${ch.chapter_number}. ${ch.title}.`);
      if (cleanText) {
        parts.push(cleanText);
      }
    }
  } else if (resource.content) {
    parts.push(resource.content);
  }

  return parts.join('\n\n');
}
