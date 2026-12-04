import type { Lang } from '../data/types';

const VOICE_LANG: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', ar: 'ar' };

export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function speak(text: string, lang: Lang, onEnd: () => void) {
  if (!canSpeak()) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = VOICE_LANG[lang];
  const voice = synth.getVoices().find((v) => v.lang.toLowerCase().startsWith(VOICE_LANG[lang].slice(0, 2)));
  if (voice) u.voice = voice;
  u.rate = 0.95;
  u.onend = onEnd;
  u.onerror = onEnd;
  synth.speak(u);
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
