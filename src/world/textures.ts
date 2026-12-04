import * as THREE from 'three';

export type Pattern = 'atrium' | 'hex' | 'sand' | 'circuit' | 'stars' | 'panel' | 'corridor';

const cache = new Map<string, THREE.CanvasTexture>();

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function paint(pattern: Pattern, ctx: CanvasRenderingContext2D, n: number) {
  const r = rng(pattern.length * 7919);
  const line = (x1: number, y1: number, x2: number, y2: number) => {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };
  const noise = (alpha: number, light = 255) => {
    for (let i = 0; i < n * 6; i++) {
      ctx.fillStyle = `rgba(${light},${light},${light},${r() * alpha})`;
      ctx.fillRect(r() * n, r() * n, 1 + r() * 2, 1 + r() * 2);
    }
  };
  switch (pattern) {
    case 'atrium': {
      ctx.fillStyle = '#07080d';
      ctx.fillRect(0, 0, n, n);
      noise(0.05);
      ctx.strokeStyle = 'rgba(217,164,65,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, n - 3, n - 3);
      ctx.strokeStyle = 'rgba(217,164,65,0.18)';
      ctx.lineWidth = 1;
      line(n / 2, 0, n / 2, n);
      line(0, n / 2, n, n / 2);
      ctx.strokeStyle = 'rgba(63,184,255,0.12)';
      line(0, 0, n, n);
      line(n, 0, 0, n);
      break;
    }
    case 'corridor': {
      ctx.fillStyle = '#080a10';
      ctx.fillRect(0, 0, n, n);
      noise(0.05);
      ctx.strokeStyle = 'rgba(217,164,65,0.4)';
      ctx.lineWidth = 2;
      line(0, 1, n, 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      line(n / 2, 0, n / 2, n);
      break;
    }
    case 'hex': {
      ctx.fillStyle = '#05100f';
      ctx.fillRect(0, 0, n, n);
      noise(0.04, 180);
      const s = n / 8;
      const h = Math.sqrt(3) * s;
      ctx.lineWidth = 2;
      for (let row = -1; row < n / h + 1; row++) {
        for (let col = -1; col < n / (s * 1.5) + 1; col++) {
          const cx = col * s * 1.5;
          const cy = row * h + (col % 2 ? h / 2 : 0);
          ctx.strokeStyle = `rgba(60,230,190,${0.12 + r() * 0.2})`;
          ctx.beginPath();
          for (let k = 0; k <= 6; k++) {
            const a = (k / 6) * Math.PI * 2;
            const px = cx + Math.cos(a) * s * 0.92;
            const py = cy + Math.sin(a) * s * 0.92;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      break;
    }
    case 'sand': {
      const g = ctx.createLinearGradient(0, 0, n, n);
      g.addColorStop(0, '#1c130a');
      g.addColorStop(1, '#140d07');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, n, n);
      for (let y = 0; y < n; y += 6) {
        ctx.strokeStyle = `rgba(230,160,80,${0.04 + r() * 0.06})`;
        ctx.lineWidth = 1 + r() * 1.5;
        ctx.beginPath();
        for (let x = 0; x <= n; x += 8) ctx.lineTo(x, y + Math.sin((x / n) * Math.PI * 4 + y * 0.05) * 4);
        ctx.stroke();
      }
      noise(0.08, 240);
      ctx.strokeStyle = 'rgba(255,190,90,0.35)';
      ctx.lineWidth = 2;
      ctx.strokeRect(1, 1, n - 2, n - 2);
      break;
    }
    case 'circuit': {
      ctx.fillStyle = '#04060f';
      ctx.fillRect(0, 0, n, n);
      ctx.strokeStyle = 'rgba(80,120,255,0.18)';
      ctx.lineWidth = 1;
      for (let i = 0; i <= n; i += n / 16) {
        line(i, 0, i, n);
        line(0, i, n, i);
      }
      ctx.lineWidth = 2;
      for (let i = 0; i < 40; i++) {
        let x = Math.round((r() * n) / 32) * 32;
        let y = Math.round((r() * n) / 32) * 32;
        ctx.strokeStyle = r() > 0.7 ? 'rgba(170,110,255,0.6)' : 'rgba(63,184,255,0.55)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        for (let k = 0; k < 4; k++) {
          if (r() > 0.5) x += (r() > 0.5 ? 1 : -1) * 32 * Math.ceil(r() * 3);
          else y += (r() > 0.5 ? 1 : -1) * 32 * Math.ceil(r() * 3);
          ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = ctx.strokeStyle;
        ctx.fillRect(x - 3, y - 3, 6, 6);
      }
      break;
    }
    case 'stars': {
      ctx.fillStyle = '#030309';
      ctx.fillRect(0, 0, n, n);
      for (let i = 0; i < n * 1.2; i++) {
        const a = r();
        ctx.fillStyle = `rgba(${200 + r() * 55},${200 + r() * 55},255,${a * a})`;
        ctx.fillRect(r() * n, r() * n, a > 0.97 ? 2 : 1, a > 0.97 ? 2 : 1);
      }
      ctx.strokeStyle = 'rgba(160,140,255,0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(n / 2, n / 2, n * 0.45, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'panel': {
      ctx.fillStyle = '#0b0e16';
      ctx.fillRect(0, 0, n, n);
      noise(0.04);
      ctx.strokeStyle = 'rgba(0,0,0,0.8)';
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, n - 4, n - 4);
      line(0, n * 0.62, n, n * 0.62);
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      ctx.strokeRect(6, 6, n - 12, n - 12);
      break;
    }
  }
}

export function getTexture(pattern: Pattern, repeat = 1, size = 512): THREE.CanvasTexture {
  const key = `${pattern}:${repeat}:${size}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) paint(pattern, ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(key, tex);
  return tex;
}

export const ALL_PATTERNS: Pattern[] = ['atrium', 'hex', 'sand', 'circuit', 'stars', 'panel', 'corridor'];

let noise: THREE.CanvasTexture | null = null;

export function noiseTexture(): THREE.CanvasTexture {
  if (noise) return noise;
  const n = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = n;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const img = ctx.createImageData(n, n);
    for (let i = 0; i < n * n; i++) {
      const row = Math.floor(i / n);
      const v = Math.random() * 255;
      img.data.set([v, v, v, row % 3 === 0 ? 40 : 90 + Math.random() * 165], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  }
  noise = new THREE.CanvasTexture(canvas);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.repeat.set(2, 5);
  return noise;
}
