import { describe, expect, it } from 'vitest';
import { chunks, pickVoice } from '../../src/audio/voice';
import { EXHIBIT_BY_ID } from '../../src/data/exhibits';
import { stability } from '../../src/store/memory';
import { sanitizeProgress } from '../../src/store/progress';
import { FOCUS, HOLOGRAMS, shortTitle } from '../../src/story/city/data';
import { burnAt, FADE_END, FADE_START, fadeAt, vanishAt } from '../../src/story/fading/timeline';
import { BEAT_IDS, clampStep, FUTURE_EXHIBITS, PAST_EXHIBITS, STORY, yearOf } from '../../src/story/script';
import { novaState, remembers, restoration } from '../../src/story/state';
import { STORY_TEXT } from '../../src/story/text';

const keysDeep = (o: unknown, prefix = ''): string[] =>
  o && typeof o === 'object' && !Array.isArray(o) ? Object.entries(o as Record<string, unknown>).flatMap(([k, v]) => keysDeep(v, `${prefix}${k}.`)) : [prefix];

describe('story script', () => {
  it('lists every beat once, in order', () => {
    expect(STORY.map((b) => b.id)).toEqual([...BEAT_IDS]);
  });

  it('shows fictional futures and real, sourced, chronological origins', () => {
    for (const id of FUTURE_EXHIBITS) expect(EXHIBIT_BY_ID[id].kind).toBe('fictional');
    const years = PAST_EXHIBITS.map((id) => EXHIBIT_BY_ID[id].year);
    expect([...years].sort((a, b) => a - b)).toEqual(years);
    for (const id of PAST_EXHIBITS) {
      expect(EXHIBIT_BY_ID[id].kind).toBe('historical');
      expect(EXHIBIT_BY_ID[id].sources.length).toBeGreaterThan(0);
      expect(EXHIBIT_BY_ID[id].year).toBeGreaterThanOrEqual(2006);
    }
  });

  it('origins anchor every future NOVA shows, and each origin restores one', () => {
    for (const id of FUTURE_EXHIBITS) expect(stability(PAST_EXHIBITS, id)).toBe(1);
    for (const id of PAST_EXHIBITS) expect(remembers(id).length).toBeGreaterThan(0);
  });

  it('travels 2026 → 2046 → 2026 → 2006 → 2026', () => {
    const years = STORY.map((_, i) => yearOf(i));
    expect(years[0]).toBe(2026);
    expect(years).toContain(2046);
    expect(years).toContain(2006);
    expect(years[years.length - 1]).toBe(2026);
    expect(clampStep(99)).toBe(STORY.length - 1);
    expect(clampStep(-3)).toBe(0);
  });

  it('has the same text in every language', () => {
    const ref = keysDeep(STORY_TEXT.fr).sort();
    for (const lang of ['en', 'ar'] as const) expect(keysDeep(STORY_TEXT[lang]).sort()).toEqual(ref);
    for (const pack of Object.values(STORY_TEXT)) for (const id of BEAT_IDS) expect(pack.lines[id].length).toBeGreaterThan(10);
  });
});

describe('NOVA state', () => {
  const at = (id: string) => STORY.findIndex((b) => b.id === id);

  it('is hidden before the meeting and intact in 2046', () => {
    expect(novaState(at('night'), []).visible).toBe(false);
    expect(novaState(at('meet'), [])).toMatchObject({ visible: true, restore: 1 });
    expect(novaState(at('bioprint'), []).restore).toBe(1);
  });

  it('fades back in 2026 and recovers with each real discovery, never by time', () => {
    const faded = novaState(at('fading'), []);
    expect(faded.restore).toBeLessThan(0.2);
    expect(faded.emotion).toBe('fading');
    let prev = faded.restore;
    const found: string[] = [];
    for (const id of PAST_EXHIBITS) {
      found.push(id);
      const now = novaState(at(id), found);
      expect(now.restore).toBeGreaterThan(prev);
      expect(now.emotion).toBe('joy');
      prev = now.restore;
    }
    expect(restoration(found)).toBe(1);
    expect(novaState(at('restored'), found).restore).toBe(1);
  });
});

