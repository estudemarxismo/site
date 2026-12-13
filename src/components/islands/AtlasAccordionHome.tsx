import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { SECTIONS, DEFAULT_SECTION_ID, type Section } from '../../data/sections';
import { ConceptGraph } from './ConceptGraph';

const EASE_SWISS_OUT = [0.22, 1, 0.36, 1] as const;
const DESKTOP_QUERY = '(min-width: 1024px)';

function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const mql = window.matchMedia(DESKTOP_QUERY);
    const update = () => setIsDesktop(mql.matches);
    update();
    mql.addEventListener('change', update);
    return () => mql.removeEventListener('change', update);
  }, []);
  return isDesktop;
}

interface Props {
  sections?: readonly Section[];
  defaultId?: string;
}

export function AtlasAccordionHome({ sections = SECTIONS, defaultId = DEFAULT_SECTION_ID }: Props) {
  const [activeId, setActiveId] = useState<string>(defaultId);
  const isDesktop = useIsDesktop();
  const reduced = useReducedMotion();
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);

  const duration = reduced ? 0 : 0.46;
  const transition = { duration, ease: EASE_SWISS_OUT };

  const focusAt = useCallback((index: number) => {
    buttons.current[index]?.focus();
  }, []);

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = sections.length - 1;
    let next: number | null = null;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = index === last ? 0 : index + 1;
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = index === 0 ? last : index - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next !== null) {
      e.preventDefault();
      focusAt(next);
    }
  };

  return (
    <div
      className="flex flex-col gap-px border border-[var(--color-border-strong)] bg-[var(--color-border-strong)] lg:h-[34rem] lg:flex-row"
      data-testid="atlas-accordion"
    >
      {sections.map((section, index) => {
        const active = section.id === activeId;
        const panelId = `panel-${section.id}`;
        const buttonId = `tab-${section.id}`;
        const bg = `var(--cat-${section.token}-bg)`;
        const ink = `var(--cat-${section.token}-ink)`;
        const textVar = `--cat-${section.token}-text`;

        return (
          <motion.section
            key={section.id}
            data-active={active}
            aria-label={`Seção ${section.number}: ${section.title}`}
            className="flex min-h-14 min-w-0 flex-col overflow-hidden bg-[var(--color-bg-elevated)] lg:flex-row"
            initial={false}
            animate={
              isDesktop
                ? { flexGrow: active ? 1 : 0, flexBasis: '4.5rem' }
                : { flexGrow: 0, flexBasis: 'auto' }
            }
            transition={transition}
          >
            <h2 className="m-0 flex lg:contents">
              <button
                ref={(el) => {
                  buttons.current[index] = el;
                }}
                id={buttonId}
                type="button"
                aria-expanded={active}
                aria-controls={panelId}
                onClick={() => setActiveId(section.id)}
                onKeyDown={(e) => onKeyDown(e, index)}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 text-left font-mono text-xs font-medium tracking-[0.14em] uppercase transition-[filter] duration-[var(--duration-micro)] hover:brightness-110 lg:h-full lg:w-[4.5rem] lg:shrink-0 lg:flex-col lg:justify-between lg:px-0 lg:py-5 lg:text-center"
                style={{ backgroundColor: bg, color: ink }}
              >
                <span className="text-base font-semibold">{section.number}</span>
                <span className="flex-1 lg:flex-none lg:[writing-mode:vertical-rl] lg:rotate-180">
                  <span aria-hidden="true">{section.shortTitle}</span>
                  <span className="sr-only">{section.title}</span>
                </span>
                <span aria-hidden="true" className="text-base lg:hidden">
                  {active ? '−' : '+'}
                </span>
              </button>
            </h2>

            <motion.div
              id={panelId}
              role="region"
              aria-labelledby={buttonId}
              inert={!active}
              initial={false}
              animate={
                isDesktop
                  ? { opacity: active ? 1 : 0, height: '100%' }
                  : { opacity: active ? 1 : 0, height: active ? 'auto' : 0 }
              }
              transition={transition}
              className="min-w-0 overflow-hidden lg:flex-1"
            >
              <div className="flex flex-col gap-6 p-5 sm:p-7 lg:min-w-[34rem] lg:p-8">
                <header>
                  <p
                    className="font-mono text-xs tracking-[0.14em] uppercase"
                    style={{ color: `var(${textVar})` }}
                  >
                    {section.number} // {section.title}
                  </p>
                  <p className="mt-2 max-w-xl font-serif text-lg leading-snug text-[var(--color-ink-secondary)]">
                    {section.summary}
                  </p>
                </header>

                <ConceptGraph concepts={section.concepts} accentVar={textVar} />

                <ul className="grid gap-3 sm:grid-cols-2">
                  {section.entries.map((entry) => (
                    <li key={entry.title}>
                      <a
                        href={entry.href}
                        className="block h-full rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg)] p-4 transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-bg-subtle)]"
                      >
                        <span className="block font-display text-lg leading-tight text-[var(--color-ink)]">
                          {entry.title}
                        </span>
                        <span className="mt-1 block font-mono text-xs text-[var(--color-ink-muted)]">
                          {entry.meta}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            </motion.div>
          </motion.section>
        );
      })}
    </div>
  );
}
