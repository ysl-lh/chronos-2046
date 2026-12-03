import { EXHIBITS, EXHIBIT_BY_ID, REQUIRED_MEMORIES, WINGS } from '../data/exhibits';
import type { WingId } from '../data/types';

export interface Progress {
  discovered: string[];
  solved: WingId[];
  endingSeen: boolean;
}

export const emptyProgress = (): Progress => ({ discovered: [], solved: [], endingSeen: false });

export function discover(p: Progress, id: string): { progress: Progress; isNew: boolean } {
  if (!EXHIBIT_BY_ID[id] || p.discovered.includes(id)) return { progress: p, isNew: false };
  return { progress: { ...p, discovered: [...p.discovered, id] }, isNew: true };
}

export function solve(p: Progress, wing: WingId): Progress {
  return p.solved.includes(wing) ? p : { ...p, solved: [...p.solved, wing] };
}

export const isPortalUnlocked = (p: Progress) => p.discovered.length >= REQUIRED_MEMORIES;

export const memoriesMissing = (p: Progress) => Math.max(0, REQUIRED_MEMORIES - p.discovered.length);

export function wingProgress(p: Progress, wing: WingId) {
  const all = EXHIBITS.filter((e) => e.wing === wing);
  return { found: all.filter((e) => p.discovered.includes(e.id)).length, total: all.length };
}

export const tourOrder = () => [...EXHIBITS].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));

export function nextTourStop(p: Progress) {
  return tourOrder().find((e) => !p.discovered.includes(e.id)) ?? null;
}

export type Objective =
  | { kind: 'start' }
  | { kind: 'wing'; wing: WingId }
  | { kind: 'portal' }
  | { kind: 'done' };

export function nextObjective(p: Progress, currentWing: WingId | null): Objective {
  if (p.endingSeen && p.discovered.length === EXHIBITS.length) return { kind: 'done' };
  if (isPortalUnlocked(p) && !p.endingSeen) return { kind: 'portal' };
  if (p.discovered.length === 0 && !currentWing) return { kind: 'start' };
  const open = WINGS.filter((w) => {
    const wp = wingProgress(p, w);
    return wp.found < wp.total;
  });
  if (open.length === 0) return { kind: 'done' };
  if (currentWing && open.includes(currentWing)) return { kind: 'wing', wing: currentWing };
  return { kind: 'wing', wing: open[0] };
}

export function sanitizeProgress(raw: unknown): Progress {
  const p = emptyProgress();
  if (!raw || typeof raw !== 'object') return p;
  const r = raw as Partial<Progress>;
  if (Array.isArray(r.discovered)) p.discovered = [...new Set(r.discovered.filter((id) => typeof id === 'string' && EXHIBIT_BY_ID[id]))];
  if (Array.isArray(r.solved)) p.solved = [...new Set(r.solved.filter((w): w is WingId => WINGS.includes(w as WingId)))];
  p.endingSeen = r.endingSeen === true;
  return p;
}
