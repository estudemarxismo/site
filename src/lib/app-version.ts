/**
 * Versão em produção exibida no rodapé — **build-time**, sem JS em runtime.
 *
 * O site é estático: os três valores são injetados no build pelo workflow
 * `.github/workflows/deploy.yml` como variáveis **públicas** do Astro
 * (`import.meta.env`), portanto chegam pré-renderizados ao HTML final e **não
 * geram nenhuma requisição em runtime**:
 *
 *  - `PUBLIC_APP_VERSION` — versão de `package.json` (ex.: `0.1.0`).
 *  - `PUBLIC_COMMIT_SHA`  — SHA curto (7) do commit publicado.
 *  - `PUBLIC_BUILT_AT`    — timestamp ISO-8601 (UTC) do build.
 *
 * Em desenvolvimento local (ou quando alguma env não é definida) caímos em
 * fallbacks sensatos (`dev` / `local` / timestamp atual) sem quebrar os testes.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */

/**
 * Variáveis públicas do Astro lidas em build-time (`import.meta.env`) para
 * montar o rodapé; campos ausentes ou inválidos caem nos fallbacks de
 * `getAppVersion` (`dev` / `local` / instante atual).
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface AppVersionEnv {
  PUBLIC_APP_VERSION?: string;
  PUBLIC_COMMIT_SHA?: string;
  PUBLIC_BUILT_AT?: string;
}

/**
 * Metadados de versão do rodapé já normalizados: rótulo curto, título completo
 * e link para o commit publicado.
 *
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export interface AppVersionInfo {
  /** Versão crua (ex.: `0.1.0` ou o fallback `dev`). */
  version: string;
  /** SHA curto de 7 caracteres ou o fallback `local`. */
  sha: string;
  /** ISO-8601 UTC completo usado no atributo `title`. */
  builtAtIso: string;
  /** Rótulo curto do rodapé: `v0.1.0 · abc1234 · 16/12/2026 12:34`. */
  label: string;
  /** Texto do atributo `title` (metadados completos). */
  title: string;
  /** Link para o commit publicado, ou `null` quando não há commit real. */
  href: string | null;
}

const REPO_URL = 'https://github.com/estudemarxismo/site';
const FALLBACK_VERSION = 'dev';
const FALLBACK_SHA = 'local';
const SHA_RE = /^[0-9a-f]{7,40}$/i;

/** Extrai e normaliza um SHA curto (7). Retorna `''` se não for hexadecimal. */
function shortSha(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!SHA_RE.test(value)) return '';
  return value.slice(0, 7).toLowerCase();
}

/** Valida uma data ISO-8601; devolve a própria string ou `''`. */
function validIso(raw: string | undefined): string {
  const value = (raw ?? '').trim();
  if (!value) return '';
  return Number.isNaN(Date.parse(value)) ? '' : value;
}

/** Formata o ISO em `dd/mm/aaaa hh:mm` no fuso de Brasília (pt-BR). */
function formatBuiltAt(iso: string): string {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(new Date(iso));
  // O Intl insere uma vírgula entre data e hora ("16/12/2026, 15:00"); trocamos por espaço.
  return formatted.replace(',', '');
}

/** Prefixa `v` apenas quando a versão começa por dígito (semver). */
function displayVersion(version: string): string {
  return /^\d/.test(version) ? `v${version}` : version;
}

/**
 * Monta os metadados de versão exibidos no rodapé (`SiteFooter.astro`) a partir
 * das variáveis públicas de build. Valor inválido vira fallback em vez de
 * quebrar o build: versão `dev`, SHA `local` (sem link de commit) e o instante
 * atual em ISO-8601 UTC quando `PUBLIC_BUILT_AT` falta ou não faz parse.
 *
 * @param env variáveis públicas do Astro (`import.meta.env`); `{}` em testes.
 * @param now instante usado como fallback do timestamp (injetável nos testes).
 * @returns `version`/`sha` normalizados, `builtAtIso`, `label` (`v0.6.0 · abc1234 · 16/12/2026 15:34`), `title` e `href` (ou `null` sem commit real).
 * @example
 * const info = getAppVersion({ PUBLIC_APP_VERSION: '0.1.0', PUBLIC_COMMIT_SHA: '8c11ce3abcdef0123456789', PUBLIC_BUILT_AT: '2026-12-16T18:34:00Z' }, new Date('2026-12-16T18:00:00Z'));
 * info.label; // 'v0.1.0 · 8c11ce3 · 16/12/2026 15:34'
 * info.href;  // 'https://github.com/estudemarxismo/site/commit/8c11ce3'
 * @see docs/ARQUITETURA_CODIGO.md §3 — Módulos de `src/lib/`
 */
export function getAppVersion(env: AppVersionEnv = {}, now: Date = new Date()): AppVersionInfo {
  const version = (env.PUBLIC_APP_VERSION ?? '').trim() || FALLBACK_VERSION;
  const sha = shortSha(env.PUBLIC_COMMIT_SHA) || FALLBACK_SHA;
  const builtAtIso = validIso(env.PUBLIC_BUILT_AT) || now.toISOString();

  const label = [displayVersion(version), sha, formatBuiltAt(builtAtIso)].join(' · ');

  const title =
    `Estude Marxismo — versão ${displayVersion(version)} · commit ${sha} · build ${builtAtIso}`;

  const href = sha === FALLBACK_SHA ? null : `${REPO_URL}/commit/${sha}`;

  return { version, sha, builtAtIso, label, title, href };
}
