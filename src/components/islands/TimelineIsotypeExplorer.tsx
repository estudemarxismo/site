import { useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import type {
  CategoryToken,
  IsotypeIconKind,
  TimelineIsotypeConfig,
} from '../../lib/content-schemas';

function handleSvgKeyDown(event: KeyboardEvent<SVGGElement>, action: () => void) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    action();
  }
}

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

function ExplanationCallout({
  eyebrow,
  title,
  body,
  accentColor,
}: {
  eyebrow: string;
  title: string;
  body: string;
  accentColor: string;
}) {
  return (
    <div
      aria-live="polite"
      data-testid="visual-synthesis-callout"
      style={{ borderLeftColor: accentColor }}
      className="rounded-sm border border-[var(--color-border)] border-l-4 bg-[var(--color-bg-subtle)]/75 px-3.5 py-2.5 transition-colors duration-[var(--duration-micro)]"
    >
      <p
        className="font-mono text-[10px] font-semibold tracking-[0.12em] uppercase"
        style={{ color: accentColor }}
      >
        {eyebrow}
      </p>
      <p className="mt-0.5 font-sans text-xs font-semibold text-[var(--color-ink)]">{title}</p>
      <p className="mt-1 font-sans text-xs leading-relaxed text-[var(--color-ink-secondary)]">
        {body}
      </p>
    </div>
  );
}

