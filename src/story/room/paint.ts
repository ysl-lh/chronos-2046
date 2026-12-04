import * as THREE from 'three';

type Painter = (c: CanvasRenderingContext2D, w: number, h: number, rand: () => number) => void;

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function paint(w: number, h: number, draw: Painter, seed = 7): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, w, h, seeded(seed));
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function glow(c: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}

function windows(c: CanvasRenderingContext2D, rand: () => number, x: number, y: number, w: number, h: number, size: number, lit: number) {
  for (let wy = y + size; wy < y + h - size; wy += size * 2.4) {
    for (let wx = x + size; wx < x + w - size; wx += size * 2.2) {
      const r = rand();
      if (r > lit) continue;
      c.fillStyle = r < lit * 0.18 ? '#7fb6ff' : r < lit * 0.3 ? '#fff1d0' : '#ffb85c';
      c.globalAlpha = 0.55 + rand() * 0.45;
      c.fillRect(wx, wy, size, size * 1.3);
    }
  }
  c.globalAlpha = 1;
}

function palm(c: CanvasRenderingContext2D, x: number, base: number, h: number, lean: number) {
  c.strokeStyle = '#04050c';
  c.fillStyle = '#04050c';
  c.lineWidth = h * 0.05;
  c.beginPath();
  c.moveTo(x, base);
  c.quadraticCurveTo(x + lean * 0.3, base - h * 0.6, x + lean, base - h);
  c.stroke();
  const tx = x + lean;
  const ty = base - h;
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI + Math.PI;
    const len = h * (0.42 + (i % 3) * 0.06);
    c.lineWidth = h * 0.035;
    c.beginPath();
    c.moveTo(tx, ty);
    c.quadraticCurveTo(tx + Math.cos(a) * len * 0.6, ty + Math.sin(a) * len * 0.5 - h * 0.08, tx + Math.cos(a) * len, ty + Math.sin(a) * len * 0.35 + h * 0.12);
    c.stroke();
  }
}

export const paintCity: Painter = (c, w, h, rand) => {
  const sky = c.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#040820');
  sky.addColorStop(0.45, '#0f1c48');
  sky.addColorStop(0.7, '#33284e');
  sky.addColorStop(0.82, '#6a3a34');
  sky.addColorStop(1, '#1a0f14');
  c.fillStyle = sky;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 420; i++) {
    const y = rand() * h * 0.62;
    c.globalAlpha = (0.25 + rand() * 0.75) * (1 - y / (h * 0.7));
    c.fillStyle = rand() > 0.85 ? '#ffe6b8' : '#ffffff';
    const s = rand() > 0.94 ? 2.2 : 1.1;
    c.fillRect(rand() * w, y, s, s);
  }
  c.globalAlpha = 1;
  const mx = w * 0.7;
  const my = h * 0.2;
  const mr = h * 0.06;
  glow(c, mx, my, mr * 6, 'rgba(190,210,255,0.28)');
  c.fillStyle = '#fff4dc';
  c.beginPath();
  c.arc(mx, my, mr, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#0d1840';
  c.beginPath();
  c.arc(mx + mr * 0.45, my - mr * 0.18, mr * 0.92, 0, Math.PI * 2);
  c.fill();
  const haze = c.createLinearGradient(0, h * 0.62, 0, h * 0.85);
  haze.addColorStop(0, 'rgba(255,150,80,0)');
  haze.addColorStop(1, 'rgba(255,150,80,0.22)');
  c.fillStyle = haze;
  c.fillRect(0, h * 0.62, w, h * 0.23);

  const far = h * 0.8;
  for (let x = -10; x < w;) {
    const bw = 30 + rand() * 60;
    const bh = 14 + rand() * 38;
    c.fillStyle = '#100f22';
    c.fillRect(x, far - bh, bw, bh + h);
    windows(c, rand, x, far - bh, bw, bh, 3, 0.35);
    x += bw + rand() * 6;
  }
  const mq = w * 0.28;
  c.fillStyle = '#0a0a18';
  c.fillRect(mq - 7, far - h * 0.33, 14, h * 0.33);
  c.fillRect(mq - 11, far - h * 0.27, 22, 6);
  c.fillRect(mq - 9, far - h * 0.36, 18, h * 0.04);
  c.beginPath();
  c.arc(mq + 70, far - 40, 34, Math.PI, 0);
  c.fill();
  c.fillRect(mq + 30, far - 40, 80, 40);
  glow(c, mq, far - h * 0.36, 26, 'rgba(120,255,190,0.55)');
  c.fillStyle = '#b8ffe0';
  c.fillRect(mq - 2, far - h * 0.39, 4, 8);
  for (let i = 0; i < 4; i++) {
    c.fillStyle = '#fff1d0';
    c.fillRect(mq - 5 + (i % 2) * 7, far - h * 0.25 + Math.floor(i / 2) * 18, 3, 6);
  }

  const near = h * 0.93;
  for (let x = -20; x < w;) {
    const bw = 70 + rand() * 110;
    const bh = 40 + rand() * 60;
    c.fillStyle = '#07070f';
    c.fillRect(x, near - bh, bw, bh + h);
    c.fillRect(x - 3, near - bh - 5, bw + 6, 5);
    if (rand() > 0.5) c.fillRect(x + bw * 0.6, near - bh - 18, 16, 14);
    windows(c, rand, x + 4, near - bh, bw - 8, bh, 6, 0.4);
    x += bw + 10 + rand() * 30;
  }
  for (let i = 0; i < 16; i++) {
    const x = (i + 0.5) * (w / 16);
    glow(c, x, near + 6, 22, 'rgba(255,170,80,0.45)');
    c.fillStyle = '#ffd59a';
    c.fillRect(x - 1.5, near + 4, 3, 3);
  }
  palm(c, w * 0.08, h, h * 0.42, 18);
  palm(c, w * 0.47, h, h * 0.3, -14);
  palm(c, w * 0.93, h, h * 0.46, -22);
};

