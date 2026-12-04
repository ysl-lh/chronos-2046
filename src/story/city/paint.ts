import * as THREE from 'three';
import type { CityField } from './data';
import { rng } from './data';

type Draw = (c: CanvasRenderingContext2D, w: number, h: number) => void;

export function canvasTexture(w: number, h: number, draw: Draw): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface Facade {
  map: THREE.CanvasTexture;
  lights: THREE.CanvasTexture;
}

export function facadeTextures(): Facade {
  const W = 256;
  const H = 512;
  const floor = 32;
  const rand = rng(23);
  const windows: { x: number; y: number; lit: number }[] = [];
  const plants: { x: number; y: number; r: number; tone: number }[] = [];
  for (let y = 0; y < H; y += floor) {
    for (let x = 6; x < W - 6; x += 14) windows.push({ x, y: y + 7, lit: rand() });
    for (let x = 0; x < W; x += 9 + rand() * 10) if (rand() < 0.7) plants.push({ x, y: y + 27, r: 3 + rand() * 4, tone: rand() });
  }
  const map = canvasTexture(W, H, (c) => {
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#f3e9d8');
    g.addColorStop(1, '#dcc6a6');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    for (const w of windows) {
      c.fillStyle = w.lit < 0.5 ? '#3a4f63' : '#2a3a4c';
      c.fillRect(w.x, w.y, 9, 15);
    }
    c.fillStyle = 'rgba(120,90,60,0.25)';
    for (let y = 0; y < H; y += floor) c.fillRect(0, y + 24, W, 2);
    for (const p of plants) {
      c.fillStyle = p.tone < 0.5 ? '#4f8a3c' : p.tone < 0.8 ? '#6aa84f' : '#d98a5b';
      c.beginPath();
      c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      c.fill();
    }
  });
  const lights = canvasTexture(W, H, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    for (const w of windows) {
      if (w.lit > 0.42) continue;
      c.fillStyle = w.lit < 0.08 ? '#bfe4ff' : w.lit < 0.25 ? '#ffd79a' : '#ffb867';
      c.globalAlpha = 0.5 + (w.lit / 0.42) * 0.5;
      c.fillRect(w.x, w.y, 9, 15);
    }
    c.globalAlpha = 1;
  });
  for (const t of [map, lights]) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1);
  }
  return { map, lights };
}

export function glassTextures(): Facade {
  const W = 128;
  const H = 512;
  const floor = 16;
  const rand = rng(41);
  const lit: { x: number; y: number; w: number; tone: number }[] = [];
  for (let y = 0; y < H; y += floor)
    for (let x = 0; x < W; x += 16) if (rand() < 0.38) lit.push({ x, y, w: 16 * (1 + Math.floor(rand() * 3)), tone: rand() });
  const map = canvasTexture(W, H, (c) => {
    const g = c.createLinearGradient(0, 0, W, 0);
    g.addColorStop(0, '#24496b');
    g.addColorStop(0.45, '#6f9fc4');
    g.addColorStop(0.6, '#a9cbe0');
    g.addColorStop(1, '#2d5679');
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(232,240,248,0.55)';
    for (let x = 0; x < W; x += 16) c.fillRect(x, 0, 1.5, H);
    c.fillStyle = 'rgba(20,34,52,0.6)';
    for (let y = 0; y < H; y += floor) c.fillRect(0, y + floor - 3, W, 3);
  });
  const lights = canvasTexture(W, H, (c) => {
    c.fillStyle = '#000';
    c.fillRect(0, 0, W, H);
    for (const l of lit) {
      c.fillStyle = l.tone < 0.35 ? '#a8dcff' : l.tone < 0.8 ? '#ffd9a0' : '#ffffff';
      c.globalAlpha = 0.35 + l.tone * 0.4;
      c.fillRect(l.x + 2, l.y + 3, l.w - 4, floor - 7);
    }
    c.globalAlpha = 1;
    c.fillStyle = '#7fd4ff';
    for (let y = floor * 8; y < H; y += floor * 8) c.fillRect(0, y - 2, W, 2);
  });
  for (const t of [map, lights]) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return { map, lights };
}

