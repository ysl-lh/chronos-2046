import { describe, expect, it } from 'vitest';
import { ar } from '../../src/data/content/ar';
import { en } from '../../src/data/content/en';
import { fr } from '../../src/data/content/fr';
import { EXHIBITS, QUIZ_ANSWERS, REQUIRED_MEMORIES, WINGS } from '../../src/data/exhibits';
import { STRINGS } from '../../src/i18n/strings';
import { futureMemory } from '../../src/store/memory';
import { restoration } from '../../src/story/state';
import { PLACEMENTS, QUIZ_POINTS } from '../../src/world/layout';

const keysDeep = (o: unknown, prefix = ''): string[] =>
  o && typeof o === 'object' && !Array.isArray(o)
    ? Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => keysDeep(v, `${prefix}${k}.`))
    : [prefix];

describe('content', () => {
  it('has at least three exhibits per wing and enough for the portal', () => {
    for (const w of WINGS) expect(EXHIBITS.filter((e) => e.wing === w).length).toBeGreaterThanOrEqual(3);
    expect(EXHIBITS.length).toBeGreaterThanOrEqual(REQUIRED_MEMORIES);
  });

  it('historical exhibits are sourced and dated 2006–2026; fictional ones are 2027–2046', () => {
    for (const e of EXHIBITS) {
      if (e.kind === 'historical') {
        expect(e.year, e.id).toBeGreaterThanOrEqual(2006);
        expect(e.year, e.id).toBeLessThanOrEqual(2026);
        expect(e.sources.length, e.id).toBeGreaterThan(0);
        for (const s of e.sources) expect(s.url).toMatch(/^https:\/\//);
      } else {
        expect(e.year, e.id).toBeGreaterThan(2026);
        expect(e.year, e.id).toBeLessThanOrEqual(2046);
      }
    }
  });

  it('every wing balances historical and fictional exhibits', () => {
    for (const w of WINGS) {
      const kinds = EXHIBITS.filter((e) => e.wing === w).map((e) => e.kind);
      expect(kinds).toContain('historical');
      expect(kinds).toContain('fictional');
    }
  });

  it('every exhibit is placed in the museum', () => {
    expect(PLACEMENTS.map((p) => p.id).sort()).toEqual(EXHIBITS.map((e) => e.id).sort());
  });

  it('keeps pedestals apart from each other and from the wing terminal', () => {
    for (const p of PLACEMENTS) {
      for (const q of PLACEMENTS) if (q !== p) expect(Math.hypot(p.x - q.x, p.z - q.z), `${p.id}/${q.id}`).toBeGreaterThan(6);
      expect(Math.hypot(p.x - QUIZ_POINTS[p.wing].x, p.z - QUIZ_POINTS[p.wing].z), p.id).toBeGreaterThan(6);
    }
  });

  it('covers 2022–2026 in every wing with sourced discoveries, unusual inventions and collective successes', () => {
    const recent = EXHIBITS.filter((e) => e.kind === 'historical' && e.year >= 2022);
    for (const w of WINGS) expect(recent.filter((e) => e.wing === w).length, w).toBeGreaterThanOrEqual(2);
    expect(new Set(recent.map((e) => e.year))).toEqual(new Set([2022, 2023, 2024, 2025, 2026]));
    for (const e of recent) expect(e.sources.length, e.id).toBeGreaterThan(0);
    const facets = EXHIBITS.filter((e) => e.facet);
    expect(facets.every((e) => e.kind === 'historical')).toBe(true);
    expect(facets.filter((e) => e.facet === 'unusual').length).toBeGreaterThanOrEqual(2);
    expect(facets.filter((e) => e.facet === 'collective').length).toBeGreaterThanOrEqual(2);
  });

  it('leaves the shared memory of the future unchanged', () => {
    const recent = EXHIBITS.filter((e) => e.kind === 'historical' && e.year >= 2022).map((e) => e.id);
    expect(futureMemory(recent)).toBe(0);
    expect(restoration(recent)).toBe(0);
  });

  it.each([
    ['fr', fr],
    ['ar', ar],
  ])('%s content pack matches English structure', (_, pack) => {
    expect(keysDeep(pack).sort()).toEqual(keysDeep(en).sort());
    expect(pack.intro.length).toBe(en.intro.length);
    expect(pack.ending.lines.length).toBe(en.ending.lines.length);
    for (const w of WINGS) expect(pack.quizzes[w].options.length).toBe(3);
  });

  it('every exhibit has text in every language', () => {
    for (const pack of [en, fr, ar]) for (const e of EXHIBITS) expect(pack.exhibits[e.id]?.title).toBeTruthy();
  });

  it('quiz answers point at valid options', () => {
    for (const w of WINGS) expect(en.quizzes[w].options[QUIZ_ANSWERS[w]]).toBeTruthy();
  });

  it('UI strings exist in all languages', () => {
    expect(keysDeep(STRINGS.fr).sort()).toEqual(keysDeep(STRINGS.en).sort());
    expect(keysDeep(STRINGS.ar).sort()).toEqual(keysDeep(STRINGS.en).sort());
  });
});
