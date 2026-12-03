import { EXHIBITS, EXHIBIT_BY_ID } from '../data/exhibits';

export const FADE_SECONDS = 300;
export const BASE_HAZE = 0.3;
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

export const erosion = (seconds: number) => Math.min(1, Math.max(0, seconds) / FADE_SECONDS);

export const haze = (stab: number, seconds: number) => (1 - stab) * (BASE_HAZE + (1 - BASE_HAZE) * erosion(seconds));

export function futureMemory(discovered: readonly string[], seconds: number): number {
  return FUTURE.reduce((sum, id) => sum + 1 - haze(stability(discovered, id), seconds), 0) / FUTURE.length;
}

export function scramble(text: string, amount: number): string {
  if (amount <= 0) return text;
  return [...text].map((ch, i) => (ch.trim() && ((i * 2654435761) >>> 0) % 1000 < amount * 1000 ? '·' : ch)).join('');
}

export function sanitizePledge(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const clean = [...raw].map((ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? ' ' : ch)).join('');
  return [...clean.replace(/\s+/g, ' ').trim()].slice(0, PLEDGE_MAX).join('');
}

export const timeField = {
  start: null as number | null,
  seconds() {
    return this.start === null ? 0 : (performance.now() - this.start) / 1000;
  },
  begin() {
    this.start ??= performance.now();
  },
  advance(seconds: number) {
    this.start = (this.start ?? performance.now()) - seconds * 1000;
  },
};
