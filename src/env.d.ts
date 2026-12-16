/// <reference types="astro/client" />

interface ImportMetaEnv {
  /** Versão de `package.json`, injetada no build pelo `deploy.yml`. */
  readonly PUBLIC_APP_VERSION?: string;
  /** SHA curto (7) do commit publicado. */
  readonly PUBLIC_COMMIT_SHA?: string;
  /** Timestamp ISO-8601 (UTC) do build. */
  readonly PUBLIC_BUILT_AT?: string;
  /** Beacon Token do Cloudflare Web Analytics (opcional). */
  readonly PUBLIC_CF_WEB_ANALYTICS_TOKEN?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
