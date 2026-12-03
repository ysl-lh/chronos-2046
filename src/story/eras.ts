export type EraId = 'night' | 'portal' | 'future' | 'faded' | 'past' | 'dawn';

export interface Era {
  kind: 'story' | 'real' | 'fiction' | 'between';
  sky: string;
  fog: string;
  light: string;
  particles: string;
  rise: number;
  portal: number;
  exposure: number;
  css: string;
  accent: string;
}

export const ERAS: Record<EraId, Era> = {
  night: {
    kind: 'story',
    sky: '#0b0a1a',
    fog: '#120c1c',
    light: '#ffb070',
    particles: '#ffcf8a',
    rise: 0.02,
    portal: 0,
    exposure: 1,
    css: 'radial-gradient(ellipse at 50% 120%, #5a2a14 0%, #1a1028 45%, #07060f 100%)',
    accent: 'text-[#ffcf8a]',
  },
  portal: {
    kind: 'between',
    sky: '#03040c',
    fog: '#050818',
    light: '#9fe1ff',
    particles: '#f3cf7a',
    rise: 0.6,
    portal: 1,
    exposure: 1.2,
    css: 'radial-gradient(circle at 50% 45%, #2a8fff55 0%, #d9a44122 25%, #03040c 70%)',
    accent: 'text-gold-light',
  },
  future: {
    kind: 'fiction',
    sky: '#020a18',
    fog: '#04142a',
    light: '#7fd4ff',
    particles: '#9fe1ff',
    rise: 0.12,
    portal: 0.25,
    exposure: 1.25,
    css: 'radial-gradient(ellipse at 50% 30%, #0f4d80 0%, #04142a 50%, #01040b 100%)',
    accent: 'text-holo-light',
  },
  faded: {
    kind: 'story',
    sky: '#0d0e11',
    fog: '#141518',
    light: '#9aa0ab',
    particles: '#8a8f99',
    rise: -0.05,
    portal: 0,
    exposure: 0.8,
    css: 'radial-gradient(ellipse at 50% 60%, #2b2d33 0%, #111216 60%, #060608 100%)',
    accent: 'text-white/80',
  },
  past: {
    kind: 'real',
    sky: '#1a1006',
    fog: '#22150a',
    light: '#ffd9a0',
    particles: '#f3cf7a',
    rise: 0.08,
    portal: 0,
    exposure: 1.1,
    css: 'radial-gradient(ellipse at 50% 40%, #6b4416 0%, #2a1a0a 50%, #0c0703 100%)',
    accent: 'text-gold-light',
  },
  dawn: {
    kind: 'story',
    sky: '#1b1220',
    fog: '#2a1622',
    light: '#ffd0a8',
    particles: '#ffe3b8',
    rise: 0.1,
    portal: 0.15,
    exposure: 1.2,
    css: 'radial-gradient(ellipse at 50% 110%, #c0663a 0%, #4a2340 40%, #120b18 100%)',
    accent: 'text-[#ffe3b8]',
  },
};
