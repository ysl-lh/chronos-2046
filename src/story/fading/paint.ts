import * as THREE from 'three';
import { canvasTexture } from '../city/paint';

export type Motif = 'city' | 'portal' | 'sahel' | 'robots' | 'bioprint';

export interface Memory {
  motif: Motif;
  title: string;
  tag: string;
  rtl: boolean;
}

const W = 320;
const H = 220;

function scene(c: CanvasRenderingContext2D, motif: Motif) {
  const sky = c.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#173f6e');
  sky.addColorStop(0.55, '#4f86b3');
  sky.addColorStop(0.85, '#e8a97f');
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  c.lineWidth = 4;
  if (motif === 'city') {
    const sun = c.createRadialGradient(90, 150, 0, 90, 150, 70);
    sun.addColorStop(0, 'rgba(255,240,200,1)');
    sun.addColorStop(1, 'rgba(255,200,140,0)');
    c.fillStyle = sun;
    c.fillRect(0, 60, 200, 160);
    c.fillStyle = '#e9dcc6';
    [[150, 70, 26], [182, 100, 22], [210, 55, 30], [246, 90, 24], [276, 120, 28], [120, 120, 22]].forEach(([x, y, w]) => c.fillRect(x, y, w, H - y));
    c.fillStyle = '#5d9a45';
    [[163, 66], [193, 96], [225, 51], [258, 86], [290, 116], [131, 116]].forEach(([x, y]) => {
      c.beginPath();
      c.arc(x, y, 12, Math.PI, 0);
      c.fill();
    });
  } else if (motif === 'portal') {
    c.fillStyle = '#071226';
    c.fillRect(0, 0, W, H);
    for (let i = 6; i > 0; i--) {
      c.strokeStyle = i % 2 ? '#f3cf7a' : '#7fd4ff';
      c.globalAlpha = 0.3 + i * 0.1;
      c.beginPath();
      c.ellipse(W / 2, H / 2 - 10, i * 22, i * 15, 0, 0, Math.PI * 2);
      c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = '#ffffff';
    c.beginPath();
    c.arc(W / 2, H / 2 - 10, 10, 0, Math.PI * 2);
    c.fill();
  } else if (motif === 'sahel') {
    c.fillStyle = '#0f4f6e';
    c.fillRect(0, 140, W, 80);
    c.strokeStyle = '#9fe1ff';
    for (let y = 152; y < H; y += 16) {
      c.beginPath();
      for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x / 18) * 3);
      c.stroke();
    }
    c.fillStyle = 'rgba(160,230,255,0.85)';
    [90, 140, 190].forEach((x) => c.fillRect(x, 60, 30, 80));
    c.fillStyle = '#16325e';
    c.fillRect(80, 48, 150, 8);
    c.fillStyle = '#5fd6ff';
    c.beginPath();
    c.moveTo(262, 50);
    c.quadraticCurveTo(290, 92, 262, 100);
    c.quadraticCurveTo(234, 92, 262, 50);
    c.fill();
  } else if (motif === 'robots') {
    c.fillStyle = '#e9edf5';
    c.beginPath();
    c.ellipse(W / 2, 92, 62, 54, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#0a0f1c';
    c.beginPath();
    c.ellipse(W / 2, 96, 44, 30, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#7fd4ff';
    [-16, 16].forEach((dx) => {
      c.beginPath();
      c.arc(W / 2 + dx, 96, 7, 0, Math.PI * 2);
      c.fill();
    });
    c.fillStyle = '#ffd9a0';
    c.beginPath();
    c.arc(W / 2 + 92, 120, 20, 0, Math.PI * 2);
    c.fill();
    c.fillRect(W / 2 + 76, 140, 32, 50);
  } else {
    c.strokeStyle = '#ff9fb0';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(W / 2, 150);
    c.bezierCurveTo(W / 2 - 90, 90, W / 2 - 40, 30, W / 2, 70);
    c.bezierCurveTo(W / 2 + 40, 30, W / 2 + 90, 90, W / 2, 150);
    c.stroke();
    c.strokeStyle = '#9fe1ff';
    c.lineWidth = 3;
    for (let s = -1; s <= 1; s += 2) {
      c.beginPath();
      for (let y = 30; y <= 170; y += 4) c.lineTo(250 + Math.sin(y / 14) * 18 * s, y);
      c.stroke();
    }
  }
}

export function memoryTexture(m: Memory): THREE.CanvasTexture {
  const sans = m.rtl ? '"Noto Kufi Arabic", system-ui, sans-serif' : 'Inter, system-ui, sans-serif';
  return canvasTexture(W, H, (c) => {
    scene(c, m.motif);
    const fade = c.createLinearGradient(0, H - 70, 0, H);
    fade.addColorStop(0, 'rgba(3,8,18,0)');
    fade.addColorStop(1, 'rgba(3,8,18,0.85)');
    c.fillStyle = fade;
    c.fillRect(0, H - 70, W, 70);
    c.direction = m.rtl ? 'rtl' : 'ltr';
    c.textAlign = m.rtl ? 'right' : 'left';
    c.textBaseline = 'middle';
    const x = m.rtl ? W - 14 : 14;
    c.fillStyle = '#ffffff';
    c.font = `600 24px ${sans}`;
    c.fillText(m.title, x, H - 24, W - 28);
    if (m.tag) {
      c.font = `700 15px ${m.rtl ? sans : '"JetBrains Mono", monospace'}`;
      const tw = c.measureText(m.tag).width + 16;
      c.fillStyle = 'rgba(3,8,18,0.6)';
      c.fillRect(m.rtl ? W - 10 - tw : 10, 10, tw, 26);
      c.strokeStyle = '#9fe1ff';
      c.lineWidth = 2;
      c.strokeRect(m.rtl ? W - 10 - tw : 10, 10, tw, 26);
      c.fillStyle = '#9fe1ff';
      c.fillText(m.tag, m.rtl ? W - 18 : 18, 24);
    }
    c.strokeStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 3;
    c.strokeRect(2, 2, W - 4, H - 4);
  });
}

export function shardGeometry(seed: number, w: number, h: number): THREE.ShapeGeometry {
  let s = seed;
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const pts: THREE.Vector2[] = [];
  const n = 9;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.3;
    const cx = Math.cos(a);
    const cy = Math.sin(a);
    const k = 1 / Math.max(Math.abs(cx), Math.abs(cy));
    const j = 0.78 + rand() * 0.22;
    pts.push(new THREE.Vector2((cx * k * j * w) / 2, (cy * k * j * h) / 2));
  }
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts));
  const p = g.attributes.position as THREE.BufferAttribute;
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + 0.5, p.getY(i) / h + 0.5);
  return g;
}
