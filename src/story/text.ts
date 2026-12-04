import type { Lang } from '../data/types';
import { useLang } from '../i18n';
import type { CityField } from './city/data';
import type { EraId } from './eras';
import type { Attention, LabId } from './lab/labs';
import type { BeatId, Question, Speaker, StoryQuestion } from './script';
import { ar } from './text/ar';
import { en } from './text/en';
import { fr } from './text/fr';

export interface StoryText {
  ui: {
    adventure: string;
    adventureDesc: string;
    resume: string;
    next: string;
    back: string;
    discover: string;
    replay: string;
    skip: string;
    skipAnim: string;
    arriving: string;
    home: string;
    voiceOn: string;
    voiceOff: string;
    voiceSetting: string;
    voiceMissing: string;
    novaMemory: string;
    ask: string;
    remembered: string;
    learnMore: string;
    enterMuseum: string;
    replayStory: string;
    accessible: string;
    step: string;
    promptLabel: string;
    fictionAnswer: string;
    rememberLine: string;
    kind: Record<'story' | 'real' | 'fiction' | 'between', string>;
    timeNav: Record<'label' | 'past' | 'present' | 'future' | 'museum', string>;
  };
  speakers: Record<Speaker, string>;
  eras: Record<EraId, string>;
  lines: Record<BeatId, string>;
  questions: Record<Question, string>;
  answers: Record<StoryQuestion, string>;
  city: {
    fields: Record<CityField, string>;
    describe: string;
  };
  lab: {
    who: string;
    experiment: string;
    future: string;
    locked: string;
    recover: string;
    plant: string;
    planted: string;
    guide: string;
    strand: string;
    rnaNote: string;
    houses: string;
    fold: string;
    hint: string;
    countries: string[];
  };
  labs: Record<LabId, LabText>;
  attention: Attention;
}

export interface LabText {
  who: string;
  task: string;
  done: string;
  wrong: string;
  future: string;
}

export const STORY_TEXT: Record<Lang, StoryText> = { fr, en, ar };

export const useStoryText = (): StoryText => STORY_TEXT[useLang()];
