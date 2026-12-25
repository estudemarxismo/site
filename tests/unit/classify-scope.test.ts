import { execFileSync, spawnSync } from 'node:child_process';
import { closeSync, openSync, unlinkSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';

const SCRIPT = path.resolve('scripts/ci/classify-scope.mjs');

function classify(input: string, source = 'paths'): string {
  return execFileSync(process.execPath, [SCRIPT, '--source', source], {
    input,
    encoding: 'utf8',
  }).trim();
}

const many = (n: number, prefix: string): string =>
  Array.from({ length: n }, (_, i) => `${prefix}${i}.md`).join('\n');

describe('classify-scope — classificador único da faixa de conteúdo (spec §2.4)', () => {
  it('content: cada extensão de src/content/**', () => {
    for (const ext of ['md', 'mdx', 'json']) {
      expect(classify(`src/content/textos/pt-br/x.${ext}\n`)).toBe('content');
    }
  });

  it('content: cada extensão de mídia em public/media/**', () => {
    for (const ext of ['avif', 'webp', 'jpg', 'jpeg', 'png', 'gif', 'mp3', 'ogg', 'opus', 'm4a', 'wav', 'mp4', 'webm', 'pdf']) {
      expect(classify(`public/media/abc123.${ext}\n`)).toBe('content');
    }
  });

  it('content: mistura de src/content/** e public/media/**', () => {
    expect(classify('src/content/textos/pt-br/x.mdx\npublic/media/x.avif\n')).toBe('content');
  });

  it('code: arquivo de código e change-set misto (all-or-nothing)', () => {
    expect(classify('scripts/x.mjs\n')).toBe('code');
    expect(classify('src/content/textos/pt-br/x.mdx\nscripts/x.mjs\n')).toBe('code');
    expect(classify('README.md\n')).toBe('code');
    expect(classify('.github/workflows/ci.yml\n')).toBe('code');
  });

  it('code: lista vazia ou só linhas em branco', () => {
    expect(classify('')).toBe('code');
    expect(classify('\n\n')).toBe('code');
  });

  it('normaliza CRLF e a barra invertida do Windows (\\ → /)', () => {
    expect(classify('src\\content\\textos\\pt-br\\x.mdx\r\n')).toBe('content');
    expect(classify('./src/content/x.md\r\n')).toBe('content');
    expect(classify('src\\content\\x.mdx\n')).toBe('content');
  });

  it('code: content.config.ts (arquivo, não diretório) e src/content/x.ts', () => {
    expect(classify('src/content.config.ts\n')).toBe('code');
    expect(classify('content.config.ts\n')).toBe('code');
    expect(classify('src/content/x.ts\n')).toBe('code');
  });

  it('code: prefixo exige a barra (public/mediaX/x.png · src/contentX/x.md)', () => {
    expect(classify('public/mediaX/x.png\n')).toBe('code');
    expect(classify('src/contentX/x.md\n')).toBe('code');
  });

  it('code: .html/.svg em public/media/** (página mesma-origem)', () => {
    expect(classify('public/media/x.html\n')).toBe('code');
    expect(classify('public/media/x.svg\n')).toBe('code');
  });

  it('code: .gitkeep e arquivo sem extensão da allowlist', () => {
    expect(classify('src/content/.gitkeep\n')).toBe('code');
    expect(classify('src/content/x\n')).toBe('code');
  });

  it('caps de truncamento: compare >= 300 · pr-files >= 3000 · paths sem cap', () => {
    expect(classify(many(299, 'src/content/x'), 'compare')).toBe('content');
    expect(classify(many(300, 'src/content/x'), 'compare')).toBe('code');
    expect(classify(many(2999, 'src/content/x'), 'pr-files')).toBe('content');
    expect(classify(many(3000, 'src/content/x'), 'pr-files')).toBe('code');
    expect(classify(many(400, 'src/content/x'), 'paths')).toBe('content');
  });

  it('rename: previous_filename de código rebaixa para code (o chamador passa os dois)', () => {
    expect(classify('src/content/textos/pt-br/x.mdx\nscripts/x.mjs\n')).toBe('code');
  });

  it('exit 0 sempre (mesmo com caminho de código)', () => {
    expect(() => execFileSync(process.execPath, [SCRIPT], { input: 'scripts/x.mjs\n', encoding: 'utf8' })).not.toThrow();
  });

  // A2 — `--source` desconhecido desligava o cap de truncamento (CAPS[source]
  // undefined) e um change-set truncado da API passava como `content`.
  it('A2: --source inválido ⇒ code + ::warning (nunca content, mesmo com lista de conteúdo)', () => {
    const content = many(400, 'src/content/x');
    // Controle: com `paths` (sem cap) a mesma lista é `content`.
    expect(classify(content, 'paths')).toBe('content');
    const r = spawnSync(process.execPath, [SCRIPT, '--source', 'bogus'], { input: content, encoding: 'utf8' });
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe('code');
    expect(r.stderr).toContain('::warning::');
    // `paths` default (sem `--source`) continua válido.
    const missing = spawnSync(process.execPath, [SCRIPT], { input: content, encoding: 'utf8' });
    expect(missing.status).toBe(0);
    expect(missing.stdout.trim()).toBe('content');
    expect(missing.stderr).toBe('');
  });

  // B6 — exceção interna do classificador (spec §8 B6 / §2.4): imprime `code`,
  // exit 0 e `::warning`; o job `scope` NÃO falha.
  it('B6: exceção interna (stdin ilegível) ⇒ code, exit 0 e ::warning', () => {
    // fd 0 aberto somente para escrita ⇒ readFileSync(0) lança EBADF.
    const fdFile = path.join(os.tmpdir(), `classify-scope-b6-${process.pid}.txt`);
    const fd = openSync(fdFile, 'w');
    try {
      const r = spawnSync(process.execPath, [SCRIPT, '--source', 'paths'], {
        stdio: [fd, 'pipe', 'pipe'],
        encoding: 'utf8',
      });
      expect(r.status).toBe(0);
      expect(r.stdout.trim()).toBe('code');
      expect(r.stderr).toContain('::warning::');
      expect(r.stderr).toContain('erro interno');
    } finally {
      closeSync(fd);
      unlinkSync(fdFile);
    }
  });

  it('exporta isContentPath/classifyFiles/CONTENT_PATH_PATTERNS/VALID_SOURCES (import pelo GATE 2)', async () => {
    const mod = await import(pathToFileURL(SCRIPT).href);
    expect(typeof mod.isContentPath).toBe('function');
    expect(typeof mod.classifyFiles).toBe('function');
    expect(mod.CONTENT_PATH_PATTERNS).toBeTruthy();
    expect(mod.isContentPath('src/content/a.mdx')).toBe(true);
    expect(mod.isContentPath('scripts/a.mjs')).toBe(false);
    expect(mod.classifyFiles(['src/content/a.mdx'], { source: 'pr-files' })).toBe('content');
    expect(mod.classifyFiles([], { source: 'paths' })).toBe('code');
    // A2: a função exportada também rebaixa fonte inválida para `code`.
    expect(mod.VALID_SOURCES).toEqual(['paths', 'pr-files', 'compare']);
    expect(mod.classifyFiles(['src/content/a.mdx'], { source: 'bogus' })).toBe('code');
  });
});
