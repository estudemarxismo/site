import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

const SW_SOURCE = fs.readFileSync(path.resolve('public/sw.js'), 'utf-8');

const ORIGIN = 'https://example.test';
const AUDIO_URL = `${ORIGIN}/audio/fixture-silence.mp3`;

class FakeCache {
  store = new Map<string, Response>();

  private keyOf(key: Request | string): string {
    return typeof key === 'string' ? key : key.url;
  }

  async match(key: Request | string): Promise<Response | undefined> {
    const hit = this.store.get(this.keyOf(key));
    return hit ? hit.clone() : undefined;
  }

  async put(key: Request | string, response: Response): Promise<void> {
    this.store.set(this.keyOf(key), response.clone());
  }

  async delete(key: Request | string): Promise<boolean> {
    return this.store.delete(this.keyOf(key));
  }

  async keys(): Promise<string[]> {
    return [...this.store.keys()];
  }
}

interface SwHarness {
  sw: {
    AUDIO_CACHE: string;
    AUDIO_MAX_ENTRIES: number;
    AUDIO_MAX_BYTES: number;
    AUDIO_INDEX_KEY: string;
    parseRangeHeader: (
      header: string | null,
      total: number,
    ) => { start: number; end: number } | { unsatisfiable: true } | null;
    trimAudioIndex: (
      cache: FakeCache,
      entries: Array<{ key: string; size: number; at: number }>,
    ) => Promise<Array<{ key: string; size: number; at: number }>>;
    handleAudioRequest: (request: Request) => Promise<Response>;
  };
  stores: Map<string, FakeCache>;
  fetchMock: ReturnType<typeof vi.fn>;
}

function createHarness(options?: { fetchImpl?: (url: string) => Promise<Response> }): SwHarness {
  const stores = new Map<string, FakeCache>();
  const cachesMock = {
    async open(name: string) {
      if (!stores.has(name)) stores.set(name, new FakeCache());
      return stores.get(name)!;
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name: string) {
      return stores.delete(name);
    },
  };

  const selfMock: Record<string, unknown> & { __estudeAudioSw?: SwHarness['sw'] } = {
    location: { origin: ORIGIN },
    addEventListener: () => undefined,
    skipWaiting: () => undefined,
    clients: { claim: () => undefined },
  };

  const fetchMock = vi.fn(async (input: Request | string) => {
    const url = typeof input === 'string' ? input : input.url;
    if (options?.fetchImpl) return options.fetchImpl(url);
    return new Response('SILENT_AUDIO_BYTES', {
      status: 200,
      headers: { 'Content-Type': 'audio/mpeg' },
    });
  });

  // Avalia o próprio artefato estático do repositório (public/sw.js), confiável e lido do disco.
  // `new Function` é necessário porque o SW clássico usa `self`/`caches` no topo; nenhuma entrada
  // do usuário é interpolada aqui.
  const run = new Function('self', 'caches', 'fetch', SW_SOURCE) as (
    self: unknown,
    caches: unknown,
    fetch: unknown,
  ) => void;
  run(selfMock, cachesMock, fetchMock);

  return { sw: selfMock.__estudeAudioSw!, stores, fetchMock };
}

