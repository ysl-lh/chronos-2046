import { describe, expect, it } from 'vitest';
import { EXHIBITS, EXHIBIT_BY_ID, ephemeralExhibit } from '../../src/data/exhibits';
import { PLEDGE_MAX, anchorsOf, futureMemory, haze, memoryOf, sanitizePledge, scramble, stability } from '../../src/store/memory';
import { FUTURE_EXHIBITS } from '../../src/story/script';
import { restoration } from '../../src/story/state';

const historical = EXHIBITS.filter((e) => e.kind === 'historical').map((e) => e.id);

describe('fading memories of the future', () => {
  it('anchors every fictional exhibit to real ones only', () => {
    for (const e of EXHIBITS.filter((x) => x.kind === 'fictional')) {
      expect(anchorsOf(e.id).length, e.id).toBeGreaterThan(0);
      for (const a of anchorsOf(e.id)) expect(EXHIBIT_BY_ID[a].kind).toBe('historical');
    }
    expect(anchorsOf('crispr')).toEqual([]);
  });

  it('stabilises a memory as its anchors are recovered', () => {
    expect(stability([], 'bioprint')).toBe(0);
    expect(stability(['crispr'], 'bioprint')).toBe(0.5);
    expect(stability(['crispr', 'alphafold'], 'bioprint')).toBe(1);
    expect(stability([], 'crispr')).toBe(1);
  });

  it('veils a memory until its anchors are discovered, with no timer', () => {
    expect(haze(0)).toBe(1);
    expect(haze(0.5)).toBe(0.5);
    expect(haze(1)).toBe(0);
    expect(haze(2)).toBe(0);
  });

  it('measures the whole future memory from discoveries only', () => {
    expect(futureMemory([])).toBe(0);
    expect(futureMemory(['crispr'])).toBeGreaterThan(0);
    expect(futureMemory(historical)).toBe(1);
    expect(memoryOf([], [])).toBe(1);
  });

  it('shares one memory between the adventure and the museum', () => {
    expect(restoration([])).toBe(memoryOf([], FUTURE_EXHIBITS));
    let story = restoration([]);
    let museum = futureMemory([]);
    const found: string[] = [];
    for (const id of new Set(FUTURE_EXHIBITS.flatMap(anchorsOf))) {
      found.push(id);
      expect(restoration(found)).toBeGreaterThan(story);
      expect(futureMemory(found)).toBeGreaterThan(museum);
      story = restoration(found);
      museum = futureMemory(found);
    }
    expect(restoration(found)).toBe(1);
    for (const id of FUTURE_EXHIBITS) expect(haze(stability(found, id))).toBe(0);
  });

  it('scrambles labels deterministically and keeps spaces', () => {
    expect(scramble('CRISPR Cas9', 0)).toBe('CRISPR Cas9');
    const s = scramble('Les villes vivantes', 0.45);
    expect(s).toBe(scramble('Les villes vivantes', 0.45));
    expect(s).not.toBe('Les villes vivantes');
    expect(s.split(' ')).toHaveLength(3);
  });
});

describe('visitor pledge and ephemeral exhibition', () => {
  it('sanitises the pledge', () => {
    expect(sanitizePledge(42)).toBe('');
    expect(sanitizePledge('  Une  app\n\tlibre  ')).toBe('Une app libre');
    expect(sanitizePledge('x'.repeat(500))).toHaveLength(PLEDGE_MAX);
  });

  it('picks one exhibit per day', () => {
    const a = ephemeralExhibit(new Date(2026, 11, 3, 1));
    expect(ephemeralExhibit(new Date(2026, 11, 3, 23))).toBe(a);
    expect(ephemeralExhibit(new Date(2026, 11, 4, 1))).not.toBe(a);
    expect(EXHIBIT_BY_ID[a]).toBeDefined();
  });
});
