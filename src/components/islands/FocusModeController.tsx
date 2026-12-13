import { useEffect, useRef, useState } from 'react';
import {
  AlignJustify,
  BookOpen,
  ChevronsDown,
  Eye,
  LampDesk,
  List,
  PanelBottomClose,
  SlidersHorizontal,
} from 'lucide-react';
import { TOGGLE_TOC_EVENT } from './ReadingActions';
import { OPEN_GLOSSARY_SHEET_EVENT } from './ReadingPopovers';
import {
  THEME_CHANGED_EVENT,
  applyThemeToDocument,
  readThemePreference,
  resolveInitialTheme,
  saveThemePreference,
  type ThemeMode,
} from '../../lib/theme';
import {
  DEFAULT_READING_PREFS,
  READING_FONT_SIZES,
  applyReadingPrefsToDocument,
  readReadingPrefs,
  saveReadingPrefs,
  stepFontSize,
  toggleLineHeight,
  type ReadingPrefs,
} from '../../lib/reading-prefs';

const THEME_OPTIONS: ReadonlyArray<{ value: ThemeMode; label: string; swatch: string }> = [
  { value: 'papel', label: 'Papel', swatch: '#faf6ef' },
  { value: 'dark', label: 'Arquivo', swatch: '#100f0a' },
  { value: 'sepia', label: 'Sépia', swatch: '#f4ebd6' },
];

