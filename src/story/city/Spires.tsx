import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { G, geo, mat } from '../../world/materials';
import { Batch, type Item, tileByInstance } from './Batch';
import { hazeFragment, hazeVertex } from '../../shaders/city';
import { BRIDGES, GROUND, PALETTE, rng, SPIRES } from './data';
import { glassTextures } from './paint';

const TWIST = 1.3;
const TAPER = 0.38;

function spireGeometry() {
  const g = new THREE.BoxGeometry(1, 1, 1, 1, 32, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const k = p.getY(i) + 0.5;
    const a = k * TWIST;
    const s = 1 - k * TAPER;
    const x = p.getX(i) * s;
    const z = p.getZ(i) * s;
    p.setXYZ(i, x * Math.cos(a) - z * Math.sin(a), p.getY(i), x * Math.sin(a) + z * Math.cos(a));
  }
  g.computeVertexNormals();
  return g;
}

function useGlass() {
  const r = useMemo(() => {
    const tex = glassTextures();
    const material = tileByInstance(
      new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.lights, emissive: '#ffffff', emissiveIntensity: 1.25, roughness: 0.18, metalness: 0.65, envMapIntensity: 1.6 }),
      0.5,
      1 / 8,
    );
    return { tex, material };
  }, []);
  useEffect(
    () => () => {
      r.tex.map.dispose();
      r.tex.lights.dispose();
      r.material.dispose();
    },
    [r],
  );
  return r.material;
}

const halfAt = (i: number, y: number) => SPIRES[i].w * 0.5 * (1 - (y / SPIRES[i].h) * TAPER);

function structure() {
  const twisted: Item[] = [];
  const hex: Item[] = [];
  const crowns: Item[] = [];
  const masts: Item[] = [];
  const gardens: Item[] = [];
  SPIRES.forEach((s, i) => {
    const body: Item = { p: [s.x, GROUND + s.h / 2, s.z], s: [s.w, s.h, s.w], r: [0, s.turn, 0] };
    (i % 2 ? hex : twisted).push(body);
    const top = GROUND + s.h;
    crowns.push({ p: [s.x, top + s.h * 0.05, s.z], s: [s.w * 0.42, s.h * 0.1, s.w * 0.42], r: [0, s.turn + (i % 2 ? 0 : TWIST), 0] });
    masts.push({ p: [s.x, top + s.h * 0.16, s.z], s: [0.05, s.h * 0.14, 0.05] });
    for (const f of [0.3, 0.62]) gardens.push({ p: [s.x, GROUND + s.h * f, s.z], s: [halfAt(i, s.h * f) * 1.55, 0.35, halfAt(i, s.h * f) * 1.55] });
  });
  const decks: Item[] = [];
  const strips: Item[] = [];
  for (const [a, b, y] of BRIDGES) {
    const A = SPIRES[a];
    const B = SPIRES[b];
    const dx = B.x - A.x;
    const dz = B.z - A.z;
    const len = Math.hypot(dx, dz);
    const r: [number, number, number] = [0, -Math.atan2(dz, dx), 0];
    const mid: [number, number, number] = [(A.x + B.x) / 2, GROUND + y, (A.z + B.z) / 2];
    decks.push({ p: mid, s: [len, 0.5, 0.95], r });
    strips.push({ p: [mid[0], mid[1] - 0.28, mid[2]], s: [len, 0.06, 1.02], r });
  }
  return { twisted, hex, crowns, masts, gardens, decks, strips };
}

function farLayer(count: number) {
  const r = rng(29);
  const items: Item[] = [];
  for (let i = 0; items.length < count && i < count * 6; i++) {
    const x = -45 + r() * 180;
    if (x > 30 && x < 68) continue;
    const h = 16 + r() * 46;
    const w = 2.5 + r() * 3;
    items.push({ p: [x, GROUND + h / 2, -98 - r() * 26], s: [w, h, w * (0.7 + r() * 0.6)], r: [0, r() * Math.PI, 0] });
  }
  return items;
}

function useHaze() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: hazeVertex,
        fragmentShader: hazeFragment,
        uniforms: { uMid: { value: new THREE.Color(PALETTE.mid) }, uHorizon: { value: new THREE.Color(PALETTE.horizon) }, uLight: { value: new THREE.Color('#ffd9a0') } },
        fog: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

function Halos() {
  const group = useRef<THREE.Group>(null);
  const m = useMotion();
  const rings = useMemo(
    () =>
      [0, 4, 5].flatMap((i) =>
        [0.48, 0.78].map((f, k) => ({ key: `${i}-${k}`, s: SPIRES[i], y: GROUND + SPIRES[i].h * f, r: halfAt(i, SPIRES[i].h * f) * 2.3, gold: k === 1 })),
      ),
    [],
  );
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    group.current?.children.forEach((c, i) => {
      c.rotation.y = Math.sin(t * 0.4 + i * 1.7) * 0.14;
      c.position.y = rings[i].y + Math.sin(t * 0.6 + i) * 0.4;
    });
  });
  return (
    <group ref={group}>
      {rings.map((h) => (
        <mesh key={h.key} geometry={G.torus(0.025, 96)} material={h.gold ? mat.goldGlow() : mat.holoGlow()} position={[h.s.x, h.y, h.s.z]} rotation={[Math.PI / 2 + 0.12, 0.08, 0]} scale={h.r} />
      ))}
    </group>
  );
}

function Beacons() {
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff5a4a', toneMapped: false }), []);
  const m = useMotion();
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }) => {
    const on = m < 1 ? 0.6 : Math.sin(clock.elapsedTime * 2.4) > 0.2 ? 1.6 : 0.25;
    material.color.setRGB(on, on * 0.32, on * 0.26);
  });
  const items = useMemo<Item[]>(() => SPIRES.map((s) => ({ p: [s.x, GROUND + s.h * 1.23, s.z], s: 0.22 })), []);
  return <Batch geometry={G.sphere(10)} material={material} items={items} />;
}

export function Spires({ density }: { density: number }) {
  const glass = useGlass();
  const haze = useHaze();
  const parts = useMemo(structure, []);
  const far = useMemo(() => farLayer(Math.round(34 * density)), [density]);
  const twist = geo('city:spire', spireGeometry);
  const hex = geo('city:hex', () => new THREE.CylinderGeometry(0.62 * (1 - TAPER * 0.4), 0.62, 1, 6, 1));
  const cone = geo('city:crown', () => new THREE.ConeGeometry(1, 1, 4));
  const metal = mat.standard('#e8edf2', 0.25, 0.8);
  return (
    <>
      <Batch geometry={twist} material={glass} items={parts.twisted} />
      <Batch geometry={hex} material={glass} items={parts.hex} />
      <Batch geometry={cone} material={metal} items={parts.crowns} />
      <Batch geometry={G.cylinder(6)} material={metal} items={parts.masts} />
      <Batch geometry={G.cylinder(24)} material={mat.standard('#5d9a45', 0.85, 0)} items={parts.gardens} />
      <Batch geometry={G.box()} material={mat.standard('#f1ede6', 0.35, 0.3)} items={parts.decks} />
      <Batch geometry={G.box()} material={mat.glow('#7fd4ff', 1.5)} items={parts.strips} />
      <Batch geometry={G.box()} material={haze} items={far} />
      <Halos />
      <Beacons />
    </>
  );
}