describe('Service Worker — cache de /audio/ (#43)', () => {
  it('declara orçamento explícito (10 arquivos / 50 MB)', () => {
    const { sw } = createHarness();
    expect(sw.AUDIO_MAX_ENTRIES).toBe(10);
    expect(sw.AUDIO_MAX_BYTES).toBe(50 * 1024 * 1024);
    expect(sw.AUDIO_CACHE).toContain('estudemarxismo-audio-');
  });

  describe('parseRangeHeader', () => {
    const { sw } = createHarness();

    it('interpreta bytes=start-end, bytes=start- e bytes=-suffix', () => {
      expect(sw.parseRangeHeader('bytes=0-99', 1000)).toEqual({ start: 0, end: 99 });
      expect(sw.parseRangeHeader('bytes=500-', 1000)).toEqual({ start: 500, end: 999 });
      expect(sw.parseRangeHeader('bytes=-100', 1000)).toEqual({ start: 900, end: 999 });
    });

    it('limita o fim ao tamanho total e sinaliza intervalo insatisfazível', () => {
      expect(sw.parseRangeHeader('bytes=900-5000', 1000)).toEqual({ start: 900, end: 999 });
      expect(sw.parseRangeHeader('bytes=2000-', 1000)).toEqual({ unsatisfiable: true });
    });

    it('ignora headers ausentes ou malformados', () => {
      expect(sw.parseRangeHeader(null, 1000)).toBeNull();
      expect(sw.parseRangeHeader('', 1000)).toBeNull();
      expect(sw.parseRangeHeader('bytes=abc', 1000)).toBeNull();
      expect(sw.parseRangeHeader('bytes=500-100', 1000)).toBeNull();
    });
  });

  describe('trimAudioIndex (LRU)', () => {
    it('mantém no máximo 10 entradas e remove as mais antigas', async () => {
      const { sw } = createHarness();
      const cache = new FakeCache();
      const entries = Array.from({ length: 12 }, (_, i) => ({
        key: `${ORIGIN}/audio/${i}.mp3`,
        size: 1000,
        at: i,
      }));
      const trimmed = await sw.trimAudioIndex(cache, entries);
      expect(trimmed).toHaveLength(10);
      // As 2 mais antigas (índices 10 e 11 no fim da lista) foram descartadas.
      expect(trimmed.map((e) => e.key)).not.toContain(`${ORIGIN}/audio/10.mp3`);
      expect(trimmed.map((e) => e.key)).not.toContain(`${ORIGIN}/audio/11.mp3`);
    });

    it('respeita o teto de 50 MB mesmo com poucas entradas grandes', async () => {
      const { sw } = createHarness();
      const cache = new FakeCache();
      const big = 30 * 1024 * 1024;
      const trimmed = await sw.trimAudioIndex(cache, [
        { key: `${ORIGIN}/audio/a.mp3`, size: big, at: 2 },
        { key: `${ORIGIN}/audio/b.mp3`, size: big, at: 1 },
      ]);
      expect(trimmed).toHaveLength(1);
      expect(trimmed[0].key).toBe(`${ORIGIN}/audio/a.mp3`);
    });
  });

  describe('handleAudioRequest (cache-first + Range)', () => {
    it('em miss baixa, guarda no cache e responde 200 completo', async () => {
      const { sw, stores, fetchMock } = createHarness();
      const req = new Request(AUDIO_URL);
      const res = await sw.handleAudioRequest(req);

      expect(res.status).toBe(200);
      expect(await res.text()).toBe('SILENT_AUDIO_BYTES');
      expect(fetchMock).toHaveBeenCalledTimes(1);

      const cache = stores.get(sw.AUDIO_CACHE)!;
      expect(await cache.match(AUDIO_URL)).toBeDefined();
      // Índice LRU registrado
      const index = await cache.match(sw.AUDIO_INDEX_KEY);
      const parsed = await index!.json();
      expect(parsed).toHaveLength(1);
      expect(parsed[0].size).toBe('SILENT_AUDIO_BYTES'.length);
    });

    it('em hit com Range responde 206 com Content-Range correto (sem tocar a rede)', async () => {
      const { sw, fetchMock } = createHarness();
      await sw.handleAudioRequest(new Request(AUDIO_URL)); // popula o cache
      fetchMock.mockClear();

      const ranged = await sw.handleAudioRequest(
        new Request(AUDIO_URL, { headers: { Range: 'bytes=0-5' } }),
      );

      expect(ranged.status).toBe(206);
      expect(ranged.headers.get('Content-Range')).toBe('bytes 0-5/18');
      expect(ranged.headers.get('Accept-Ranges')).toBe('bytes');
      expect(await ranged.text()).toBe('SILENT');
      expect(fetchMock).not.toHaveBeenCalled();
    });

    it('sem rede e sem cache responde 503 gracioso', async () => {
      const { sw } = createHarness({
        fetchImpl: async () => {
          throw new Error('offline');
        },
      });
      const res = await sw.handleAudioRequest(new Request(AUDIO_URL));
      expect(res.status).toBe(503);
    });

    it('ignora o Range no download de preenchimento (guarda o arquivo completo)', async () => {
      const calls: Array<string | null> = [];
      const { sw } = createHarness({
        fetchImpl: async (url) => {
          calls.push(url);
          return new Response('0123456789', { status: 200 });
        },
      });
      const res = await sw.handleAudioRequest(
        new Request(AUDIO_URL, { headers: { Range: 'bytes=2-4' } }),
      );
      expect(calls).toEqual([AUDIO_URL]);
      expect(res.status).toBe(206);
      expect(await res.text()).toBe('234');
    });
  });
});
