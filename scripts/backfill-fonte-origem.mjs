#!/usr/bin/env node
/**
 * Backfill idempotente de `fonte_origem` no acervo real de `src/content/**`.
 *
 * Contexto: Issue #52 (Fase 3.6 — copyright auditável). O schema de conteúdo
 * passou a ter `fonte_origem` (`mia` | `autoral` | `outro`) e `obra_terceiros`.
 * Os arquivos reais do acervo ainda não declaram o campo — continuam válidos
 * via a rede de compatibilidade (heurística `isMiaSource` sobre `fonte_nome`),
 * mas ficam sem classificação auditável explícita.
 *
 * Classificação (determinística, a partir do `fonte_nome` já existente):
 *   - `fonte_nome` iniciado por "Marxists Internet Archive" -> `mia`
 *   - `fonte_nome` iniciado por "Autoral — Estude Marxismo"  -> `autoral`
 *   - qualquer outro                                        -> `outro`
 *
 * A ordem importa: "Autoral — Estude Marxismo (… referência ao MIA)" começa por
 * "Autoral", então é classificado como `autoral` — corrige o falso-positivo
 * histórico em que a regex `isMiaSource` (que casa `\bmia\b` em qualquer posição)
 * marcava essas análises/glossários como `mia`.
 *
 * O script é IDEMPOTENTE: se `fonte_origem` já existir no arquivo, ele é deixado
 * intacto (nunca sobrescreve uma decisão já tomada). Insere a linha logo após a
 * linha de `fonte_nome`, preservando a formatação/estilo existente (aspas simples
 * no YAML de frontmatter; aspas duplas no JSON).
 *
 * Uso:
 *   node scripts/backfill-fonte-origem.mjs            # aplica (escreve os arquivos)
 *   node scripts/backfill-fonte-origem.mjs --dry-run  # só imprime o plano
 *   node scripts/backfill-fonte-origem.mjs --validate # revalida todos os arquivos
 *
 * NÃO faz `git add -A` nem qualquer operação de git.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse as parseYaml } from 'yaml';
import { validateSiteContentPayload } from '@estudemarxismo/shared/content';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const CONTENT_DIR = join(ROOT, 'src', 'content');
const MODES = ['--dry-run', '--validate'];
const EXTS = new Set(['.mdx', '.md', '.json']);

/** Coleções do acervo (nome do diretório = chave de SiteContentType). */
const COLLECTIONS = new Set(['textos', 'analises', 'glossario', 'trilhas', 'timeline']);

function walk(dir) {
  const out = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) out.push(...walk(full));
    else if (EXTS.has(extname(entry))) out.push(full);
  }
  return out.sort();
}

/** Extrai o bloco de frontmatter YAML de um `.md`/`.mdx` (sem o `---`). */
function splitFrontmatter(text) {
  const m = text.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) return null;
  return { yaml: m[1], raw: m[0] };
}

/** Classifica a origem a partir do `fonte_nome`. */
export function classify(fonteNome) {
  const nome = String(fonteNome ?? '').trim();
  if (/^Marxists Internet Archive/i.test(nome)) return 'mia';
  if (/^Autoral\s*—\s*Estude Marxismo/i.test(nome)) return 'autoral';
  return 'outro';
}

function collectionOf(file) {
  const rel = relative(CONTENT_DIR, file).replace(/\\/g, '/');
  const top = rel.split('/')[0];
  return COLLECTIONS.has(top) ? top : null;
}

/** Lê `fonte_nome` e `fonte_origem` de um arquivo, junto com metadados de formato. */
function readFileInfo(file) {
  const ext = extname(file);
  const text = readFileSync(file, 'utf8');
  if (ext === '.json') {
    const data = JSON.parse(text);
    return { ext, text, data, hasOrigem: data.fonte_origem !== undefined };
  }
  const fm = splitFrontmatter(text);
  if (!fm) throw new Error(`sem frontmatter: ${file}`);
  const data = parseYaml(fm.yaml) ?? {};
  return { ext, text, data, hasOrigem: data.fonte_origem !== undefined, fm };
}

/** Insere `fonte_origem` logo após a linha de `fonte_nome`, preservando o estilo. */
function insertAfterFonteNome(file, text, value, ext) {
  const eol = text.includes('\r\n') ? '\r\n' : '\n';
  const lines = text.split(/\r?\n/);
  const idx = lines.findIndex((l) =>
    ext === '.json' ? /^\s*"fonte_nome"\s*:/.test(l) : /^\s*fonte_nome\s*:/.test(l),
  );
  if (idx === -1) throw new Error(`fonte_nome não encontrado: ${file}`);
  const indent = (lines[idx].match(/^\s*/) ?? [''])[0];
  if (ext === '.json') {
    let line = lines[idx];
    const needsComma = !line.trimEnd().endsWith(',');
    if (needsComma) lines[idx] = `${line},`;
    lines.splice(idx + 1, 0, `${indent}"fonte_origem": "${value}",`);
  } else {
    lines.splice(idx + 1, 0, `${indent}fonte_origem: '${value}'`);
  }
  return lines.join(eol);
}

function validateAll(files) {
  let ok = 0;
  const failures = [];
  for (const file of files) {
    const type = collectionOf(file);
    const { data } = readFileInfo(file);
    const res = validateSiteContentPayload(type, data);
    if (res.success) ok += 1;
    else failures.push({ file: relative(ROOT, file), fieldErrors: res.fieldErrors });
  }
  return { ok, failures };
}

function main() {
  const mode = process.argv.find((a) => MODES.includes(a)) ?? '--apply';
  const files = walk(CONTENT_DIR);
  console.log(`Acervo: ${files.length} arquivos em src/content/`);

  if (mode === '--validate') {
    const { ok, failures } = validateAll(files);
    console.log(`validateSiteContentPayload: ${ok}/${files.length} OK`);
    for (const f of failures) console.log(`  FALHA ${f.file}: ${JSON.stringify(f.fieldErrors)}`);
    process.exitCode = failures.length ? 1 : 0;
    return;
  }

  const counts = { mia: 0, autoral: 0, outro: 0, skipped: 0 };
  const plan = [];
  for (const file of files) {
    const { ext, text, data, hasOrigem } = readFileInfo(file);
    const rel = relative(ROOT, file);
    if (hasOrigem) {
      counts.skipped += 1;
      plan.push(`  [skip] ${rel} (já declara fonte_origem: ${data.fonte_origem})`);
      continue;
    }
    const value = classify(data.fonte_nome);
    counts[value] += 1;
    plan.push(`  [${value}] ${rel}`);
    if (mode !== '--dry-run') {
      writeFileSync(file, insertAfterFonteNome(file, text, value, ext), 'utf8');
    }
  }

  console.log(plan.join('\n'));
  console.log(
    `\nResumo (${mode}): mia=${counts.mia} autoral=${counts.autoral} outro=${counts.outro} já-declarados=${counts.skipped}`,
  );
}

main();
