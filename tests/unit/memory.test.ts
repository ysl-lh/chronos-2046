import { describe, expect, it } from 'vitest';
import { EXHIBITS, EXHIBIT_BY_ID, ephemeralExhibit } from '../../src/data/exhibits';
import { BASE_HAZE, FADE_SECONDS, PLEDGE_MAX, anchorsOf, futureMemory, haze, sanitizePledge, scramble, stability } from '../../src/store/memory';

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

  it('fades unanchored memories over time, never anchored ones', () => {
    expect(haze(0, 0)).toBeCloseTo(BASE_HAZE);
    expect(haze(0, FADE_SECONDS / 2)).toBeGreaterThan(haze(0, 0));
    expect(haze(0, FADE_SECONDS * 10)).toBe(1);
    expect(haze(1, FADE_SECONDS * 10)).toBe(0);
  });

  it('measures the whole future memory', () => {
    expect(futureMemory([], 0)).toBeCloseTo(1 - BASE_HAZE);
    expect(futureMemory([], FADE_SECONDS)).toBe(0);
    expect(futureMemory(historical, FADE_SECONDS)).toBe(1);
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
