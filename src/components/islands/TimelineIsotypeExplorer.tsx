import { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type {
  CategoryToken,
  IsotypeIconKind,
  TimelineIsotypeConfig,
} from '../../lib/content-schemas';

interface Props {
  config: TimelineIsotypeConfig;
  token: CategoryToken;
  milestoneSlug: string;
}

function IsotypeGlyph({
  kind,
  x,
  y,
  fill,
}: {
  kind: IsotypeIconKind;
  x: number;
  y: number;
  fill: string;
}) {
  switch (kind) {
    case 'worker':
      return (
        <g transform={`translate(${x}, ${y})`} fill={fill}>
          <circle cx="11" cy="5.5" r="3.6" />
          <path d="M5.5 11.2 C5.5 9.8 6.8 9.2 11 9.2 C15.2 9.2 16.5 9.8 16.5 11.2 L16.5 19 L14 19 L14 27 L11.7 27 L11.7 20 L10.3 20 L10.3 27 L8 27 L8 19 L5.5 19 Z" />
        </g>
      );
    case 'factory':
      return (
        <g transform={`translate(${x}, ${y})`} fill={fill}>
          <rect x="2" y="13" width="22" height="14" rx="1" />
          <polygon points="2,13 9,7 9,13" />
          <polygon points="9,13 16,7 16,13" />
          <rect x="18" y="3" width="4.5" height="10" />
          <rect x="5" y="17" width="3.5" height="4" fill="var(--color-bg-elevated)" />
          <rect x="11" y="17" width="3.5" height="4" fill="var(--color-bg-elevated)" />
          <rect x="17" y="17" width="3.5" height="4" fill="var(--color-bg-elevated)" />
        </g>
      );
    case 'book':
      return (
        <g transform={`translate(${x}, ${y})`} fill={fill}>
          <rect x="3" y="4" width="16" height="21" rx="1.5" />
          <rect x="6" y="4" width="2" height="21" fill="var(--color-bg-elevated)" />
          <rect x="10" y="9" width="6.5" height="2" fill="var(--color-bg-elevated)" />
          <rect x="10" y="13" width="5" height="2" fill="var(--color-bg-elevated)" />
        </g>
      );
    case 'assembly':
      return (
        <g transform={`translate(${x}, ${y})`} fill={fill}>
          <circle cx="11" cy="6" r="3" />
          <circle cx="4.5" cy="9" r="2.4" />
          <circle cx="17.5" cy="9" r="2.4" />
          <path d="M7.5 11 h7 v14 h-7 z" />
          <path d="M1.5 13 h5 v12 h-5 z" />
          <path d="M15.5 13 h5 v12 h-5 z" />
        </g>
      );
    case 'scale':
      return (
        <g transform={`translate(${x}, ${y})`} fill={fill}>
          <rect x="10" y="4" width="2.4" height="20" />
          <rect x="3" y="7" width="16.4" height="2.2" />
          <polygon points="3,10 6.5,16 0,16" />
          <polygon points="19,10 22.5,16 15.5,16" />
          <rect x="5.5" y="23.5" width="11.4" height="2.5" />
        </g>
      );
    case 'globe':
      return (
        <g transform={`translate(${x}, ${y})`}>
          <circle cx="11" cy="14" r="9.5" fill="none" stroke={fill} strokeWidth="2.2" />
          <ellipse cx="11" cy="14" rx="4.6" ry="9.5" fill="none" stroke={fill} strokeWidth="1.6" />
          <line x1="1.8" y1="14" x2="20.2" y2="14" stroke={fill} strokeWidth="1.6" />
          <line x1="3.5" y1="9.5" x2="18.5" y2="9.5" stroke={fill} strokeWidth="1.2" />
          <line x1="3.5" y1="18.5" x2="18.5" y2="18.5" stroke={fill} strokeWidth="1.2" />
        </g>
      );
    case 'barricade':
      return (
        <g transform={`translate(${x}, ${y})`} fill={fill}>
          <rect x="1" y="18" width="20" height="7" rx="1" />
          <rect x="3" y="11" width="16" height="5.5" rx="1" />
          <rect x="6" y="5" width="10" height="4.5" rx="1" />
        </g>
      );
    case 'gear':
      return (
        <g transform={`translate(${x}, ${y})`} fill={fill}>
          <circle cx="11" cy="14" r="7.5" />
          <rect x="9.5" y="3" width="3" height="22" rx="1" />
          <rect x="0" y="12.5" width="22" height="3" rx="1" />
          <circle cx="11" cy="14" r="3.4" fill="var(--color-bg-elevated)" />
        </g>
      );
  }
}

function WorkdayDiagram({
  config,
  reduced,
}: {
  config: Extract<TimelineIsotypeConfig, { variant: 'workday' }>;
  reduced: boolean;
}) {
  const [focus, setFocus] = useState<'all' | 'necessary' | 'surplus'>('all');
  const transition = { duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] as const };

  const total = config.total_horas;
  const necessary = config.horas_necessarias;
  const surplus = total - necessary;

  const startX = 24;
  const gap = 4;
  const totalWidth = 572;
  const cellWidth = (totalWidth - gap * (total - 1)) / total;
  const dividerX = startX + necessary * (cellWidth + gap) - gap / 2;

  const leftCenterX = startX + (necessary * (cellWidth + gap) - gap) / 2;
  const rightStartX = startX + necessary * (cellWidth + gap);
  const rightCenterX = rightStartX + (surplus * (cellWidth + gap) - gap) / 2;

  const necessaryOpacity = focus === 'surplus' ? 0.28 : 1;
  const surplusOpacity = focus === 'necessary' ? 0.28 : 1;

  const activeCaption =
    focus === 'necessary'
      ? `${config.rotulo_necessario}: ${config.subrotulo_necessario} (${config.legenda_pago}).`
      : focus === 'surplus'
        ? `${config.rotulo_excedente}: ${config.subrotulo_excedente} (${config.legenda_nao_pago}).`
        : `Jornada dividida em ${necessary}h de trabalho pago e ${surplus}h de trabalho excedente apropriado como mais-valia.`;

  return (
    <div data-testid="isotype-explorer-workday">
      <div className="rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
        <svg
          viewBox="0 0 620 228"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Diagrama ISOTYPE: ${config.titulo_explorador}. ${config.legenda_pago} e ${config.legenda_nao_pago}.`}
        >
          <title>{config.titulo_explorador}</title>

          {/* Subtle Swiss grid behind hours */}
          {Array.from({ length: total + 1 }).map((_, idx) => {
            const gx = startX + idx * (cellWidth + gap) - gap / 2;
            return (
              <line
                key={`grid-${idx}`}
                x1={gx}
                y1="56"
                x2={gx}
                y2="196"
                stroke="var(--color-border)"
                strokeWidth={idx === necessary ? '1.5' : '0.75'}
                strokeDasharray={idx === necessary ? undefined : '2 3'}
              />
            );
          })}

          {/* Bracket Trabalho Necessário */}
          <motion.g
            animate={{ opacity: necessaryOpacity }}
            transition={transition}
            className="cursor-pointer"
            onClick={() => setFocus((prev) => (prev === 'necessary' ? 'all' : 'necessary'))}
          >
            <path
              d={`M ${startX + 16} 46 L ${startX + 16} 24 L ${startX + 34} 24`}
              fill="none"
              stroke="var(--cat-economia-text)"
              strokeWidth="1.5"
            />
            <text
              x={startX + 42}
              y="26"
              fill="var(--cat-economia-text)"
              fontSize="12.5"
              fontWeight="700"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.rotulo_necessario}
            </text>
            <text
              x={startX + 42}
              y="42"
              fill="var(--color-ink-muted)"
              fontSize="10.5"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.subrotulo_necessario}
            </text>
          </motion.g>

          {/* Bracket Trabalho Excedente / Mais-Valia */}
          <motion.g
            animate={{ opacity: surplusOpacity }}
            transition={transition}
            className="cursor-pointer"
            onClick={() => setFocus((prev) => (prev === 'surplus' ? 'all' : 'surplus'))}
          >
            <path
              d={`M ${rightStartX + 16} 46 L ${rightStartX + 16} 24 L ${rightStartX + 34} 24`}
              fill="none"
              stroke="var(--cat-materialismo-text)"
              strokeWidth="1.5"
            />
            <text
              x={rightStartX + 42}
              y="26"
              fill="var(--cat-materialismo-text)"
              fontSize="12.5"
              fontWeight="700"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.rotulo_excedente}
            </text>
            <text
              x={rightStartX + 42}
              y="42"
              fill="var(--color-ink-muted)"
              fontSize="10.5"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.subrotulo_excedente}
            </text>
          </motion.g>

          {/* Hour labels 1h..12h & ISOTYPE blocks */}
          {Array.from({ length: total }).map((_, idx) => {
            const isNecessary = idx < necessary;
            const bx = startX + idx * (cellWidth + gap);
            const blockOpacity = isNecessary ? necessaryOpacity : surplusOpacity;
            const fill = isNecessary ? 'var(--cat-economia-text)' : 'var(--cat-materialismo-text)';
            return (
              <motion.g
                key={`hour-${idx}`}
                animate={{ opacity: blockOpacity }}
                transition={transition}
                className="cursor-pointer"
                onClick={() =>
                  setFocus((prev) => {
                    const target = isNecessary ? 'necessary' : 'surplus';
                    return prev === target ? 'all' : target;
                  })
                }
              >
                <text
                  x={bx + cellWidth / 2}
                  y="70"
                  textAnchor="middle"
                  fill="var(--color-ink-secondary)"
                  fontSize="11.5"
                  fontWeight="500"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  {idx + 1}h
                </text>
                <rect x={bx} y="80" width={cellWidth} height="48" rx="1.5" fill={fill} />
              </motion.g>
            );
          })}

          {/* Central division hairline */}
          <line
            x1={dividerX}
            y1="56"
            x2={dividerX}
            y2="140"
            stroke="var(--color-ink)"
            strokeWidth="1.5"
          />

          {/* Pictograms row: workers aligned under 1h..6h, factories aligned under 7h..12h */}
          <motion.g
            animate={{ opacity: necessaryOpacity }}
            transition={transition}
            className="cursor-pointer"
            onClick={() => setFocus((prev) => (prev === 'necessary' ? 'all' : 'necessary'))}
          >
            {Array.from({ length: necessary }).map((_, idx) => {
              const bx = startX + idx * (cellWidth + gap);
              return (
                <IsotypeGlyph
                  key={`worker-${idx}`}
                  kind="worker"
                  x={bx + cellWidth / 2 - 11}
                  y={152}
                  fill="var(--cat-economia-text)"
                />
              );
            })}
            <text
              x={startX}
              y="206"
              fill="var(--color-ink-secondary)"
              fontSize="12"
              fontWeight="500"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.legenda_pago}
            </text>
          </motion.g>

          <motion.g
            animate={{ opacity: surplusOpacity }}
            transition={transition}
            className="cursor-pointer"
            onClick={() => setFocus((prev) => (prev === 'surplus' ? 'all' : 'surplus'))}
          >
            {Array.from({ length: surplus }).map((_, idx) => {
              const bx = startX + (necessary + idx) * (cellWidth + gap);
              return (
                <IsotypeGlyph
                  key={`factory-${idx}`}
                  kind="factory"
                  x={bx + cellWidth / 2 - 13}
                  y={152}
                  fill="var(--cat-materialismo-text)"
                />
              );
            })}
            <text
              x={rightStartX}
              y="206"
              fill="var(--color-ink-secondary)"
              fontSize="12"
              fontWeight="500"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.legenda_nao_pago}
            </text>
          </motion.g>

          {/* Subtle center dot indicators under bars when focused */}
          {focus !== 'all' && (
            <circle
              cx={focus === 'necessary' ? leftCenterX : rightCenterX}
              cy="137"
              r="3.5"
              fill={
                focus === 'necessary' ? 'var(--cat-economia-text)' : 'var(--cat-materialismo-text)'
              }
            />
          )}
        </svg>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Destacar segmentos da jornada"
        >
          {(
            [
              { id: 'all', label: `Jornada (${total}h)` },
              { id: 'necessary', label: `Necessário (${necessary}h)` },
              { id: 'surplus', label: `Mais-Valia (${surplus}h)` },
            ] as const
          ).map((btn) => {
            const active = focus === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFocus(btn.id)}
                className={`min-h-8 cursor-pointer rounded-sm border px-2.5 font-mono text-[11px] font-medium transition-colors duration-[var(--duration-micro)] ${
                  active
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-bg)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="font-sans text-xs text-[var(--color-ink-muted)]">
          {activeCaption}
        </p>
      </div>
    </div>
  );
}

