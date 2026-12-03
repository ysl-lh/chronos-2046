import { create } from 'zustand';
import { loadFonts } from '../fonts';
import { useGame } from '../store/useGame';
import { ALL_PATTERNS, getTexture } from '../world/textures';

export type Step = 'fonts' | 'engine' | 'textures' | 'shaders';
export const STEPS: Step[] = ['fonts', 'engine', 'textures', 'shaders'];

interface LoaderState {
  done: Record<Step, boolean>;
  mark: (s: Step) => void;
}

export const useLoader = create<LoaderState>((set) => ({
  done: { fonts: false, engine: false, textures: false, shaders: false },
  mark: (s) => set((st) => ({ done: { ...st.done, [s]: true } })),
}));

export const loadMuseum = () => import('./MuseumScene');

let started = false;

export function startLoading(webgl: boolean) {
  if (started) return;
  started = true;
  const { mark } = useLoader.getState();
  Promise.race([loadFonts(useGame.getState().settings.lang === 'ar'), new Promise((r) => setTimeout(r, 4000))]).then(() => mark('fonts'));
  loadMuseum().then(
    () => mark('engine'),
    () => mark('engine'),
  );
  const queue = [...ALL_PATTERNS];
  const next = () => {
    const p = queue.shift();
    if (!p) return mark('textures');
    getTexture(p, 1);
    setTimeout(next, 0);
  };
  setTimeout(next, 0);
  if (!webgl) mark('shaders');
}

export const progressOf = (done: Record<Step, boolean>) => STEPS.filter((s) => done[s]).length / STEPS.length;
