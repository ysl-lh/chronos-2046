import { create } from 'zustand';
import type { Lang } from '../data/types';
import { useGame } from '../store/useGame';

export interface VoiceLike {
  lang: string;
  name: string;
  localService?: boolean;
}

const TAGS: Record<Lang, string> = { fr: 'fr-FR', en: 'en-US', ar: 'ar-SA' };
const PREFERRED = /natural|neural|google|online|premium|enhanced/i;
const MAX_CHUNK = 180;

export function pickVoice<V extends VoiceLike>(voices: readonly V[], lang: Lang): V | null {
  const norm = (v: V) => v.lang.replace('_', '-').toLowerCase();
  const same = voices.filter((v) => norm(v).split('-')[0] === lang);
  if (same.length === 0) return null;
  const score = (v: V) => (norm(v) === TAGS[lang].toLowerCase() ? 2 : 0) + (PREFERRED.test(v.name) ? 1 : 0);
  return [...same].sort((a, b) => score(b) - score(a))[0];
}

export function chunks(text: string): string[] {
  const sentences = text.match(/[^.!?؟…]+[.!?؟…]*\s*/g) ?? [text];
  const out: string[] = [];
  for (const raw of sentences) {
    let s = raw.trim();
    while (s.length > MAX_CHUNK) {
      const cut = Math.max(s.lastIndexOf(',', MAX_CHUNK), s.lastIndexOf('،', MAX_CHUNK), s.lastIndexOf(' ', MAX_CHUNK));
      const at = cut > 40 ? cut + 1 : MAX_CHUNK;
      out.push(s.slice(0, at).trim());
      s = s.slice(at).trim();
    }
    if (s) out.push(s);
  }
  return out;
}

interface VoiceState {
  speaking: boolean;
  ready: boolean;
  available: Record<Lang, boolean>;
}

export const useVoice = create<VoiceState>(() => ({ speaking: false, ready: false, available: { fr: false, en: false, ar: false } }));

const synth = () => (typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null);

function refresh() {
  const s = synth();
  if (!s) return;
  const list = s.getVoices();
  if (list.length === 0) return;
  useVoice.setState({ ready: true, available: { fr: !!pickVoice(list, 'fr'), en: !!pickVoice(list, 'en'), ar: !!pickVoice(list, 'ar') } });
}

let token = 0;

export function stopVoice() {
  token++;
  synth()?.cancel();
  useVoice.setState({ speaking: false });
}

export function speak(text: string, lang: Lang, pitch = 1.3): boolean {
  const s = synth();
  const settings = useGame.getState().settings;
  stopVoice();
  if (!s || !settings.voice || !settings.sound) return false;
  const voice = pickVoice(s.getVoices(), lang);
  if (!voice) return false;
  const mine = token;
  const parts = chunks(text);
  parts.forEach((part, i) => {
    const u = new SpeechSynthesisUtterance(part);
    u.voice = voice;
    u.lang = voice.lang;
    u.pitch = pitch;
    u.rate = lang === 'ar' ? 0.95 : 1.02;
    u.volume = settings.volume;
    if (i === 0) u.onstart = () => mine === token && useVoice.setState({ speaking: true });
    if (i === parts.length - 1) u.onend = u.onerror = () => mine === token && useVoice.setState({ speaking: false });
    s.speak(u);
  });
  return true;
}

if (typeof window !== 'undefined' && !synth()) useVoice.setState({ ready: true });
if (synth()) {
  refresh();
  synth()!.addEventListener?.('voiceschanged', refresh);
  setTimeout(() => useVoice.setState({ ready: true }), 2500);
  useGame.subscribe((st, prev) => {
    if (prev.settings.voice && !st.settings.voice) stopVoice();
    if (prev.settings.sound && !st.settings.sound) stopVoice();
  });
}