function PolarityDiagram({
  config,
  token,
  reduced,
}: {
  config: Extract<TimelineIsotypeConfig, { variant: 'polarity' }>;
  token: CategoryToken;
  reduced: boolean;
}) {
  const [focus, setFocus] = useState<'both' | 'a' | 'b'>('both');
  const transition = { duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] as const };

  const poleAColor = 'var(--cat-economia-text)';
  const poleBColor = `var(--cat-${token}-text)`;
  const aOpacity = focus === 'b' ? 0.3 : 1;
  const bOpacity = focus === 'a' ? 0.3 : 1;

  const caption =
    focus === 'a'
      ? `${config.polo_a.rotulo}: ${config.polo_a.nota}`
      : focus === 'b'
        ? `${config.polo_b.rotulo}: ${config.polo_b.nota}`
        : config.sintese;

  return (
    <div data-testid="isotype-explorer-polarity">
      <div className="rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
        <svg
          viewBox="0 0 620 218"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Diagrama ISOTYPE comparativo: ${config.polo_a.rotulo} versus ${config.polo_b.rotulo}. ${config.relacao}.`}
        >
          <title>{config.titulo_explorador}</title>

          <text
            x="310"
            y="22"
            textAnchor="middle"
            fill="var(--color-ink-muted)"
            fontSize="10.5"
            fontWeight="600"
            fontFamily="IBM Plex Mono, monospace"
          >
            {config.relacao.toUpperCase()}
          </text>

          {/* Polo A */}
          <motion.g
            animate={{ opacity: aOpacity }}
            transition={transition}
            className="cursor-pointer"
            onClick={() => setFocus((prev) => (prev === 'a' ? 'both' : 'a'))}
          >
            <rect
              x="20"
              y="38"
              width="258"
              height="156"
              rx="3"
              fill="var(--color-bg-elevated)"
              stroke={focus === 'a' ? poleAColor : 'var(--color-border-strong)'}
              strokeWidth={focus === 'a' ? '2' : '1'}
            />
            <text
              x="36"
              y="62"
              fill={poleAColor}
              fontSize="13.5"
              fontWeight="700"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.polo_a.rotulo}
            </text>
            <text
              x="36"
              y="80"
              fill="var(--color-ink-muted)"
              fontSize="11"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.polo_a.subrotulo}
            </text>
            {Array.from({ length: config.polo_a.quantidade }).map((_, idx) => {
              const col = idx % 4;
              const row = Math.floor(idx / 4);
              return (
                <IsotypeGlyph
                  key={`pa-${idx}`}
                  kind={config.polo_a.icone}
                  x={36 + col * 52}
                  y={100 + row * 38}
                  fill={poleAColor}
                />
              );
            })}
          </motion.g>

          {/* Central dialectical tension vector */}
          <g aria-hidden="true">
            <line
              x1="286"
              y1="116"
              x2="334"
              y2="116"
              stroke="var(--color-border-strong)"
              strokeWidth="2"
              strokeDasharray="3 3"
            />
            <circle
              cx="310"
              cy="116"
              r="14"
              fill="var(--color-bg-subtle)"
              stroke="var(--color-border-strong)"
              strokeWidth="1.25"
            />
            <text
              x="310"
              y="121"
              textAnchor="middle"
              fill="var(--color-ink)"
              fontSize="13"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
            >
              ↔
            </text>
          </g>

          {/* Polo B */}
          <motion.g
            animate={{ opacity: bOpacity }}
            transition={transition}
            className="cursor-pointer"
            onClick={() => setFocus((prev) => (prev === 'b' ? 'both' : 'b'))}
          >
            <rect
              x="342"
              y="38"
              width="258"
              height="156"
              rx="3"
              fill="var(--color-bg-elevated)"
              stroke={focus === 'b' ? poleBColor : 'var(--color-border-strong)'}
              strokeWidth={focus === 'b' ? '2' : '1'}
            />
            <text
              x="358"
              y="62"
              fill={poleBColor}
              fontSize="13.5"
              fontWeight="700"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.polo_b.rotulo}
            </text>
            <text
              x="358"
              y="80"
              fill="var(--color-ink-muted)"
              fontSize="11"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {config.polo_b.subrotulo}
            </text>
            {Array.from({ length: config.polo_b.quantidade }).map((_, idx) => {
              const col = idx % 4;
              const row = Math.floor(idx / 4);
              return (
                <IsotypeGlyph
                  key={`pb-${idx}`}
                  kind={config.polo_b.icone}
                  x={358 + col * 52}
                  y={100 + row * 38}
                  fill={poleBColor}
                />
              );
            })}
          </motion.g>
        </svg>
      </div>

      <div className="mt-3 space-y-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Inspecionar polos do diagrama"
        >
          {(
            [
              { id: 'both', label: 'Síntese' },
              { id: 'a', label: config.polo_a.rotulo },
              { id: 'b', label: config.polo_b.rotulo },
            ] as const
          ).map((btn) => {
            const active = focus === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                aria-pressed={active}
                onClick={() => setFocus(btn.id)}
                className={`min-h-8 cursor-pointer rounded-sm border px-2.5 font-mono text-[11px] font-medium transition-colors duration-[var(--duration-micro)] ${
                  active
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-bg)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
                }`}
              >
                {btn.label}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="font-sans text-xs leading-relaxed text-[var(--color-ink-secondary)]">
          {caption}
        </p>
      </div>
    </div>
  );
}

function SequenceDiagram({
  config,
  token,
  reduced,
}: {
  config: Extract<TimelineIsotypeConfig, { variant: 'sequence' }>;
  token: CategoryToken;
  reduced: boolean;
}) {
  const [activeIndex, setActiveIndex] = useState(config.etapas.length - 1);
  const transition = { duration: reduced ? 0 : 0.28, ease: [0.22, 1, 0.36, 1] as const };
  const accentColor = `var(--cat-${token}-text)`;

  const count = config.etapas.length;
  const startX = 20;
  const gap = 36;
  const cardWidth = (580 - gap * (count - 1)) / count;
  const currentStep = config.etapas[activeIndex] ?? config.etapas[0];

  return (
    <div data-testid="isotype-explorer-sequence">
      <div className="rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
        <svg
          viewBox="0 0 620 202"
          className="h-auto w-full select-none"
          role="img"
          aria-label={`Diagrama ISOTYPE sequencial: ${config.titulo_explorador}. Etapa destacada: ${currentStep.rotulo}.`}
        >
          <title>{config.titulo_explorador}</title>

          {config.etapas.map((etapa, idx) => {
            const cx = startX + idx * (cardWidth + gap);
            const isHighlighted = idx <= activeIndex;
            const isCurrent = idx === activeIndex;
            const strokeColor = isCurrent ? accentColor : 'var(--color-border-strong)';

            return (
              <g key={etapa.rotulo}>
                {idx < count - 1 && (
                  <motion.g
                    animate={{ opacity: idx < activeIndex ? 1 : 0.35 }}
                    transition={transition}
                  >
                    <line
                      x1={cx + cardWidth + 4}
                      y1="100"
                      x2={cx + cardWidth + gap - 8}
                      y2="100"
                      stroke={idx < activeIndex ? accentColor : 'var(--color-border-strong)'}
                      strokeWidth="2"
                      strokeDasharray={idx < activeIndex ? undefined : '4 3'}
                    />
                    <polygon
                      points={`${cx + cardWidth + gap - 10},95 ${cx + cardWidth + gap - 2},100 ${cx + cardWidth + gap - 10},105`}
                      fill={idx < activeIndex ? accentColor : 'var(--color-border-strong)'}
                    />
                  </motion.g>
                )}

                <motion.g
                  animate={{ opacity: isHighlighted ? 1 : 0.42 }}
                  transition={transition}
                  className="cursor-pointer"
                  onClick={() => setActiveIndex(idx)}
                >
                  <rect
                    x={cx}
                    y="28"
                    width={cardWidth}
                    height="146"
                    rx="3"
                    fill="var(--color-bg-elevated)"
                    stroke={strokeColor}
                    strokeWidth={isCurrent ? '2.2' : '1.2'}
                  />
                  <text
                    x={cx + 14}
                    y="49"
                    fill={isCurrent ? accentColor : 'var(--color-ink-muted)'}
                    fontSize="11"
                    fontWeight="700"
                    fontFamily="IBM Plex Mono, monospace"
                  >
                    0{idx + 1}
                  </text>
                  <IsotypeGlyph
                    kind={etapa.icone}
                    x={cx + cardWidth / 2 - 11}
                    y={64}
                    fill={isCurrent ? accentColor : 'var(--color-ink-secondary)'}
                  />
                  <text
                    x={cx + cardWidth / 2}
                    y="128"
                    textAnchor="middle"
                    fill="var(--color-ink)"
                    fontSize="12.5"
                    fontWeight="700"
                    fontFamily="IBM Plex Sans, sans-serif"
                  >
                    {etapa.rotulo}
                  </text>
                  <text
                    x={cx + cardWidth / 2}
                    y="148"
                    textAnchor="middle"
                    fill="var(--color-ink-muted)"
                    fontSize="10.5"
                    fontFamily="IBM Plex Sans, sans-serif"
                  >
                    {etapa.subrotulo}
                  </text>
                </motion.g>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-3 space-y-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Selecionar etapa do movimento dialético"
        >
          {config.etapas.map((etapa, idx) => {
            const active = activeIndex === idx;
            return (
              <button
                key={etapa.rotulo}
                type="button"
                aria-pressed={active}
                onClick={() => setActiveIndex(idx)}
                className={`min-h-8 cursor-pointer rounded-sm border px-2.5 font-mono text-[11px] font-medium transition-colors duration-[var(--duration-micro)] ${
                  active
                    ? 'border-[var(--color-ink)] bg-[var(--color-ink)] text-[var(--color-bg)]'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)] text-[var(--color-ink-secondary)] hover:border-[var(--color-ink)] hover:text-[var(--color-ink)]'
                }`}
              >
                0{idx + 1} · {etapa.rotulo}
              </button>
            );
          })}
        </div>
        <p aria-live="polite" className="font-sans text-xs leading-relaxed text-[var(--color-ink-secondary)]">
          <strong className="font-mono text-[var(--color-ink)]">{currentStep.rotulo}:</strong>{' '}
          {currentStep.nota}
        </p>
      </div>
    </div>
  );
}

export function TimelineIsotypeExplorer({ config, token, milestoneSlug }: Props) {
  const reduced = Boolean(useReducedMotion());

  if (config.variant === 'workday') {
    return <WorkdayDiagram key={milestoneSlug} config={config} reduced={reduced} />;
  }
  if (config.variant === 'polarity') {
    return <PolarityDiagram key={milestoneSlug} config={config} token={token} reduced={reduced} />;
  }
  return <SequenceDiagram key={milestoneSlug} config={config} token={token} reduced={reduced} />;
}
