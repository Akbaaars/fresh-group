import confetti from 'canvas-confetti';

export type CelebrationVariant = 'points' | 'freeship' | 'checkout';

function resolveThemeColors(): string[] {
  if (typeof window === 'undefined' || typeof document === 'undefined') return [];
  const styles = window.getComputedStyle(document.documentElement);
  const tokens = ['--fresh-600', '--brand-500', '--promo-600', '--fresh-400', '--brand-400'];
  return tokens
    .map((name) => styles.getPropertyValue(name).trim())
    .filter((value) => value.length > 0);
}

export function triggerCelebration(variant: CelebrationVariant): void {
  if (typeof window === 'undefined') return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const colors = resolveThemeColors();
  const baseOptions = {
    disableForReducedMotion: true,
    zIndex: 65,
    ...(colors.length > 0 ? { colors } : {}),
  };

  if (variant === 'checkout') {
    void confetti({
      ...baseOptions,
      particleCount: 64,
      spread: 72,
      startVelocity: 38,
      origin: { y: 0.65 },
    });
    return;
  }

  if (variant === 'freeship') {
    void confetti({
      ...baseOptions,
      particleCount: 38,
      spread: 56,
      startVelocity: 30,
      scalar: 0.88,
      origin: { y: 0.72 },
    });
    return;
  }

  void confetti({
    ...baseOptions,
    particleCount: 48,
    spread: 62,
    startVelocity: 34,
    scalar: 0.92,
    origin: { y: 0.68 },
  });
}