function WorkdayDiagram({
  config,
  reduced,
}: {
  config: Extract<TimelineIsotypeConfig, { variant: 'workday' }>;
  reduced: boolean;
}) {
  const [focus, setFocus] = useState<'all' | 'necessary' | 'surplus'>('all');
  const [hovered, setHovered] = useState<'necessary' | 'surplus' | null>(null);
  const transition = { duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] as const };

  const total = config.total_horas;
  const necessary = config.horas_necessarias;
  const surplus = total - necessary;

  const startX = 24;
  const gap = 4;
  const centerGap = 18;
  const totalWidth = 572;
  const cellWidth = (totalWidth - gap * (total - 2) - centerGap) / total;
  const leftEndX = startX + necessary * cellWidth + (necessary - 1) * gap;
  const dividerX = leftEndX + centerGap / 2;
  const rightStartX = leftEndX + centerGap;
  const rightEndX = startX + totalWidth;

  const leftBoxX = startX - 8;
  const leftBoxWidth = leftEndX + 6 - leftBoxX;
  const rightBoxX = rightStartX - 6;
  const rightBoxWidth = rightEndX + 8 - rightBoxX;

  const necessaryOpacity = focus === 'surplus' ? 0.24 : 1;
  const surplusOpacity = focus === 'necessary' ? 0.24 : 1;

  const callout =
    focus === 'necessary'
      ? {
          eyebrow: `Parte 1 · 1h a ${necessary}h (${config.legenda_pago})`,
          title: config.rotulo_necessario,
          body: `Durante as primeiras ${necessary} horas, o trabalhador cria o valor equivalente ao seu salário — o necessário para custear sua subsistência e reproduzir a própria força de trabalho.`,
          color: 'var(--cat-economia-text)',
        }
      : focus === 'surplus'
        ? {
            eyebrow: `Parte 2 · ${necessary + 1}h a ${total}h (${config.legenda_nao_pago})`,
            title: config.rotulo_excedente,
            body: `Nas ${surplus} horas seguintes, o trabalho segue gerando valor novo sem receber equivalente em salário. Esse tempo excedente não pago é apropriado pelo capital como mais-valia.`,
            color: 'var(--cat-materialismo-text)',
          }
        : {
            eyebrow: `Visão completa · Jornada de ${total} horas`,
            title: 'Como a jornada produz mais-valia',
            body: `O trabalhador vende sua força de trabalho por ${total}h, mas reproduz o valor do próprio salário em ${necessary}h. Clique em qualquer metade do esquema para isolar cada etapa (clique novamente para voltar à visão completa).`,
            color: 'var(--color-ink)',
          };

  const toggleNecessary = () => setFocus((prev) => (prev === 'necessary' ? 'all' : 'necessary'));
  const toggleSurplus = () => setFocus((prev) => (prev === 'surplus' ? 'all' : 'surplus'));

  return (
    <div data-testid="isotype-explorer-workday" className="space-y-3">
      <div className="rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
        <p className="mb-2 font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--color-ink-muted)]">
          Clique nas metades do esquema para inspecionar cada parte
        </p>
        <svg
          viewBox="0 0 620 228"
          className="h-auto w-full select-none"
          role="group"
          aria-label={`Síntese visual: ${config.titulo_explorador}. ${config.legenda_pago} e ${config.legenda_nao_pago}.`}
        >
          <title>{config.titulo_explorador}</title>

          {/* Subtle Swiss grid behind hours */}
          {Array.from({ length: necessary + 1 }).map((_, idx) => {
            const gx = startX + idx * (cellWidth + gap) - gap / 2;
            return (
              <line
                key={`grid-left-${idx}`}
                x1={gx}
                y1="56"
                x2={gx}
                y2="196"
                stroke="var(--color-border)"
                strokeWidth="0.75"
                strokeDasharray="2 3"
              />
            );
          })}
          {Array.from({ length: surplus + 1 }).map((_, idx) => {
            const gx = rightStartX + idx * (cellWidth + gap) - gap / 2;
            return (
              <line
                key={`grid-right-${idx}`}
                x1={gx}
                y1="56"
                x2={gx}
                y2="196"
                stroke="var(--color-border)"
                strokeWidth="0.75"
                strokeDasharray="2 3"
              />
            );
          })}

          {/* Zona interativa esquerda: Trabalho Necessário */}
          <motion.g
            data-testid="workday-zone-necessary"
            role="button"
            tabIndex={0}
            aria-pressed={focus === 'necessary'}
            animate={{ opacity: necessaryOpacity }}
            transition={transition}
            className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            onMouseEnter={() => setHovered('necessary')}
            onMouseLeave={() => setHovered((prev) => (prev === 'necessary' ? null : prev))}
            onClick={toggleNecessary}
            onKeyDown={(e) => handleSvgKeyDown(e, toggleNecessary)}
          >
            <rect
              x={leftBoxX}
              y="6"
              width={leftBoxWidth}
              height="214"
              rx="4"
              fill={
                focus === 'necessary'
                  ? 'color-mix(in srgb, var(--cat-economia-bg) 9%, transparent)'
                  : hovered === 'necessary'
                    ? 'color-mix(in srgb, var(--cat-economia-bg) 5%, transparent)'
                    : 'transparent'
              }
              stroke={
                focus === 'necessary'
                  ? 'var(--cat-economia-text)'
                  : hovered === 'necessary'
                    ? 'color-mix(in srgb, var(--cat-economia-text) 55%, transparent)'
                    : 'transparent'
              }
              strokeWidth={focus === 'necessary' ? '1.75' : '1'}
              strokeDasharray={focus === 'necessary' ? undefined : '4 3'}
            />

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

            {Array.from({ length: necessary }).map((_, idx) => {
              const bx = startX + idx * (cellWidth + gap);
              return (
                <g key={`hour-nec-${idx}`}>
                  <text
                    x={bx + cellWidth / 2}
                    y="70"
                    textAnchor="middle"
                    fill="var(--color-ink-secondary)"
                    fontSize="11.5"
                    fontWeight="500"
                    fontFamily="IBM Plex Mono, monospace"
                    aria-hidden="true"
                  >
                    {idx + 1}h
                  </text>
                  <rect
                    x={bx}
                    y="80"
                    width={cellWidth}
                    height="48"
                    rx="1.5"
                    fill="var(--cat-economia-text)"
                  />
                  <IsotypeGlyph
                    kind="worker"
                    x={bx + cellWidth / 2 - 11}
                    y={152}
                    fill="var(--cat-economia-text)"
                  />
                </g>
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

          {/* Zona interativa direita: Trabalho Excedente / Mais-Valia */}
          <motion.g
            data-testid="workday-zone-surplus"
            role="button"
            tabIndex={0}
            aria-pressed={focus === 'surplus'}
            animate={{ opacity: surplusOpacity }}
            transition={transition}
            className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            onMouseEnter={() => setHovered('surplus')}
            onMouseLeave={() => setHovered((prev) => (prev === 'surplus' ? null : prev))}
            onClick={toggleSurplus}
            onKeyDown={(e) => handleSvgKeyDown(e, toggleSurplus)}
          >
            <rect
              x={rightBoxX}
              y="6"
              width={rightBoxWidth}
              height="214"
              rx="4"
              fill={
                focus === 'surplus'
                  ? 'color-mix(in srgb, var(--cat-materialismo-bg) 9%, transparent)'
                  : hovered === 'surplus'
                    ? 'color-mix(in srgb, var(--cat-materialismo-bg) 5%, transparent)'
                    : 'transparent'
              }
              stroke={
                focus === 'surplus'
                  ? 'var(--cat-materialismo-text)'
                  : hovered === 'surplus'
                    ? 'color-mix(in srgb, var(--cat-materialismo-text) 55%, transparent)'
                    : 'transparent'
              }
              strokeWidth={focus === 'surplus' ? '1.75' : '1'}
              strokeDasharray={focus === 'surplus' ? undefined : '4 3'}
            />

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

            {Array.from({ length: surplus }).map((_, idx) => {
              const bx = rightStartX + idx * (cellWidth + gap);
              return (
                <g key={`hour-sur-${idx}`}>
                  <text
                    x={bx + cellWidth / 2}
                    y="70"
                    textAnchor="middle"
                    fill="var(--color-ink-secondary)"
                    fontSize="11.5"
                    fontWeight="500"
                    fontFamily="IBM Plex Mono, monospace"
                    aria-hidden="true"
                  >
                    {necessary + idx + 1}h
                  </text>
                  <rect
                    x={bx}
                    y="80"
                    width={cellWidth}
                    height="48"
                    rx="1.5"
                    fill="var(--cat-materialismo-text)"
                  />
                  <IsotypeGlyph
                    kind="factory"
                    x={bx + cellWidth / 2 - 13}
                    y={152}
                    fill="var(--cat-materialismo-text)"
                  />
                </g>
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

          {/* Central division hairline */}
          <line
            x1={dividerX}
            y1="56"
            x2={dividerX}
            y2="140"
            stroke="var(--color-ink)"
            strokeWidth="1.5"
            pointerEvents="none"
          />
        </svg>
      </div>

      <ExplanationCallout
        eyebrow={callout.eyebrow}
        title={callout.title}
        body={callout.body}
        accentColor={callout.color}
      />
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
  const [hovered, setHovered] = useState<'a' | 'b' | null>(null);
  const transition = { duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] as const };

  const poleAColor = 'var(--cat-economia-text)';
  const poleBColor = `var(--cat-${token}-text)`;
  const aOpacity = focus === 'b' ? 0.26 : 1;
  const bOpacity = focus === 'a' ? 0.26 : 1;

  const callout =
    focus === 'a'
      ? {
          eyebrow: 'Polo 1 em destaque',
          title: `${config.polo_a.rotulo} — ${config.polo_a.subrotulo}`,
          body: config.polo_a.nota,
          color: poleAColor,
        }
      : focus === 'b'
        ? {
            eyebrow: 'Polo 2 em destaque',
            title: `${config.polo_b.rotulo} — ${config.polo_b.subrotulo}`,
            body: config.polo_b.nota,
            color: poleBColor,
          }
        : {
            eyebrow: 'Síntese da contradição',
            title: `${config.polo_a.rotulo} × ${config.polo_b.rotulo}`,
            body: config.sintese,
            color: 'var(--color-ink)',
          };

  const togglePoleA = () => setFocus((prev) => (prev === 'a' ? 'both' : 'a'));
  const togglePoleB = () => setFocus((prev) => (prev === 'b' ? 'both' : 'b'));

  return (
    <div data-testid="isotype-explorer-polarity" className="space-y-3">
      <div className="rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
        <p className="mb-2 font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--color-ink-muted)]">
          Clique em um dos blocos para detalhar cada polo
        </p>
        <svg
          viewBox="0 0 620 218"
          className="h-auto w-full select-none"
          role="group"
          aria-label={`Síntese visual comparativa: ${config.polo_a.rotulo} versus ${config.polo_b.rotulo}. ${config.relacao}.`}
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
            data-testid="polarity-pole-a"
            role="button"
            tabIndex={0}
            aria-pressed={focus === 'a'}
            animate={{ opacity: aOpacity }}
            transition={transition}
            className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            onMouseEnter={() => setHovered('a')}
            onMouseLeave={() => setHovered((prev) => (prev === 'a' ? null : prev))}
            onClick={togglePoleA}
            onKeyDown={(e) => handleSvgKeyDown(e, togglePoleA)}
          >
            <rect
              x="20"
              y="38"
              width="258"
              height="156"
              rx="3"
              fill={
                focus === 'a'
                  ? 'color-mix(in srgb, var(--cat-economia-bg) 10%, var(--color-bg-elevated))'
                  : hovered === 'a'
                    ? 'color-mix(in srgb, var(--cat-economia-bg) 5%, var(--color-bg-elevated))'
                    : 'var(--color-bg-elevated)'
              }
              stroke={
                focus === 'a' || hovered === 'a' ? poleAColor : 'var(--color-border-strong)'
              }
              strokeWidth={focus === 'a' ? '2.4' : hovered === 'a' ? '1.6' : '1'}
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
            data-testid="polarity-pole-b"
            role="button"
            tabIndex={0}
            aria-pressed={focus === 'b'}
            animate={{ opacity: bOpacity }}
            transition={transition}
            className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
            onMouseEnter={() => setHovered('b')}
            onMouseLeave={() => setHovered((prev) => (prev === 'b' ? null : prev))}
            onClick={togglePoleB}
            onKeyDown={(e) => handleSvgKeyDown(e, togglePoleB)}
          >
            <rect
              x="342"
              y="38"
              width="258"
              height="156"
              rx="3"
              fill={
                focus === 'b'
                  ? `color-mix(in srgb, var(--cat-${token}-bg) 10%, var(--color-bg-elevated))`
                  : hovered === 'b'
                    ? `color-mix(in srgb, var(--cat-${token}-bg) 5%, var(--color-bg-elevated))`
                    : 'var(--color-bg-elevated)'
              }
              stroke={
                focus === 'b' || hovered === 'b' ? poleBColor : 'var(--color-border-strong)'
              }
              strokeWidth={focus === 'b' ? '2.4' : hovered === 'b' ? '1.6' : '1'}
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

      <ExplanationCallout
        eyebrow={callout.eyebrow}
        title={callout.title}
        body={callout.body}
        accentColor={callout.color}
      />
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
  const [activeIndex, setActiveIndex] = useState(0);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const transition = { duration: reduced ? 0 : 0.24, ease: [0.22, 1, 0.36, 1] as const };
  const accentColor = `var(--cat-${token}-text)`;

  const count = config.etapas.length;
  const startX = 20;
  const gap = 36;
  const cardWidth = (580 - gap * (count - 1)) / count;
  const currentStep = config.etapas[activeIndex] ?? config.etapas[0];

  return (
    <div data-testid="isotype-explorer-sequence" className="space-y-3">
      <div className="rounded-sm border border-[var(--color-border)] bg-[var(--color-bg)] p-3 sm:p-4">
        <p className="mb-2 font-mono text-[10px] tracking-[0.08em] uppercase text-[var(--color-ink-muted)]">
          Clique nas etapas abaixo para acompanhar o movimento passo a passo
        </p>
        <svg
          viewBox="0 0 620 202"
          className="h-auto w-full select-none"
          role="group"
          aria-label={`Síntese visual sequencial: ${config.titulo_explorador}. Etapa destacada: ${currentStep.rotulo}.`}
        >
          <title>{config.titulo_explorador}</title>

          {config.etapas.map((etapa, idx) => {
            const cx = startX + idx * (cardWidth + gap);
            const isHighlighted = idx <= activeIndex;
            const isCurrent = idx === activeIndex;
            const isHovered = idx === hoveredIndex;
            const strokeColor =
              isCurrent || isHovered ? accentColor : 'var(--color-border-strong)';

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
                  data-testid={`sequence-step-${idx}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isCurrent}
                  animate={{ opacity: isHighlighted || isHovered ? 1 : 0.55 }}
                  transition={transition}
                  className="cursor-pointer outline-none focus-visible:outline-2 focus-visible:outline-[var(--color-focus)]"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex((prev) => (prev === idx ? null : prev))}
                  onClick={() => setActiveIndex(idx)}
                  onKeyDown={(e) => handleSvgKeyDown(e, () => setActiveIndex(idx))}
                >
                  <rect
                    x={cx}
                    y="28"
                    width={cardWidth}
                    height="146"
                    rx="3"
                    fill={
                      isCurrent
                        ? `color-mix(in srgb, var(--cat-${token}-bg) 10%, var(--color-bg-elevated))`
                        : isHovered
                          ? `color-mix(in srgb, var(--cat-${token}-bg) 5%, var(--color-bg-elevated))`
                          : 'var(--color-bg-elevated)'
                    }
                    stroke={strokeColor}
                    strokeWidth={isCurrent ? '2.4' : isHovered ? '1.6' : '1.2'}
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

      <ExplanationCallout
        eyebrow={`Etapa 0${activeIndex + 1} de 0${count} · ${currentStep.subrotulo}`}
        title={currentStep.rotulo}
        body={currentStep.nota}
        accentColor={accentColor}
      />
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
