import { describe, it, expect } from 'vitest';
import {
  BACK_TO_TOP_THRESHOLD_PX,
  resolveScrollTopBehavior,
  shouldShowBackToTop,
} from '../../src/lib/back-to-top';

describe('back-to-top', () => {
  it('fica oculto no topo e ativa após ultrapassar o limiar de rolagem', () => {
    expect(shouldShowBackToTop(0)).toBe(false);
    expect(shouldShowBackToTop(120)).toBe(false);
    expect(shouldShowBackToTop(BACK_TO_TOP_THRESHOLD_PX - 1)).toBe(false);
    expect(shouldShowBackToTop(BACK_TO_TOP_THRESHOLD_PX)).toBe(true);
    expect(shouldShowBackToTop(900)).toBe(true);
  });

  it('trata valores inválidos ou negativos com segurança', () => {
    expect(shouldShowBackToTop(-10)).toBe(false);
    expect(shouldShowBackToTop(Number.NaN)).toBe(false);
  });

  it('respeita prefers-reduced-motion na rolagem ao topo', () => {
    expect(resolveScrollTopBehavior(false)).toBe('smooth');
    expect(resolveScrollTopBehavior(true)).toBe('auto');
  });
});
