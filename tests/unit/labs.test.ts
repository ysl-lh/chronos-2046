import { describe, expect, it } from 'vitest';
import { EXHIBIT_BY_ID } from '../../src/data/exhibits';
import { CONTENT } from '../../src/i18n';
import {
  attempt,
  attentionWeights,
  DNA_CHUNKS,
  FOLD_GOAL,
  foldAt,
  GUIDE_RNA,
  LAB_IDS,
  LAB_KIND,
  labGoal,
  labStart,
  litHouses,
  PROTEIN_LENGTH,
  SAHEL_COUNTRIES,
  showHint,
  SOLAR_DROP,
  SOLAR_HOUSES,
  toDna,
  type LabProgress,
} from '../../src/story/lab/labs';
import { PAST_EXHIBITS, STORY } from '../../src/story/script';
import { novaState } from '../../src/story/state';
import { STORY_TEXT } from '../../src/story/text';

const fresh = (value = -1): LabProgress => ({ value, done: false, misses: [] });
const at = (id: string) => STORY.findIndex((b) => b.id === id);

describe('discovery labs', () => {
  it('cover every real discovery of the 2006–2026 journey, each sourced', () => {
    expect([...LAB_IDS]).toEqual(PAST_EXHIBITS);
    for (const id of LAB_IDS) {
      expect(EXHIBIT_BY_ID[id].kind).toBe('historical');
      expect(EXHIBIT_BY_ID[id].sources.length).toBeGreaterThan(0);
    }
  });

  it('CRISPR: exactly one DNA piece matches the RNA guide', () => {
    const target = toDna(GUIDE_RNA);
    expect(DNA_CHUNKS.filter((c) => c === target)).toHaveLength(1);
    expect(labGoal('crispr', STORY_TEXT.fr.attention)).toBe(DNA_CHUNKS.indexOf(target));
    expect(GUIDE_RNA).not.toContain('T');
  });

  it('solar: an 89 % cost drop lets the same money pay for about 9 times more', () => {
    expect(1 / (1 - SOLAR_DROP)).toBeCloseTo(9.09, 2);
    expect(SOLAR_HOUSES[labGoal('solar', STORY_TEXT.fr.attention)]).toBe(9);
    expect(litHouses(-1, false)).toBe(1);
    expect(litHouses(0, false)).toBe(SOLAR_HOUSES[0]);
    expect(litHouses(0, true)).toBe(9);
  });

  it('Transformer: the attention sentence is solvable in every language', () => {
    for (const pack of Object.values(STORY_TEXT)) {
      const a = pack.attention;
      expect(a.options).toContain(a.answer);
      expect(a.options).not.toContain(a.focus);
      for (const i of [...a.options, a.focus]) expect(a.tokens[i]).toBeTruthy();
      const w = attentionWeights(a, -1, true);
      expect(Math.max(...w)).toBe(w[a.answer]);
      expect(w[a.focus]).toBe(0);
    }
  });

  it('Great Green Wall: eleven countries from Senegal to Djibouti in every language', () => {
    for (const pack of Object.values(STORY_TEXT)) expect(pack.lab.countries).toHaveLength(SAHEL_COUNTRIES);
    expect(STORY_TEXT.en.lab.countries[0]).toBe('Senegal');
    expect(STORY_TEXT.en.lab.countries[SAHEL_COUNTRIES - 1]).toBe('Djibouti');
  });

  it('names the inventors given in the sourced exhibit texts', () => {
    for (const lang of ['fr', 'en'] as const) {
      const who = STORY_TEXT[lang].labs;
      for (const name of ['Charpentier', 'Doudna']) {
        expect(who.crispr.who).toContain(name);
        expect(CONTENT[lang].exhibits.crispr.achievement).toContain(name);
      }
      for (const name of ['Hassabis', 'Jumper']) {
        expect(who.alphafold.who).toContain(name);
        expect(CONTENT[lang].exhibits.alphafold.impact).toContain(name);
      }
      expect(who.transformer.who).toContain('Google');
      expect(CONTENT[lang].exhibits.transformer.achievement).toContain('Google');
    }
  });

  it('marks every link to 2046 as imagined', () => {
    for (const id of LAB_IDS) {
      expect(STORY_TEXT.fr.labs[id].future).toContain('futur imaginé');
      expect(STORY_TEXT.en.labs[id].future).toContain('imagined future');
      expect(STORY_TEXT.ar.labs[id].future).toContain('المتخيَّل');
    }
  });
});

describe('lab attempts', () => {
  it('records wrong choices, then shows a hint, and completes on the right one', () => {
    let p = attempt('choose', 2, fresh(), 0);
    expect(p).toMatchObject({ value: 0, done: false, misses: [0] });
    p = attempt('choose', 2, p, 0);
    expect(p.misses).toEqual([0]);
    expect(showHint(p)).toBe(false);
    p = attempt('choose', 2, p, 1);
    expect(showHint(p)).toBe(true);
    p = attempt('choose', 2, p, 2);
    expect(p.done).toBe(true);
    expect(showHint(p)).toBe(false);
    expect(attempt('choose', 2, p, 0)).toBe(p);
  });

  it('plants and folds progressively, clamped to the goal', () => {
    expect(labStart(LAB_KIND.greenwall)).toBe(0);
    expect(labStart(LAB_KIND.crispr)).toBe(-1);
    let p = fresh(0);
    for (let i = 1; i < SAHEL_COUNTRIES; i++) p = attempt('plant', SAHEL_COUNTRIES, p, i);
    expect(p.done).toBe(false);
    p = attempt('plant', SAHEL_COUNTRIES, p, SAHEL_COUNTRIES + 3);
    expect(p).toMatchObject({ value: SAHEL_COUNTRIES, done: true });
    expect(attempt('fold', FOLD_GOAL, fresh(0), 60.4)).toMatchObject({ value: 60, done: false });
    expect(attempt('fold', FOLD_GOAL, fresh(0), FOLD_GOAL)).toMatchObject({ done: true });
  });

  it('folds the protein chain from straight to fully folded', () => {
    for (let i = 0; i < PROTEIN_LENGTH; i++) {
      expect(foldAt(0, i)).toBe(0);
      expect(foldAt(1, i)).toBe(1);
      for (let p = 0; p < 1; p += 0.1) expect(foldAt(p + 0.1, i)).toBeGreaterThanOrEqual(foldAt(p, i));
    }
  });
});

describe('NOVA emotions along the journey', () => {
  it('goes from worried to curious to calm, is amazed when an experiment succeeds, and joyful once remembered', () => {
    const emotions = PAST_EXHIBITS.map((id, i) => novaState(at(id), PAST_EXHIBITS.slice(0, i)).emotion);
    expect(emotions).toEqual(['worried', 'curious', 'curious', 'calm', 'calm']);
    expect(novaState(at('crispr'), ['greenwall'], true).emotion).toBe('amazed');
    expect(novaState(at('crispr'), ['greenwall', 'crispr'], true).emotion).toBe('joy');
  });
});