describe('voice', () => {
  const voices = [
    { lang: 'en-GB', name: 'Daniel' },
    { lang: 'fr-CA', name: 'Amélie' },
    { lang: 'fr-FR', name: 'Thomas' },
    { lang: 'fr_FR', name: 'Google français' },
  ];

  it('picks the best voice for the language, or none', () => {
    expect(pickVoice(voices, 'fr')?.name).toBe('Google français');
    expect(pickVoice(voices, 'en')?.name).toBe('Daniel');
    expect(pickVoice(voices, 'ar')).toBeNull();
  });

  it('splits long text into short sentences', () => {
    expect(chunks('Bonjour ! Je suis NOVA. Et toi ?')).toEqual(['Bonjour !', 'Je suis NOVA.', 'Et toi ?']);
    expect(chunks('من أنت؟ أنا نوفا.')).toEqual(['من أنت؟', 'أنا نوفا.']);
    const long = chunks(`${'mot '.repeat(80)}fin.`);
    for (const c of long) expect(c.length).toBeLessThanOrEqual(180);
    expect(long.join(' ')).toContain('fin.');
  });
});

describe('story progress', () => {
  it('sanitizes the saved step', () => {
    expect(sanitizeProgress({ story: 4 }).story).toBe(4);
    expect(sanitizeProgress({ story: -1 }).story).toBe(0);
    expect(sanitizeProgress({ story: 'x' }).story).toBe(0);
    expect(sanitizeProgress({ story: 2.5 }).story).toBe(0);
  });
});

describe('2046 city holograms', () => {
  it('pair real, sourced achievements with clearly fictional projections', () => {
    for (const h of HOLOGRAMS) {
      expect(EXHIBIT_BY_ID[h.real].kind).toBe('historical');
      expect(EXHIBIT_BY_ID[h.real].sources.length).toBeGreaterThan(0);
      expect(EXHIBIT_BY_ID[h.real].year).toBeLessThanOrEqual(2026);
      expect(EXHIBIT_BY_ID[h.fiction].inspiredBy).toContain(h.real);
      expect(EXHIBIT_BY_ID[h.fiction].kind).toBe('fictional');
      expect(EXHIBIT_BY_ID[h.fiction].year).toBeGreaterThan(2026);
    }
  });

  it('highlights the hologram of the exhibit NOVA presents', () => {
    for (const [beat, field] of Object.entries(FOCUS)) {
      const id = STORY.find((b) => b.id === beat)?.exhibit;
      expect(HOLOGRAMS.find((h) => h.field === field)?.fiction).toBe(id);
    }
  });

  it('shortens titles for the panels', () => {
    expect(shortTitle('AlphaFold — Protein Structure Prediction')).toBe('AlphaFold');
    expect(shortTitle('SAHEL-AQUA, le dessalement solaire')).toBe('SAHEL-AQUA');
    expect(shortTitle('لقاحات mRNA (الحمض النووي الريبي المرسال)')).toBe('لقاحات mRNA');
  });
});

describe('NOVA fading timeline', () => {
  it('fades progressively, once, and holds', () => {
    expect(fadeAt(0)).toBe(0);
    expect(fadeAt(FADE_START)).toBe(0);
    expect(fadeAt((FADE_START + FADE_END) / 2)).toBeCloseTo(0.5, 5);
    expect(fadeAt(FADE_END)).toBe(1);
    expect(fadeAt(60)).toBe(1);
    for (let t = 0; t < FADE_END; t += 0.25) expect(fadeAt(t + 0.25)).toBeGreaterThanOrEqual(fadeAt(t));
  });

  it('burns the memory fragments one after another before NOVA has fully faded', () => {
    for (let i = 0; i < 8; i++) {
      expect(burnAt(i, vanishAt(i))).toBe(0);
      expect(burnAt(i, vanishAt(i) + 10)).toBe(1);
      if (i) expect(vanishAt(i)).toBeGreaterThan(vanishAt(i - 1));
    }
    expect(vanishAt(7)).toBeLessThan(FADE_END);
  });
});
