import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../../exhibits/models';
import { G, mat } from '../../../world/materials';
import { Batch, type Item } from '../../city/Batch';
import { rng } from '../../city/data';
import { FLOOR_Y, Ground, KeyLight, SkyDome, Sun, useOwned, type LabSceneProps } from '../common';
import { litHouses, SOLAR_HOUSES } from '../labs';
import { useLab } from '../store';

const ROWS = 6;
const PER_ROW = 12;
const START = (ROWS * PER_ROW) / SOLAR_HOUSES[SOLAR_HOUSES.length - 1];

const OFF = new THREE.Color('#1b1d26');
const ON = new THREE.Color('#ffd27a');
const WRONG = new THREE.Color('#ff8a4a');

function Field() {
  const done = useLab((s) => s.done);
  const panels = useRef<THREE.InstancedMesh>(null);
  const legs = useRef<THREE.InstancedMesh>(null);
  const shown = useRef(START);
  const m = useMotion();
  const [d] = useState(() => new THREE.Object3D());
  const total = ROWS * PER_ROW;
  useFrame((_, dt) => {
    const goal = done ? total : START;
    const prev = Math.floor(shown.current);
    shown.current = goal > shown.current ? Math.min(goal, shown.current + dt * (m < 1 ? 400 : 40)) : goal;
    if (Math.floor(shown.current) === prev && panels.current?.userData.ready) return;
    const p = panels.current;
    const l = legs.current;
    if (!p || !l) return;
    p.userData.ready = true;
    for (let i = 0; i < total; i++) {
      const row = Math.floor(i / PER_ROW);
      const col = i % PER_ROW;
      const visible = i < shown.current;
      const x = (col - (PER_ROW - 1) / 2) * 1.9;
      const z = -6 - row * 2.2;
      d.position.set(x, FLOOR_Y + 0.55, z);
      d.rotation.set(-0.55, 0, 0);
      d.scale.set(visible ? 1.7 : 0, 0.05, visible ? 1 : 0);
      d.updateMatrix();
      p.setMatrixAt(i, d.matrix);
      d.position.set(x, FLOOR_Y + 0.25, z);
      d.rotation.set(0, 0, 0);
      d.scale.set(visible ? 0.06 : 0, 0.5, visible ? 0.06 : 0);
      d.updateMatrix();
      l.setMatrixAt(i, d.matrix);
    }
    p.instanceMatrix.needsUpdate = true;
    l.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <instancedMesh ref={panels} args={[G.box(), mat.standard('#1c3d82', 0.15, 0.8), total]} frustumCulled={false} castShadow />
      <instancedMesh ref={legs} args={[G.box(), mat.standard('#9aa0ab', 0.5, 0.6), total]} frustumCulled={false} castShadow />
    </group>
  );
}

function Village() {
  const { value, done } = useLab();
  const walls = useRef<THREE.InstancedMesh>(null);
  const roofs = useRef<THREE.InstancedMesh>(null);
  const windows = useRef<THREE.InstancedMesh>(null);
  const lit = useRef(0);
  const m = useMotion();
  const [c] = useState(() => new THREE.Color());
  const roof = useOwned(() => new THREE.ConeGeometry(0.75, 0.45, 4).rotateY(Math.PI / 4));
  const count = SOLAR_HOUSES[SOLAR_HOUSES.length - 1];

  useLayoutEffect(() => {
    const d = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const x = ((i % 3) - 1) * 0.62;
      const z = (Math.floor(i / 3) - 1) * 0.62;
      d.position.set(x, -0.35, z);
      d.scale.set(0.38, 0.32, 0.38);
      d.updateMatrix();
      walls.current?.setMatrixAt(i, d.matrix);
      d.position.set(x, -0.08, z);
      d.scale.setScalar(0.38);
      d.updateMatrix();
      roofs.current?.setMatrixAt(i, d.matrix);
      d.position.set(x, -0.36, z + 0.195);
      d.scale.set(0.14, 0.12, 0.01);
      d.updateMatrix();
      windows.current?.setMatrixAt(i, d.matrix);
    }
    for (const ref of [walls, roofs, windows]) if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [count]);

  useFrame((_, dt) => {
    const w = windows.current;
    if (!w) return;
    const goal = litHouses(value, done);
    lit.current = m < 1 ? goal : lit.current + Math.sign(goal - lit.current) * Math.min(Math.abs(goal - lit.current), dt * 6);
    const wrong = !done && value >= 0;
    for (let i = 0; i < count; i++) w.setColorAt(i, count - 1 - i < Math.round(lit.current) ? c.copy(wrong ? WRONG : ON) : OFF);
    if (w.instanceColor) w.instanceColor.needsUpdate = true;
  });

  return (
    <group rotation-y={-0.5}>
      <mesh geometry={G.cylinder(32)} material={mat.standard('#d9a56a', 1, 0)} position={[0, -0.55, 0]} scale={[1.2, 0.06, 1.2]} receiveShadow />
      <instancedMesh ref={walls} args={[G.box(), mat.standard('#e9dcc4', 0.9, 0), count]} frustumCulled={false} castShadow />
      <instancedMesh ref={roofs} args={[roof, mat.standard('#b5623a', 0.8, 0), count]} frustumCulled={false} />
      <instancedMesh ref={windows} args={[G.box(), mat.glow('#ffffff'), count]} frustumCulled={false} />
      <mesh geometry={G.box()} material={mat.standard('#1c3d82', 0.15, 0.8)} position={[0.95, -0.3, 0.6]} rotation={[-0.6, 0, 0]} scale={[0.5, 0.03, 0.32]} />
    </group>
  );
}

function countryside() {
  const r = rng(53);
  const hills: Item[] = [];
  for (let i = 0; i < 7; i++) hills.push({ p: [-36 + i * 12 + r() * 4, FLOOR_Y - 2.2, -28 - r() * 6], s: [9 + r() * 6, 4 + r() * 2.5, 6 + r() * 3] });
  const trunks: Item[] = [];
  const crowns: Item[] = [];
  for (let i = 0; i < 12; i++) {
    const x = (i % 2 ? 1 : -1) * (13 + r() * 9);
    const z = -4 - r() * 16;
    const h = 1 + r() * 0.8;
    trunks.push({ p: [x, FLOOR_Y + h / 2, z], s: [0.1, h, 0.1] });
    crowns.push({ p: [x, FLOOR_Y + h + 0.3, z], s: [0.7 + r() * 0.4, 0.8 + r() * 0.4, 0.7 + r() * 0.4] });
  }
  const puffs = Array.from({ length: 8 }, () => ({ x: (r() - 0.5) * 50, y: 6.5 + r() * 3, z: -20 - r() * 10, n: 3 + Math.floor(r() * 3), s: 1 + r() * 1.2 }));
  return { hills, trunks, crowns, puffs };
}

function Clouds({ puffs }: { puffs: { x: number; y: number; z: number; n: number; s: number }[] }) {
  const group = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame((_, dt) => {
    group.current?.children.forEach((c) => {
      c.position.x += dt * 0.25 * m;
      if (c.position.x > 30) c.position.x = -30;
    });
  });
  const material = useOwned(() => new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#fff6ea', emissiveIntensity: 0.6, roughness: 1, fog: false }));
  return (
    <group ref={group}>
      {puffs.map((p, i) => (
        <group key={i} position={[p.x, p.y, p.z]} scale={p.s}>
          {Array.from({ length: p.n }, (_, k) => (
            <mesh key={k} geometry={G.sphere(16)} material={material} position={[(k - (p.n - 1) / 2) * 1.1, (k % 2) * 0.35, 0]} scale={[1.2 - (k % 2) * 0.3, 0.75, 0.8]} />
          ))}
        </group>
      ))}
    </group>
  );
}

export function SolarScene({ show, scale }: LabSceneProps) {
  const land = useState(countryside)[0];
  return (
    <>
      <SkyDome top="#3f7fc0" horizon="#efd3a4" bottom="#d6a970" glow="#fff6dc" glowDir={[5, 9, -42]} />
      <hemisphereLight args={['#e8f4ff', '#b08050', 0.75]} />
      <KeyLight position={[6, 12, 4]} intensity={2.1} color="#fff6e0" />
      <Ground color="#deb07a" />
      <Batch geometry={G.sphere(24)} material={mat.standard('#b89660', 1, 0)} items={land.hills} />
      <Batch geometry={G.cylinder(6)} material={mat.standard('#6b4a2b', 0.9, 0)} items={land.trunks} shadows />
      <Batch geometry={G.ico(1)} material={mat.standard('#5e8f3c', 0.85, 0)} items={land.crowns} shadows />
      <Clouds puffs={land.puffs} />
      <Sun position={[5, 9, -42]} radius={2.4} color="#fffbe8" />
      <Field />
      <group position={show} scale={scale}>
        <Village />
      </group>
    </>
  );
}
