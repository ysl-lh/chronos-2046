import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { G, geo, mat } from '../../world/materials';
import { Batch, type Item, tileByInstance } from './Batch';
import { GROUND, rng, SHORE, SPIRES } from './data';
import { facadeTextures, haloTexture } from './paint';

const SOLAR: [number, number] = [22, -70];
const MUSEUM: [number, number] = [0, -38];

function layout(count: number) {
  const r = rng(11);
  const round: Item[] = [];
  const square: Item[] = [];
  const roofs: Item[] = [];
  const terraces: Item[] = [];
  const placed: [number, number, number][] = [];
  for (let tries = 0; placed.length < count && tries < count * 30; tries++) {
    const x = SHORE + 1 + r() * 44;
    const z = -26 - r() * 60;
    const w = 1 + r() * 1.1;
    if (x < 7 && z > -48) continue;
    if (x > 8 && z > -30) continue;
    if (Math.hypot(x - SOLAR[0], z - SOLAR[1]) < 12) continue;
    if (SPIRES.some((s) => Math.hypot(s.x - x, s.z - z) < s.w * 1.6 + w * 1.3)) continue;
    if (placed.some(([px, pz, pw]) => Math.hypot(px - x, pz - z) < (pw + w) * 1.25)) continue;
    placed.push([x, z, w]);
    const core = Math.exp(-((x - 10) ** 2 + (z + 58) ** 2) / 260);
    const h = 5 + r() * 9 + core * 15;
    if (r() < 0.55) {
      round.push({ p: [x, GROUND + h / 2, z], s: [w, h, w] });
      terraces.push({ p: [x, GROUND + h * 0.62, z], s: [w * 1.12, 0.32, w * 1.12] });
      roofs.push({ p: [x, GROUND + h, z], s: [w * 0.92, 0.5, w * 0.92] });
    } else {
      const d = w * (0.8 + r() * 0.5);
      const rot: [number, number, number] = [0, (r() - 0.5) * 0.6, 0];
      square.push({ p: [x, GROUND + h / 2, z], s: [w * 1.7, h, d * 1.7], r: rot });
      roofs.push({ p: [x, GROUND + h, z], s: [w * 0.75, 0.4, d * 0.75], r: rot });
    }
  }
  return { round, square, roofs, terraces };
}

