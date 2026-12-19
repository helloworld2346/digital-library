import type { BookChapter, Resource } from '../types/api';
import { parseChapterPdfMeta } from './pdfBookExtractor';

export interface BackendTtsVoice {
  id: string;
  name: string;
  gender: 'female' | 'male';
  region: 'north' | 'south';
  description: string;
  lang: string;
  engine: string;
}

export interface BackendTtsVoicesResponse {
  available: boolean;
  engine: string;
  voices: BackendTtsVoice[];
}

export interface TtsVoiceOption {
  voiceURI: string;
  name: string;
  gender: 'female' | 'male';
  region: 'north' | 'south';
  description: string;
  lang: string;
  engine?: string;
  source: 'server' | 'browser';
}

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

/**
 * Fetches Vietnamese Male & Female voices from the local Go backend Offline TTS engine.
 */
export async function fetchBackendVietnameseVoices(): Promise<BackendTtsVoicesResponse> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch('/api/v1/tts/voices', { signal: controller.signal });
    if (!res.ok) {
      return { available: false, engine: 'none', voices: [] };
    }
    const data = (await res.json()) as BackendTtsVoicesResponse;
    return {
      available: Boolean(data?.available && Array.isArray(data?.voices) && data.voices.length > 0),
      engine: data?.engine || 'none',
      voices: Array.isArray(data?.voices) ? data.voices : [],
    };
  } catch {
    return { available: false, engine: 'none', voices: [] };
  } finally {
    window.clearTimeout(timer);
  }
}

/**
 * Requests a 100% offline synthesized Vietnamese WAV Blob from the local Go backend.
 */
export async function synthesizeVietnameseChunkWav(
  text: string,
  voiceId: string,
  signal?: AbortSignal
): Promise<Blob> {
  const res = await fetch('/api/v1/tts/speak', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, voice_id: voiceId }),
    signal,
  });
  if (!res.ok) {
    throw new Error(`TTS server error: ${res.status}`);
  }
  return res.blob();
}

/**
 * Waits for browser SpeechSynthesis voices to load (fallback only when backend is offline).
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

/**
 * Lists ONLY Vietnamese browser voices (strictly excludes all foreign languages & novelty voices).
 */
export function listBrowserVietnameseVoices(): TtsVoiceOption[] {
  if (!isTtsSupported()) return [];
  const raw = (window.speechSynthesis.getVoices() || []).filter(
    (v) => !isNoveltyVoice(v) && isVietnameseVoice(v)
  );
  const seen = new Set<string>();
  const out: TtsVoiceOption[] = [];
  for (const v of raw) {
    if (seen.has(v.voiceURI)) continue;
    seen.add(v.voiceURI);
    const lower = v.name.toLowerCase();
    const gender: 'female' | 'male' =
      lower.includes('nam') || lower.includes('minh') || lower.includes('an') ? 'male' : 'female';
    out.push({
      voiceURI: v.voiceURI,
      name: v.name,
      gender,
      region: 'north',
      description: v.localService ? 'Giọng Tiếng Việt trên máy' : 'Giọng Tiếng Việt trình duyệt',
      lang: 'vi-VN',
      source: 'browser',
    });
  }
  return out;
}

export function resolveBrowserVietnameseVoice(preferredURI?: string | null): SpeechSynthesisVoice | null {
  if (!isTtsSupported()) return null;
  const viVoices = (window.speechSynthesis.getVoices() || []).filter(
    (v) => !isNoveltyVoice(v) && isVietnameseVoice(v)
  );
  if (viVoices.length === 0) return null;
  if (preferredURI) {
    const exact = viVoices.find((v) => v.voiceURI === preferredURI);
    if (exact) return exact;
  }
  return viVoices.find((v) => v.localService) || viVoices[0];
}

/**
 * Splits long Vietnamese text into 160-260 char natural sentence chunks for fast, smooth audio synthesis.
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
  const MAX_LEN = 240;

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
      parts.push(`${ch.title}.`);
      if (cleanText) {
        parts.push(cleanText);
      }
    }
  } else if (resource.content) {
    parts.push(resource.content);
  }

  return parts.join('\n\n');
}
