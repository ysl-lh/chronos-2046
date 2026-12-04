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

export const shortTitle = (title: string) => title.split(/ — |, | \(/)[0].trim();

export function rng(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
