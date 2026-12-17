import fs from 'node:fs';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  AUDIO_RATE_STORAGE_KEY,
  AUDIO_VOICE_STORAGE_KEY,
  extractReadableParagraphs,
  listSelectableVoices,
  pickPortugueseVoice,
  readSavedAudioRate,
  readSavedAudioVoice,
  resolveSpeechVoice,
  saveAudioRate,
  saveAudioVoice,
  splitSpeechChunks,
} from '../../src/lib/audio-reader';
import { AudioReaderPlayer } from '../../src/components/islands/AudioReaderPlayer';
import { buildRssFeedXml, escapeXml } from '../../src/lib/rss';
import { textoSchema } from '../../src/lib/content-schemas';

describe('AudioReaderPlayer & utilitários de narração (#23)', () => {
  const originalSpeech = window.speechSynthesis;
  const originalUtterance = window.SpeechSynthesisUtterance;

  beforeEach(() => {
    window.localStorage.clear();
    document.body.innerHTML = '';
  });

  afterEach(() => {
    cleanup();
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: originalSpeech,
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: originalUtterance,
    });
  });

  it('extrai parágrafos limpos ignorando ?, #, notas [1] e blocos paralelos originais', () => {
    const prose = document.createElement('div');
    prose.className = 'reading-prose';
    prose.innerHTML = `
      <h2>A Mercadoria<a class="heading-anchor" href="#a-mercadoria">#</a></h2>
      <p>A riqueza aparece como coleção de mercadorias<button class="glossary-popover-trigger" aria-haspopup="dialog">?</button><sup>[1]</sup>.</p>
      <div class="parallel-original"><p>Der Reichtum der Gesellschaften...</p></div>
      <p class="no-print">Texto oculto na impressão</p>
      <blockquote><p>Valor de uso e valor de troca.</p></blockquote>
    `;

    const segments = extractReadableParagraphs(prose);
    expect(segments).toHaveLength(3);
    expect(segments[0].text).toBe('A Mercadoria');
    expect(segments[1].text).toBe('A riqueza aparece como coleção de mercadorias.');
    expect(segments[2].text).toBe('Valor de uso e valor de troca.');
  });

  it('divide trechos longos em sentenças menores e prioriza voz local pt-BR', () => {
    const longText =
      'Primeira sentença completa sobre valor de uso. '.repeat(6) +
      'Segunda sentença explicando o trabalho abstrato. '.repeat(6);
    const chunks = splitSpeechChunks(longText, 240);
    expect(chunks.length).toBeGreaterThanOrEqual(2);
    for (const c of chunks) {
      expect(c.length).toBeLessThanOrEqual(260);
    }

    const voices = [
      { lang: 'en-US', localService: true, name: 'English' },
      { lang: 'pt-BR', localService: false, name: 'Remote PT' },
      { lang: 'pt-BR', localService: true, name: 'Local PT' },
    ] as unknown as SpeechSynthesisVoice[];
    expect(pickPortugueseVoice(voices)?.name).toBe('Local PT');

    expect(saveAudioRate(1.5)).toBe(true);
    expect(window.localStorage.getItem(AUDIO_RATE_STORAGE_KEY)).toBe('1.5');
    expect(readSavedAudioRate()).toBe(1.5);

    const ordered = listSelectableVoices(voices);
    expect(ordered.map((v) => v.name)).toEqual(['Local PT', 'Remote PT', 'English']);
    expect(resolveSpeechVoice(voices, 'English')?.name).toBe('English');
    expect(saveAudioVoice('voice-2')).toBe(true);
    expect(window.localStorage.getItem(AUDIO_VOICE_STORAGE_KEY)).toBe('voice-2');
    expect(readSavedAudioVoice()).toBe('voice-2');
  });

  it('exibe fallback gracioso quando Web Speech API não está disponível', () => {
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: undefined,
    });
    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: undefined,
    });

    render(<AudioReaderPlayer title="O Capital" defaultOpen />);
    expect(screen.getByTestId('audio-speech-fallback')).toBeInTheDocument();
    expect(screen.queryByTestId('audio-play-pause-btn')).not.toBeInTheDocument();
  });

  it('narra parágrafos via Web Speech API, destaca o ativo, troca velocidade e pausa/para', () => {
    const spoken: Array<{
      text: string;
      rate: number;
      lang: string;
      voice: SpeechSynthesisVoice | null;
      onend?: () => void;
    }> = [];
    const cancel = vi.fn();
    const pause = vi.fn();
    const resume = vi.fn();
    const speak = vi.fn(
      (utt: {
        text: string;
        rate: number;
        lang: string;
        voice: SpeechSynthesisVoice | null;
        onend?: () => void;
      }) => {
        spoken.push(utt);
      },
    );

    class FakeUtterance {
      text: string;
      lang = '';
      rate = 1;
      voice: SpeechSynthesisVoice | null = null;
      onend: (() => void) | null = null;
      onerror: ((ev: unknown) => void) | null = null;
      constructor(text: string) {
        this.text = text;
      }
    }

    Object.defineProperty(window, 'SpeechSynthesisUtterance', {
      configurable: true,
      writable: true,
      value: FakeUtterance,
    });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      writable: true,
      value: {
        speak,
        cancel,
        pause,
        resume,
        paused: false,
        getVoices: () => [
          {
            voiceURI: 'voz-maria',
            lang: 'pt-BR',
            localService: true,
            name: 'Maria (PT-BR)',
          },
          {
            voiceURI: 'voz-daniel',
            lang: 'pt-BR',
            localService: true,
            name: 'Daniel (PT-BR)',
          },
        ],
      },
    });

    const article = document.createElement('article');
    article.id = 'texto-estudo';
    article.innerHTML = `
      <div class="reading-prose">
        <p id="p1">Primeiro parágrafo do estudo sobre a mercadoria.</p>
        <p id="p2">Segundo parágrafo sobre trabalho concreto e abstrato.</p>
      </div>
    `;
    document.body.appendChild(article);

    render(<AudioReaderPlayer title="O Capital" defaultOpen />);
    expect(screen.getByTestId('audio-segment-counter')).toHaveTextContent('Trecho 1 de 2');

    fireEvent.click(screen.getByTestId('audio-play-pause-btn'));
    expect(speak).toHaveBeenCalledTimes(1);
    expect(spoken[0].text).toContain('Primeiro parágrafo');
    expect(spoken[0].rate).toBe(1);
    expect(document.getElementById('p1')).toHaveAttribute('data-audio-active', 'true');

    // Altera velocidade para 1.5x e seleciona a segunda voz durante a reprodução
    fireEvent.change(screen.getByTestId('audio-speed-select'), { target: { value: '1.5' } });
    expect(readSavedAudioRate()).toBe(1.5);
    expect(spoken[spoken.length - 1].rate).toBe(1.5);

    const voiceSelect = screen.getByTestId('audio-voice-select');
    fireEvent.change(voiceSelect, { target: { value: 'voz-daniel' } });
    expect(readSavedAudioVoice()).toBe('voz-daniel');
    expect(spoken[spoken.length - 1].voice?.voiceURI).toBe('voz-daniel');

    // Avança para o próximo parágrafo
    fireEvent.click(screen.getByTestId('audio-next-btn'));
    expect(screen.getByTestId('audio-segment-counter')).toHaveTextContent('Trecho 2 de 2');
    expect(document.getElementById('p2')).toHaveAttribute('data-audio-active', 'true');

    // Pausa e para
    fireEvent.click(screen.getByTestId('audio-play-pause-btn'));
    expect(pause).toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('audio-stop-btn'));
    expect(cancel).toHaveBeenCalled();
    expect(document.querySelector('[data-audio-active="true"]')).toBeNull();
  });

  it('suporta áudio gravado opcional (audio_url) e alternância para voz do navegador', () => {
    render(
      <AudioReaderPlayer
        title="Manifesto Comunista"
        audioUrl="/audio/manifesto.mp3"
        audioNarrator="Leitura Coletiva"
        audioDuration="42 min"
        defaultOpen
      />,
    );

    const box = screen.getByTestId('audio-recorded-box');
    const audioEl = box.querySelector('audio');
    expect(audioEl).toHaveAttribute('src', '/audio/manifesto.mp3');
    expect(audioEl).toHaveAttribute('controls');
    expect(box).toHaveTextContent('Leitura Coletiva');

    // Valida também no schema Zod de conteúdo
    const parsed = textoSchema.safeParse({
      titulo: 'Obra com Áudio',
      resumo: 'Resumo editorial suficiente para validação do schema.',
      autor: 'Karl Marx',
      autor_slug: 'karl-marx',
      ano: 1848,
      categoria_principal: 'materialismo-historico',
      nivel_leitura: 'iniciante',
      tempo_leitura_min: 12,
      audio_url: '/audio/manifesto.opus',
      audio_narrador: 'Leitura Coletiva',
      audio_duracao: '42 min',
      licenca: 'Dominio Publico',
      fonte_nome: 'Domínio Público',
      revisao_direitos_autorais: true,
    });
    expect(parsed.success).toBe(true);
  });

  it('exibe aviso gracioso quando a narração gravada (MP3 opcional) não carrega', () => {
    render(
      <AudioReaderPlayer
        title="Manifesto Comunista"
        audioUrl="/audio/ausente.mp3"
        defaultOpen
      />,
    );

    const box = screen.getByTestId('audio-recorded-box');
    const audioEl = box.querySelector('audio')!;
    expect(screen.queryByTestId('audio-recorded-error')).not.toBeInTheDocument();

    fireEvent.error(audioEl);
    expect(screen.getByTestId('audio-recorded-error')).toBeInTheDocument();
    expect(screen.getByTestId('audio-recorded-error')).toHaveTextContent(/Voz do navegador/);
  });
});

