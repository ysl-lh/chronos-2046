export type Lang = 'en' | 'fr' | 'ar';
export type WingId = 'health' | 'energy' | 'technology' | 'space';
export type ExhibitKind = 'historical' | 'fictional';
export type Collection = 'permanent' | 'ephemeral' | 'curious';

export type ModelKey =
  | 'dna'
  | 'mrna'
  | 'protein'
  | 'bioprint'
  | 'nanoswarm'
  | 'greenwall'
  | 'battery'
  | 'solar'
  | 'desalination'
  | 'livingcity'
  | 'smartphone'
  | 'transformer'
  | 'quantum'
  | 'robot'
  | 'quantumnet'
  | 'rocket'
  | 'telescope'
  | 'helicopter'
  | 'marsbase'
  | 'ringhabitat'
  | 'fusion'
  | 'malaria'
  | 'highseas'
  | 'cathedral'
  | 'neanderthal'
  | 'solarplane'
  | 'goboard'
  | 'rover';

export interface Source {
  label: string;
  url: string;
}

export interface ExhibitMeta {
  id: string;
  wing: WingId;
  year: number;
  kind: ExhibitKind;
  model: ModelKey;
  sources: Source[];
  inspiredBy?: string[];
  collection?: Collection;
}

export interface ExhibitText {
  title: string;
  subtitle: string;
  problem: string;
  achievement: string;
  impact: string;
  memory: string;
}

export interface WingText {
  name: string;
  tagline: string;
}

export interface QuizText {
  question: string;
  options: [string, string, string];
  explanation: string;
}

export interface ContentPack {
  exhibits: Record<string, ExhibitText>;
  wings: Record<WingId, WingText>;
  quizzes: Record<WingId, QuizText>;
  ending: { title: string; lines: string[] };
  intro: string[];
}
