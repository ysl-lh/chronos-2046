export const FADE_START = 1.6;
export const FADE_END = 11;
export const FRAGMENT_GAP = 1.05;
export const FRAGMENT_FIRST = 3.2;
export const FRAGMENT_BURN = 1.5;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * t * (t * (t * 6 - 15) + 10);
};

export const fadeAt = (t: number) => smooth((t - FADE_START) / (FADE_END - FADE_START));

export const vanishAt = (i: number) => FRAGMENT_FIRST + i * FRAGMENT_GAP;

export const burnAt = (i: number, t: number) => smooth((t - vanishAt(i)) / FRAGMENT_BURN);
