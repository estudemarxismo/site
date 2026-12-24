/**
 * Player de narração da folha de leitura: velocidades e vozes persistidas em
 * `localStorage`, escolha da voz pt-BR da Web Speech API, limpeza/extração do
 * texto narável e divisão em blocos curtos.
 *
 * Módulo client-safe (sem `node:*` e sem zod); a ilha `AudioReaderPlayer` é a
 * consumidora. Toda leitura/escrita de storage degrada em silêncio (`try/catch`)
 * e a única operação sobre DOM é clonar o elemento recebido.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Velocidades de narração oferecidas no player, em múltiplos da velocidade
 * normal da voz (`0.8`× a `2`×); `1` é o padrão de leitura.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export const AUDIO_SPEEDS = [0.8, 1, 1.25, 1.5, 1.75, 2] as const;

/**
 * Uma das velocidades válidas de `AUDIO_SPEEDS` — tipo gravado no storage e
 * aceito por `saveAudioRate`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export type AudioSpeed = (typeof AUDIO_SPEEDS)[number];

/**
 * Chave de `localStorage` da velocidade de narração escolhida
 * (`estudemarxismo:audio-rate`).
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const AUDIO_RATE_STORAGE_KEY = 'estudemarxismo:audio-rate';

/**
 * Chave de `localStorage` da voz escolhida (`estudemarxismo:audio-voice`),
 * gravada pelo `voiceURI` do `SpeechSynthesisVoice`.
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.4 — Chaves de armazenamento local
 */
export const AUDIO_VOICE_STORAGE_KEY = 'estudemarxismo:audio-voice';

/**
 * Evento de janela (`estude:toggle-audio-player`) que abre/fecha o player de
 * narração; consumido por `AudioReaderPlayer`. O botão com
 * `data-action="toggle-audio-player"` dispara o mesmo toggle diretamente.
 *
 * @see docs/ARQUITETURA_CODIGO.md §4.2 — Eventos globais
 */
export const TOGGLE_AUDIO_PLAYER_EVENT = 'estude:toggle-audio-player';

/**
 * Bloco narrável extraído da prosa: o texto já limpo e o elemento que o
 * originou (a ilha usa o elemento para destacar o trecho em leitura).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface ReadableSegment {
  /** Posição do bloco na ordem de leitura (0-based). */
  index: number;
  /** Texto limpo, pronto para a síntese de voz. */
  text: string;
  /** Elemento de origem no DOM. */
  element: HTMLElement;
}