export const paintWood: Painter = (c, w, h, rand) => {
  const rows = 8;
  const rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -rand() * w * 0.5;
    while (x < w) {
      const len = w * (0.35 + rand() * 0.4);
      const l = 26 + rand() * 12;
      c.fillStyle = `hsl(${22 + rand() * 8}, ${32 + rand() * 12}%, ${l}%)`;
      c.fillRect(x, r * rh, len, rh);
      c.strokeStyle = 'rgba(30,14,6,0.25)';
      c.lineWidth = 1;
      for (let g = 0; g < 6; g++) {
        const gy = r * rh + rand() * rh;
        c.beginPath();
        c.moveTo(x, gy);
        c.bezierCurveTo(x + len * 0.3, gy + (rand() - 0.5) * 6, x + len * 0.6, gy + (rand() - 0.5) * 6, x + len, gy);
        c.stroke();
      }
      c.fillStyle = 'rgba(10,5,2,0.75)';
      c.fillRect(x, r * rh, 2, rh);
      x += len;
    }
    c.fillStyle = 'rgba(10,5,2,0.8)';
    c.fillRect(0, r * rh, w, 2);
  }
};

export const paintRug: Painter = (c, w, h) => {
  c.fillStyle = '#6e1a1d';
  c.fillRect(0, 0, w, h);
  const bands: [number, string][] = [
    [0, '#1d1114'],
    [10, '#d9a441'],
    [18, '#1d1114'],
    [30, '#e9dcc0'],
    [36, '#6e1a1d'],
  ];
  for (const [inset, color] of bands) {
    c.fillStyle = color;
    c.fillRect(inset, inset, w - inset * 2, h - inset * 2);
  }
  const s = 34;
  for (let y = 60; y < h - 60; y += s) {
    for (let x = 60; x < w - 60; x += s) {
      const odd = ((x + y) / s) % 2 === 0;
      c.fillStyle = odd ? '#d9a441' : '#22324f';
      c.beginPath();
      c.moveTo(x + s / 2, y);
      c.lineTo(x + s, y + s / 2);
      c.lineTo(x + s / 2, y + s);
      c.lineTo(x, y + s / 2);
      c.closePath();
      c.fill();
      c.fillStyle = '#e9dcc0';
      c.fillRect(x + s / 2 - 2, y + s / 2 - 2, 4, 4);
    }
  }
  c.strokeStyle = '#e9dcc0';
  c.lineWidth = 3;
  for (let x = 44; x < w - 44; x += 16) {
    c.beginPath();
    c.moveTo(x, 44);
    c.lineTo(x + 8, 52);
    c.lineTo(x + 16, 44);
    c.moveTo(x, h - 44);
    c.lineTo(x + 8, h - 52);
    c.lineTo(x + 16, h - 44);
    c.stroke();
  }
};

