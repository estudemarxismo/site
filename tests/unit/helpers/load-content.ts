import fs from 'node:fs';
import path from 'node:path';

/**
 * Parser leve e determinístico para o frontmatter YAML usado nos arquivos `.md`/`.mdx`
 * em `src/content/` (suporta escalares, listas em bloco, listas inline e arrays de objetos).
 */
function parseScalar(raw: string): unknown {
  const trimmed = raw.trim();
  if (trimmed === 'true') return true;
  if (trimmed === 'false') return false;
  if (trimmed === '[]') return [];
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    const inner = trimmed.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(',').map((item) => parseScalar(item));
  }
  if (
    (trimmed.startsWith("'") && trimmed.endsWith("'")) ||
    (trimmed.startsWith('"') && trimmed.endsWith('"'))
  ) {
    return trimmed.slice(1, -1).replace(/\\"/g, '"').replace(/''/g, "'");
  }
  if (/^-?\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10);
  }
  return trimmed;
}

function getIndent(line: string): number {
  let count = 0;
  while (count < line.length && line[count] === ' ') count++;
  return count;
}

export function parseYamlFrontmatter(markdown: string): Record<string, unknown> {
  const match = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) {
    throw new Error('Frontmatter YAML ausente ou malformado.');
  }

  const lines = match[1].split(/\r?\n/).filter((l) => l.trim() !== '' && !l.trim().startsWith('#'));

  function parseBlock(startIdx: number, baseIndent: number): { value: unknown; nextIdx: number } {
    const firstLine = lines[startIdx];
    const firstTrimmed = firstLine.trim();

    if (firstTrimmed.startsWith('- ')) {
      const arr: unknown[] = [];
      let i = startIdx;
      while (i < lines.length) {
        const line = lines[i];
        const indent = getIndent(line);
        const trimmed = line.trim();
        if (indent < baseIndent || !trimmed.startsWith('- ')) break;

        const afterDash = trimmed.slice(2).trim();
        const colonIdx = afterDash.indexOf(':');
        if (colonIdx > 0 && !afterDash.startsWith("'") && !afterDash.startsWith('"')) {
          const obj: Record<string, unknown> = {};
          const key = afterDash.slice(0, colonIdx).trim();
          const valRaw = afterDash.slice(colonIdx + 1).trim();
          obj[key] = parseScalar(valRaw);
          i++;

          const childIndent = indent + 2;
          while (i < lines.length && getIndent(lines[i]) >= childIndent) {
            const subLine = lines[i].trim();
            const subColon = subLine.indexOf(':');
            if (subColon > 0) {
              const subKey = subLine.slice(0, subColon).trim();
              const subVal = subLine.slice(subColon + 1).trim();
              obj[subKey] = parseScalar(subVal);
            }
            i++;
          }
          arr.push(obj);
        } else {
          arr.push(parseScalar(afterDash));
          i++;
        }
      }
      return { value: arr, nextIdx: i };
    }

    const obj: Record<string, unknown> = {};
    let i = startIdx;
    while (i < lines.length) {
      const line = lines[i];
      const indent = getIndent(line);
      if (indent < baseIndent) break;

      const trimmed = line.trim();
      const colonIdx = trimmed.indexOf(':');
      if (colonIdx <= 0) {
        i++;
        continue;
      }

      const key = trimmed.slice(0, colonIdx).trim();
      const valRaw = trimmed.slice(colonIdx + 1).trim();

      if (valRaw !== '') {
        obj[key] = parseScalar(valRaw);
        i++;
      } else if (i + 1 < lines.length && getIndent(lines[i + 1]) > indent) {
        const child = parseBlock(i + 1, getIndent(lines[i + 1]));
        obj[key] = child.value;
        i = child.nextIdx;
      } else {
        obj[key] = [];
        i++;
      }
    }

    return { value: obj, nextIdx: i };
  }

  return parseBlock(0, 0).value as Record<string, unknown>;
}

export function listFilesRecursive(dir: string, exts: readonly string[]): string[] {
  if (!fs.existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(fullPath, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      results.push(fullPath);
    }
  }
  return results.sort();
}
