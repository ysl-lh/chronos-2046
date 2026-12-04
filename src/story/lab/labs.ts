import type { BeatId } from '../script';

export const LAB_IDS = ['greenwall', 'crispr', 'transformer', 'solar', 'alphafold'] as const satisfies readonly BeatId[];

export type LabId = (typeof LAB_IDS)[number];
export type LabKind = 'plant' | 'choose' | 'fold';

export const isLab = (id: string | undefined): id is LabId => !!id && (LAB_IDS as readonly string[]).includes(id);

export const DOCK_MIN_WIDTH = 1024;
export const DOCK_QUERY = `(min-width: ${DOCK_MIN_WIDTH}px) and (min-aspect-ratio: 11/10)`;
export const isDocked = (width: number, height: number) => width >= DOCK_MIN_WIDTH && width / height >= 1.1;

export const SAHEL_COUNTRIES = 11;

export const DNA_CHUNKS = ['ATGCAT', 'GGCTAA', 'GGCTTA', 'CCGATG'];
export const GUIDE_RNA = 'GGCUUA';
export const toDna = (rna: string) => rna.replace(/U/g, 'T');

export const SOLAR_DROP = 0.89;
export const SOLAR_HOUSES = [2, 5, 9];

export const FOLD_GOAL = 100;
export const PROTEIN_LENGTH = 40;

export function foldAt(progress: number, bead: number): number {
  const x = Math.max(0, Math.min(1, progress * 1.5 - (bead / (PROTEIN_LENGTH - 1)) * 0.5));
  return x * x * (3 - 2 * x);
}

export const litHouses = (value: number, done: boolean) => (done ? SOLAR_HOUSES[SOLAR_HOUSES.length - 1] : value >= 0 ? SOLAR_HOUSES[value] : 1);

export interface Attention {
  tokens: string[];
  focus: number;
  options: number[];
  answer: number;
}

export const LAB_KIND: Record<LabId, LabKind> = {
  greenwall: 'plant',
  crispr: 'choose',
  transformer: 'choose',
  solar: 'choose',
  alphafold: 'fold',
};

export function labGoal(id: LabId, attention: Attention): number {
  switch (id) {
    case 'greenwall':
      return SAHEL_COUNTRIES;
    case 'crispr':
      return DNA_CHUNKS.indexOf(toDna(GUIDE_RNA));
    case 'transformer':
      return attention.answer;
    case 'solar':
      return SOLAR_HOUSES.indexOf(Math.round(1 / (1 - SOLAR_DROP)));
    case 'alphafold':
      return FOLD_GOAL;
  }
}

export const labStart = (kind: LabKind) => (kind === 'choose' ? -1 : 0);

export interface LabProgress {
  value: number;
  done: boolean;
  misses: number[];
}

export function attempt(kind: LabKind, goal: number, state: LabProgress, value: number): LabProgress {
  if (state.done) return state;
  if (kind === 'choose')
    return value === goal ? { ...state, value, done: true } : { ...state, value, misses: state.misses.includes(value) ? state.misses : [...state.misses, value] };
  const v = Math.max(0, Math.min(goal, Math.round(value)));
  return { ...state, value: v, done: v >= goal };
}

export const HINT_AFTER = 2;
export const showHint = (p: LabProgress) => !p.done && p.misses.length >= HINT_AFTER;

export function attentionWeights(a: Attention, value: number, done: boolean): number[] {
  return a.tokens.map((_, i) => {
    if (i === a.focus) return 0;
    if (done) return i === a.answer ? 1 : i === a.tokens.length - 1 ? 0.55 : 0.08;
    if (value >= 0) return i === value ? 0.8 : 0.12;
    return a.options.includes(i) ? 0.35 : 0.15;
  });
}
