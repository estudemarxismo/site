export const BACK_TO_TOP_THRESHOLD_PX = 320;

export function shouldShowBackToTop(
  scrollY: number,
  thresholdPx: number = BACK_TO_TOP_THRESHOLD_PX,
): boolean {
  if (!Number.isFinite(scrollY) || scrollY < 0) return false;
  return scrollY >= thresholdPx;
}

export function resolveScrollTopBehavior(prefersReducedMotion: boolean): ScrollBehavior {
  return prefersReducedMotion ? 'auto' : 'smooth';
}
