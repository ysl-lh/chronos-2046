import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Lang, WingId } from '../data/types';
import { discover, emptyProgress, sanitizeProgress, solve, type Progress } from './progress';

export type Screen = 'intro' | 'museum' | 'accessible' | 'ending';
export type Panel = 'exhibit' | 'journal' | 'timeline' | 'challenges' | 'quiz' | 'settings' | 'help' | 'pause' | 'reset' | null;
export type Quality = 'low' | 'medium' | 'high';

export interface Settings {
  quality: Quality;
  reducedMotion: boolean;
  sensitivity: number;
  invertY: boolean;
  sound: boolean;
  volume: number;
  lang: Lang;
  hints: boolean;
  minimap: boolean;
}

export type Focus = { kind: 'exhibit'; id: string } | { kind: 'quiz'; wing: WingId } | { kind: 'portal' } | null;

interface Toast {
  key: number;
  exhibitId: string;
}

interface GameState {
  screen: Screen;
  panel: Panel;
  stack: Panel[];
  exhibitId: string | null;
  quizWing: WingId | null;
  focus: Focus;
  currentWing: WingId | null;
  tour: boolean;
  toast: Toast | null;
  pulse: number;
  locked: boolean;
  travelling: boolean;
  webgl: boolean;
  settings: Settings;
  progress: Progress;
  setScreen: (s: Screen) => void;
  openPanel: (p: Panel) => void;
  closePanel: () => void;
  openExhibit: (id: string, opts?: { discover?: boolean }) => void;
  openQuiz: (wing: WingId) => void;
  recover: (id: string) => boolean;
  solveQuiz: (wing: WingId) => void;
  finishEnding: () => void;
  resetProgress: () => void;
  updateSettings: (s: Partial<Settings>) => void;
  setFocus: (f: Focus) => void;
  setCurrentWing: (w: WingId | null) => void;
  setTour: (on: boolean) => void;
  setLocked: (l: boolean) => void;
  setTravelling: (t: boolean) => void;
  setWebgl: (ok: boolean) => void;
  dismissToast: () => void;
}

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const detectLang = (): Lang => {
  if (typeof navigator === 'undefined') return 'en';
  const l = navigator.language?.slice(0, 2);
  return l === 'fr' || l === 'ar' ? l : 'en';
};

const isCoarse = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

export const defaultSettings = (): Settings => ({
  quality: isCoarse() ? 'low' : 'medium',
  reducedMotion: prefersReducedMotion(),
  sensitivity: 1,
  invertY: false,
  sound: true,
  volume: 0.6,
  lang: detectLang(),
  hints: true,
  minimap: true,
});

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      screen: 'intro',
      panel: null,
      stack: [],
      exhibitId: null,
      quizWing: null,
      focus: null,
      currentWing: null,
      tour: false,
      toast: null,
      pulse: 0,
      locked: false,
      travelling: false,
      webgl: true,
      settings: defaultSettings(),
      progress: emptyProgress(),
      setScreen: (screen) => set({ screen, panel: screen === 'museum' ? 'pause' : null, stack: [], focus: null, travelling: false }),
      openPanel: (panel) => set((s) => (s.panel === panel ? {} : { panel, stack: s.panel ? [...s.stack, s.panel] : s.stack })),
      closePanel: () => set((s) => ({ panel: s.stack[s.stack.length - 1] ?? null, stack: s.stack.slice(0, -1) })),
      openExhibit: (id, opts) => {
        if (opts?.discover !== false) get().recover(id);
        set({ exhibitId: id });
        get().openPanel('exhibit');
      },
      openQuiz: (wing) => {
        set({ quizWing: wing });
        get().openPanel('quiz');
      },
      recover: (id) => {
        const { progress, isNew } = discover(get().progress, id);
        if (isNew) set((s) => ({ progress, toast: { key: Date.now(), exhibitId: id }, pulse: s.pulse + 1 }));
        return isNew;
      },
      solveQuiz: (wing) => set((s) => ({ progress: solve(s.progress, wing) })),
      finishEnding: () => set((s) => ({ progress: { ...s.progress, endingSeen: true } })),
      resetProgress: () => set({ progress: emptyProgress(), tour: false, toast: null }),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setFocus: (focus) => {
        const f = get().focus;
        if (f === focus) return;
        if (f && focus && f.kind === focus.kind && JSON.stringify(f) === JSON.stringify(focus)) return;
        set({ focus });
      },
      setCurrentWing: (currentWing) => {
        if (get().currentWing !== currentWing) set({ currentWing });
      },
      setTour: (tour) => set({ tour }),
      setLocked: (locked) => set({ locked }),
      setTravelling: (travelling) => set({ travelling, panel: null, stack: [], focus: null }),
      setWebgl: (webgl) => set({ webgl }),
      dismissToast: () => set({ toast: null }),
    }),
    {
      name: 'chronos-2046',
      version: 1,
      partialize: (s) => ({ settings: s.settings, progress: s.progress, tour: s.tour }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>;
        return {
          ...current,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          progress: sanitizeProgress(p.progress),
          tour: p.tour === true,
        };
      },
    },
  ),
);
