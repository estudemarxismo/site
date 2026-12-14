export const AUDIO_SPEEDS = [0.8, 1, 1.25, 1.5, 1.75, 2] as const;
export type AudioSpeed = (typeof AUDIO_SPEEDS)[number];

export const AUDIO_RATE_STORAGE_KEY = 'estudemarxismo:audio-rate';
export const AUDIO_VOICE_STORAGE_KEY = 'estudemarxismo:audio-voice';
export const TOGGLE_AUDIO_PLAYER_EVENT = 'estude:toggle-audio-player';

export interface ReadableSegment {
  index: number;
  text: string;
  element: HTMLElement;
}

export function isValidAudioSpeed(value: unknown): value is AudioSpeed {
  return typeof value === 'number' && (AUDIO_SPEEDS as readonly number[]).includes(value);
}

export function readSavedAudioRate(storage?: Pick<Storage, 'getItem'>): AudioSpeed {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return 1;
    const raw = target.getItem(AUDIO_RATE_STORAGE_KEY);
    if (!raw) return 1;
    const parsed = Number(raw);
    return isValidAudioSpeed(parsed) ? parsed : 1;
  } catch {
    return 1;
  }
}

export function saveAudioRate(
  rate: AudioSpeed,
  storage?: Pick<Storage, 'setItem'>,
): boolean {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return false;
    target.setItem(AUDIO_RATE_STORAGE_KEY, String(rate));
    return true;
  } catch {
    return false;
  }
}

export function readSavedAudioVoice(storage?: Pick<Storage, 'getItem'>): string | null {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return null;
    const raw = target.getItem(AUDIO_VOICE_STORAGE_KEY);
    return raw && raw.trim() ? raw : null;
  } catch {
    return null;
  }
}

export function saveAudioVoice(
  voiceURI: string | null,
  storage?: Pick<Storage, 'setItem' | 'removeItem'>,
): boolean {
  try {
    const target = storage ?? (typeof window !== 'undefined' ? window.localStorage : null);
    if (!target) return false;
    if (!voiceURI) {
      target.removeItem(AUDIO_VOICE_STORAGE_KEY);
    } else {
      target.setItem(AUDIO_VOICE_STORAGE_KEY, voiceURI);
    }
    return true;
  } catch {
    return false;
  }
}

export function isSpeechSynthesisSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    'speechSynthesis' in window &&
    Boolean(window.speechSynthesis) &&
    typeof window.speechSynthesis.speak === 'function' &&
    typeof window.SpeechSynthesisUtterance === 'function'
  );
}

/**
 * Seleciona a melhor voz em Português disponível no dispositivo, priorizando vozes
 * locais `pt-BR` (privacidade total e funcionamento offline) antes de vozes remotas.
 */
export function pickPortugueseVoice(
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  const ptBr = voices.filter((v) => v.lang.toLowerCase().startsWith('pt-br'));
  const localPtBr = ptBr.find((v) => v.localService);
  if (localPtBr) return localPtBr;
  if (ptBr[0]) return ptBr[0];

  const ptAny = voices.filter((v) => v.lang.toLowerCase().startsWith('pt'));
  const localPtAny = ptAny.find((v) => v.localService);
  return localPtAny ?? ptAny[0] ?? null;
}

function voicePriorityScore(voice: SpeechSynthesisVoice): number {
  const lang = voice.lang.toLowerCase();
  if (lang.startsWith('pt-br')) return voice.localService ? 0 : 1;
  if (lang.startsWith('pt')) return voice.localService ? 2 : 3;
  return voice.localService ? 4 : 5;
}

/**
 * Ordena as vozes disponíveis colocando primeiro as em Português do Brasil (locais antes),
 * depois demais variantes em Português e por fim outros idiomas.
 */
export function listSelectableVoices(
  voices: readonly SpeechSynthesisVoice[],
): SpeechSynthesisVoice[] {
  if (!voices || voices.length === 0) return [];
  const seen = new Set<string>();
  const unique: SpeechSynthesisVoice[] = [];
  for (const voice of voices) {
    const key = voice.voiceURI || `${voice.name}::${voice.lang}`;
    if (!key || seen.has(key)) continue;
    seen.add(key);
    unique.push(voice);
  }
  return unique.sort(
    (a, b) =>
      voicePriorityScore(a) - voicePriorityScore(b) || a.name.localeCompare(b.name, 'pt-BR'),
  );
}

export function resolveSpeechVoice(
  voices: readonly SpeechSynthesisVoice[],
  preferredVoiceURI?: string | null,
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;
  if (preferredVoiceURI) {
    const match = voices.find(
      (v) => v.voiceURI === preferredVoiceURI || v.name === preferredVoiceURI,
    );
    if (match) return match;
  }
  return pickPortugueseVoice(voices);
}

/**
 * Remove elementos auxiliares não-falados (botões `?` de glossário, âncoras `#`,
 * notas de rodapé `[1]`, blocos originais em idioma estrangeiro e `sr-only`) antes de
 * enviar o texto para leitura em voz alta.
 */
export function cleanElementSpeechText(element: HTMLElement): string {
  const clone = element.cloneNode(true) as HTMLElement;
  const ignored = clone.querySelectorAll(
    '.no-print, .heading-anchor, .glossary-popover-trigger, .glossary-trigger, .parallel-original, .sr-only, sup, button[aria-haspopup], [aria-hidden="true"]',
  );
  ignored.forEach((node) => node.remove());

  return (clone.textContent ?? '')
    .replace(/\[\d+\]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Extrai os blocos narráveis (títulos, parágrafos, citações e itens de lista) dentro da prosa,
 * ignorando textos originais em idioma estrangeiro e elementos de UI.
 */
export function extractReadableParagraphs(proseRoot: HTMLElement): ReadableSegment[] {
  const candidates = proseRoot.querySelectorAll<HTMLElement>(
    'h2, h3, p, blockquote, li',
  );
  const segments: ReadableSegment[] = [];

  for (const el of candidates) {
    if (el.closest('.parallel-original, .no-print, .footnotes, [data-audio-ignore]')) {
      continue;
    }
    // Evita duplicar parágrafos já incluídos dentro de <blockquote> ou <li>
    if (el.tagName === 'P' && el.closest('blockquote, li')) {
      continue;
    }
    const text = cleanElementSpeechText(el);
    if (text.length < 2) continue;

    segments.push({
      index: segments.length,
      text,
      element: el,
    });
  }

  return segments;
}

/**
 * Divide parágrafos muito extensos em sentenças curtas (<= maxChars) para evitar
 * interrupções silenciosas da Web Speech API em navegadores Chromium em trechos longos.
 */
export function splitSpeechChunks(text: string, maxChars = 340): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];
  if (normalized.length <= maxChars) return [normalized];

  const sentences = normalized.split(/(?<=[.!?;:])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (!sentence) continue;
    if (current && current.length + 1 + sentence.length > maxChars) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current = current ? `${current} ${sentence}` : sentence;
    }
  }
  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks.length > 0 ? chunks : [normalized];
}