function useFacade() {
  const r = useMemo(() => {
    const tex = facadeTextures();
    const material = tileByInstance(
      new THREE.MeshStandardMaterial({ map: tex.map, emissiveMap: tex.lights, emissive: '#ffffff', emissiveIntensity: 1.1, roughness: 0.75, metalness: 0.05 }),
      0.8,
      1 / 9.6,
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

function Museum() {
  const ring = useRef<THREE.Group>(null);
  const globe = useRef<THREE.Group>(null);
  const m = useMotion();
  const dome = geo('city:dome', () => new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2));
  const lattice = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f3cf7a', wireframe: true, transparent: true, opacity: 0.35, toneMapped: false }), []);
  useEffect(() => () => lattice.dispose(), [lattice]);
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.y += dt * 0.15 * m;
    if (globe.current) globe.current.rotation.y -= dt * 0.1 * m;
  });
  return (
    <group position={[MUSEUM[0], GROUND, MUSEUM[1]]}>
      <mesh geometry={G.cylinder(48)} material={mat.standard('#e9dfcf', 0.6, 0.05)} position={[0, 0.25, 0]} scale={[7.4, 0.5, 7.4]} />
      <mesh geometry={dome} material={mat.standard('#e4dbcc', 0.45, 0.1)} position={[0, 0.5, 0]} scale={[6.4, 4.2, 6.4]} />
      <mesh geometry={dome} material={lattice} position={[0, 0.5, 0]} scale={[6.5, 4.27, 6.5]} />
      <mesh geometry={G.cylinder(32)} material={mat.glow('#ffd9a0', 1.4)} position={[0, 0.9, 0]} scale={[6.45, 0.18, 6.45]} />
      <group ref={ring} position={[0, 5.6, 0]}>
        <mesh geometry={G.torus(0.02, 96)} material={mat.goldGlow()} rotation-x={Math.PI / 2} scale={4.2} />
        <mesh geometry={G.torus(0.015, 96)} material={mat.holoGlow()} rotation={[Math.PI / 2 + 0.3, 0, 0]} scale={3.4} />
      </group>
      <mesh geometry={G.cylinder(16)} material={mat.translucent('#7fd4ff', 0.1)} position={[0, 6.9, 0]} scale={[0.5, 3.6, 0.5]} />
      <group ref={globe} position={[0, 10.6, 0]} rotation-z={0.3}>
        <mesh geometry={G.sphere(24)} material={mat.ghost(0.3)} scale={2.6} />
        <mesh geometry={G.sphere(32)} material={mat.translucent('#2f8cff', 0.14)} scale={2.5} />
        <mesh geometry={G.torus(0.015, 96)} material={mat.goldGlow()} rotation-x={Math.PI / 2} scale={3.3} />
        <mesh geometry={G.torus(0.01, 96)} material={mat.holoGlow()} rotation={[Math.PI / 2 + 0.9, 0.4, 0]} scale={3.8} />
      </group>
    </group>
  );
}

function SolarTower({ count }: { count: number }) {
  const halo = useMemo(() => {
    const map = haloTexture();
    return new THREE.SpriteMaterial({ map, color: '#ffe2a8', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  }, []);
  useEffect(
    () => () => {
      halo.map?.dispose();
      halo.dispose();
    },
    [halo],
  );
  const mirrors = useMemo(() => {
    const items: Item[] = [];
    for (let ringI = 0; items.length < count; ringI++) {
      const radius = 4 + ringI * 1.6;
      const n = Math.floor(radius * 2.4);
      for (let i = 0; i < n && items.length < count; i++) {
        const a = (i / n) * Math.PI * 2 + ringI * 0.3;
        items.push({ p: [SOLAR[0] + Math.cos(a) * radius, GROUND + 0.5, SOLAR[1] + Math.sin(a) * radius], s: [1.1, 0.05, 0.75], r: [0, -a, 0.5] });
      }
    }
    return items;
  }, [count]);
  const taper = geo('city:taper', () => new THREE.CylinderGeometry(0.55, 0.95, 1, 16));
  return (
    <>
      <mesh geometry={taper} material={mat.standard('#ece6db', 0.5, 0.1)} position={[SOLAR[0], GROUND + 11, SOLAR[1]]} scale={[1, 22, 1]} />
      <mesh geometry={G.cylinder(16)} material={mat.glow('#fff1c4', 2.2)} position={[SOLAR[0], GROUND + 22.8, SOLAR[1]]} scale={[1.25, 2.2, 1.25]} />
      <sprite material={halo} position={[SOLAR[0], GROUND + 22.8, SOLAR[1]]} scale={12} />
      <Batch geometry={G.box()} material={mat.standard('#a9c2e0', 0.12, 0.95)} items={mirrors} />
    </>
  );
}

function SolarField() {
  const panels = useMemo(() => {
    const items: Item[] = [];
    for (let z = -12; z >= -27; z -= 2.1) for (let x = 9.5; x <= 32; x += 2.5) items.push({ p: [x, GROUND + 0.55, z], s: [2.2, 0.06, 1.25], r: [0.45, 0, 0] });
    return items;
  }, []);
  return <Batch geometry={G.box()} material={mat.standard('#16325e', 0.22, 0.75)} items={panels} />;
}

function Turbine({ position, phase }: { position: [number, number, number]; phase: number }) {
  const rotor = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    if (rotor.current) rotor.current.rotation.z = phase + clock.elapsedTime * 0.6 * m;
  });
  const white = mat.standard('#f2f2ef', 0.4, 0.1);
  return (
    <group position={position}>
      <mesh geometry={G.cylinder(8)} material={white} position={[0, 9, 0]} scale={[0.28, 18, 0.28]} />
      <mesh geometry={G.box()} material={white} position={[0, 18, 0.3]} scale={[0.6, 0.6, 1.4]} />
      <group ref={rotor} position={[0, 18, 1.05]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={G.box()} material={white} rotation-z={(i * Math.PI * 2) / 3} position={[Math.cos((i * Math.PI * 2) / 3 + Math.PI / 2) * 3.6, Math.sin((i * Math.PI * 2) / 3 + Math.PI / 2) * 3.6, 0]} scale={[0.32, 7.2, 0.08]} />
        ))}
      </group>
    </group>
  );
}

export function Skyline({ density }: { density: number }) {
  const facade = useFacade();
  const towers = useMemo(() => layout(Math.round(56 * density)), [density]);
  const green = mat.standard('#5d9a45', 0.85, 0);
  return (
    <>
      <Batch geometry={G.cylinder(18)} material={facade} items={towers.round} />
      <Batch geometry={G.box()} material={facade} items={towers.square} />
      <Batch geometry={G.sphere(12)} material={green} items={towers.roofs} />
      <Batch geometry={G.cylinder(18)} material={green} items={towers.terraces} />
      <Museum />
      <SolarTower count={Math.round(140 * density)} />
      <SolarField />
      {density > 0.6 && (
        <>
          <Turbine position={[48, GROUND, -88]} phase={0} />
          <Turbine position={[58, GROUND, -104]} phase={1.3} />
          <Turbine position={[40, GROUND, -112]} phase={2.1} />
        </>
      )}
    </>
  );
}
