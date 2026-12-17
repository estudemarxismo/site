import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const DIST_DIR = path.resolve(process.cwd(), 'dist');
// Overlay apenas para testes: arquivos que não existem no build de produção
// (ex.: fixture de áudio para o teste offline do Service Worker).
const FIXTURES_DIR = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  'tests',
  'fixtures',
  'public',
);
const HOST = '127.0.0.1';
const PORT = Number(process.env.PORT || 4322);

// Paridade dev↔edge: o harness reproduz o `_headers` do Cloudflare (Workers Static
// Assets) para que os E2E/PWA/Lighthouse rodem sob a CSP e demais headers REAIS de
// produção — o `astro preview` NÃO aplica `_headers`, e essa lacuna deixou o bug P0
// da busca (WASM do Pagefind bloqueado por CSP) passar verde nos testes locais.
// Preferimos o artefato do build (`dist/_headers`, cópia de `public/_headers`); se
// ausente, lemos direto de `public/_headers`.
const HEADERS_FILE_CANDIDATES = [
  path.join(DIST_DIR, '_headers'),
  path.resolve(process.cwd(), 'public', '_headers'),
];

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.wasm': 'application/wasm',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.mp3': 'audio/mpeg',
  '.opus': 'audio/opus',
  '.m4a': 'audio/mp4',
  '.aac': 'audio/aac',
  '.wav': 'audio/wav',
};

const COMPRESSIBLE_EXTS = new Set([
  '.html',
  '.js',
  '.mjs',
  '.css',
  '.json',
  '.svg',
  '.xml',
  '.txt',
]);

/**
 * Parse do formato Cloudflare `_headers`: blocos começando por um padrão de caminho
 * (sem indentação, ex.: `/*`, `/_astro/*`, `/sw.js`) seguidos de linhas `Nome: valor`
 * indentadas. Linhas em branco e comentários (`#`) são ignorados.
 *
 * @returns {Array<{ pattern: string, headers: Record<string, string> }>}
 */
function parseHeadersFile(text) {
  const rules = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\s+$/, '');
    if (!line.trim()) continue;
    if (line.trimStart().startsWith('#')) continue;
    if (/^\s/.test(line)) {
      // Linha de header (indentada) do bloco corrente.
      if (!current) continue;
      const idx = line.indexOf(':');
      if (idx === -1) continue;
      const name = line.slice(0, idx).trim();
      const value = line.slice(idx + 1).trim();
      if (name) current.headers[name] = value;
      continue;
    }
    // Nova seção de caminho.
    current = { pattern: line.trim(), headers: {} };
    rules.push(current);
  }
  return rules;
}

function loadHeaderRules() {
  for (const candidate of HEADERS_FILE_CANDIDATES) {
    try {
      if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
        return parseHeadersFile(fs.readFileSync(candidate, 'utf-8'));
      }
    } catch (error) {
      console.warn(`Harness: falha ao ler ${candidate}: ${error.message}`);
    }
  }
  return [];
}

const HEADER_RULES = loadHeaderRules();

/**
 * Semântica de match do `_headers` (subconjunto suficiente): `/*` casa tudo; um
 * padrão com sufixo `/*` casa por prefixo; caso contrário, igualdade exata.
 */
function matchHeaderRule(pattern, pathname) {
  if (pattern === '/*' || pattern === '*') return true;
  if (pattern.endsWith('/*')) {
    const prefix = pattern.slice(0, -1); // mantém a barra final: '/_astro/'
    return pathname.startsWith(prefix);
  }
  return pathname === pattern;
}

/**
 * Aplica os headers do `_headers` sobre um conjunto base (additivo): regras são
 * avaliadas na ordem do arquivo e as seções mais específicas (e posteriores)
 * sobrescrevem as anteriores. O `base` (Content-Type, Range etc.) permanece para
 * chaves não declaradas no `_headers`.
 */
