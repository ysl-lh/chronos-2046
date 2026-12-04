import type { BeatId } from '../script';

export type CityField = 'medicine' | 'science' | 'environment' | 'technology';

export interface Hologram {
  field: CityField;
  real: string;
  fiction: string;
}

export const HOLOGRAMS: Hologram[] = [
  { field: 'medicine', real: 'crispr', fiction: 'bioprint' },
  { field: 'science', real: 'jwst', fiction: 'ringhabitat' },
  { field: 'environment', real: 'solar', fiction: 'sahel' },
  { field: 'technology', real: 'transformer', fiction: 'robots' },
];

export const FOCUS: Partial<Record<BeatId, CityField>> = { sahel: 'environment', robots: 'technology', bioprint: 'medicine' };

export const GROUND = -1.6;
export const SHORE = -6.5;
export const SUN_DIR: [number, number, number] = [-0.35, 0.08, -0.93];
export const PALETTE = { zenith: '#0c2f5e', mid: '#3a78b0', horizon: '#e8a97f', sun: '#ffcf8a', sea: '#0a3f58' };

export interface Spire {
  x: number;
  z: number;
  h: number;
  w: number;
  turn: number;
}

export const SPIRES: Spire[] = [
  { x: 14, z: -62, h: 44, w: 2.3, turn: 0.4 },
  { x: 3, z: -72, h: 34, w: 1.9, turn: 1.2 },
  { x: 25, z: -53, h: 30, w: 1.8, turn: 2.1 },
  { x: -3, z: -58, h: 24, w: 1.6, turn: 0.9 },
  { x: 31, z: -79, h: 38, w: 2.1, turn: 2.8 },
  { x: 17, z: -91, h: 50, w: 2.6, turn: 1.7 },
];

export const BRIDGES: [number, number, number][] = [
  [0, 2, 17],
  [0, 1, 22],
  [0, 3, 12],
  [4, 5, 27],
  [0, 4, 31],
];

export const shortTitle = (title: string) => title.split(/ — |, | \(/)[0].trim();

export function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
