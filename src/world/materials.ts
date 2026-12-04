import * as THREE from 'three';

const cache = new Map<string, THREE.Material>();

function memo<T extends THREE.Material>(key: string, make: () => T): T {
  let m = cache.get(key) as T | undefined;
  if (!m) {
    m = make();
    cache.set(key, m);
  }
  return m;
}

export const mat = {
  obsidian: () => memo('obsidian', () => new THREE.MeshStandardMaterial({ color: '#0c0e14', roughness: 0.35, metalness: 0.7 })),
  navy: () => memo('navy', () => new THREE.MeshStandardMaterial({ color: '#0d1630', roughness: 0.5, metalness: 0.5 })),
  darkMetal: () => memo('darkMetal', () => new THREE.MeshStandardMaterial({ color: '#1a1d26', roughness: 0.3, metalness: 0.9 })),
  gold: () => memo('gold', () => new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.25, metalness: 1, emissive: '#3a2506', emissiveIntensity: 0.6 })),
  goldGlow: () => memo('goldGlow', () => new THREE.MeshBasicMaterial({ color: '#f3cf7a', toneMapped: false })),
  holoGlow: () => memo('holoGlow', () => new THREE.MeshBasicMaterial({ color: '#7fd4ff', toneMapped: false })),
  glass: () =>
    memo('glass', () => new THREE.MeshStandardMaterial({ color: '#9fe1ff', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.18, depthWrite: false })),
  white: () => memo('white', () => new THREE.MeshStandardMaterial({ color: '#d8dce6', roughness: 0.4, metalness: 0.3 })),
  glow: (color: string, intensity = 1) =>
    memo(`glow:${color}:${intensity}`, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false })),
  emissive: (color: string, emissive = color, intensity = 1.2) =>
    memo(`em:${color}:${emissive}:${intensity}`, () => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: intensity, roughness: 0.4, metalness: 0.2 })),
  standard: (color: string, roughness = 0.5, metalness = 0.3) =>
    memo(`std:${color}:${roughness}:${metalness}`, () => new THREE.MeshStandardMaterial({ color, roughness, metalness })),
  translucent: (color: string, opacity = 0.35) =>
    memo(`tr:${color}:${opacity}`, () => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
  ghost: (opacity: number) =>
    memo(`ghost:${opacity}`, () => new THREE.MeshBasicMaterial({ color: '#7fd4ff', wireframe: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })),
};

const geoCache = new Map<string, THREE.BufferGeometry>();

export function geo<T extends THREE.BufferGeometry>(key: string, make: () => T): T {
  let g = geoCache.get(key) as T | undefined;
  if (!g) {
    g = make();
    geoCache.set(key, g);
  }
  return g;
}

export const G = {
  box: () => geo('box', () => new THREE.BoxGeometry(1, 1, 1)),
  sphere: (seg = 24) => geo(`sphere:${seg}`, () => new THREE.SphereGeometry(1, seg, Math.round(seg * 0.66))),
  cylinder: (seg = 24) => geo(`cyl:${seg}`, () => new THREE.CylinderGeometry(1, 1, 1, seg)),
  torus: (tube = 0.04, seg = 64) => geo(`torus:${tube}:${seg}`, () => new THREE.TorusGeometry(1, tube, 8, seg)),
  plane: () => geo('plane', () => new THREE.PlaneGeometry(1, 1)),
  octa: () => geo('octa', () => new THREE.OctahedronGeometry(1, 0)),
  ring: (radius: number, tube: number, seg = 128) => geo(`ring:${radius}:${tube}:${seg}`, () => new THREE.TorusGeometry(radius, tube, 6, seg)),
  arch: (w: number, h: number, tube: number) =>
    geo(`arch:${w}:${h}:${tube}`, () => {
      const pts = Array.from({ length: 49 }, (_, i) => {
        const a = (i / 48) * Math.PI;
        return new THREE.Vector3(Math.cos(a) * w, Math.sin(a) * h, 0);
      });
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 96, tube, 6, false);
    }),
  ico: (d = 1) => geo(`ico:${d}`, () => new THREE.IcosahedronGeometry(1, d)),
};
