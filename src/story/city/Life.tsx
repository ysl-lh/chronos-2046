import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { Robot, useMotion } from '../../exhibits/models';
import { G, mat } from '../../world/materials';
import { GROUND } from './data';

const CARS = [
  { y: 4.2, z: -18, speed: 3.2, color: '#f3f4f6', light: '#9fe1ff', phase: 0 },
  { y: 5.6, z: -24, speed: -2.6, color: '#d9a441', light: '#ffe2a8', phase: 9 },
  { y: 3.4, z: -30, speed: 2.2, color: '#e7ddcc', light: '#7fd4ff', phase: 22 },
  { y: 7, z: -36, speed: -3.6, color: '#c9d6e6', light: '#ffcf8a', phase: 14 },
];
const SPAN = 70;
const WALKERS = [
  { x: -4.6, z0: -22, z1: -5, speed: 0.55, phase: 0 },
  { x: 4.8, z0: -26, z1: -7, speed: 0.45, phase: 2.4 },
  { x: -3.4, z0: -30, z1: -14, speed: 0.4, phase: 4.1 },
];
const HOLOS: [number, number, number][] = [
  [-5.5, 2.4, -16],
  [5.6, 2.8, -20],
  [-2.8, 3.2, -27],
];

function FlyingCar({ car }: { car: (typeof CARS)[number] }) {
  const ref = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime * m;
    const span = (((car.phase + t * Math.abs(car.speed)) % SPAN) + SPAN) % SPAN;
    g.position.set((car.speed > 0 ? span : SPAN - span) - SPAN / 2, car.y + Math.sin(t * 1.3 + car.phase) * 0.25, car.z);
    g.rotation.set(Math.sin(t * 1.3 + car.phase) * 0.04, car.speed > 0 ? 0 : Math.PI, Math.sin(t + car.phase) * 0.06);
  });
  return (
    <group ref={ref}>
      <mesh geometry={G.sphere(20)} material={mat.standard(car.color, 0.25, 0.6)} scale={[1.1, 0.28, 0.5]} />
      <mesh geometry={G.sphere(16)} material={mat.translucent('#7fd4ff', 0.55)} position={[0.15, 0.2, 0]} scale={[0.5, 0.2, 0.36]} />
      <mesh geometry={G.box()} material={mat.glow(car.light, 1.8)} position={[1.05, 0, 0]} scale={[0.06, 0.06, 0.6]} />
      <mesh geometry={G.box()} material={mat.glow('#ff6b5a', 1.6)} position={[-1.08, 0.02, 0]} scale={[0.05, 0.05, 0.5]} />
      <mesh geometry={G.box()} material={mat.translucent(car.light, 0.25)} position={[-2.2, 0, 0]} scale={[2.2, 0.04, 0.04]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={G.torus(0.05, 24)} material={mat.glow(car.light, 1.4)} position={[-0.1, -0.22, 0.42 * s]} rotation-x={Math.PI / 2} scale={0.28} />
      ))}
    </group>
  );
}

function Walker({ w }: { w: (typeof WALKERS)[number] }) {
  const ref = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime * m * w.speed + w.phase;
    const k = (Math.sin(t) + 1) / 2;
    g.position.set(w.x, GROUND + 0.75 + Math.abs(Math.sin(t * 6)) * 0.03, w.z0 + (w.z1 - w.z0) * k);
    g.rotation.y = Math.cos(t) > 0 ? 0 : Math.PI;
  });
  return (
    <group ref={ref}>
      <Robot />
    </group>
  );
}

function HoloBeacon({ p, i }: { p: [number, number, number]; i: number }) {
  const ref = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime * m;
    g.rotation.y = t * 0.6 + i;
    g.position.y = p[1] + Math.sin(t * 0.9 + i) * 0.15;
  });
  return (
    <group position={[p[0], 0, p[2]]}>
      <group ref={ref}>
        <mesh geometry={G.ico(1)} material={mat.translucent('#7fd4ff', 0.35)} scale={0.45} />
        <mesh geometry={G.octa()} material={mat.holoGlow()} scale={0.16} />
        <mesh geometry={G.torus(0.02, 48)} material={mat.glow('#9fe1ff', 1.3)} rotation-x={Math.PI / 2} scale={0.8} />
        <mesh geometry={G.torus(0.02, 48)} material={mat.goldGlow()} rotation-z={Math.PI / 3} scale={0.62} />
      </group>
      <mesh geometry={G.cylinder(16)} material={mat.translucent('#7fd4ff', 0.08)} position-y={(GROUND + p[1]) / 2} scale={[0.05, p[1] - GROUND, 0.05]} />
      <mesh geometry={G.cylinder(16)} material={mat.glow('#7fd4ff', 1.2)} position-y={GROUND + 0.05} scale={[0.25, 0.1, 0.25]} />
    </group>
  );
}

export function Life() {
  return (
    <>
      {CARS.map((c) => (
        <FlyingCar key={c.z} car={c} />
      ))}
      {WALKERS.map((w) => (
        <Walker key={w.z0} w={w} />
      ))}
      {HOLOS.map((p, i) => (
        <HoloBeacon key={i} p={p} i={i} />
      ))}
    </>
  );
}
