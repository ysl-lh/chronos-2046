import { TOURS, type TourId } from './exhibits';

export type TourStepDef = { kind: 'welcome' } | { kind: 'exhibit'; id: string } | { kind: 'finale' };

const cache = new Map<TourId, TourStepDef[]>();

export function tourOf(id: TourId): TourStepDef[] {
  let steps = cache.get(id);
  if (!steps) {
    steps = [{ kind: 'welcome' }, ...TOURS[id].map((e): TourStepDef => ({ kind: 'exhibit', id: e })), { kind: 'finale' }];
    cache.set(id, steps);
  }
  return steps;
}

export const TOUR = tourOf('grand');
