import { describe, expect, it } from 'vitest';
import { EXHIBITS, NAV_ORDER, QUIZ_EXHIBIT, TOUR_IDS, TOUR_STOPS, TOURS, WINGS } from '../../src/data/exhibits';
import { TOUR, tourOf } from '../../src/data/tour';
import { isWalkable } from '../../src/player/collision';
import { exhibitView, findPath, lobbyView, portalView, quizView, wingView } from '../../src/player/navigation';
import { SPAWN } from '../../src/world/layout';

const start = { x: SPAWN.x, z: SPAWN.z };

describe('click navigation', () => {
  it('reaches every exhibit viewpoint from the lobby', () => {
    for (const e of EXHIBITS) {
      const v = exhibitView(e.id);
      const path = findPath(start, v);
      expect(path, e.id).not.toBeNull();
      expect(isWalkable(path![path!.length - 1]), e.id).toBe(true);
    }
  });

  it('reaches wings, quiz terminals, lobby and portal', () => {
    for (const w of WINGS) {
      expect(findPath(start, wingView(w)), w).not.toBeNull();
      expect(findPath(start, quizView(w)), `quiz ${w}`).not.toBeNull();
    }
    expect(findPath(start, portalView())).not.toBeNull();
    expect(findPath(exhibitView('falcon'), lobbyView())).not.toBeNull();
  });

  it('crosses wings between distant exhibits', () => {
    expect(findPath(exhibitView('crispr'), exhibitView('ringhabitat'))).not.toBeNull();
  });
});

describe('guided tour data', () => {
  it('has a welcome, 14 exhibits and a finale', () => {
    expect(TOUR).toHaveLength(TOUR_STOPS.length + 2);
    expect(TOUR[0].kind).toBe('welcome');
    expect(TOUR[TOUR.length - 1].kind).toBe('finale');
  });

  it('only visits known exhibits, covering every wing and collection', () => {
    const ids = new Set(EXHIBITS.map((e) => e.id));
    TOUR_STOPS.forEach((id) => expect(ids.has(id), id).toBe(true));
    const stops = TOUR_STOPS.map((id) => EXHIBITS.find((e) => e.id === id)!);
    expect(new Set(stops.map((e) => e.wing)).size).toBe(WINGS.length);
    expect(new Set(stops.map((e) => e.collection ?? 'permanent'))).toEqual(new Set(['permanent', 'ephemeral', 'curious']));
    expect(TOUR_STOPS.length).toBe(14);
  });

  it('navigation order lists every exhibit once and quiz hints exist', () => {
    expect(new Set(NAV_ORDER).size).toBe(EXHIBITS.length);
    Object.values(QUIZ_EXHIBIT).forEach((id) => expect(NAV_ORDER).toContain(id));
  });
});

describe('guided routes', () => {
  it('every route visits known exhibits once, between a welcome and a finale', () => {
    const ids = new Set(EXHIBITS.map((e) => e.id));
    for (const id of TOUR_IDS) {
      expect(TOURS[id].length, id).toBeGreaterThanOrEqual(4);
      expect(new Set(TOURS[id]).size, id).toBe(TOURS[id].length);
      TOURS[id].forEach((e) => expect(ids.has(e), `${id}:${e}`).toBe(true));
      const steps = tourOf(id);
      expect(steps[0].kind).toBe('welcome');
      expect(steps[steps.length - 1].kind).toBe('finale');
    }
  });
});