interface Props {
  articleId?: string;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

function resolveCurrentTheme(): ThemeMode {
  const prefersDark =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return resolveInitialTheme(readThemePreference(), prefersDark);
}

export function FocusModeController({ articleId = 'texto-estudo' }: Props) {
  const [theme, setTheme] = useState<ThemeMode>('papel');
  const [prefs, setPrefs] = useState<ReadingPrefs>(DEFAULT_READING_PREFS);
  const [focusMode, setFocusMode] = useState(false);
  const [lantern, setLantern] = useState(false);
  const [scrollHidden, setScrollHidden] = useState(false);
  const lastScrollY = useRef(0);

  // Hidratação segura de tema e preferências tipográficas/barra salvas no localStorage
  useEffect(() => {
    setTheme(resolveCurrentTheme());
    const savedPrefs = readReadingPrefs();
    setPrefs(savedPrefs);
    applyReadingPrefsToDocument(savedPrefs);

    const onThemeChanged = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next) setTheme(next);
    };
    window.addEventListener(THEME_CHANGED_EVENT, onThemeChanged);
    return () => window.removeEventListener(THEME_CHANGED_EVENT, onThemeChanged);
  }, []);

  // Ocultar automaticamente durante rolagem para baixo quando toolbarMode === 'auto-hide'
  useEffect(() => {
    if (prefs.toolbarMode !== 'auto-hide') {
      setScrollHidden(false);
      return;
    }
    lastScrollY.current = window.scrollY;
    const onScroll = () => {
      const currentY = window.scrollY;
      const delta = currentY - lastScrollY.current;
      if (currentY <= 40) {
        setScrollHidden(false);
      } else if (delta > 14) {
        setScrollHidden(true);
      } else if (delta < -10) {
        setScrollHidden(false);
      }
      lastScrollY.current = currentY;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [prefs.toolbarMode]);

  // Aplica/remove classe html.focus-mode (recolhimento suave do chrome)
  useEffect(() => {
    document.documentElement.classList.toggle('focus-mode', focusMode);
    return () => {
      document.documentElement.classList.remove('focus-mode');
    };
  }, [focusMode]);

  // Lanterna de Leitura: destaca o parágrafo/citação ativo e suaviza vizinhos (0.45)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('focus-lantern-active', lantern);

    const article = document.getElementById(articleId);
    const blocks = article
      ? Array.from(
          article.querySelectorAll<HTMLElement>('.reading-prose > p, .reading-prose > blockquote'),
        )
      : [];

    const clearFocus = () => {
      blocks.forEach((b) => b.classList.remove('is-focused-block'));
    };

    if (!lantern || blocks.length === 0) {
      clearFocus();
      return () => {
        root.classList.remove('focus-lantern-active');
        clearFocus();
      };
    }

    const markFocused = (target: HTMLElement) => {
      blocks.forEach((b) => b.classList.toggle('is-focused-block', b === target));
    };

    const updateByScroll = () => {
      const focusLine = window.innerHeight * 0.38;
      let best = blocks[0];
      let bestDist = Number.POSITIVE_INFINITY;
      for (const block of blocks) {
        const rect = block.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(center - focusLine);
        if (dist < bestDist) {
          bestDist = dist;
          best = block;
        }
      }
      if (best) markFocused(best);
    };

    const onBlockInteract = (e: Event) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        '.reading-prose > p, .reading-prose > blockquote',
      );
      if (el && blocks.includes(el)) {
        markFocused(el);
      }
    };

    updateByScroll();
    window.addEventListener('scroll', updateByScroll, { passive: true });
    article?.addEventListener('click', onBlockInteract);

    return () => {
      window.removeEventListener('scroll', updateByScroll);
      article?.removeEventListener('click', onBlockInteract);
      root.classList.remove('focus-lantern-active');
      clearFocus();
    };
  }, [lantern, articleId]);

  // Atalhos de teclado: F (Modo Foco), L (Lanterna de Leitura), Escape (sai do Modo Foco)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && focusMode && !document.getElementById('sumario-leitura')) {
        setFocusMode(false);
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) {
        return;
      }
      const key = e.key.toLowerCase();
      if (key === 'f') {
        e.preventDefault();
        setFocusMode((prev) => !prev);
      } else if (key === 'l') {
        e.preventDefault();
        setLantern((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [focusMode]);

  const chooseTheme = (next: ThemeMode) => {
    setTheme(next);
    applyThemeToDocument(next);
    saveThemePreference(next);
  };

  const updatePrefs = (next: ReadingPrefs) => {
    setPrefs(next);
    applyReadingPrefsToDocument(next);
    saveReadingPrefs(next);
  };

  const minFont = READING_FONT_SIZES[0];
  const maxFont = READING_FONT_SIZES[READING_FONT_SIZES.length - 1];
  const isAlwaysHidden = prefs.toolbarMode === 'hidden';
  const isBarHidden = isAlwaysHidden || scrollHidden;

  const cycleTheme = () => {
    const order: readonly ThemeMode[] = ['papel', 'dark', 'sepia'];
    const idx = order.indexOf(theme);
    chooseTheme(order[(idx + 1) % order.length]);
  };
  const currentThemeOpt = THEME_OPTIONS.find((o) => o.value === theme) ?? THEME_OPTIONS[0];

  return (
    <>
      {/* Barra inferior mobile discreta (< 768px): Sumário · Glossário · Tema · Foco */}
      <nav
        aria-label="Barra rápida de leitura mobile"
        aria-hidden={isBarHidden}
        inert={isBarHidden}
        data-testid="mobile-reading-bar"
        className={`no-print fixed right-3 bottom-3 left-3 z-40 flex items-center justify-around rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]/95 px-2 py-1.5 shadow-[var(--shadow-popover)] backdrop-blur-xs transition-[opacity,transform] duration-[var(--duration-ui)] ease-[var(--ease-swiss-out)] md:hidden ${
          isBarHidden ? 'pointer-events-none translate-y-24 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent(TOGGLE_TOC_EVENT))}
          className="flex min-h-10 cursor-pointer flex-col items-center justify-center gap-0.5 px-2 font-mono text-[10px] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]"
        >
          <List className="h-4 w-4" aria-hidden="true" />
          <span>Sumário</span>
        </button>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent(OPEN_GLOSSARY_SHEET_EVENT))}
          className="flex min-h-10 cursor-pointer flex-col items-center justify-center gap-0.5 px-2 font-mono text-[10px] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]"
        >
          <BookOpen className="h-4 w-4" aria-hidden="true" />
          <span>Glossário</span>
        </button>

        <button
          type="button"
          onClick={cycleTheme}
          className="flex min-h-10 cursor-pointer flex-col items-center justify-center gap-0.5 px-2 font-mono text-[10px] text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]"
        >
          <span
            aria-hidden="true"
            className="h-4 w-4 rounded-full border border-[var(--color-border-strong)]"
            style={{ backgroundColor: currentThemeOpt.swatch }}
          />
          <span>{currentThemeOpt.label}</span>
        </button>

        <button
          type="button"
          aria-pressed={focusMode}
          onClick={() => setFocusMode((prev) => !prev)}
          className={`flex min-h-10 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full px-2.5 font-mono text-[10px] transition-colors duration-[var(--duration-micro)] ${
            focusMode
              ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
              : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)]'
          }`}
        >
          <Eye className="h-4 w-4" aria-hidden="true" />
          <span>Foco</span>
        </button>

        <button
          type="button"
          aria-label="Ocultar barra mobile"
          onClick={() => updatePrefs({ ...prefs, toolbarMode: 'hidden' })}
          className="flex min-h-10 cursor-pointer flex-col items-center justify-center gap-0.5 px-1.5 font-mono text-[10px] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]"
        >
          <PanelBottomClose className="h-4 w-4" aria-hidden="true" />
          <span className="sr-only">Ocultar</span>
        </button>
      </nav>

      {/* Barra flutuante completa (>= 768px) */}
      <div
        role="toolbar"
        aria-label="Controles de leitura e foco"
        aria-hidden={isBarHidden}
        inert={isBarHidden}
        data-testid="focus-toolbar"
        data-toolbar-mode={prefs.toolbarMode}
        data-hidden={isBarHidden}
        className={`no-print fixed bottom-4 left-1/2 z-40 hidden max-w-[calc(100vw-0.75rem)] -translate-x-1/2 items-center gap-2 rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]/95 px-3.5 py-1.5 shadow-[var(--shadow-popover)] backdrop-blur-xs transition-[opacity,transform] duration-[var(--duration-ui)] ease-[var(--ease-swiss-out)] md:flex ${
          isBarHidden ? 'pointer-events-none translate-y-24 opacity-0' : 'translate-y-0 opacity-100'
        }`}
      >
        {/* Seletor compacto de 3 temas */}
        <div
          role="radiogroup"
          aria-label="Tema na barra de leitura"
          className="inline-flex items-center gap-0.5 sm:gap-1"
        >
          {THEME_OPTIONS.map((opt) => {
            const checked = theme === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                role="radio"
                aria-checked={checked}
                aria-label={`Tema ${opt.label}`}
                data-tooltip={`Tema ${opt.label}`}
                onClick={() => chooseTheme(opt.value)}
                className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-transform duration-[var(--duration-micro)] ${
                  checked
                    ? 'scale-105 border-[var(--color-accent)] ring-2 ring-[var(--color-accent)]/30'
                    : 'border-[var(--color-border-strong)] hover:scale-105'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-3.5 w-3.5 rounded-full border border-[var(--color-border-strong)] sm:h-4 sm:w-4"
                  style={{ backgroundColor: opt.swatch }}
                />
              </button>
            );
          })}
        </div>

        <span aria-hidden="true" className="h-4 w-px bg-[var(--color-border-strong)]" />

        {/* Controles tipográficos A- / A+ e espaçamento */}
        <div className="inline-flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            onClick={() => updatePrefs({ ...prefs, fontSize: stepFontSize(prefs.fontSize, -1) })}
            disabled={prefs.fontSize <= minFont}
            data-tooltip="Diminuir fonte (19 / 21 / 23px)"
            className="flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full px-1 font-mono text-xs font-semibold text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:min-w-8 sm:px-1.5"
          >
            A-<span className="sr-only"> Diminuir tamanho da fonte</span>
          </button>

          <span
            aria-label={`Tamanho da fonte: ${prefs.fontSize} pixels`}
            className="hidden min-w-9 text-center font-mono text-[11px] tabular-nums text-[var(--color-ink-muted)] sm:inline"
          >
            {prefs.fontSize}px
          </span>

          <button
            type="button"
            onClick={() => updatePrefs({ ...prefs, fontSize: stepFontSize(prefs.fontSize, 1) })}
            disabled={prefs.fontSize >= maxFont}
            data-tooltip="Aumentar fonte (19 / 21 / 23px)"
            className="flex h-7 min-w-7 cursor-pointer items-center justify-center rounded-full px-1 font-mono text-xs font-semibold text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:min-w-8 sm:px-1.5"
          >
            A+<span className="sr-only"> Aumentar tamanho da fonte</span>
          </button>

          <button
            type="button"
            aria-pressed={prefs.lineHeight === 'relaxed'}
            aria-label="Alternar espaçamento entre linhas"
            data-tooltip={
              prefs.lineHeight === 'relaxed'
                ? 'Espaçamento amplo (1,85) — clique para padrão'
                : 'Espaçamento padrão (1,65) — clique para ampliar'
            }
            onClick={() => updatePrefs({ ...prefs, lineHeight: toggleLineHeight(prefs.lineHeight) })}
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors duration-[var(--duration-micro)] sm:h-8 sm:w-8 ${
              prefs.lineHeight === 'relaxed'
                ? 'bg-[var(--color-ink)] text-[var(--color-bg)]'
                : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]'
            }`}
          >
            <AlignJustify className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <span aria-hidden="true" className="h-4 w-px bg-[var(--color-border-strong)]" />

        {/* Modo Foco [F] e Lanterna de Leitura [L] */}
        <div className="inline-flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            aria-pressed={focusMode}
            aria-keyshortcuts="F"
            data-tooltip={
              focusMode
                ? 'Sair do Modo Foco (tecla F ou Esc)'
                : 'Modo Foco: recolhe menus para leitura imersiva (tecla F)'
            }
            onClick={() => setFocusMode((prev) => !prev)}
            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2 font-mono text-xs font-medium transition-colors duration-[var(--duration-micro)] sm:h-8 sm:gap-1.5 sm:px-2.5 ${
              focusMode
                ? 'bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
                : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Foco</span>
            <span className="sr-only sm:hidden">Modo Foco</span>
            <kbd
              aria-hidden="true"
              className={`hidden rounded border px-1 text-[10px] sm:inline ${
                focusMode ? 'border-current/40' : 'border-[var(--color-border-strong)]'
              }`}
            >
              F
            </kbd>
          </button>

          <button
            type="button"
            aria-pressed={lantern}
            aria-keyshortcuts="L"
            data-tooltip={
              lantern
                ? 'Desativar Lanterna de Leitura (tecla L)'
                : 'Lanterna de Leitura: destaca o parágrafo ativo (tecla L)'
            }
            onClick={() => setLantern((prev) => !prev)}
            className={`inline-flex h-7 cursor-pointer items-center gap-1 rounded-full px-2 font-mono text-xs font-medium transition-colors duration-[var(--duration-micro)] sm:h-8 sm:gap-1.5 sm:px-2.5 ${
              lantern
                ? 'bg-[var(--color-ink)] text-[var(--color-bg)]'
                : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]'
            }`}
          >
            <LampDesk className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden md:inline">Lanterna</span>
            <span className="sr-only md:hidden">Lanterna de leitura</span>
            <kbd
              aria-hidden="true"
              className={`hidden rounded border px-1 text-[10px] md:inline ${
                lantern ? 'border-current/40' : 'border-[var(--color-border-strong)]'
              }`}
            >
              L
            </kbd>
          </button>
        </div>

        <span aria-hidden="true" className="h-4 w-px bg-[var(--color-border-strong)]" />

        {/* Visibilidade da barra: ocultar ao rolar / ocultar sempre */}
        <div className="inline-flex items-center gap-0.5 sm:gap-1">
          <button
            type="button"
            aria-pressed={prefs.toolbarMode === 'auto-hide'}
            aria-label="Ocultar barra durante a rolagem"
            data-tooltip={
              prefs.toolbarMode === 'auto-hide'
                ? 'Ocultando ao rolar — clique para manter fixa'
                : 'Ocultar barra automaticamente ao rolar'
            }
            onClick={() =>
              updatePrefs({
                ...prefs,
                toolbarMode: prefs.toolbarMode === 'auto-hide' ? 'visible' : 'auto-hide',
              })
            }
            className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full transition-colors duration-[var(--duration-micro)] sm:h-8 sm:w-8 ${
              prefs.toolbarMode === 'auto-hide'
                ? 'bg-[var(--color-ink)] text-[var(--color-bg)]'
                : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]'
            }`}
          >
            <ChevronsDown className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            aria-label="Ocultar barra sempre"
            data-tooltip="Ocultar barra sempre (reabra pelo ícone no canto inferior direito)"
            onClick={() => updatePrefs({ ...prefs, toolbarMode: 'hidden' })}
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)] sm:h-8 sm:w-8"
          >
            <PanelBottomClose className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Botão discreto para restaurar a barra quando oculta sempre */}
      {isAlwaysHidden && (
        <button
          type="button"
          onClick={() => updatePrefs({ ...prefs, toolbarMode: 'visible' })}
          aria-label="Mostrar barra de controles de leitura"
          data-tooltip="Mostrar barra de leitura"
          data-tooltip-pos="left"
          data-testid="restore-focus-toolbar"
          className="no-print fixed right-4 bottom-4 z-40 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]/90 text-[var(--color-ink-secondary)] opacity-70 shadow-[var(--shadow-card)] backdrop-blur-xs transition-[opacity,background-color,color] duration-[var(--duration-micro)] hover:bg-[var(--color-bg-elevated)] hover:text-[var(--color-ink)] hover:opacity-100 focus-visible:opacity-100"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </>
  );
}
