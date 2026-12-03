export type Emotion = 'calm' | 'joy' | 'curious' | 'worried' | 'fading' | 'amazed';

export type NovaClip = 'Idle' | 'Happy' | 'Curious' | 'Worried' | 'Fade' | 'Wave';

export interface EmotionStyle {
  color: string;
  glow: number;
  bob: number;
  tilt: number;
  clip: NovaClip;
}

export const EMOTIONS: Record<Emotion, EmotionStyle> = {
  calm: { color: '#7fd4ff', glow: 1.4, bob: 1, tilt: 0, clip: 'Idle' },
  joy: { color: '#f3cf7a', glow: 2.2, bob: 1.8, tilt: 0.08, clip: 'Happy' },
  curious: { color: '#9fe1ff', glow: 1.6, bob: 1.2, tilt: 0.22, clip: 'Curious' },
  worried: { color: '#ffb36b', glow: 1.1, bob: 0.6, tilt: -0.12, clip: 'Worried' },
  fading: { color: '#8a93a8', glow: 0.6, bob: 0.35, tilt: -0.2, clip: 'Fade' },
  amazed: { color: '#ffffff', glow: 2.6, bob: 1.4, tilt: 0.12, clip: 'Wave' },
};

export interface NovaProps {
  emotion: Emotion;
  restore: number;
  speaking: boolean;
}

export const presence = (restore: number) => 0.25 + 0.75 * Math.min(1, Math.max(0, restore));
