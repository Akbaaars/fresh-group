export const snappyEase = [0.2, 0, 0, 1] as const;

export const spring = { type: 'spring', stiffness: 420, damping: 34 } as const;

export const tap = { scale: 0.97 } as const;

export const quick = { duration: 0.14, ease: snappyEase } as const;

export const smooth = { duration: 0.24, ease: snappyEase } as const;
