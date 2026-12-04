import type { Collection, ExhibitMeta, WingId } from './types';

export const WINGS: WingId[] = ['health', 'energy', 'technology', 'space'];

export const EXHIBITS: ExhibitMeta[] = [
  {
    id: 'crispr',
    wing: 'health',
    year: 2012,
    kind: 'historical',
    model: 'dna',
    sources: [
      { label: 'Jinek et al., Science 337 (2012)', url: 'https://doi.org/10.1126/science.1225829' },
      { label: 'Nobel Prize in Chemistry 2020 — press release', url: 'https://www.nobelprize.org/prizes/chemistry/2020/press-release/' },
    ],
  },
  {
    id: 'mrna',
    wing: 'health',
    year: 2020,
    kind: 'historical',
    model: 'mrna',
    sources: [
      { label: 'Nobel Prize in Physiology or Medicine 2023 — press release', url: 'https://www.nobelprize.org/prizes/medicine/2023/press-release/' },
      { label: 'Polack et al., NEJM 383 (2020)', url: 'https://doi.org/10.1056/NEJMoa2034577' },
    ],
  },
  {
    id: 'alphafold',
    wing: 'health',
    year: 2021,
    kind: 'historical',
    model: 'protein',
    sources: [
      { label: 'Jumper et al., Nature 596 (2021)', url: 'https://doi.org/10.1038/s41586-021-03819-2' },
      { label: 'Nobel Prize in Chemistry 2024 — press release', url: 'https://www.nobelprize.org/prizes/chemistry/2024/press-release/' },
    ],
  },
  { id: 'bioprint', wing: 'health', year: 2034, kind: 'fictional', model: 'bioprint', sources: [], inspiredBy: ['alphafold', 'crispr'] },
  { id: 'nanomedic', wing: 'health', year: 2041, kind: 'fictional', model: 'nanoswarm', sources: [], inspiredBy: ['mrna'] },

  {
    id: 'greenwall',
    wing: 'energy',
    year: 2007,
    kind: 'historical',
    model: 'greenwall',
    sources: [
      { label: 'UNCCD — The Great Green Wall Initiative', url: 'https://www.unccd.int/our-work/ggwi' },
    ],
  },
  {
    id: 'liion',
    wing: 'energy',
    year: 2019,
    kind: 'historical',
    model: 'battery',
    sources: [
      { label: 'Nobel Prize in Chemistry 2019 — press release', url: 'https://www.nobelprize.org/prizes/chemistry/2019/press-release/' },
    ],
  },
  {
    id: 'solar',
    wing: 'energy',
    year: 2020,
    kind: 'historical',
    model: 'solar',
    sources: [
      { label: 'IEA — World Energy Outlook 2020', url: 'https://www.iea.org/reports/world-energy-outlook-2020' },
      { label: 'IRENA — Renewable Power Generation Costs', url: 'https://www.irena.org/Publications/2023/Aug/Renewable-Power-Generation-Costs-in-2022' },
    ],
  },
  { id: 'sahel', wing: 'energy', year: 2031, kind: 'fictional', model: 'desalination', sources: [], inspiredBy: ['greenwall', 'solar'] },
  { id: 'livingcity', wing: 'energy', year: 2044, kind: 'fictional', model: 'livingcity', sources: [], inspiredBy: ['solar', 'liion'] },

  {
    id: 'smartphone',
    wing: 'technology',
    year: 2007,
    kind: 'historical',
    model: 'smartphone',
    sources: [
      { label: 'ITU — Facts and Figures (mobile connectivity)', url: 'https://www.itu.int/itu-d/reports/statistics/facts-figures-2023/' },
      { label: 'Apple Newsroom — iPhone introduction (9 January 2007)', url: 'https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/' },
    ],
  },
  {
    id: 'transformer',
    wing: 'technology',
    year: 2017,
    kind: 'historical',
    model: 'transformer',
    sources: [
      { label: 'Vaswani et al., “Attention Is All You Need” (2017)', url: 'https://arxiv.org/abs/1706.03762' },
    ],
  },
  {
    id: 'quantum',
    wing: 'technology',
    year: 2019,
    kind: 'historical',
    model: 'quantum',
    sources: [
      { label: 'Arute et al., Nature 574 (2019)', url: 'https://doi.org/10.1038/s41586-019-1666-5' },
    ],
  },
  { id: 'robots', wing: 'technology', year: 2033, kind: 'fictional', model: 'robot', sources: [], inspiredBy: ['transformer'] },
  { id: 'quantumnet', wing: 'technology', year: 2040, kind: 'fictional', model: 'quantumnet', sources: [], inspiredBy: ['quantum'] },

  {
    id: 'falcon',
    wing: 'space',
    year: 2015,
    kind: 'historical',
    model: 'rocket',
    sources: [
      { label: 'SpaceX — ORBCOMM-2 mission (first orbital-class booster landing)', url: 'https://www.spacex.com/launches/orbcomm-2' },
    ],
  },
  {
    id: 'ingenuity',
    wing: 'space',
    year: 2021,
    kind: 'historical',
    model: 'helicopter',
    sources: [
      { label: 'NASA JPL — Ingenuity Mars Helicopter', url: 'https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/' },
    ],
  },
  {
    id: 'jwst',
    wing: 'space',
    year: 2021,
    kind: 'historical',
    model: 'telescope',
    sources: [
      { label: 'NASA — James Webb Space Telescope', url: 'https://science.nasa.gov/mission/webb/' },
      { label: 'STScI — Webb Space Telescope', url: 'https://webbtelescope.org/' },
    ],
  },
  { id: 'marsbase', wing: 'space', year: 2039, kind: 'fictional', model: 'marsbase', sources: [], inspiredBy: ['ingenuity', 'falcon'] },
  { id: 'ringhabitat', wing: 'space', year: 2046, kind: 'fictional', model: 'ringhabitat', sources: [], inspiredBy: ['falcon', 'jwst'] },

  {
    id: 'neanderthal',
    wing: 'health',
    year: 2010,
    kind: 'historical',
    model: 'neanderthal',
    collection: 'curious',
    sources: [
      { label: 'Green et al., Science 328 (2010)', url: 'https://doi.org/10.1126/science.1188021' },
      { label: 'Nobel Prize in Physiology or Medicine 2022 — press release', url: 'https://www.nobelprize.org/prizes/medicine/2022/press-release/' },
    ],
  },
  {
    id: 'solarimpulse',
    wing: 'energy',
    year: 2016,
    kind: 'historical',
    model: 'solarplane',
    collection: 'curious',
    sources: [{ label: 'Solar Impulse — Around the world', url: 'https://aroundtheworld.solarimpulse.com/' }],
  },
  {
    id: 'alphago',
    wing: 'technology',
    year: 2016,
    kind: 'historical',
    model: 'goboard',
    collection: 'curious',
    sources: [
      { label: 'Google DeepMind — AlphaGo', url: 'https://deepmind.google/research/breakthroughs/alphago/' },
      { label: 'Silver et al., Nature 529 (2016)', url: 'https://doi.org/10.1038/nature16961' },
    ],
  },
  {
    id: 'curiosity',
    wing: 'space',
    year: 2013,
    kind: 'historical',
    model: 'rover',
    collection: 'curious',
    sources: [{ label: 'NASA — Curiosity rover', url: 'https://science.nasa.gov/mission/msl-curiosity/' }],
  },

  {
    id: 'fusion',
    wing: 'energy',
    year: 2022,
    kind: 'historical',
    model: 'fusion',
    collection: 'ephemeral',
    sources: [
      { label: 'LLNL — Fusion ignition (13 December 2022)', url: 'https://www.llnl.gov/article/49306/lawrence-livermore-national-laboratory-achieves-fusion-ignition' },
      { label: 'Abu-Shawareb et al., Phys. Rev. Lett. 132 (2024)', url: 'https://doi.org/10.1103/PhysRevLett.132.065102' },
    ],
  },
  {
    id: 'malaria',
    wing: 'health',
    year: 2023,
    kind: 'historical',
    model: 'malaria',
    collection: 'ephemeral',
    sources: [
      { label: 'WHO — R21/Matrix-M recommendation (2 October 2023)', url: 'https://www.who.int/news/item/02-10-2023-who-recommends-r21-matrix-m-vaccine-for-malaria-prevention-in-updated-advice-on-immunization' },
    ],
  },
  {
    id: 'highseas',
    wing: 'energy',
    year: 2023,
    kind: 'historical',
    model: 'highseas',
    collection: 'ephemeral',
    sources: [{ label: 'United Nations — BBNJ Agreement (High Seas Treaty)', url: 'https://www.un.org/bbnjagreement/en' }],
  },
  {
    id: 'notredame',
    wing: 'technology',
    year: 2024,
    kind: 'historical',
    model: 'cathedral',
    collection: 'ephemeral',
    sources: [{ label: 'Rebâtir Notre-Dame de Paris (établissement public)', url: 'https://www.rebatirnotredamedeparis.fr/' }],
  },
];

