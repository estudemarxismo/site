import { describe, it, expect, beforeEach } from 'vitest';
import {
  LAST_SECTION_STORAGE_KEY,
  readLastSection,
  saveLastSection,
} from '../../src/lib/last-section';

const IDS = ['a', 'b', 'c'];

describe('last-section', () => {
  beforeEach(() => window.localStorage.clear());

  it('retorna null sem valor salvo', () => {
    expect(readLastSection(IDS)).toBeNull();
  });

  it('salva e lê uma seção válida', () => {
    expect(saveLastSection('b')).toBe(true);
    expect(window.localStorage.getItem(LAST_SECTION_STORAGE_KEY)).toBe('b');
    expect(readLastSection(IDS)).toBe('b');
  });

  it('ignora valores inválidos', () => {
    window.localStorage.setItem(LAST_SECTION_STORAGE_KEY, 'x');
    expect(readLastSection(IDS)).toBeNull();
  });

  it('não lança quando o storage falha', () => {
    const broken = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
    };
    expect(readLastSection(IDS, broken)).toBeNull();
    expect(saveLastSection('a', broken)).toBe(false);
  });
});
