import { EMOTIONS, type Emotion } from './emotion';

export const TALK_CLIP = 'Talk';

export const findClip = (names: readonly string[], wanted: string) => names.find((n) => n.toLowerCase() === wanted.toLowerCase());

export const clipFor = (names: readonly string[], emotion: Emotion) =>
  findClip(names, EMOTIONS[emotion].clip) ?? findClip(names, 'Idle') ?? names.find((n) => n.toLowerCase() !== TALK_CLIP.toLowerCase());

export const FRAME = { wide: 1.45, tall: 1.6, center: -0.05 } as const;

interface Point {
  x: number;
  y: number;
  z: number;
}

export function fit(min: Point, max: Point, portrait: boolean) {
  const height = max.y - min.y || 1;
  const scale = (portrait ? FRAME.tall : FRAME.wide) / height;
  const offset: [number, number, number] = [(-(min.x + max.x) / 2) * scale, FRAME.center - ((min.y + max.y) / 2) * scale, (-(min.z + max.z) / 2) * scale];
  return { scale, offset };
}