export function paveTexture(): THREE.CanvasTexture {
  const rand = rng(5);
  const tex = canvasTexture(256, 256, (c, w, h) => {
    c.fillStyle = '#bfae92';
    c.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 32) {
      for (let x = 0; x < w; x += 64) {
        const off = (y / 32) % 2 ? 32 : 0;
        const v = 178 + rand() * 26;
        c.fillStyle = `rgb(${v + 14},${v + 4},${v - 18})`;
        c.fillRect(x + off + 1, y + 1, 62, 30);
      }
    }
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(10, 16);
  return tex;
}

export const beamTexture = () =>
  canvasTexture(16, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

export const pillarTexture = () =>
  canvasTexture(16, 256, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.22)');
    g.addColorStop(0.9, 'rgba(255,255,255,1)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

export const haloTexture = () =>
  canvasTexture(128, 128, (c, w, h) => {
    const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });

export interface HoloRow {
  year: number;
  title: string;
  tag: string;
  real: boolean;
}

export interface HoloText {
  field: CityField;
  name: string;
  rows: HoloRow[];
  rtl: boolean;
}

export const HOLO_W = 512;
export const HOLO_H = 420;
const GOLD = '#f3cf7a';
const HOLO = '#9fe1ff';

function icon(c: CanvasRenderingContext2D, field: CityField, x: number, y: number, s: number) {
  c.save();
  c.translate(x, y);
  c.strokeStyle = HOLO;
  c.fillStyle = HOLO;
  c.lineWidth = s * 0.08;
  c.lineCap = 'round';
  c.beginPath();
  if (field === 'medicine') {
    c.arc(0, 0, s * 0.48, 0, Math.PI * 2);
    c.stroke();
    c.fillRect(-s * 0.09, -s * 0.3, s * 0.18, s * 0.6);
    c.fillRect(-s * 0.3, -s * 0.09, s * 0.6, s * 0.18);
  } else if (field === 'science') {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.ellipse(0, 0, s * 0.5, s * 0.18, (i * Math.PI) / 3, 0, Math.PI * 2);
      c.stroke();
    }
    c.beginPath();
    c.arc(0, 0, s * 0.09, 0, Math.PI * 2);
    c.fill();
  } else if (field === 'environment') {
    c.moveTo(-s * 0.4, s * 0.4);
    c.quadraticCurveTo(-s * 0.45, -s * 0.4, s * 0.42, -s * 0.42);
    c.quadraticCurveTo(s * 0.4, s * 0.42, -s * 0.4, s * 0.4);
    c.stroke();
    c.beginPath();
    c.moveTo(-s * 0.4, s * 0.4);
    c.lineTo(s * 0.15, -s * 0.15);
    c.stroke();
  } else {
    c.strokeRect(-s * 0.28, -s * 0.28, s * 0.56, s * 0.56);
    c.fillRect(-s * 0.12, -s * 0.12, s * 0.24, s * 0.24);
    for (let i = -1; i <= 1; i++) {
      const o = i * s * 0.16;
      c.beginPath();
      c.moveTo(o, -s * 0.28);
      c.lineTo(o, -s * 0.46);
      c.moveTo(o, s * 0.28);
      c.lineTo(o, s * 0.46);
      c.moveTo(-s * 0.28, o);
      c.lineTo(-s * 0.46, o);
      c.moveTo(s * 0.28, o);
      c.lineTo(s * 0.46, o);
      c.stroke();
    }
  }
  c.restore();
}

function wrap(c: CanvasRenderingContext2D, text: string, max: number, lines: number): string[] {
  const words = text.split(' ');
  const out: string[] = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (c.measureText(next).width <= max || !line) line = next;
    else {
      out.push(line);
      line = word;
    }
  }
  out.push(line);
  if (out.length <= lines) return out;
  const kept = out.slice(0, lines);
  let last = kept[lines - 1];
  while (last.length > 1 && c.measureText(`${last}…`).width > max) last = last.slice(0, -1);
  kept[lines - 1] = `${last}…`;
  return kept;
}

export function hologramTexture(t: HoloText): THREE.CanvasTexture {
  const sans = t.rtl ? '"Noto Kufi Arabic", system-ui, sans-serif' : 'Inter, system-ui, sans-serif';
  const mono = '"JetBrains Mono", ui-monospace, monospace';
  return canvasTexture(HOLO_W, HOLO_H, (c, w, h) => {
    const pad = 26;
    const start = t.rtl ? w - pad : pad;
    const dir = t.rtl ? -1 : 1;
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(6,26,52,0.8)');
    g.addColorStop(1, 'rgba(3,12,28,0.74)');
    c.fillStyle = g;
    c.beginPath();
    c.roundRect(3, 3, w - 6, h - 6, 18);
    c.fill();
    c.strokeStyle = 'rgba(127,212,255,0.75)';
    c.lineWidth = 2;
    c.stroke();
    c.strokeStyle = HOLO;
    c.lineWidth = 4;
    for (const [x, y, sx, sy] of [[10, 10, 1, 1], [w - 10, 10, -1, 1], [10, h - 10, 1, -1], [w - 10, h - 10, -1, -1]]) {
      c.beginPath();
      c.moveTo(x, y + sy * 26);
      c.lineTo(x, y);
      c.lineTo(x + sx * 26, y);
      c.stroke();
    }
    icon(c, t.field, start + dir * 32, 54, 58);
    c.direction = t.rtl ? 'rtl' : 'ltr';
    c.textAlign = t.rtl ? 'right' : 'left';
    c.textBaseline = 'middle';
    c.fillStyle = '#ffffff';
    c.font = `600 42px ${sans}`;
    c.fillText(t.name, start + dir * 78, 54, w - pad * 2 - 80);
    c.fillStyle = 'rgba(127,212,255,0.35)';
    c.fillRect(pad, 100, w - pad * 2, 2);
    c.setLineDash([8, 8]);
    c.strokeStyle = 'rgba(127,212,255,0.5)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(pad, 262);
    c.lineTo(w / 2 - 26, 262);
    c.moveTo(w / 2 + 26, 262);
    c.lineTo(w - pad, 262);
    c.stroke();
    c.setLineDash([]);
    c.strokeStyle = HOLO;
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(w / 2 - 12, 254);
    c.lineTo(w / 2, 268);
    c.lineTo(w / 2 + 12, 254);
    c.stroke();
    t.rows.forEach((row, i) => {
      const y = 114 + i * 162;
      const color = row.real ? GOLD : HOLO;
      c.direction = 'ltr';
      c.textAlign = t.rtl ? 'right' : 'left';
      c.font = `500 46px ${mono}`;
      c.fillStyle = color;
      const year = String(row.year);
      c.fillText(year, start, y + 26);
      const yw = c.measureText(year).width;
      c.font = `700 22px ${t.rtl ? sans : mono}`;
      c.direction = t.rtl ? 'rtl' : 'ltr';
      const tag = t.rtl ? row.tag : row.tag.toUpperCase();
      const tw = Math.min(c.measureText(tag).width + 24, w - pad * 2 - yw - 18);
      const tx = start + dir * (yw + 18);
      c.strokeStyle = color;
      c.lineWidth = 3;
      c.beginPath();
      c.roundRect(t.rtl ? tx - tw : tx, y + 8, tw, 36, 18);
      c.stroke();
      c.fillStyle = row.real ? 'rgba(243,207,122,0.16)' : 'rgba(127,212,255,0.2)';
      c.fill();
      c.fillStyle = color;
      c.fillText(tag, tx + dir * 12, y + 27, tw - 24);
      c.fillStyle = row.real ? '#fff6e0' : '#e6f7ff';
      c.font = `500 33px ${sans}`;
      wrap(c, row.title, w - pad * 2, 2).forEach((line, j) => c.fillText(line, start, y + 80 + j * 38));
    });
  });
}
