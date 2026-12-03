import * as THREE from 'three';

const cache = new Map<string, THREE.CanvasTexture>();

export function clearLabelCache() {
  cache.forEach((t) => t.dispose());
  cache.clear();
}

export function labelTexture(key: string, title: string, year: number, kindLabel: string, fictional: boolean, rtl: boolean): THREE.CanvasTexture {
  const id = `${key}|${title}|${kindLabel}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const w = 1024;
  const h = 384;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = 'rgba(5,6,10,0.92)';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = fictional ? 'rgba(63,184,255,0.7)' : 'rgba(217,164,65,0.8)';
    ctx.lineWidth = 4;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = fictional ? '#7fd4ff' : '#f3cf7a';
    ctx.font = '600 96px Cinzel, Georgia, serif';
    ctx.fillText(String(year), w / 2, 118);
    ctx.fillStyle = '#efe9dc';
    let size = 56;
    const font = rtl ? '"Noto Kufi Arabic", sans-serif' : 'Inter, sans-serif';
    ctx.font = `500 ${size}px ${font}`;
    while (ctx.measureText(title).width > w - 80 && size > 28) {
      size -= 2;
      ctx.font = `500 ${size}px ${font}`;
    }
    ctx.fillText(title, w / 2, 220);
    ctx.font = `500 30px ${rtl ? font : '"JetBrains Mono", monospace'}`;
    ctx.fillStyle = fictional ? 'rgba(127,212,255,0.9)' : 'rgba(243,207,122,0.85)';
    ctx.fillText(rtl ? kindLabel : kindLabel.toUpperCase().split('').join(' '), w / 2, 310);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  cache.set(id, tex);
  return tex;
}

export function signTexture(text: string, sub: string, color: string, rtl: boolean): THREE.CanvasTexture {
  const id = `sign|${text}|${sub}|${color}`;
  const hit = cache.get(id);
  if (hit) return hit;
  const c = document.createElement('canvas');
  c.width = 2048;
  c.height = 320;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.direction = rtl ? 'rtl' : 'ltr';
    ctx.textAlign = 'center';
    ctx.fillStyle = color;
    ctx.font = rtl ? '600 120px "Noto Kufi Arabic", sans-serif' : '600 128px Cinzel, Georgia, serif';
    ctx.fillText(rtl ? text : text.toUpperCase(), 1024, 150);
    ctx.fillStyle = 'rgba(232,228,218,0.75)';
    ctx.font = rtl ? '400 52px "Noto Kufi Arabic", sans-serif' : '300 54px Inter, sans-serif';
    ctx.fillText(sub, 1024, 260);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  cache.set(id, tex);
  return tex;
}
