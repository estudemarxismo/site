import { describe, expect, it } from 'vitest';
import { getAppVersion } from '../../src/lib/app-version';

const NOW = new Date('2026-12-16T18:00:00Z');

describe('getAppVersion — metadados de build do rodapé', () => {
  it('usa os três valores injetados pelo pipeline (nada hardcoded)', () => {
    const info = getAppVersion(
      {
        PUBLIC_APP_VERSION: '0.1.0',
        PUBLIC_COMMIT_SHA: '8c11ce3abcdef0123456789',
        PUBLIC_BUILT_AT: '2026-12-16T18:34:00Z',
      },
      NOW,
    );

    expect(info.version).toBe('0.1.0');
    expect(info.sha).toBe('8c11ce3');
    expect(info.builtAtIso).toBe('2026-12-16T18:34:00Z');
    expect(info.label).toBe('v0.1.0 · 8c11ce3 · 16/12/2026 15:34');
    expect(info.title).toContain('commit 8c11ce3');
    expect(info.href).toBe('https://github.com/estudemarxismo/site/commit/8c11ce3');
  });

  it('normaliza o SHA para 7 caracteres minúsculos', () => {
    const info = getAppVersion({ PUBLIC_COMMIT_SHA: 'ABCDEF1234567' }, NOW);
    expect(info.sha).toBe('abcdef1');
  });

  it('formata a data em pt-BR no fuso de Brasília (UTC-3)', () => {
    const info = getAppVersion({ PUBLIC_BUILT_AT: '2026-01-02T03:00:00Z' }, NOW);
    expect(info.label).toContain('02/01/2026 00:00');
    expect(info.title).toContain('build 2026-01-02T03:00:00Z');
  });

  it('cai em fallbacks dev/local/timestamp quando o ambiente está vazio', () => {
    const info = getAppVersion({}, NOW);

    expect(info.version).toBe('dev');
    expect(info.sha).toBe('local');
    expect(info.builtAtIso).toBe(NOW.toISOString());
    expect(info.label).toBe('dev · local · 16/12/2026 15:00');
    expect(info.href).toBeNull();
  });

  it('não prefixa "v" em fallbacks não-semver', () => {
    const info = getAppVersion({ PUBLIC_APP_VERSION: 'dev' }, NOW);
    expect(info.label.startsWith('dev ')).toBe(true);
  });

  it('ignora valores inválidos (SHA não-hex, data não-ISO)', () => {
    const info = getAppVersion(
      { PUBLIC_COMMIT_SHA: 'não-é-sha', PUBLIC_BUILT_AT: 'data-invalida' },
      NOW,
    );

    expect(info.sha).toBe('local');
    expect(info.builtAtIso).toBe(NOW.toISOString());
    expect(info.href).toBeNull();
  });

  it('trata strings só com espaços como ausentes', () => {
    const info = getAppVersion(
      { PUBLIC_APP_VERSION: '  ', PUBLIC_COMMIT_SHA: '  ', PUBLIC_BUILT_AT: '  ' },
      NOW,
    );
    expect(info.version).toBe('dev');
    expect(info.sha).toBe('local');
  });
});
