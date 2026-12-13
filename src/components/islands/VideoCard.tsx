import { useState } from 'react';
import { Play } from 'lucide-react';
import { MediaLightbox } from './MediaLightbox';

interface Props {
  id?: string;
  youtubeId: string;
  title: string;
  speaker: string;
  duration: string;
  summary: string;
  category?: string;
}

/**
 * Click-to-load VideoCard (LGPD/GDPR):
 * Renderiza thumbnail vetorial ISOTYPE local com ZERO <iframe>, scripts ou cookies
 * de terceiros até o clique explícito do leitor.
 */
export function VideoCard({
  id,
  youtubeId,
  title,
  speaker,
  duration,
  summary,
  category = 'Videoaula complementar',
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <article
        id={id}
        data-testid="video-card"
        className="no-print my-8 scroll-mt-32 overflow-hidden rounded-sm border border-[var(--color-border-strong)] bg-[var(--color-bg-elevated)]"
      >
        <div className="grid sm:grid-cols-[14rem_1fr]">
          {/* Thumbnail estática local ISOTYPE (zero requisição externa) */}
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="group relative flex min-h-40 cursor-pointer flex-col items-center justify-center bg-[var(--color-desk-bg)] p-6 text-center transition-colors duration-[var(--duration-ui)]"
          >
            <span className="sr-only">Assistir videoaula: {title}, duração </span>
            <svg
              viewBox="0 0 180 100"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
              aria-hidden="true"
            >
              <line x1="0" y1="50" x2="180" y2="50" stroke="#faf6ef" strokeWidth="1" />
              <line x1="90" y1="0" x2="90" y2="100" stroke="#faf6ef" strokeWidth="1" />
              <rect x="24" y="24" width="32" height="52" fill="#faf6ef" opacity="0.25" />
              <circle cx="136" cy="50" r="22" fill="#c41e3a" opacity="0.6" />
            </svg>

            <span className="relative flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-accent)] text-[var(--color-accent-ink)] shadow-[var(--shadow-card)] transition-transform duration-[var(--duration-ui)] ease-[var(--ease-swiss-out)] group-hover:scale-110">
              <Play className="ml-0.5 h-5 w-5" aria-hidden="true" />
            </span>
            <span className="relative mt-2.5 rounded-sm bg-[var(--color-desk-bg)]/80 px-2 py-0.5 font-mono text-[11px] text-[#faf6ef]">
              {duration}
            </span>
          </button>

          <div className="flex flex-col justify-between gap-3 p-5">
            <div>
              <p className="font-mono text-[10px] font-semibold tracking-[0.14em] uppercase text-[var(--color-accent)]">
                {category} · {speaker}
              </p>
              <h3 className="mt-1 font-display text-lg leading-snug font-semibold text-[var(--color-ink)]">
                {title}
              </h3>
              <p className="mt-1.5 font-sans text-sm leading-relaxed text-[var(--color-ink-secondary)]">
                {summary}
              </p>
            </div>

            <div className="flex items-center justify-end border-t border-[var(--color-border)] pt-3">
              <button
                type="button"
                onClick={() => setOpen(true)}
                className="no-print inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-sm bg-[var(--color-accent)] px-3.5 font-mono text-xs font-semibold text-[var(--color-accent-ink)] transition-colors duration-[var(--duration-micro)] hover:bg-[var(--color-accent-hover)]"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Carregar vídeo</span>
              </button>
            </div>
          </div>
        </div>
      </article>

      <MediaLightbox
        open={open}
        onClose={() => setOpen(false)}
        youtubeId={youtubeId}
        title={title}
        sourceLabel={`${speaker} · youtube-nocookie.com`}
      />
    </>
  );
}
