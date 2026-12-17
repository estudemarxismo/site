#!/usr/bin/env node
/**
 * Poda os bundles de UI embutidos do Pagefind (`pagefind-component-ui.*`,
 * `pagefind-ui.*` e `pagefind-modular-ui.*`) que o CLI emite incondicionalmente
 * em `dist/pagefind/` a partir da v1.4 (não há flag para omiti-los).
 *
 * O site **não** os usa: a busca é 100% custom (`src/components/islands/SearchModal.tsx`
 * + `src/lib/search.ts`), que consome apenas `pagefind.js` (a API de baixo nível) e
 * implementa a própria UI e o próprio realce. Verificado: `pagefind.js` não referencia
 * nenhum destes arquivos, e nenhum HTML gerado faz `<link>`/`<script>` para eles.
 *
 * Seguro por construção: allowlist explícita (nunca toca `pagefind.js`, `pagefind-worker.js`,
 * `pagefind-highlight.js`, o índice ou o wasm) e tolerante a ausência (um Pagefind futuro
 * que deixe de emitir o bundle não quebra o build).
 */
import { existsSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';

const PAGE_FIND_DIR = join(process.cwd(), 'dist', 'pagefind');

const UNUSED_UI_BUNDLES = [
  'pagefind-component-ui.js',
  'pagefind-component-ui.css',
  'pagefind-ui.js',
  'pagefind-ui.css',
  'pagefind-modular-ui.js',
  'pagefind-modular-ui.css',
];

if (!existsSync(PAGE_FIND_DIR)) {
  console.warn(`[prune-pagefind-ui] ${PAGE_FIND_DIR} não existe — nada a podar.`);
  process.exit(0);
}

let removed = 0;
let freedBytes = 0;
for (const name of UNUSED_UI_BUNDLES) {
  const file = join(PAGE_FIND_DIR, name);
  if (existsSync(file)) {
    freedBytes += statSync(file).size;
    rmSync(file);
    removed += 1;
  }
}

console.log(
  `[prune-pagefind-ui] ${removed}/${UNUSED_UI_BUNDLES.length} bundle(s) de UI Pagefind não usados removidos (${(
    freedBytes / 1024
  ).toFixed(1)} KB) de dist/pagefind/.`,
);
