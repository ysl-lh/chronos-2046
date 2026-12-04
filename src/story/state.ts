import { LEADS_TO } from '../data/exhibits';
import type { Emotion } from '../nova/emotion';
import { memoryOf } from '../store/memory';
import { clampStep, FUTURE_EXHIBITS, STORY } from './script';

const MEET = STORY.findIndex((b) => b.id === 'meet');
const FLOOR = 0.12;

export const restoration = (discovered: readonly string[]) => memoryOf(discovered, FUTURE_EXHIBITS);

export const remembers = (id: string) => (LEADS_TO[id] ?? []).filter((f) => FUTURE_EXHIBITS.includes(f));

export const memoryLevel = (r: number) => FLOOR + (1 - FLOOR) * r;

export interface NovaState {
  visible: boolean;
  restore: number;
  emotion: Emotion;
}

function searching(r: number): Emotion {
  if (r < 0.2) return 'worried';
  return r < 0.6 ? 'curious' : 'calm';
}

export function novaState(step: number, discovered: readonly string[], solved = false): NovaState {
  const i = clampStep(step);
  const beat = STORY[i];
  const r = restoration(discovered);
  const restore = beat.era === 'future' || i <= MEET + FUTURE_EXHIBITS.length + 1 ? 1 : memoryLevel(r);
  const found = beat.exhibit ? discovered.includes(beat.exhibit) : false;
  const emotion: Emotion = beat.mood ?? (beat.discover ? (found ? 'joy' : solved ? 'amazed' : searching(r)) : restore < 0.5 ? 'fading' : 'calm');
  return { visible: i >= MEET && beat.special !== 'finale', restore, emotion };
}
