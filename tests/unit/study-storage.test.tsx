// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import {
  LAST_READ_STORAGE_KEY,
  PARALLEL_MODE_STORAGE_KEY,
  STUDY_FALLBACK_STORAGE_KEY,
  createStudyStorage,
  formatStudyNotebookMarkdown,
  parseStudyBackupJson,
  readParallelMode,
  saveParallelMode,
} from '../../src/lib/study-storage';
import { ParallelTextToggle } from '../../src/components/islands/ParallelTextToggle';

afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

function createThrowingStorage(): Storage {
  return {
    length: 0,
    clear() {
      throw new DOMException('Blocked', 'SecurityError');
    },
    getItem() {
      throw new DOMException('Blocked', 'SecurityError');
    },
    key() {
      throw new DOMException('Blocked', 'SecurityError');
    },
    removeItem() {
      throw new DOMException('Blocked', 'SecurityError');
    },
    setItem() {
      throw new DOMException('Blocked', 'SecurityError');
    },
  };
}

describe('study-storage local-first (Issue #13)', () => {
  it('grava e lê progresso, marca conclusão, cria/edita/remove anotações e atualiza last-read (fallback localStorage)', async () => {
    const store = createStudyStorage({
      indexedDB: null,
      localStorage: window.localStorage,
    });

    expect(await store.getBackend()).toBe('localstorage');

    const prog = await store.upsertProgress({
      slug: 'o-capital-a-mercadoria',
      title: 'O Capital, Livro I — Capítulo I: A Mercadoria',
      href: '/estudo/o-capital-a-mercadoria/',
      categoryTitle: 'Economia Política',
      percent: 45,
      scrollY: 620,
    });

    expect(prog.percent).toBe(45);
    expect(prog.completed).toBe(false);
    expect(store.getLastReadSummary()?.slug).toBe('o-capital-a-mercadoria');
    expect(window.localStorage.getItem(LAST_READ_STORAGE_KEY)).toContain('o-capital-a-mercadoria');

    // Auto-conclusão quando >= 92%
    const completed = await store.upsertProgress({
      slug: 'o-capital-a-mercadoria',
      title: 'O Capital, Livro I — Capítulo I: A Mercadoria',
      href: '/estudo/o-capital-a-mercadoria/',
      categoryTitle: 'Economia Política',
      percent: 95,
      scrollY: 1800,
    });
    expect(completed.completed).toBe(true);
    expect(completed.completedAt).toBeTruthy();

    // Anotações e grifos
    const ann = await store.addAnnotation({
      slug: 'o-capital-a-mercadoria',
      title: 'O Capital, Livro I — Capítulo I: A Mercadoria',
      href: '/estudo/o-capital-a-mercadoria/',
      quote: 'a mercadoria individual surge como sua forma elementar',
      note: 'Ponto de partida dialético do Livro I.',
      color: 'carmesim',
    });

    const list = await store.getAnnotationsForSlug('o-capital-a-mercadoria');
    expect(list).toHaveLength(1);
    expect(list[0].id).toBe(ann.id);

    const edited = await store.updateAnnotation(ann.id, {
      note: 'Ponto de partida dialético atualizado.',
      color: 'azul',
    });
    expect(edited?.note).toBe('Ponto de partida dialético atualizado.');
    expect(edited?.color).toBe('azul');

    await store.deleteAnnotation(ann.id);
    expect(await store.getAnnotationsForSlug('o-capital-a-mercadoria')).toHaveLength(0);
  });

  it('degrada com segurança para memória quando IndexedDB e localStorage estão bloqueados/indisponíveis', async () => {
    const store = createStudyStorage({
      indexedDB: null,
      localStorage: createThrowingStorage(),
    });

    expect(await store.getBackend()).toBe('memory');

    await store.upsertProgress({
      slug: 'manifesto-do-partido-comunista',
      title: 'Manifesto do Partido Comunista',
      href: '/estudo/manifesto-do-partido-comunista/',
      percent: 60,
      scrollY: 400,
    });
    await store.addAnnotation({
      slug: 'manifesto-do-partido-comunista',
      title: 'Manifesto do Partido Comunista',
      href: '/estudo/manifesto-do-partido-comunista/',
      quote: 'história da luta de classes',
      note: 'Tese central do Capítulo I.',
    });

    const snapshot = await store.getSnapshot();
    expect(snapshot.backend).toBe('memory');
    expect(snapshot.progress).toHaveLength(1);
    expect(snapshot.annotations).toHaveLength(1);
    expect(snapshot.lastRead?.slug).toBe('manifesto-do-partido-comunista');
  });

  it('exporta backup .json e caderno .md, valida importação com guards puros e limpa 100% dos dados locais', async () => {
    const store = createStudyStorage({
      indexedDB: null,
      localStorage: window.localStorage,
    });

    await store.setCompleted(
      {
        slug: 'salario-preco-e-lucro',
        title: 'Salário, Preço e Lucro',
        href: '/estudo/salario-preco-e-lucro/',
        categoryTitle: 'Economia Política',
      },
      true,
    );
    await store.addAnnotation({
      slug: 'salario-preco-e-lucro',
      title: 'Salário, Preço e Lucro',
      href: '/estudo/salario-preco-e-lucro/',
      quote: 'força de trabalho',
      note: 'Diferenciar trabalho e força de trabalho.',
      color: 'verde',
    });

    const json = await store.exportBackupJson();
    const parsed = parseStudyBackupJson(json);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.data.version).toBe(1);
      expect(parsed.data.progress).toHaveLength(1);
      expect(parsed.data.annotations).toHaveLength(1);
    }

    const md = await store.exportNotesMarkdown();
    expect(md).toContain('# Caderno de Estudos — Estude Marxismo');
    expect(md).toContain('- [x] **Salário, Preço e Lucro**');
    expect(md).toContain('> "força de trabalho"');
    expect(md).toContain('Diferenciar trabalho e força de trabalho.');

    // Rejeita JSON malformado ou schema inválido
    expect(parseStudyBackupJson('{invalido').ok).toBe(false);
    expect(
      parseStudyBackupJson(JSON.stringify({ version: 99, source: 'outro', progress: [] })).ok,
    ).toBe(false);

    // Limpa tudo
    await store.clearAllLocalData();
    expect(await store.getAllProgress()).toHaveLength(0);
    expect(await store.getAllAnnotations()).toHaveLength(0);
    expect(window.localStorage.getItem(LAST_READ_STORAGE_KEY)).toBeNull();
    expect(window.localStorage.getItem(STUDY_FALLBACK_STORAGE_KEY)).toBeNull();

    // Reimporta o backup salvo anteriormente
    const restored = await store.importBackupJson(json, 'replace');
    expect(restored).toEqual({
      ok: true,
      importedProgress: 1,
      importedAnnotations: 1,
    });
    expect((await store.getAllProgress())[0]?.completed).toBe(true);
    expect((await store.getAllAnnotations())[0]?.note).toContain('Diferenciar trabalho');
  });

  it('formata Markdown limpo quando não há leituras nem anotações', () => {
    const emptyMd = formatStudyNotebookMarkdown([], [], '2026-12-13T12:00:00.000Z');
    expect(emptyMd).toContain('Nenhum texto registrado ainda');
    expect(emptyMd).toContain('Nenhum grifo ou nota pessoal registrada ainda');
  });
});