export const collectionOf = (id: string): Collection => EXHIBIT_BY_ID[id]?.collection ?? 'permanent';

/** Exhibits shown inside a wing; the ephemeral exhibition lives in the lobby. */
export const inWing = (w: WingId) => EXHIBITS.filter((e) => e.wing === w && e.collection !== 'ephemeral');

export const EPHEMERAL = EXHIBITS.filter((e) => e.collection === 'ephemeral');

export const EPHEMERAL_DATES = { from: '2046-12-03', to: '2047-03-03' };

export const EXHIBIT_BY_ID: Record<string, ExhibitMeta> = Object.fromEntries(EXHIBITS.map((e) => [e.id, e]));

export const REQUIRED_MEMORIES = 12;

export const QUIZ_ANSWERS: Record<WingId, 0 | 1 | 2> = {
  health: 1,
  energy: 2,
  technology: 0,
  space: 1,
};

export const TIMELINE_START = 2006;
export const TIMELINE_END = 2046;

export const TOUR_STOPS = [
  'notredame',
  'crispr', 'mrna', 'bioprint',
  'greenwall', 'solar', 'sahel',
  'transformer', 'quantum', 'quantumnet',
  'curiosity', 'falcon', 'jwst', 'ringhabitat',
];

export type TourId = 'grand' | 'express' | 'africa' | 'curious';

