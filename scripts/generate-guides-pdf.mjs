import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const GUIDES = [
  {
    input: 'docs/GUIA_ESCRITORES_E_EDITORES.md',
    output: 'docs/GUIA_ESCRITORES_E_EDITORES.pdf',
    footerTitle: 'Estude Marxismo — Guia de Uso para Escritores e Editores',
  },
  {
    input: 'docs/GUIA_WEBMASTER.md',
    output: 'docs/GUIA_WEBMASTER.pdf',
    footerTitle: 'Estude Marxismo — Guia de Administração para o Webmaster',
  },
];

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderInline(text) {
  const escaped = escapeHtml(text);
  return escaped
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}

function markdownToHtml(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (line.trim() === '') {
      i += 1;
      continue;
    }

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      out.push(
        `<pre class="code-block" data-lang="${escapeHtml(lang)}"><code>${escapeHtml(codeLines.join('\n'))}</code></pre>`,
      );
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      out.push('<hr />');
      i += 1;
      continue;
    }

    const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      out.push(`<h${level}>${renderInline(headingMatch[2])}</h${level}>`);
      i += 1;
      continue;
    }

    if (line.startsWith('>')) {
      const quoteLines = [];
      while (i < lines.length && lines[i].startsWith('>')) {
        quoteLines.push(lines[i].replace(/^>\s?/, ''));
        i += 1;
      }
      out.push(`<blockquote><p>${renderInline(quoteLines.join(' '))}</p></blockquote>`);
      continue;
    }

    if (line.trim().startsWith('|') && i + 1 < lines.length && /^\s*\|[\s-:|]+\|\s*$/.test(lines[i + 1])) {
      const parseRow = (rowLine) =>
        rowLine
          .trim()
          .replace(/^\|/, '')
          .replace(/\|$/, '')
          .split('|')
          .map((cell) => cell.trim());

      const headers = parseRow(line);
      i += 2;
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(parseRow(lines[i]));
        i += 1;
      }
      out.push(
        `<table><thead><tr>${headers.map((h) => `<th>${renderInline(h)}</th>`).join('')}</tr></thead><tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${renderInline(c)}</td>`).join('')}</tr>`)
          .join('')}</tbody></table>`,
      );
      continue;
    }

    if (/^[-*]\s+/.test(line.trim()) || /^\d+\.\s+/.test(line.trim())) {
      const isOrdered = /^\d+\.\s+/.test(line.trim());
      const tag = isOrdered ? 'ol' : 'ul';
      const items = [];
      while (
        i < lines.length &&
        (isOrdered ? /^\d+\.\s+/.test(lines[i].trim()) : /^[-*]\s+/.test(lines[i].trim()))
      ) {
        const content = lines[i].trim().replace(/^([-*]|\d+\.)\s+/, '');
        const subItems = [];
        i += 1;
        while (i < lines.length && /^\s{2,}[-*]\s+/.test(lines[i])) {
          subItems.push(lines[i].trim().replace(/^[-*]\s+/, ''));
          i += 1;
        }
        const subHtml =
          subItems.length > 0
            ? `<ul>${subItems.map((s) => `<li>${renderInline(s)}</li>`).join('')}</ul>`
            : '';
        items.push(`<li>${renderInline(content)}${subHtml}</li>`);
      }
      out.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }

    const paraLines = [line.trim()];
    i += 1;
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].startsWith('#') &&
      !lines[i].startsWith('```') &&
      !lines[i].startsWith('>') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('|') &&
      !/^---+$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    out.push(`<p>${renderInline(paraLines.join(' '))}</p>`);
  }

  return out.join('\n');
}

