import { getViteConfig } from 'astro/config';
import type {} from 'vitest/config';

// `getViteConfig` injeta o plugin do Astro no Vite, o que permite testar
// componentes `.astro` (ex.: ContentImage) via Container API (`astro/container`)
// além das ilhas React já cobertas. Mantém jsdom + globals + setup atuais.
// O `import type {} from 'vitest/config'` traz a augmentation de `test` para o
// `UserConfig` do Vite (evita erro de tipo no `astro check`).
export default getViteConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    exclude: ['tests/e2e/**', 'node_modules/**', 'dist/**'],
  },
});
