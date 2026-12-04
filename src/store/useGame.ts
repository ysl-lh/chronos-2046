import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { TOURS, type TourId } from '../data/exhibits';
import type { Lang, WingId } from '../data/types';
import { sanitizePledge } from './memory';
import { discover, emptyProgress, sanitizeProgress, solve, type Progress } from './progress';

export type Screen = 'intro' | 'story' | 'museum' | 'accessible' | 'ending';
export type Panel = 'exhibit' | 'journal' | 'timeline' | 'challenges' | 'quiz' | 'settings' | 'help' | 'pause' | 'reset' | 'map' | 'onboarding' | null;
export type Quality = 'auto' | 'low' | 'medium' | 'high';
export type EffectiveQuality = Exclude<Quality, 'auto'>;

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
  fps: boolean;
  memoryFade: boolean;
  voice: boolean;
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
  hover: Focus;
  currentWing: WingId | null;
  /** Wing whose entrance is asking the visitor for confirmation. */
  gate: WingId | null;
  /** Wing the visitor agreed to enter; asked again after returning to the hall. */
  gateOpen: WingId | null;
  tour: boolean;
  tourStep: number;
  tourId: TourId;
  navIndex: number;
  navBusy: boolean;
  onboarded: boolean;
  jury: boolean;
  juryBackup: Progress | null;
  pledge: string;
  pledgeBackup: string | null;
  toast: Toast | null;
  pulse: number;
  locked: boolean;
  travelling: boolean;
  webgl: boolean;
  contextLost: boolean;
  fontsRev: number;
  autoQuality: EffectiveQuality;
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
  setPledge: (text: string) => void;
  setStoryStep: (n: number) => void;
  updateSettings: (s: Partial<Settings>) => void;
  setFocus: (f: Focus) => void;
  setHover: (f: Focus) => void;
  setCurrentWing: (w: WingId | null) => void;
  setGate: (w: WingId | null) => void;
  setGateOpen: (w: WingId | null) => void;
  setTour: (on: boolean, step?: number) => void;
  setTourStep: (n: number) => void;
  setTourId: (id: TourId) => void;
  setNavIndex: (n: number) => void;
  setNavBusy: (b: boolean) => void;
  setOnboarded: () => void;
  enterJury: () => void;
  exitJury: () => void;
  setLocked: (l: boolean) => void;
  setTravelling: (t: boolean) => void;
  setWebgl: (ok: boolean) => void;
  setContextLost: (lost: boolean) => void;
  bumpFonts: () => void;
  setAutoQuality: (q: EffectiveQuality) => void;
  dismissToast: () => void;
}

const prefersReducedMotion = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const isCoarse = () => typeof window !== 'undefined' && !!window.matchMedia?.('(pointer: coarse)').matches;

function initialAutoQuality(): EffectiveQuality {
  if (typeof navigator === 'undefined') return 'medium';
  const nav = navigator as Navigator & { deviceMemory?: number };
  if (isCoarse()) return 'low';
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 8;
  if (cores <= 4 || mem <= 4) return 'medium';
  return 'high';
}

