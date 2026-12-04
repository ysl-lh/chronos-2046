import { EXHIBIT_BY_ID } from '../data/exhibits';
import type { Emotion } from '../nova/emotion';
import type { EraId } from './eras';

export type Speaker = 'narrator' | 'nova' | 'child';

export type StoryQuestion = 'who' | 'where' | 'why' | 'what' | 'help' | 'creator';
export type ExhibitQuestion = 'problem' | 'achievement' | 'impact' | 'real';
export type Question = StoryQuestion | ExhibitQuestion;

export type Special = 'prompt' | 'pledge' | 'finale';

export const BEAT_IDS = [
  'night', 'prompt', 'portal', 'meet',
  'sahel', 'robots', 'bioprint', 'farewell',
  'fading', 'rewind',
  'greenwall', 'crispr', 'transformer', 'solar', 'alphafold',
  'restored', 'reveal', 'pledge', 'finale',
] as const;

export type BeatId = (typeof BEAT_IDS)[number];

export interface Beat {
  id: BeatId;
  era: EraId;
  speaker: Speaker;
  mood?: Emotion;
  exhibit?: string;
  discover?: boolean;
  questions?: Question[];
  special?: Special;
}

const FUTURE_Q: Question[] = ['achievement', 'impact', 'real'];
const PAST_Q: Question[] = ['problem', 'achievement', 'impact'];

export const STORY: Beat[] = [
  { id: 'night', era: 'night', speaker: 'narrator' },
  { id: 'prompt', era: 'night', speaker: 'child', special: 'prompt' },
  { id: 'portal', era: 'portal', speaker: 'narrator' },
  { id: 'meet', era: 'future', speaker: 'nova', mood: 'joy', questions: ['who', 'where', 'why'] },
  { id: 'sahel', era: 'future', speaker: 'nova', mood: 'amazed', exhibit: 'sahel', questions: FUTURE_Q },
  { id: 'robots', era: 'future', speaker: 'nova', mood: 'curious', exhibit: 'robots', questions: FUTURE_Q },
  { id: 'bioprint', era: 'future', speaker: 'nova', mood: 'calm', exhibit: 'bioprint', questions: FUTURE_Q },
  { id: 'farewell', era: 'portal', speaker: 'nova', mood: 'worried' },
  { id: 'fading', era: 'faded', speaker: 'nova', mood: 'fading', questions: ['what', 'help'] },
  { id: 'rewind', era: 'past', speaker: 'nova', mood: 'worried' },
  { id: 'greenwall', era: 'past', speaker: 'nova', exhibit: 'greenwall', discover: true, questions: PAST_Q },
  { id: 'crispr', era: 'past', speaker: 'nova', exhibit: 'crispr', discover: true, questions: PAST_Q },
  { id: 'transformer', era: 'past', speaker: 'nova', exhibit: 'transformer', discover: true, questions: PAST_Q },
  { id: 'solar', era: 'past', speaker: 'nova', exhibit: 'solar', discover: true, questions: PAST_Q },
  { id: 'alphafold', era: 'past', speaker: 'nova', exhibit: 'alphafold', discover: true, questions: PAST_Q },
  { id: 'restored', era: 'dawn', speaker: 'nova', mood: 'joy' },
  { id: 'reveal', era: 'dawn', speaker: 'nova', mood: 'amazed', questions: ['creator'] },
  { id: 'pledge', era: 'dawn', speaker: 'nova', mood: 'calm', special: 'pledge' },
  { id: 'finale', era: 'dawn', speaker: 'narrator', special: 'finale' },
];

export const FUTURE_EXHIBITS = STORY.filter((b) => b.exhibit && !b.discover).map((b) => b.exhibit!);
export const PAST_EXHIBITS = STORY.filter((b) => b.discover).map((b) => b.exhibit!);

export const PULL_MS = 3400;

export const lastStep = STORY.length - 1;
export const clampStep = (n: number) => Math.max(0, Math.min(lastStep, Math.floor(n)));

export function yearOf(i: number): number {
  const beat = STORY[clampStep(i)];
  if (beat.era === 'future') return 2046;
  if (beat.era === 'portal') return beat.id === 'portal' ? 2046 : 2026;
  if (beat.era === 'past') return beat.exhibit ? EXHIBIT_BY_ID[beat.exhibit].year : 2006;
  return 2026;
}
