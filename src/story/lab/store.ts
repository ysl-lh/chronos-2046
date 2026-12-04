import { create } from 'zustand';
import { attempt, LAB_KIND, labStart, type LabId, type LabKind, type LabProgress } from './labs';

interface LabStore extends LabProgress {
  id: LabId | null;
  kind: LabKind;
  goal: number;
  begin: (id: LabId, goal: number, done: boolean) => void;
  attempt: (value: number) => void;
}

export const useLab = create<LabStore>((set, get) => ({
  id: null,
  kind: 'choose',
  goal: 0,
  value: -1,
  done: false,
  misses: [],
  begin: (id, goal, done) => {
    const kind = LAB_KIND[id];
    set({ id, kind, goal, done, misses: [], value: done ? goal : labStart(kind) });
  },
  attempt: (value) => {
    const s = get();
    set(attempt(s.kind, s.goal, s, value));
  },
}));
