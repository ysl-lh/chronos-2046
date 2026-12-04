import { EXHIBITS, EXHIBIT_BY_ID } from '../data/exhibits';

export const PLEDGE_MAX = 160;

const FUTURE = EXHIBITS.filter((e) => e.kind === 'fictional').map((e) => e.id);

export function anchorsOf(id: string): string[] {
  const meta = EXHIBIT_BY_ID[id];
  return meta?.kind === 'fictional' ? (meta.inspiredBy ?? []) : [];
}

export function stability(discovered: readonly string[], id: string): number {
  const anchors = anchorsOf(id);
  if (anchors.length === 0) return 1;
  return anchors.filter((a) => discovered.includes(a)).length / anchors.length;
}

export const haze = (stab: number) => 1 - Math.min(1, Math.max(0, stab));

export function memoryOf(discovered: readonly string[], ids: readonly string[]): number {
  return ids.length ? ids.reduce((sum, id) => sum + stability(discovered, id), 0) / ids.length : 1;
}

export const futureMemory = (discovered: readonly string[]) => memoryOf(discovered, FUTURE);

export function scramble(text: string, amount: number): string {
  if (amount <= 0) return text;
  return [...text].map((ch, i) => (ch.trim() && ((i * 2654435761) >>> 0) % 1000 < amount * 1000 ? '·' : ch)).join('');
}

export function sanitizePledge(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const clean = [...raw].map((ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch)).join('');
  return [...clean.replace(/\s+/g, ' ').trim()].slice(0, PLEDGE_MAX).join('');
}