/**
 * Guard de tipo para valores lidos do storage: aceita só os números de
 * `AUDIO_SPEEDS`.
 *
 * @param value valor desconhecido (ex.: `Number(raw)` do storage).
 * @returns `true` quando `value` é uma das velocidades ofertadas.
 * @example
 * isValidAudioSpeed(1.5); // true
 * isValidAudioSpeed(3);   // false
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function isValidAudioSpeed(value: unknown): value is AudioSpeed {
  return typeof value === 'number' && (AUDIO_SPEEDS as readonly number[]).includes(value);
}

/**
 * Lê a velocidade salva em `estudemarxismo:audio-rate`. Valor ausente, não
 * numérico ou fora de `AUDIO_SPEEDS` cai em `1` (velocidade normal); nunca lança.
 *
 * @param storage storage alternativo (`localStorage` da janela quando omitido ou fora do browser).
 * @returns a velocidade salva, ou `1`.
 * @example
 * readSavedAudioRate(); // 1.5 (após saveAudioRate(1.5))
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Persiste a velocidade em `estudemarxismo:audio-rate` como string numérica.
 *
 * @param rate velocidade a gravar (`AudioSpeed`).
 * @param storage storage alternativo (`localStorage` da janela quando omitido).
 * @returns `true` se gravou; `false` sem storage ou se a escrita lançar.
 * @example
 * saveAudioRate(1.5); // true
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Lê o `voiceURI` salvo em `estudemarxismo:audio-voice`.
 *
 * @param storage storage alternativo (`localStorage` da janela quando omitido).
 * @returns a string salva (não vazia), ou `null` se ausente ou se o storage lançar.
 * @example
 * readSavedAudioVoice(); // 'voice-2' (após saveAudioVoice('voice-2'))
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Persiste o `voiceURI` da voz escolhida; `null`/vazio remove a preferência e o
 * player volta a escolher a melhor voz pt-BR do dispositivo.
 *
 * @param voiceURI identificador da voz, ou `null` para limpar a preferência.
 * @param storage storage alternativo (`localStorage` da janela quando omitido).
 * @returns `true` se gravou/removeu; `false` sem storage ou se a escrita lançar.
 * @example
 * saveAudioVoice('voice-2'); // true
 * saveAudioVoice(null);      // true (remove a preferência)
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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

/**
 * Detecta se o ambiente oferece a Web Speech API (`speechSynthesis.speak` e
 * `SpeechSynthesisUtterance`). `false` no SSR e em navegadores sem suporte — o
 * player então mostra o fallback em vez de quebrar.
 *
 * @returns `true` quando a síntese de voz pode ser usada neste ambiente.
 * @example
 * isSpeechSynthesisSupported(); // false durante o build (sem window)
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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
 *
 * Ordem de preferência: `pt-BR` local → `pt-BR` remota → outro `pt` local →
 * outro `pt` remoto.
 *
 * @param voices vozes devolvidas por `speechSynthesis.getVoices()`.
 * @returns a voz escolhida, ou `null` quando não há nenhuma voz em português.
 * @example
 * pickPortugueseVoice(voices)?.name; // 'Local PT' (pt-BR local vence a remota)
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
 *
 * Remove duplicatas pelo `voiceURI` (ou `name::lang`) e desempata por nome pt-BR.
 *
 * @param voices vozes devolvidas por `speechSynthesis.getVoices()`.
 * @returns nova lista ordenada e sem duplicatas; `[]` para entrada vazia.
 * @example
 * listSelectableVoices(voices).map((v) => v.name); // ['Local PT', 'Remote PT', 'English']
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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

/**
 * Resolve a voz a usar: a preferida salva (`voiceURI` ou nome) quando ainda
 * existe no dispositivo; senão cai em `pickPortugueseVoice`.
 *
 * @param voices vozes disponíveis no dispositivo.
 * @param preferredVoiceURI valor salvo em `estudemarxismo:audio-voice` (opcional).
 * @returns a voz preferida, a melhor em português, ou `null` sem vozes.
 * @example
 * resolveSpeechVoice(voices, 'English')?.name; // 'English' (preferência do leitor)
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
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
 *
 * Clona o elemento — o DOM da página não é alterado.
 *
 * @param element elemento da prosa a limpar.
 * @returns o texto visível normalizado (espaços colapsados, aparado).
 * @example
 * cleanElementSpeechText(paragrafo); // 'A riqueza aparece como coleção de mercadorias.'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
 *
 * Blocos dentro de `.parallel-original`, `.no-print`, `.footnotes` ou com
 * `[data-audio-ignore]` ficam de fora, assim como `<p>` já contido em
 * `<blockquote>`/`<li>` (evita narrar o mesmo trecho duas vezes); trechos com
 * menos de 2 caracteres após a limpeza são descartados.
 *
 * @param proseRoot raiz da prosa (ex.: `.reading-prose`).
 * @returns os segmentos na ordem do documento, com índice sequencial.
 * @example
 * extractReadableParagraphs(prose).map((s) => s.text); // ['A Mercadoria', 'A riqueza aparece como…']
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
 *
 * Quebra nas pontuações `.!?;:`, colapsa espaços e nunca excede `maxChars`
 * quando há pontuação para quebrar (uma única sentença maior que o limite sai
 * inteira).
 *
 * @param text texto a narrar (pode conter quebras de linha).
 * @param maxChars limite de caracteres por bloco; padrão `340`.
 * @returns os blocos na ordem do texto; `[]` para texto vazio.
 * @example
 * splitSpeechChunks(longText, 240); // ['Primeira sentença…', 'Segunda sentença…']
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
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
