import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { G, geo, mat } from '../../world/materials';
import { Batch, type Item } from './Batch';
import { GROUND, rng, SHORE } from './data';

function frondGeometry() {
  const g = new THREE.PlaneGeometry(1, 0.32, 8, 1);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) + 0.5;
    const w = p.getY(i) * (1 - x * 0.8);
    p.setXYZ(i, x, x * 0.25 - x * x * 0.75, w);
  }
  g.computeVertexNormals();
  return g;
}

function palms(density: number) {
  const r = rng(3);
  const spots: [number, number][] = [];
  for (let z = -7; z > -29; z -= 4.5) spots.push([-2.3, z], [2.3, z - 2.2]);
  for (let z = -9; z > -46; z -= 6) spots.push([SHORE + 0.6, z]);
  for (let i = 0; i < 9; i++) {
    const a = Math.PI * 0.15 + (i / 8) * Math.PI * 0.7;
    spots.push([Math.cos(a) * 9.5, -38 + Math.sin(a) * 9.5]);
  }
  const kept = spots.filter((_, i) => density >= 1 || i % 3 !== 2);
  const trunks: Item[] = [];
  const fronds: Item[] = [];
  for (const [x, z] of kept) {
    const h = 3.2 + r() * 1.8;
    trunks.push({ p: [x, GROUND + h / 2, z], s: [1, h, 1] });
    const spin = r() * Math.PI;
    for (let k = 0; k < 8; k++) fronds.push({ p: [x, GROUND + h, z], s: 1.05 + r() * 0.45, r: [0, spin + (k / 8) * Math.PI * 2, 0.1 + r() * 0.35] });
  }
  return { trunks, fronds };
}

function trees(density: number) {
  const r = rng(17);
  const trunks: Item[] = [];
  const crowns: Item[] = [];
  const blossoms: Item[] = [];
  const add = (x: number, z: number, size: number) => {
    trunks.push({ p: [x, GROUND + size * 0.5, z], s: [0.12 * size, size, 0.12 * size] });
    (trunks.length % 4 ? crowns : blossoms).push({ p: [x, GROUND + size * 1.05, z], s: [size * 1.1, size * 0.38, size * 1.1], r: [0, r() * 3, 0] });
  };
  for (let i = 0; i < 7; i++) add(4.4 + r() * 2, -8 - i * 3.4, 0.8 + r() * 0.35);
  for (let i = 0; i < 26 * density; i++) add(8 + r() * 30, -30 - r() * 50, 1 + r() * 0.8);
  for (let i = 0; i < 70 * density; i++) {
    const row = i % 3;
    add(26 + (i / (70 * density)) * 110 + r() * 2, -96 - row * 3 - r(), 1.6 + r() * 0.9);
  }
  return { trunks, crowns, blossoms };
}

export function Greenery({ density }: { density: number }) {
  const p = useMemo(() => palms(density), [density]);
  const t = useMemo(() => trees(density), [density]);
  const dunes = useMemo<Item[]>(
    () => [
      { p: [80, GROUND - 6, -150], s: [60, 12, 30] },
      { p: [140, GROUND - 8, -120], s: [70, 16, 40] },
      { p: [30, GROUND - 7, -175], s: [80, 13, 30] },
      { p: [-20, GROUND - 9, -230], s: [90, 14, 30] },
    ],
    [],
  );
  const frond = geo('city:frond', frondGeometry);
  const trunk = geo('city:palm', () => new THREE.CylinderGeometry(0.09, 0.15, 1, 6));
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: '#3f7a32', roughness: 0.8, side: THREE.DoubleSide }), []);
  useEffect(() => () => leaf.dispose(), [leaf]);
  return (
    <>
      <Batch geometry={trunk} material={mat.standard('#7a5a3c', 0.95, 0)} items={p.trunks} />
      <Batch geometry={frond} material={leaf} items={p.fronds} />
      <Batch geometry={G.cylinder(5)} material={mat.standard('#6b4c33', 0.95, 0)} items={t.trunks} />
      <Batch geometry={G.ico(1)} material={mat.standard('#4f7f3a', 0.9, 0)} items={t.crowns} />
      <Batch geometry={G.ico(1)} material={mat.standard('#e39aa8', 0.85, 0)} items={t.blossoms} />
      <Batch geometry={G.sphere(24)} material={mat.standard('#d9b385', 1, 0)} items={dunes} />
    </>
  );
}