export const defaultSettings = (): Settings => ({
  quality: 'auto',
  reducedMotion: prefersReducedMotion(),
  sensitivity: 1,
  invertY: false,
  sound: true,
  volume: 0.6,
  lang: 'fr',
  hints: true,
  minimap: true,
  fps: false,
  memoryFade: true,
  voice: true,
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
      hover: null,
      currentWing: null,
      gate: null,
      gateOpen: null,
      tour: false,
      tourStep: 0,
      tourId: 'grand',
      navIndex: -1,
      navBusy: false,
      onboarded: false,
      jury: false,
      juryBackup: null,
      pledge: '',
      pledgeBackup: null,
      toast: null,
      pulse: 0,
      locked: false,
      travelling: false,
      webgl: true,
      contextLost: false,
      fontsRev: 0,
      autoQuality: initialAutoQuality(),
      settings: defaultSettings(),
      progress: emptyProgress(),
      setScreen: (screen) => set({ screen, panel: null, stack: [], focus: null, hover: null, travelling: false, navBusy: false }),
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
      resetProgress: () => set({ progress: emptyProgress(), pledge: '', tour: false, tourStep: 0, toast: null, navIndex: -1 }),
      setPledge: (text) => set({ pledge: sanitizePledge(text) }),
      setStoryStep: (story) => set((s) => (s.progress.story === story ? {} : { progress: { ...s.progress, story: Math.max(0, story) } })),
      updateSettings: (patch) => set((s) => ({ settings: { ...s.settings, ...patch } })),
      setFocus: (focus) => {
        const f = get().focus;
        if (f === focus || JSON.stringify(f) === JSON.stringify(focus)) return;
        set({ focus });
      },
      setHover: (hover) => {
        if (JSON.stringify(get().hover) !== JSON.stringify(hover)) set({ hover });
      },
      setGate: (gate) => {
        if (get().gate !== gate) set({ gate });
      },
      setGateOpen: (gateOpen) => {
        if (get().gateOpen !== gateOpen) set({ gateOpen });
      },
      setCurrentWing: (currentWing) => {
        if (get().currentWing !== currentWing) set({ currentWing });
      },
      setTour: (tour, step) => set((s) => ({ tour, tourStep: step ?? s.tourStep })),
      setTourStep: (tourStep) => set({ tourStep }),
      setTourId: (tourId) => set((s) => (s.tourId === tourId ? {} : { tourId, tourStep: 0, tour: false })),
      setNavIndex: (navIndex) => set({ navIndex }),
      setNavBusy: (navBusy) => {
        if (get().navBusy !== navBusy) set({ navBusy });
      },
      setOnboarded: () => set({ onboarded: true }),
      enterJury: () =>
        set((s) => ({
          jury: true,
          juryBackup: s.jury ? s.juryBackup : s.progress,
          pledgeBackup: s.jury ? s.pledgeBackup : s.pledge,
          progress: emptyProgress(),
          pledge: '',
          tour: false,
          tourStep: 0,
        })),
      exitJury: () =>
        set((s) => ({
          jury: false,
          progress: s.juryBackup ?? s.progress,
          pledge: s.pledgeBackup ?? s.pledge,
          juryBackup: null,
          pledgeBackup: null,
          tour: false,
          tourStep: 0,
        })),
      setLocked: (locked) => set({ locked }),
      setTravelling: (travelling) => set({ travelling, panel: null, stack: [], focus: null }),
      setWebgl: (webgl) => set({ webgl }),
      setContextLost: (contextLost) => set({ contextLost }),
      bumpFonts: () => set((s) => ({ fontsRev: s.fontsRev + 1 })),
      setAutoQuality: (autoQuality) => set({ autoQuality }),
      dismissToast: () => set({ toast: null }),
    }),
    {
      name: 'chronos-2046',
      version: 2,
      partialize: (s) => ({
        settings: s.settings,
        progress: s.jury && s.juryBackup ? s.juryBackup : s.progress,
        pledge: s.jury ? (s.pledgeBackup ?? '') : s.pledge,
        tour: s.jury ? false : s.tour,
        tourStep: s.jury ? 0 : s.tourStep,
        tourId: s.tourId,
        onboarded: s.onboarded,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<GameState>;
        return {
          ...current,
          settings: { ...current.settings, ...(p.settings ?? {}) },
          progress: sanitizeProgress(p.progress),
          pledge: sanitizePledge(p.pledge),
          tour: p.tour === true,
          tourId: p.tourId && p.tourId in TOURS ? p.tourId : 'grand',
          tourStep: typeof p.tourStep === 'number' ? Math.max(0, Math.min(TOURS[p.tourId && p.tourId in TOURS ? p.tourId : 'grand'].length + 1, p.tourStep)) : 0,
          onboarded: p.onboarded === true,
        };
      },
    },
  ),
);

export const useQuality = (): EffectiveQuality => useGame((s) => (s.settings.quality === 'auto' ? s.autoQuality : s.settings.quality));
