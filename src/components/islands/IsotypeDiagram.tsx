import { useEffect, useState, type MouseEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { ChevronLeft, ChevronRight, Maximize2, Pause, Play, X } from 'lucide-react';

export type DiagramKind = 'dmd' | 'jornada';

interface StepInfo {
  title: string;
  caption: string;
}

const DMD_STEPS: readonly StepInfo[] = [
  {
    title: '1. Adiantamento de Dinheiro (D)',
    caption:
      'O capitalista entra na circulação adiantando uma soma inicial de dinheiro (D) com o objetivo não de consumir, mas de valorizar esse capital.',
  },
  {
    title: '2. Compra de Mercadorias (M = MP + FT)',
    caption:
      'O dinheiro compra Meios de Produção (MP: máquinas, matérias-primas) e Força de Trabalho (FT) — a única mercadoria capaz de gerar valor novo.',
  },
  {
    title: '3. Produção de Valor Novo (P → M’)',
    caption:
      'No processo produtivo, o trabalho transfere o valor dos meios de produção e acrescenta um valor novo superior ao custo da força de trabalho.',
  },
  {
    title: '4. Realização de Dinheiro Acrescido (D’ = D + ΔD)',
    caption:
      'Ao vender a nova mercadoria (M’), o capital retorna como D’ = D + ΔD. O excedente ΔD é a mais-valia apropriada pelo capital.',
  },
];

const JORNADA_STEPS: readonly StepInfo[] = [
  {
    title: '1. A Jornada de Trabalho (8 horas)',
    caption:
      'Cada bloco ISOTYPE representa 1 hora de trabalho social. O trabalhador vende sua força de trabalho por um dia inteiro de jornada.',
  },
  {
    title: '2. Trabalho Necessário (4 horas)',
    caption:
      'Nas primeiras 4 horas, o trabalhador cria exatamente o valor equivalente ao seu salário — o necessário para reproduzir sua própria vida.',
  },
  {
    title: '3. Trabalho Excedente / Mais-Valia (4 horas)',
    caption:
      'Nas 4 horas seguintes, continua produzindo valor sem remuneração correspondente. Esse trabalho não pago forma a mais-valia (taxa de 100%).',
  },
];

interface Props {
  diagram: DiagramKind;
  id?: string;
}

function DiagramSvg({
  diagram,
  activeStep,
  ariaDesc,
  reduced,
  onSelectStep,
  onCanvasClick,
}: {
  diagram: DiagramKind;
  activeStep: number;
  ariaDesc: string;
  reduced: boolean;
  onSelectStep?: (index: number) => void;
  onCanvasClick?: (direction: -1 | 1) => void;
}) {
  const transition = { duration: reduced ? 0 : 0.35, ease: [0.22, 1, 0.36, 1] as const };
  const interactive = Boolean(onCanvasClick);

  const handleSvgClick = (e: MouseEvent<SVGSVGElement>) => {
    if (!onCanvasClick) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    onCanvasClick(relX < 0.35 ? -1 : 1);
  };

  if (diagram === 'dmd') {
    return (
      <svg
        viewBox="0 0 640 200"
        className={`h-auto w-full ${interactive ? 'cursor-pointer select-none' : ''}`}
        role="img"
        aria-label={ariaDesc}
        onClick={handleSvgClick}
      >
        <title>{ariaDesc}</title>

        <motion.line
          x1="138"
          y1="95"
          x2="210"
          y2="95"
          stroke="var(--color-border-strong)"
          strokeWidth="2"
          strokeDasharray="4 4"
          animate={{ opacity: activeStep >= 1 ? 1 : 0.25 }}
          transition={transition}
        />
        <motion.line
          x1="316"
          y1="95"
          x2="378"
          y2="95"
          stroke="var(--color-border-strong)"
          strokeWidth="2"
          strokeDasharray="4 4"
          animate={{ opacity: activeStep >= 2 ? 1 : 0.25 }}
          transition={transition}
        />
        <motion.line
          x1="468"
          y1="95"
          x2="516"
          y2="95"
          stroke="var(--color-accent)"
          strokeWidth="2.5"
          animate={{ opacity: activeStep >= 3 ? 1 : 0.2 }}
          transition={transition}
        />

        {/* Nó 1: D */}
        <motion.g
          animate={{ opacity: activeStep >= 0 ? 1 : 0.3, scale: activeStep === 0 ? 1.04 : 1 }}
          transition={transition}
          style={{ transformOrigin: '80px 95px' }}
          onClick={(e) => {
            if (!onSelectStep) return;
            e.stopPropagation();
            onSelectStep(0);
          }}
        >
          <rect
            x="30"
            y="48"
            width="104"
            height="94"
            rx="4"
            fill="var(--color-bg-elevated)"
            stroke={activeStep === 0 ? 'var(--cat-economia-bg)' : 'var(--color-border-strong)'}
            strokeWidth={activeStep === 0 ? '2.5' : '1.5'}
          />
          <circle cx="82" cy="82" r="16" fill="var(--cat-economia-bg)" />
          <text
            x="82"
            y="88"
            textAnchor="middle"
            fill="var(--cat-economia-ink)"
            fontSize="16"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
          >
            D
          </text>
          <text
            x="82"
            y="124"
            textAnchor="middle"
            fill="var(--color-ink-secondary)"
            fontSize="11"
            fontFamily="IBM Plex Mono, monospace"
          >
            DINHEIRO
          </text>
        </motion.g>

        {/* Nó 2: M (MP + FT) */}
        <motion.g
          animate={{ opacity: activeStep >= 1 ? 1 : 0.28, scale: activeStep === 1 ? 1.04 : 1 }}
          transition={transition}
          style={{ transformOrigin: '264px 95px' }}
          onClick={(e) => {
            if (!onSelectStep) return;
            e.stopPropagation();
            onSelectStep(1);
          }}
        >
          <rect
            x="212"
            y="48"
            width="104"
            height="94"
            rx="4"
            fill="var(--color-bg-elevated)"
            stroke={activeStep === 1 ? 'var(--cat-economia-bg)' : 'var(--color-border-strong)'}
            strokeWidth={activeStep === 1 ? '2.5' : '1.5'}
          />
          <rect x="234" y="68" width="22" height="22" fill="var(--color-ink-secondary)" />
          <circle cx="284" cy="72" r="6" fill="var(--cat-economia-bg)" />
          <path d="M274 92 L284 80 L294 92 Z" fill="var(--cat-economia-bg)" />
          <text
            x="264"
            y="112"
            textAnchor="middle"
            fill="var(--color-ink)"
            fontSize="12"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
          >
            M (MP + FT)
          </text>
          <text
            x="264"
            y="128"
            textAnchor="middle"
            fill="var(--color-ink-muted)"
            fontSize="10"
            fontFamily="IBM Plex Mono, monospace"
          >
            MERCADORIA
          </text>
        </motion.g>

        {/* Nó 3: P (Produção) */}
        <motion.g
          animate={{ opacity: activeStep >= 2 ? 1 : 0.28, scale: activeStep === 2 ? 1.04 : 1 }}
          transition={transition}
          style={{ transformOrigin: '422px 95px' }}
          onClick={(e) => {
            if (!onSelectStep) return;
            e.stopPropagation();
            onSelectStep(2);
          }}
        >
          <rect
            x="380"
            y="56"
            width="86"
            height="78"
            rx="4"
            fill="var(--color-bg-subtle)"
            stroke={activeStep === 2 ? 'var(--color-accent)' : 'var(--color-border-strong)'}
            strokeWidth={activeStep === 2 ? '2.5' : '1.5'}
          />
          <polygon points="423,72 440,102 406,102" fill="var(--color-accent)" />
          <text
            x="423"
            y="122"
            textAnchor="middle"
            fill="var(--color-ink)"
            fontSize="11"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
          >
            PRODUÇÃO
          </text>
        </motion.g>

        {/* Nó 4: D' = D + ΔD */}
        <motion.g
          animate={{ opacity: activeStep >= 3 ? 1 : 0.25, scale: activeStep === 3 ? 1.05 : 1 }}
          transition={transition}
          style={{ transformOrigin: '568px 95px' }}
          onClick={(e) => {
            if (!onSelectStep) return;
            e.stopPropagation();
            onSelectStep(3);
          }}
        >
          <rect
            x="518"
            y="36"
            width="102"
            height="118"
            rx="4"
            fill="var(--color-bg-elevated)"
            stroke={activeStep === 3 ? 'var(--color-accent)' : 'var(--color-border-strong)'}
            strokeWidth={activeStep === 3 ? '2.5' : '1.5'}
          />
          <circle cx="554" cy="78" r="14" fill="var(--cat-economia-bg)" />
          <circle cx="586" cy="78" r="14" fill="var(--color-accent)" />
          <text
            x="569"
            y="114"
            textAnchor="middle"
            fill="var(--color-ink)"
            fontSize="14"
            fontWeight="700"
            fontFamily="IBM Plex Mono, monospace"
          >
            D’ = D + ΔD
          </text>
          <text
            x="569"
            y="134"
            textAnchor="middle"
            fill="var(--color-accent)"
            fontSize="10"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            MAIS-VALIA (ΔD)
          </text>
        </motion.g>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 640 190"
      className={`h-auto w-full ${interactive ? 'cursor-pointer select-none' : ''}`}
      role="img"
      aria-label={ariaDesc}
      onClick={handleSvgClick}
    >
      <title>{ariaDesc}</title>

      {Array.from({ length: 8 }).map((_, idx) => {
        const x = 32 + idx * 72;
        const isNecessary = idx < 4;
        const fill =
          activeStep === 0
            ? 'var(--color-ink-secondary)'
            : isNecessary
              ? 'var(--cat-economia-bg)'
              : activeStep >= 2
                ? 'var(--color-accent)'
                : 'var(--color-border-strong)';
        const ink =
          activeStep === 0
            ? 'var(--color-bg)'
            : isNecessary
              ? 'var(--cat-economia-ink)'
              : activeStep >= 2
                ? 'var(--color-accent-ink)'
                : 'var(--color-ink-muted)';
        const opacity = activeStep === 0 ? 1 : isNecessary ? 1 : activeStep >= 2 ? 1 : 0.45;

        return (
          <motion.g
            key={idx}
            animate={{ opacity }}
            transition={transition}
            onClick={(e) => {
              if (!onSelectStep) return;
              e.stopPropagation();
              if (isNecessary) {
                onSelectStep(activeStep === 1 ? 0 : 1);
              } else {
                onSelectStep(2);
              }
            }}
          >
            <rect x={x} y="36" width="60" height="72" rx="3" fill={fill} />
            <circle cx={x + 30} cy="56" r="6" fill={ink} />
            <rect x={x + 22} y="66" width="16" height="16" rx="2" fill={ink} />
            <text
              x={x + 30}
              y="98"
              textAnchor="middle"
              fill={ink}
              fontSize="11"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              {idx + 1}h
            </text>
          </motion.g>
        );
      })}

      <motion.g
        animate={{ opacity: activeStep >= 1 ? 1 : 0.25 }}
        transition={transition}
        onClick={(e) => {
          if (!onSelectStep) return;
          e.stopPropagation();
          onSelectStep(1);
        }}
      >
        <path
          d="M32 122 L32 132 L308 132 L308 122"
          fill="none"
          stroke="var(--cat-economia-bg)"
          strokeWidth="2"
        />
        <text
          x="170"
          y="154"
          textAnchor="middle"
          fill="var(--cat-economia-text)"
          fontSize="12"
          fontWeight="700"
          fontFamily="IBM Plex Mono, monospace"
        >
          TRABALHO NECESSÁRIO (4h · SALÁRIO)
        </text>
      </motion.g>

      <motion.g
        animate={{ opacity: activeStep >= 2 ? 1 : 0.2 }}
        transition={transition}
        onClick={(e) => {
          if (!onSelectStep) return;
          e.stopPropagation();
          onSelectStep(2);
        }}
      >
        <path
          d="M320 122 L320 132 L596 132 L596 122"
          fill="none"
          stroke="var(--color-accent)"
          strokeWidth="2"
        />
        <text
          x="458"
          y="154"
          textAnchor="middle"
          fill="var(--color-accent)"
          fontSize="12"
          fontWeight="700"
          fontFamily="IBM Plex Mono, monospace"
        >
          TRABALHO EXCEDENTE (4h · MAIS-VALIA)
        </text>
      </motion.g>
    </svg>
  );
}

export function IsotypeDiagram({ diagram, id }: Props) {
  const steps = diagram === 'dmd' ? DMD_STEPS : JORNADA_STEPS;
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const reduced = Boolean(useReducedMotion());

  useEffect(() => {
    if (!auto) return;
    const timer = window.setInterval(() => {
      setStep((prev) => (prev + 1) % steps.length);
    }, 3200);
    return () => window.clearInterval(timer);
  }, [auto, steps.length]);

  useEffect(() => {
    if (!fullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setFullscreen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [fullscreen]);

  const current = steps[step];
  const heading =
    diagram === 'dmd'
      ? "Fórmula Geral do Capital (D — M — D')"
      : 'Jornada de Trabalho & Mais-Valia (8h)';
  const ariaDesc =
    diagram === 'dmd'
      ? `Diagrama ISOTYPE da Fórmula Geral do Capital D — M — D', passo ${step + 1} de ${steps.length}: ${current.title}`
      : `Diagrama ISOTYPE da Jornada de Trabalho de 8 horas dividida em Trabalho Necessário e Trabalho Excedente, passo ${step + 1} de ${steps.length}: ${current.title}`;

  const controls = (isModal: boolean) => (
    <div className="no-print flex flex-wrap items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setAuto(false);
            setStep((prev) => Math.max(0, prev - 1));
          }}
          disabled={step === 0}
          aria-label="Passo anterior do diagrama"
          data-tooltip="Passo anterior"
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm border border-[var(--color-border-strong)] px-2.5 font-mono text-xs text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Anterior</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setAuto(false);
            setStep((prev) => Math.min(steps.length - 1, prev + 1));
          }}
          disabled={step === steps.length - 1}
          aria-label="Próximo passo do diagrama"
          data-tooltip="Próximo passo"
          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm border border-[var(--color-border-strong)] px-2.5 font-mono text-xs text-[var(--color-ink-secondary)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span>Próximo</span>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>

        <button
          type="button"
          aria-pressed={auto}
          onClick={() => setAuto((prev) => !prev)}
          data-tooltip={auto ? 'Pausar avanço automático' : 'Avançar passos automaticamente'}
          className={`inline-flex h-8 cursor-pointer items-center gap-1 rounded-sm border px-2.5 font-mono text-xs transition-colors duration-[var(--duration-micro)] ${
            auto
              ? 'border-[var(--color-accent)] bg-[var(--color-accent)] text-[var(--color-accent-ink)]'
              : 'border-[var(--color-border-strong)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]'
          }`}
        >
          {auto ? (
            <Pause className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Play className="h-3 w-3" aria-hidden="true" />
          )}
          <span>Auto</span>
        </button>
      </div>

      {isModal ? (
        <button
          type="button"
          onClick={() => setFullscreen(false)}
          aria-label="Fechar tela cheia do diagrama"
          data-tooltip="Fechar tela cheia (Esc)"
          data-tooltip-pos="left"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setFullscreen(true)}
          aria-label={`Expandir diagrama ${heading} em tela cheia`}
          data-tooltip="Expandir em tela cheia"
          data-tooltip-pos="left"
          className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-[var(--color-border-strong)] text-[var(--color-ink-secondary)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-ink)]"
        >
          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const handleSelectStep = (idx: number) => {
    setAuto(false);
    setStep(idx);
  };

  const handleCanvasClick = (direction: -1 | 1) => {
    setAuto(false);
    setStep((prev) => Math.min(steps.length - 1, Math.max(0, prev + direction)));
  };

  return (
    <>
      <figure
        id={id}
        data-testid={`isotype-${diagram}`}
        className="my-8 scroll-mt-32 break-inside-avoid rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4 sm:p-6"
      >
        <div className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-3">
          <div>
            <p className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]">
              <span className="print:hidden">
                Diagrama ISOTYPE · Passo {step + 1} de {steps.length}
              </span>
              <span className="hidden print:inline">Diagrama ISOTYPE · Síntese completa</span>
            </p>
            <h3 className="mt-0.5 font-display text-lg font-semibold text-[var(--color-ink)]">
              {heading}
            </h3>
          </div>

          {controls(false)}
        </div>

        {/* Visualização interativa em tela (oculta na impressão) */}
        <div className="print:hidden">
          <div className="mt-4 w-full overflow-hidden rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
            <DiagramSvg
              diagram={diagram}
              activeStep={step}
              ariaDesc={ariaDesc}
              reduced={reduced}
              onSelectStep={handleSelectStep}
              onCanvasClick={handleCanvasClick}
            />
          </div>

          <figcaption aria-live="polite" className="mt-3">
            <p className="font-mono text-xs font-semibold text-[var(--color-ink)]">
              {current.title}
            </p>
            <p className="mt-1 font-sans text-sm leading-relaxed text-[var(--color-ink-secondary)]">
              {current.caption}
            </p>
          </figcaption>
        </div>

        {/* Visualização completa para impressão em apostila (diagrama final + todos os passos) */}
        <div className="hidden print:block" data-testid={`isotype-${diagram}-print`}>
          <div className="mt-4 w-full rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3">
            <DiagramSvg
              diagram={diagram}
              activeStep={steps.length - 1}
              ariaDesc={`${heading} — esquema completo`}
              reduced={true}
            />
          </div>
          <ol className="mt-4 space-y-2 text-sm text-[var(--color-ink)]">
            {steps.map((s) => (
              <li key={s.title}>
                <strong className="font-mono text-xs">{s.title}:</strong> {s.caption}
              </li>
            ))}
          </ol>
        </div>
      </figure>

      {/* Modal em tela cheia do diagrama */}
      {fullscreen && (
        <div
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[var(--color-desk-bg)]/85 p-3 backdrop-blur-xs sm:p-6"
          role="presentation"
          onClick={(e) => {
            if (e.target === e.currentTarget) setFullscreen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Diagrama em tela cheia: ${heading}`}
            data-testid={`isotype-${diagram}-fullscreen`}
            className="flex max-h-[94dvh] w-full max-w-6xl flex-col overflow-y-auto rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] p-4 shadow-[var(--shadow-modal)] sm:p-8"
          >
            <div className="flex flex-col gap-3 border-b border-[var(--color-border)] pb-4">
              <div>
                <p className="font-mono text-[11px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]">
                  Diagrama ISOTYPE · Passo {step + 1} de {steps.length}
                </p>
                <h3 className="mt-0.5 font-display text-xl font-semibold text-[var(--color-ink)] sm:text-2xl">
                  {heading}
                </h3>
              </div>
              {controls(true)}
            </div>

            <div className="mt-6 w-full rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-4 sm:p-8">
              <DiagramSvg
                diagram={diagram}
                activeStep={step}
                ariaDesc={ariaDesc}
                reduced={reduced}
                onSelectStep={handleSelectStep}
                onCanvasClick={handleCanvasClick}
              />
            </div>

            <div className="mt-5">
              <p className="font-mono text-sm font-semibold text-[var(--color-ink)]">
                {current.title}
              </p>
              <p className="mt-1 max-w-3xl font-sans text-base leading-relaxed text-[var(--color-ink-secondary)]">
                {current.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