function applyHeaderRules(pathname, base) {
  const merged = { ...base };
  for (const rule of HEADER_RULES) {
    if (matchHeaderRule(rule.pattern, pathname)) {
      Object.assign(merged, rule.headers);
    }
  }
  return merged;
}

function statFile(candidate, root) {
  if (!candidate || !candidate.startsWith(root)) return null;
  if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  const indexHtml = path.join(candidate, 'index.html');
  if (fs.existsSync(indexHtml) && fs.statSync(indexHtml).isFile()) return indexHtml;
  return null;
}

function resolveFilePath(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const safePath = path.normalize(clean).replace(/^(\.\.[/\\])+/, '');

  const inDist = statFile(path.join(DIST_DIR, safePath), DIST_DIR);
  if (inDist) return inDist;

  // Só serve fixtures para overlays ausentes no dist (ex.: /audio/ de teste).
  return statFile(path.join(FIXTURES_DIR, safePath), FIXTURES_DIR);
}

function parseRangeHeader(rangeHeader, size) {
  const match = /bytes=(\d*)-(\d*)/.exec(String(rangeHeader || '').trim());
  if (!match) return null;
  const [, startRaw, endRaw] = match;
  if (startRaw === '' && endRaw === '') return null;
  let start;
  let end;
  if (startRaw === '') {
    const suffix = Number(endRaw);
    if (!Number.isFinite(suffix) || suffix <= 0) return null;
    start = Math.max(0, size - suffix);
    end = size - 1;
  } else {
    start = Number(startRaw);
    end = endRaw === '' ? size - 1 : Number(endRaw);
  }
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > end || start >= size) return null;
  return { start, end: Math.min(end, size - 1) };
}

const server = http.createServer((req, res) => {
  const pathname = decodeURIComponent(String(req.url || '/').split('?')[0]);
  const filePath = resolveFilePath(req.url || '/');
  if (filePath) {
    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';
    const size = fs.statSync(filePath).size;
    const range = req.headers.range ? parseRangeHeader(req.headers.range, size) : null;

    if (range) {
      res.writeHead(
        206,
        applyHeaderRules(pathname, {
          'Content-Type': contentType,
          'Content-Range': `bytes ${range.start}-${range.end}/${size}`,
          'Content-Length': range.end - range.start + 1,
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-cache',
        }),
      );
      fs.createReadStream(filePath, { start: range.start, end: range.end }).pipe(res);
      return;
    }

    const acceptEncoding = String(req.headers['accept-encoding'] || '');
    const canGzip = COMPRESSIBLE_EXTS.has(ext) && /\bgzip\b/i.test(acceptEncoding);

    if (canGzip) {
      res.writeHead(
        200,
        applyHeaderRules(pathname, {
          'Content-Type': contentType,
          'Content-Encoding': 'gzip',
          Vary: 'Accept-Encoding',
          'Accept-Ranges': 'bytes',
          'Cache-Control': 'no-cache',
        }),
      );
      fs.createReadStream(filePath).pipe(zlib.createGzip()).pipe(res);
      return;
    }

    res.writeHead(
      200,
      applyHeaderRules(pathname, {
        'Content-Type': contentType,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
      }),
    );
    fs.createReadStream(filePath).pipe(res);
    return;
  }

  const notFound = path.join(DIST_DIR, '404.html');
  if (fs.existsSync(notFound)) {
    res.writeHead(404, applyHeaderRules(pathname, { 'Content-Type': 'text/html; charset=utf-8' }));
    fs.createReadStream(notFound).pipe(res);
    return;
  }

  res.writeHead(404, applyHeaderRules(pathname, { 'Content-Type': 'text/plain; charset=utf-8' }));
  res.end('Not Found');
});

server.listen(PORT, HOST, () => {
  const headerNote = HEADER_RULES.length > 0
    ? `aplicando _headers (${HEADER_RULES.length} seções)`
    : 'sem _headers (arquivo ausente)';
  console.log(`Serving dist/ (+ fixtures overlay, ${headerNote}) at http://${HOST}:${PORT}`);
});
