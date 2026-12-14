import fs from 'node:fs';
import path from 'node:path';
import { chromium } from '@playwright/test';

const OUTPUT_PATH = path.resolve(process.cwd(), 'public/og/atlas-dialetico.png');

const HTML = `<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      width: 1200px;
      height: 630px;
      background-color: #faf6ef;
      background-image:
        linear-gradient(to right, rgba(16, 15, 10, 0.05) 1px, transparent 1px),
        linear-gradient(to bottom, rgba(16, 15, 10, 0.05) 1px, transparent 1px);
      background-size: 30px 30px;
      color: #100f0a;
      font-family: Georgia, "Times New Roman", serif;
      display: flex;
      padding: 48px;
      position: relative;
      overflow: hidden;
    }
    .frame {
      width: 100%;
      height: 100%;
      border: 2px solid #100f0a;
      background: rgba(250, 246, 239, 0.92);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      padding: 44px 52px;
      position: relative;
    }
    .accent-bar {
      position: absolute;
      top: 0;
      left: 0;
      width: 100%;
      height: 8px;
      background: #c41e3a;
    }
    .top-meta {
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-family: "Courier New", monospace;
      font-size: 16px;
      letter-spacing: 0.16em;
      text-transform: uppercase;
      color: #5c5648;
      border-bottom: 1px solid #d9d0c0;
      padding-bottom: 18px;
    }
    .top-meta .eyebrow {
      color: #c41e3a;
      font-weight: 700;
    }
    .main {
      display: grid;
      grid-template-columns: 1fr 220px;
      gap: 40px;
      align-items: center;
    }
    h1 {
      font-size: 76px;
      line-height: 1.02;
      font-weight: 700;
      letter-spacing: -0.02em;
      color: #100f0a;
    }
    .subtitle {
      margin-top: 22px;
      font-size: 27px;
      line-height: 1.38;
      color: #3f3b32;
      max-width: 760px;
    }
    .compass {
      width: 200px;
      height: 200px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid #d9d0c0;
      padding-top: 18px;
      font-family: "Courier New", monospace;
      font-size: 15px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
      color: #5c5648;
    }
    .swatches {
      display: flex;
      gap: 10px;
      align-items: center;
    }
    .swatch {
      width: 14px;
      height: 14px;
      border-radius: 50%;
    }
  </style>
</head>
<body>
  <div class="frame">
    <div class="accent-bar"></div>
    <div class="top-meta">
      <span class="eyebrow">Atlas Dialético · Acervo Aberto</span>
      <span>estudemarxismo.com.br</span>
    </div>
    <div class="main">
      <div>
        <h1>Estude Marxismo</h1>
        <p class="subtitle">
          Textos clássicos, glossário crítico, linha do tempo e trilhas de estudo em língua portuguesa — sem login e sem rastreamento.
        </p>
      </div>
      <div class="compass">
        <svg viewBox="0 0 200 200" width="200" height="200" fill="none" xmlns="http://www.w3.org/2000/svg">
          <circle cx="100" cy="100" r="88" stroke="#d9d0c0" stroke-width="1.5" stroke-dasharray="4 4"/>
          <circle cx="100" cy="100" r="62" stroke="#100f0a" stroke-width="1.5"/>
          <line x1="100" y1="6" x2="100" y2="194" stroke="#d9d0c0" stroke-width="1"/>
          <line x1="6" y1="100" x2="194" y2="100" stroke="#d9d0c0" stroke-width="1"/>
          <line x1="100" y1="100" x2="45" y2="55" stroke="#c41e3a" stroke-width="2"/>
          <line x1="100" y1="100" x2="155" y2="62" stroke="#1d4ed8" stroke-width="2"/>
          <line x1="100" y1="100" x2="148" y2="148" stroke="#b45309" stroke-width="2"/>
          <line x1="100" y1="100" x2="52" y2="144" stroke="#0f766e" stroke-width="2"/>
          <circle cx="100" cy="100" r="10" fill="#c41e3a"/>
          <circle cx="45" cy="55" r="7" fill="#c41e3a"/>
          <circle cx="155" cy="62" r="7" fill="#1d4ed8"/>
          <circle cx="148" cy="148" r="7" fill="#b45309"/>
          <circle cx="52" cy="144" r="7" fill="#0f766e"/>
        </svg>
      </div>
    </div>
    <div class="footer">
      <div class="swatches">
        <span class="swatch" style="background:#c41e3a"></span>
        <span class="swatch" style="background:#1d4ed8"></span>
        <span class="swatch" style="background:#b45309"></span>
        <span class="swatch" style="background:#0f766e"></span>
        <span class="swatch" style="background:#6d28d9"></span>
        <span class="swatch" style="background:#c2410c"></span>
        <span style="margin-left:8px;">6 Seções do Conhecimento</span>
      </div>
      <span>100% Gratuito · CC BY-SA 4.0</span>
    </div>
  </div>
</body>
</html>`;

async function generate() {
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
    await page.setContent(HTML, { waitUntil: 'load' });
    await page.screenshot({ path: OUTPUT_PATH, type: 'png' });
    console.log(`OG image generated at ${OUTPUT_PATH}`);
  } finally {
    await browser.close();
  }
}

generate();