export const paintSpace: Painter = (c, w, h, rand) => {
  const g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0b1340');
  g.addColorStop(1, '#2a0f3c');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  for (let i = 0; i < 160; i++) {
    c.globalAlpha = rand();
    c.fillStyle = '#fff';
    c.fillRect(rand() * w, rand() * h, 1.5, 1.5);
  }
  c.globalAlpha = 1;
  glow(c, w * 0.55, h * 0.45, w * 0.5, 'rgba(255,140,90,0.35)');
  c.fillStyle = '#f08a4b';
  c.beginPath();
  c.arc(w * 0.55, h * 0.45, w * 0.22, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(243,207,122,0.9)';
  c.lineWidth = 4;
  c.beginPath();
  c.ellipse(w * 0.55, h * 0.45, w * 0.38, w * 0.09, -0.35, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = '#d9a441';
  c.fillRect(0, h - 26, w, 26);
};

export const paintDunes: Painter = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, '#2a1640');
  g.addColorStop(0.5, '#c0663a');
  g.addColorStop(1, '#f3cf7a');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  glow(c, w * 0.5, h * 0.52, w * 0.3, 'rgba(255,230,170,0.9)');
  const layers = ['#8a3b22', '#5e2416', '#3a150f'];
  layers.forEach((color, i) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, h);
    const base = h * (0.6 + i * 0.12);
    for (let x = 0; x <= w; x += 8) c.lineTo(x, base + Math.sin(x * 0.012 + i * 2) * h * 0.05);
    c.lineTo(w, h);
    c.fill();
  });
};

export const paintCode: Painter = (c, w, h, rand) => {
  c.fillStyle = '#060a16';
  c.fillRect(0, 0, w, h);
  const palette = ['#7fd4ff', '#f3cf7a', '#c792ea', '#9be38a', '#5c6b8a'];
  for (let y = 10, line = 0; y < h; y += 13, line++) {
    c.fillStyle = '#2b3550';
    c.fillRect(8, y, 12, 6);
    let x = 30 + (line % 5 === 0 ? 0 : 14 * Math.floor(rand() * 3));
    const n = 2 + Math.floor(rand() * 5);
    for (let k = 0; k < n && x < w - 20; k++) {
      const len = 12 + rand() * 60;
      c.fillStyle = palette[Math.floor(rand() * palette.length)];
      c.globalAlpha = 0.85;
      c.fillRect(x, y, len, 6);
      x += len + 6;
    }
    c.globalAlpha = 1;
  }
};

export const paintKeys: Painter = (c, w, h) => {
  c.fillStyle = '#0b0c10';
  c.fillRect(0, 0, w, h);
  const cols = 15;
  const rows = 5;
  const kw = w / cols;
  const kh = h / rows;
  for (let r = 0; r < rows; r++) {
    for (let k = 0; k < cols; k++) {
      const hue = 200 + (k / cols) * 120;
      c.fillStyle = `hsla(${hue}, 90%, 60%, 0.9)`;
      c.fillRect(k * kw + 1, r * kh + 1, kw - 2, kh - 2);
      c.fillStyle = '#16181f';
      c.fillRect(k * kw + 3, r * kh + 3, kw - 6, kh - 6);
    }
  }
};

export const paintHalo: Painter = (c, w, h) => {
  glow(c, w / 2, h / 2, Math.min(w, h) / 2, 'rgba(255,255,255,1)');
};

export const paintBeam: Painter = (c, w, h) => {
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
};
