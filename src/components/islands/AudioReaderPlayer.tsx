import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
} from 'react';
import {
  Headphones,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {
  AUDIO_SPEEDS,
  TOGGLE_AUDIO_PLAYER_EVENT,
  extractReadableParagraphs,
  isSpeechSynthesisSupported,
  isValidAudioSpeed,
  listSelectableVoices,
  readSavedAudioRate,
  readSavedAudioVoice,
  resolveSpeechVoice,
  saveAudioRate,
  saveAudioVoice,
  splitSpeechChunks,
  type AudioSpeed,
  type ReadableSegment,
} from '../../lib/audio-reader';

export interface AudioReaderPlayerProps {
  title: string;
  articleId?: string;
  /** URL opcional (.mp3 / .opus) definida no frontmatter (`audio_url`) para obras narradas. */
  audioUrl?: string;
  audioNarrator?: string;
  audioDuration?: string;
  /** Permite montar o player já aberto (ex.: testes isolados). */
  defaultOpen?: boolean;
}

type PlayerMode = 'recorded' | 'speech';
type PlaybackStatus = 'idle' | 'playing' | 'paused';

function clearActiveHighlight(articleId: string): void {
  if (typeof document === 'undefined') return;
  const article = document.getElementById(articleId);
  article?.querySelectorAll<HTMLElement>('[data-audio-active="true"]').forEach((el) => {
    el.removeAttribute('data-audio-active');
  });
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Player de Áudio/Narração para estudo em movimento (100% local e privado):
 * - Modo Nativo (100% dos textos): leitura em voz alta via Web Speech API (PT-BR, 0.8x–2x,
 *   acompanhamento de parágrafo, fallback gracioso quando indisponível).
 * - Modo Áudio Gravado (opcional): player nativo para arquivos `.mp3`/`.opus` definidos em `audio_url`.
 */
export function AudioReaderPlayer({
  title,
  articleId = 'texto-estudo',
  audioUrl,
  audioNarrator,
  audioDuration,
  defaultOpen = false,
}: AudioReaderPlayerProps) {
  const speedSelectId = useId();
  const voiceSelectId = useId();
  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const segmentsRef = useRef<ReadableSegment[]>([]);
  const runIdRef = useRef(0);
  const activeIndexRef = useRef(0);
  const rateRef = useRef<AudioSpeed>(1);
  const voiceUriRef = useRef<string | null>(null);

  const [open, setOpen] = useState(defaultOpen);
  const [mode, setMode] = useState<PlayerMode>(audioUrl ? 'recorded' : 'speech');
  const [speechSupported, setSpeechSupported] = useState<boolean>(() =>
    isSpeechSynthesisSupported(),
  );
  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [rate, setRate] = useState<AudioSpeed>(1);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceUri, setSelectedVoiceUri] = useState<string>('');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalSegments, setTotalSegments] = useState(0);
  const [currentExcerpt, setCurrentExcerpt] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [recordedError, setRecordedError] = useState(false);

  // Carrega velocidade/voz salvas localmente e acompanha vozes do navegador (carregamento assíncrono no Chromium)
  useEffect(() => {
    const saved = readSavedAudioRate();
    setRate(saved);
    rateRef.current = saved;

    const savedVoice = readSavedAudioVoice();
    if (savedVoice) {
      setSelectedVoiceUri(savedVoice);
      voiceUriRef.current = savedVoice;
    }

    const supported = isSpeechSynthesisSupported();
    setSpeechSupported(supported);
    if (!supported) return;

    const synth = window.speechSynthesis;
    const syncVoices = () => {
      if (typeof synth.getVoices !== 'function') return;
      const available = listSelectableVoices(synth.getVoices());
      setVoices(available);
    };

    syncVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', syncVoices);
      return () => synth.removeEventListener('voiceschanged', syncVoices);
    }
    return undefined;
  }, []);

  // Sincroniza playbackRate do elemento <audio> gravado quando a velocidade mudar
  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = rate;
    }
  }, [rate, mode, open]);

  const stopSpeech = useCallback(
    (resetIndex = false) => {
      runIdRef.current += 1;
      if (isSpeechSynthesisSupported()) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignora falha silenciosa de engines sem voz instalada
        }
      }
      clearActiveHighlight(articleId);
      setStatus('idle');
      if (resetIndex) {
        activeIndexRef.current = 0;
        setCurrentIndex(0);
        setCurrentExcerpt(segmentsRef.current[0]?.text ?? '');
      }
    },
    [articleId],
  );

  // Sincroniza botão "Ouvir" do cabeçalho editorial + encerramento limpo em View Transitions
  useEffect(() => {
    const headerBtn = document.querySelector<HTMLButtonElement>(
      'button[data-action="toggle-audio-player"]',
    );
    if (headerBtn) {
      headerBtn.setAttribute('aria-expanded', String(open));
    }
  }, [open]);

  useEffect(() => {
    const toggle = () => {
      setOpen((prev) => {
        const next = !prev;
        if (!next) {
          stopSpeech(false);
          audioElRef.current?.pause();
        }
        return next;
      });
    };

    const onDocClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('button[data-action="toggle-audio-player"]')) {
        toggle();
      }
    };

    const onBeforeSwap = () => {
      stopSpeech(false);
      audioElRef.current?.pause();
    };

    document.addEventListener('click', onDocClick);
    window.addEventListener(TOGGLE_AUDIO_PLAYER_EVENT, toggle);
    document.addEventListener('astro:before-swap', onBeforeSwap);
    return () => {
      document.removeEventListener('click', onDocClick);
      window.removeEventListener(TOGGLE_AUDIO_PLAYER_EVENT, toggle);
      document.removeEventListener('astro:before-swap', onBeforeSwap);
      stopSpeech(false);
    };
  }, [stopSpeech]);

  const refreshSegments = useCallback((): ReadableSegment[] => {
    const prose = document.querySelector<HTMLElement>(`#${articleId} .reading-prose`);
    if (!prose) {
      segmentsRef.current = [];
      setTotalSegments(0);
      return [];
    }
    const extracted = extractReadableParagraphs(prose);
    segmentsRef.current = extracted;
    setTotalSegments(extracted.length);
    if (extracted.length > 0 && !currentExcerpt) {
      setCurrentExcerpt(extracted[0].text);
    }
    return extracted;
  }, [articleId, currentExcerpt]);

  useEffect(() => {
    if (open) {
      refreshSegments();
    }
  }, [open, refreshSegments]);

  const speakFromSegment = useCallback(
    (startIndex: number, customRate?: AudioSpeed, customVoiceUri?: string | null) => {
      if (!isSpeechSynthesisSupported()) {
        setSpeechSupported(false);
        return;
      }

      const segments =
        segmentsRef.current.length > 0 ? segmentsRef.current : refreshSegments();
      if (segments.length === 0) return;

      const clampedIndex = Math.max(0, Math.min(segments.length - 1, startIndex));
      const activeRate = customRate ?? rateRef.current;
      const activeVoiceUri =
        customVoiceUri !== undefined ? customVoiceUri : voiceUriRef.current;

      runIdRef.current += 1;
      const myRunId = runIdRef.current;

      try {
        window.speechSynthesis.cancel();
      } catch {
        // Segue mesmo se cancel lançar em implementação parcial
      }

      const voice = resolveSpeechVoice(
        typeof window.speechSynthesis.getVoices === 'function'
          ? window.speechSynthesis.getVoices()
          : [],
        activeVoiceUri,
      );

      const speakSegmentRecursive = (segIdx: number) => {
        if (runIdRef.current !== myRunId) return;
        const segment = segments[segIdx];
        if (!segment) {
          clearActiveHighlight(articleId);
          setStatus('idle');
          activeIndexRef.current = 0;
          setCurrentIndex(0);
          setAnnouncement('Narração concluída.');
          return;
        }

        clearActiveHighlight(articleId);
        segment.element.setAttribute('data-audio-active', 'true');
        if (typeof segment.element.scrollIntoView === 'function') {
          segment.element.scrollIntoView({
            behavior: prefersReducedMotion() ? 'auto' : 'smooth',
            block: 'center',
          });
        }

        activeIndexRef.current = segIdx;
        setCurrentIndex(segIdx);
        setCurrentExcerpt(segment.text);
        setStatus('playing');

        const chunks = splitSpeechChunks(segment.text);
        const speakChunkAt = (chunkIdx: number) => {
          if (runIdRef.current !== myRunId) return;
          const chunkText = chunks[chunkIdx];
          if (!chunkText) {
            speakSegmentRecursive(segIdx + 1);
            return;
          }

          const utterance = new window.SpeechSynthesisUtterance(chunkText);
          utterance.lang = voice?.lang ?? 'pt-BR';
          if (voice) utterance.voice = voice;
          utterance.rate = activeRate;

          utterance.onend = () => {
            if (runIdRef.current !== myRunId) return;
            speakChunkAt(chunkIdx + 1);
          };

          utterance.onerror = (ev) => {
            if (runIdRef.current !== myRunId) return;
            const errCode = (ev as SpeechSynthesisErrorEvent | undefined)?.error;
            if (errCode === 'canceled' || errCode === 'interrupted') return;
            clearActiveHighlight(articleId);
            setStatus('idle');
            setAnnouncement('Não foi possível continuar a síntese de voz neste navegador.');
          };

          window.speechSynthesis.speak(utterance);
        };

        speakChunkAt(0);
      };

      speakSegmentRecursive(clampedIndex);
    },
    [articleId, refreshSegments],
  );

  const handlePlayPause = () => {
    if (!speechSupported) return;

    if (status === 'playing') {
      try {
        window.speechSynthesis.pause();
      } catch {
        // Fallback: interrompe mantendo índice atual
        stopSpeech(false);
      }
      setStatus('paused');
      setAnnouncement('Narração pausada.');
      return;
    }

    if (status === 'paused') {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
          setStatus('playing');
          setAnnouncement('Narração retomada.');
          return;
        }
      } catch {
        // Recomeça do parágrafo atual caso o motor tenha descartado a fila
      }
      speakFromSegment(activeIndexRef.current);
      return;
    }

    speakFromSegment(activeIndexRef.current);
  };

  const handleStep = (delta: -1 | 1) => {
    const segments =
      segmentsRef.current.length > 0 ? segmentsRef.current : refreshSegments();
    if (segments.length === 0) return;

    const nextIdx = Math.max(0, Math.min(segments.length - 1, activeIndexRef.current + delta));
    activeIndexRef.current = nextIdx;
    setCurrentIndex(nextIdx);
    setCurrentExcerpt(segments[nextIdx]?.text ?? '');

    if (status === 'playing' || status === 'paused') {
      speakFromSegment(nextIdx);
    } else {
      clearActiveHighlight(articleId);
      segments[nextIdx]?.element.setAttribute('data-audio-active', 'true');
    }
  };

  const handleSpeedChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const parsed = Number(event.target.value);
    if (!isValidAudioSpeed(parsed)) return;
    setRate(parsed);
    rateRef.current = parsed;
    saveAudioRate(parsed);

    if (mode === 'recorded' && audioElRef.current) {
      audioElRef.current.playbackRate = parsed;
      return;
    }
    if (mode === 'speech' && status === 'playing') {
      speakFromSegment(activeIndexRef.current, parsed);
    }
  };

  const handleVoiceChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const nextUri = event.target.value;
    setSelectedVoiceUri(nextUri);
    voiceUriRef.current = nextUri || null;
    saveAudioVoice(nextUri || null);

    if (mode === 'speech' && status === 'playing') {
      speakFromSegment(activeIndexRef.current, undefined, nextUri || null);
    }
  };

  const handleSwitchMode = (nextMode: PlayerMode) => {
    if (nextMode === mode) return;
    stopSpeech(false);
    audioElRef.current?.pause();
    setMode(nextMode);
  };

  const handleClose = () => {
    stopSpeech(false);
    audioElRef.current?.pause();
    setOpen(false);
    const headerBtn = document.querySelector<HTMLButtonElement>(
      'button[data-action="toggle-audio-player"]',
    );
    headerBtn?.focus();
  };

  if (!open) return null;

  const progressPct =
    totalSegments > 0 ? Math.round(((currentIndex + (status === 'idle' ? 0 : 1)) / totalSegments) * 100) : 0;

  return (
    <section
      id="audio-reader-panel"
      aria-label={`Player de narração: ${title}`}
      data-testid="audio-reader-panel"
      data-pagefind-ignore="all"
      className="no-print mt-3 rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg-elevated)] p-3.5 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[color:var(--color-border)] pb-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold tracking-[0.08em] uppercase text-[var(--color-ink)]">
            {mode === 'recorded' ? (
              <Headphones className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            ) : (
              <Volume2 className="h-3.5 w-3.5 text-[var(--color-accent)]" aria-hidden="true" />
            )}
            <span>{mode === 'recorded' ? 'Áudio gravado' : 'Leitura em voz alta'}</span>
          </span>

          <span className="font-mono text-[10px] tracking-[0.06em] uppercase text-[var(--color-ink-muted)]">
            · {mode === 'recorded' ? (audioDuration ?? 'Narração integral') : '100% local · PT-BR'}
          </span>

          {audioUrl && (
            <div
              role="group"
              aria-label="Modo de áudio"
              className="inline-flex rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] p-0.5"
            >
              <button
                type="button"
                aria-pressed={mode === 'recorded'}
                data-testid="audio-mode-recorded"
                onClick={() => handleSwitchMode('recorded')}
                className={`min-h-7 cursor-pointer rounded-sm px-2 font-mono text-[11px] transition-colors ${
                  mode === 'recorded'
                    ? 'bg-[color:var(--color-accent)] font-semibold text-[var(--color-accent-ink)]'
                    : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                }`}
              >
                Áudio gravado
              </button>
              <button
                type="button"
                aria-pressed={mode === 'speech'}
                data-testid="audio-mode-speech"
                onClick={() => handleSwitchMode('speech')}
                className={`min-h-7 cursor-pointer rounded-sm px-2 font-mono text-[11px] transition-colors ${
                  mode === 'speech'
                    ? 'bg-[color:var(--color-accent)] font-semibold text-[var(--color-accent-ink)]'
                    : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
                }`}
              >
                Voz do navegador
              </button>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Fechar player de áudio"
          data-testid="audio-close-btn"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm text-[var(--color-ink-muted)] transition-colors hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {mode === 'recorded' && audioUrl ? (
        <div className="mt-3 space-y-2.5" data-testid="audio-recorded-box">
          {audioNarrator && (
            <p className="font-serif text-xs text-[var(--color-ink-secondary)]">
              Narração: <strong className="font-semibold text-[var(--color-ink)]">{audioNarrator}</strong>
              {audioDuration ? ` · ${audioDuration}` : ''}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <audio
              ref={audioElRef}
              controls
              preload="metadata"
              src={audioUrl}
              aria-label={`Áudio gravado de ${title}`}
              onError={() => setRecordedError(true)}
              onLoadedData={() => setRecordedError(false)}
              {...({ loading: 'lazy' } as Record<string, string>)}
              className="h-10 min-w-0 flex-1"
            >
              <track kind="captions" label="Texto integral disponível na página" />
            </audio>

            <label
              htmlFor={speedSelectId}
              className="inline-flex items-center gap-1.5 font-mono text-xs text-[var(--color-ink-secondary)]"
            >
              <span>Velocidade</span>
              <select
                id={speedSelectId}
                value={rate}
                onChange={handleSpeedChange}
                data-testid="audio-speed-select"
                className="min-h-9 cursor-pointer rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-2 font-mono text-xs font-medium text-[var(--color-ink)]"
              >
                {AUDIO_SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </label>
          </div>

          {recordedError && (
            <p
              role="status"
              data-testid="audio-recorded-error"
              className="rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-bg-subtle)] px-3 py-2 font-serif text-xs leading-relaxed text-[var(--color-ink-secondary)]"
            >
              A narração gravada não pôde ser carregada (arquivo ausente ou sem conexão). Você pode
              alternar para <strong className="font-semibold">Voz do navegador</strong> e seguir
              ouvindo o texto normalmente.
            </p>
          )}
        </div>
      ) : speechSupported ? (
        <div className="mt-3 space-y-3" data-testid="audio-speech-controls">
          {/* Linha principal: transporte à esquerda + velocidade alinhada à direita */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => handleStep(-1)}
                disabled={currentIndex <= 0}
                aria-label="Parágrafo anterior"
                data-testid="audio-prev-btn"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SkipBack className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={handlePlayPause}
                data-testid="audio-play-pause-btn"
                className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-[color:var(--color-accent)] px-3 font-mono text-xs font-semibold text-[var(--color-accent-ink)] transition-colors hover:bg-[var(--color-accent-hover)] sm:px-3.5"
              >
                {status === 'playing' ? (
                  <>
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Pausar</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{status === 'paused' ? 'Retomar' : 'Ouvir texto'}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => stopSpeech(true)}
                disabled={status === 'idle' && currentIndex === 0}
                aria-label="Parar narração"
                data-testid="audio-stop-btn"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => handleStep(1)}
                disabled={totalSegments === 0 || currentIndex >= totalSegments - 1}
                aria-label="Próximo parágrafo"
                data-testid="audio-next-btn"
                className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] text-[var(--color-ink)] transition-colors hover:border-[var(--color-accent)] hover:text-[var(--color-accent)] disabled:cursor-not-allowed disabled:opacity-40"
              >
                <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            <label
              htmlFor={speedSelectId}
              className="inline-flex shrink-0 items-center gap-1.5 font-mono text-xs text-[var(--color-ink-secondary)]"
            >
              <span className="sr-only sm:not-sr-only">Velocidade</span>
              <select
                id={speedSelectId}
                value={rate}
                onChange={handleSpeedChange}
                data-testid="audio-speed-select"
                className="min-h-9 cursor-pointer rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-2 font-mono text-xs font-medium text-[var(--color-ink)]"
              >
                {AUDIO_SPEEDS.map((s) => (
                  <option key={s} value={s}>
                    {s}x
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Linha secundária alinhada de ponta a ponta para escolha da voz sem cortes */}
          {voices.length > 0 && (
            <label
              htmlFor={voiceSelectId}
              className="flex w-full min-w-0 items-center gap-2 font-mono text-xs text-[var(--color-ink-secondary)]"
            >
              <span className="shrink-0">Voz</span>
              <select
                id={voiceSelectId}
                value={selectedVoiceUri}
                onChange={handleVoiceChange}
                data-testid="audio-voice-select"
                className="min-h-9 min-w-0 flex-1 cursor-pointer truncate rounded-sm border border-[color:var(--color-border-strong)] bg-[color:var(--color-bg)] px-2.5 font-mono text-xs font-medium text-[var(--color-ink)]"
              >
                <option value="">Automática (PT-BR)</option>
                {voices.map((v) => {
                  const val = v.voiceURI || v.name;
                  return (
                    <option key={val} value={val}>
                      {v.name} ({v.lang})
                    </option>
                  );
                })}
              </select>
            </label>
          )}

          {totalSegments > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--color-ink-muted)]">
                <span data-testid="audio-segment-counter">
                  Trecho {Math.min(currentIndex + 1, totalSegments)} de {totalSegments}
                </span>
                <span className="truncate text-right font-serif italic text-[var(--color-ink-secondary)]">
                  {currentExcerpt ? `“${currentExcerpt.slice(0, 80)}${currentExcerpt.length > 80 ? '…' : ''}”` : ''}
                </span>
              </div>
              <div
                role="progressbar"
                aria-label="Progresso da narração"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progressPct}
                className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-bg-subtle)]"
              >
                <div
                  className="h-full rounded-full bg-[color:var(--color-accent)] transition-[width] duration-[var(--duration-ui)]"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </div>
      ) : (
        <p
          role="status"
          data-testid="audio-speech-fallback"
          className="mt-3 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-bg-subtle)] px-3 py-2.5 font-serif text-sm leading-relaxed text-[var(--color-ink-secondary)]"
        >
          Seu navegador não oferece leitura em voz alta (Web Speech API) neste dispositivo. Você
          pode seguir com a leitura normalmente, imprimir a apostila ou ouvir obras que possuem
          narração gravada.
        </p>
      )}

      <span role="status" aria-live="polite" className="sr-only">
        {announcement}
      </span>
    </section>
  );
}