describe('Feed RSS 2.0 / Atom & Manifesto PWA (#23)', () => {
  it('escapa entidades XML e gera RSS 2.0 bem formado com atom:link e URLs absolutas', () => {
    expect(escapeXml(`Marx & Engels <1848> "A" 'B'`)).toBe(
      'Marx &amp; Engels &lt;1848&gt; &quot;A&quot; &apos;B&apos;',
    );

    const xml = buildRssFeedXml(
      [
        {
          title: 'O Capital & a Mercadoria',
          link: '/estudo/o-capital-a-mercadoria/',
          guid: '/estudo/o-capital-a-mercadoria/',
          description: 'Análise crítica da forma-mercadoria.',
          categories: ['Texto clássico', 'Economia Política'],
          author: 'Karl Marx',
          pubDate: new Date('2026-03-10T12:00:00Z'),
        },
        {
          title: 'Trilha: Primeiros Passos',
          link: '/trilhas/primeiros-passos/',
          guid: '/trilhas/primeiros-passos/',
          description: 'Roteiro inicial em 14 dias.',
          categories: ['Trilha de estudo', 'Materialismo Histórico'],
          pubDate: new Date('2026-03-20T12:00:00Z'),
        },
      ],
      {
        title: 'Estude Marxismo',
        description: 'Acervo aberto sem cadastro.',
        siteUrl: 'https://estudemarxismo.com.br',
        lastBuildDate: new Date('2026-03-20T12:00:00Z'),
      },
    );

    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">');
    expect(xml).toContain(
      '<atom:link href="https://estudemarxismo.com.br/rss.xml" rel="self" type="application/rss+xml" />',
    );
    expect(xml).toContain('<title>O Capital &amp; a Mercadoria</title>');
    expect(xml).toContain('<link>https://estudemarxismo.com.br/estudo/o-capital-a-mercadoria/</link>');
    // Item mais recente vem primeiro
    expect(xml.indexOf('Trilha: Primeiros Passos')).toBeLessThan(
      xml.indexOf('O Capital &amp; a Mercadoria'),
    );
  });

  it('valida manifest.webmanifest, ícones maskable existentes e Service Worker offline', () => {
    const manifestPath = path.resolve('public/manifest.webmanifest');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const rawManifest = fs.readFileSync(manifestPath, 'utf-8');
    expect(rawManifest.toLowerCase()).not.toContain('#ffffff');

    const manifest = JSON.parse(rawManifest) as {
      name: string;
      short_name: string;
      start_url: string;
      display: string;
      background_color: string;
      theme_color: string;
      icons: Array<{ src: string; sizes: string; purpose?: string }>;
    };

    expect(manifest.name).toBe('Estude Marxismo');
    expect(manifest.start_url).toBe('/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.icons.some((i) => i.purpose === 'maskable' && i.sizes === '512x512')).toBe(true);
    expect(manifest.icons.some((i) => i.sizes === '192x192')).toBe(true);

    for (const icon of manifest.icons) {
      const resolved = path.resolve('public', icon.src.replace(/^\//, ''));
      expect(fs.existsSync(resolved), `Ícone PWA ausente: ${resolved}`).toBe(true);
    }

    const swPath = path.resolve('public/sw.js');
    expect(fs.existsSync(swPath)).toBe(true);
    const sw = fs.readFileSync(swPath, 'utf-8');
    expect(sw).toContain('cacheFirstAsset');
    expect(sw).toContain('staleWhileRevalidatePage');
    expect(sw).toContain("'/offline/'");
    // Cache de /audio/ com orçamento explícito e suporte a Range (#43)
    expect(sw).toContain("url.pathname.startsWith('/audio/')");
    expect(sw).toContain('AUDIO_MAX_ENTRIES = 10');
    expect(sw).toContain('AUDIO_MAX_BYTES = 50 * 1024 * 1024');
    expect(sw).toContain('Content-Range');
  });
});