function wrapDocument(bodyHtml) {
  return `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <style>
    @page {
      size: A4;
      margin: 20mm 18mm 22mm 18mm;
    }
    * { box-sizing: border-box; }
    body {
      font-family: Georgia, "Times New Roman", serif;
      color: #161410;
      background: #ffffff;
      font-size: 10.5pt;
      line-height: 1.55;
      margin: 0;
    }
    .eyebrow {
      font-family: "Courier New", monospace;
      font-size: 8.5pt;
      letter-spacing: 0.14em;
      text-transform: uppercase;
      color: #c41e3a;
      font-weight: 700;
      margin-bottom: 6pt;
    }
    h1 {
      font-size: 21pt;
      line-height: 1.15;
      margin: 0 0 10pt 0;
      padding-bottom: 8pt;
      border-bottom: 2px solid #c41e3a;
      color: #100f0a;
    }
    h2 {
      font-size: 14pt;
      line-height: 1.25;
      margin: 18pt 0 7pt 0;
      padding-top: 4pt;
      border-top: 1px solid #e2dacb;
      color: #100f0a;
      break-after: avoid;
      page-break-after: avoid;
    }
    h3 {
      font-size: 11.5pt;
      line-height: 1.3;
      margin: 12pt 0 5pt 0;
      color: #7c1425;
      break-after: avoid;
      page-break-after: avoid;
    }
    p { margin: 0 0 8pt 0; }
    ul, ol { margin: 0 0 9pt 0; padding-left: 16pt; }
    li { margin-bottom: 3.5pt; }
    li > ul { margin-top: 3pt; margin-bottom: 3pt; }
    hr {
      border: 0;
      border-top: 1px solid #d9d0c0;
      margin: 12pt 0;
    }
    code {
      font-family: "Courier New", monospace;
      font-size: 9pt;
      background: #f5efe4;
      color: #2b261d;
      padding: 1pt 3.5pt;
      border-radius: 2pt;
    }
    pre.code-block {
      background: #faf6ef;
      border: 1px solid #d9d0c0;
      border-left: 3px solid #c41e3a;
      padding: 8pt 10pt;
      margin: 8pt 0 10pt 0;
      border-radius: 2pt;
      overflow-x: hidden;
      white-space: pre-wrap;
      word-break: break-word;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    pre.code-block code {
      background: transparent;
      padding: 0;
      font-size: 8.5pt;
      line-height: 1.42;
    }
    blockquote {
      margin: 8pt 0 10pt 0;
      padding: 7pt 10pt;
      background: #fdf9f2;
      border-left: 3px solid #c41e3a;
      color: #3b352b;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    blockquote p { margin: 0; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 8pt 0 12pt 0;
      font-size: 9.2pt;
      break-inside: avoid;
      page-break-inside: avoid;
    }
    th, td {
      border: 1px solid #d9d0c0;
      padding: 5pt 7pt;
      text-align: left;
      vertical-align: top;
    }
    th {
      background: #f2ebe0;
      font-family: Arial, sans-serif;
      font-size: 8.5pt;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #100f0a;
    }
  </style>
</head>
<body>
  <div class="eyebrow">Estude Marxismo · Atlas Dialético · Documentação Oficial</div>
  ${bodyHtml}
</body>
</html>`;
}

async function run() {
  const browser = await chromium.launch();
  try {
    for (const guide of GUIDES) {
      const md = fs.readFileSync(path.resolve(process.cwd(), guide.input), 'utf8');
      const html = wrapDocument(markdownToHtml(md));
      const page = await browser.newPage();
      await page.setContent(html, { waitUntil: 'load' });
      await page.pdf({
        path: path.resolve(process.cwd(), guide.output),
        format: 'A4',
        printBackground: true,
        displayHeaderFooter: true,
        headerTemplate: '<div></div>',
        footerTemplate: `<div style="width:100%;font-family:Arial,sans-serif;font-size:8px;color:#6c6558;padding:0 18mm;display:flex;justify-content:space-between;"><span>${guide.footerTitle}</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`,
      });
      await page.close();
      console.log(`Generated ${guide.output}`);
    }
  } finally {
    await browser.close();
  }
}

run();
