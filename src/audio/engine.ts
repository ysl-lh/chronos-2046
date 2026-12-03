import { useGame } from '../store/useGame';

export type Sfx = 'memory' | 'open' | 'click' | 'portal' | 'denied' | 'correct' | 'wrong' | 'close';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let ambient: GainNode | null = null;
let ambientStarted = false;

function settings() {
  return useGame.getState().settings;
}

export function unlockAudio() {
  if (typeof window === 'undefined') return;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  if (!ctx) {
    ctx = new Ctor();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  applyVolume();
}

export function applyVolume() {
  if (!ctx || !master) return;
  const s = settings();
  master.gain.setTargetAtTime(s.sound ? s.volume : 0, ctx.currentTime, 0.1);
}

function noiseBuffer(seconds: number) {
  const c = ctx!;
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buf;
}

export function startAmbient() {
  if (!ctx || !master || ambientStarted) return;
  ambientStarted = true;
  const c = ctx;
  ambient = c.createGain();
  ambient.gain.value = 0;
  ambient.gain.setTargetAtTime(0.16, c.currentTime, 2);
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.Q.value = 3;
  const lfo = c.createOscillator();
  const lfoGain = c.createGain();
  lfo.frequency.value = 0.05;
  lfoGain.gain.value = 220;
  lfo.connect(lfoGain).connect(filter.frequency);
  lfo.start();
  [55, 82.4, 110.2, 164.8].forEach((f, i) => {
    const o = c.createOscillator();
    o.type = i % 2 ? 'triangle' : 'sawtooth';
    o.frequency.value = f;
    o.detune.value = (i - 1.5) * 6;
    const g = c.createGain();
    g.gain.value = i < 2 ? 0.22 : 0.08;
    o.connect(g).connect(filter);
    o.start();
  });
  const n = c.createBufferSource();
  n.buffer = noiseBuffer(4);
  n.loop = true;
  const nf = c.createBiquadFilter();
  nf.type = 'bandpass';
  nf.frequency.value = 900;
  nf.Q.value = 0.6;
  const ng = c.createGain();
  ng.gain.value = 0.05;
  n.connect(nf).connect(ng).connect(filter);
  n.start();
  filter.connect(ambient).connect(master);
}

function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', peak = 0.2, glideTo?: number) {
  const c = ctx!;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(peak, start + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(master!);
  o.start(start);
  o.stop(start + dur + 0.05);
}

export function sfx(name: Sfx) {
  if (!ctx || !master || !settings().sound) return;
  const t = ctx.currentTime;
  switch (name) {
    case 'memory':
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, t + i * 0.09, 1.4, 'sine', 0.14));
      tone(261.6, t, 2, 'triangle', 0.08);
      break;
    case 'open':
      tone(880, t, 0.25, 'sine', 0.08, 1320);
      break;
    case 'close':
      tone(990, t, 0.2, 'sine', 0.06, 660);
      break;
    case 'click':
      tone(1400, t, 0.06, 'square', 0.03);
      break;
    case 'correct':
      tone(659.25, t, 0.4, 'sine', 0.12);
      tone(987.77, t + 0.12, 0.6, 'sine', 0.12);
      break;
    case 'wrong':
      tone(220, t, 0.35, 'triangle', 0.1, 160);
      break;
    case 'denied':
      tone(150, t, 0.3, 'sawtooth', 0.05, 120);
      break;
    case 'portal': {
      tone(110, t, 3, 'sawtooth', 0.08, 880);
      tone(220, t + 0.2, 2.8, 'sine', 0.1, 1760);
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer(3);
      const f = ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.setValueAtTime(300, t);
      f.frequency.exponentialRampToValueAtTime(4000, t + 2.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.12, t + 1.5);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
      n.connect(f).connect(g).connect(master);
      n.start(t);
      break;
    }
  }
}

if (typeof window !== 'undefined') {
  useGame.subscribe((s, p) => {
    if (s.settings.sound !== p.settings.sound || s.settings.volume !== p.settings.volume) applyVolume();
  });
}
