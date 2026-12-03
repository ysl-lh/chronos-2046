import { TOUR_STOPS } from './exhibits';

export type TourStepDef = { kind: 'welcome' } | { kind: 'exhibit'; id: string } | { kind: 'finale' };

export const TOUR: TourStepDef[] = [{ kind: 'welcome' }, ...TOUR_STOPS.map((id): TourStepDef => ({ kind: 'exhibit', id })), { kind: 'finale' }];