export const TOURS: Record<TourId, string[]> = {
  grand: TOUR_STOPS,
  express: ['notredame', 'mrna', 'solar', 'smartphone', 'jwst'],
  africa: ['greenwall', 'solar', 'malaria', 'smartphone', 'sahel'],
  curious: ['curiosity', 'alphago', 'solarimpulse', 'neanderthal'],
};

export const TOUR_IDS = Object.keys(TOURS) as TourId[];

/** Rough visit length: about forty seconds per stop. */
export const tourMinutes = (id: TourId) => Math.max(3, Math.round(TOURS[id].length * 0.7));

export const NAV_ORDER: string[] = [
  ...EPHEMERAL.map((e) => e.id),
  ...WINGS.flatMap((w) => inWing(w).sort((a, b) => a.year - b.year).map((e) => e.id)),
];

export const QUIZ_EXHIBIT: Record<WingId, string> = { health: 'crispr', energy: 'greenwall', technology: 'transformer', space: 'ingenuity' };

export function ephemeralExhibit(date: Date): string {
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  return EXHIBITS[((day % EXHIBITS.length) + EXHIBITS.length) % EXHIBITS.length].id;
}

export const LEADS_TO:Record<string, string[]> = EXHIBITS.reduce<Record<string, string[]>>((acc, e) => {
  for (const root of e.inspiredBy ?? []) (acc[root] ??= []).push(e.id);
  return acc;
}, {});