describe('Texto Original (ParallelTextToggle)', () => {
  it('detecta trechos originais no artigo, alterna Exibir Original e persiste no localStorage', () => {
    document.body.innerHTML = `
      <article id="texto-estudo">
        <div class="parallel-passage" data-parallel-passage>
          <div class="parallel-pt"><p>Texto em português</p></div>
          <aside class="parallel-original" data-parallel-original lang="de"><p>Originaltext</p></aside>
        </div>
      </article>
    `;

    expect(readParallelMode(window.localStorage)).toBe('pt');
    saveParallelMode('side-by-side', window.localStorage);
    expect(readParallelMode(window.localStorage)).toBe('side-by-side');

    render(<ParallelTextToggle />);
    const toggleBtn = screen.getByRole('button', { name: /Ocultar Original/i });
    expect(toggleBtn.dataset.showingOriginal).toBe('true');

    const article = document.getElementById('texto-estudo')!;
    expect(article.dataset.parallelMode).toBe('side-by-side');

    fireEvent.click(toggleBtn);
    expect(toggleBtn.textContent).toContain('Exibir Original');
    expect(toggleBtn.dataset.showingOriginal).toBe('false');
    expect(article.dataset.parallelMode).toBe('pt');
    expect(window.localStorage.getItem(PARALLEL_MODE_STORAGE_KEY)).toBe('pt');

    fireEvent.click(toggleBtn);
    expect(toggleBtn.textContent).toContain('Ocultar Original');
    expect(toggleBtn.dataset.showingOriginal).toBe('true');
    expect(article.dataset.parallelMode).toBe('side-by-side');
    expect(window.localStorage.getItem(PARALLEL_MODE_STORAGE_KEY)).toBe('side-by-side');
  });
});
