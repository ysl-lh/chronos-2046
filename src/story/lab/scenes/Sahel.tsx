import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../../exhibits/models';
import { G, mat } from '../../../world/materials';
import { rng } from '../../city/data';
import { dune, FLOOR_Y, Ground, hitMaterial, pointer, Sun, useOwned, type LabSceneProps } from '../common';
import { SAHEL_COUNTRIES } from '../labs';
import { useLab } from '../store';

const TREES = 6;
const DUNES = 1;

const site = (i: number) => {
  const x = -12 + (24 * i) / (SAHEL_COUNTRIES - 1);
  const z = -9.5 + Math.sin(i * 0.9) * 1.6;
  return new THREE.Vector3(x, FLOOR_Y + dune(x, z) * DUNES, z);
};

const SITES = Array.from({ length: SAHEL_COUNTRIES }, (_, i) => site(i));

const OFFSETS = (() => {
  const r = rng(7);
  return SITES.flatMap(() => Array.from({ length: TREES }, () => ({ dx: (r() - 0.5) * 2.4, dz: (r() - 0.5) * 1.6, s: 0.6 + r() * 0.6 })));
})();

function Belt() {
  const value = useLab((s) => s.value);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const trunks = useRef<THREE.InstancedMesh>(null);
  const patches = useRef<THREE.InstancedMesh>(null);
  const beacon = useRef<THREE.Mesh>(null);
  const grow = useRef(new Float32Array(SAHEL_COUNTRIES));
  const m = useMotion();
  const [dummy] = useState(() => new THREE.Object3D());
  const disc = useOwned(() => new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2));
  const beam = useOwned(() => new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const hit = useOwned(hitMaterial);
  const dirty = useRef(true);

  useLayoutEffect(() => {
    const c = crowns.current;
    if (!c) return;
    const r = rng(11);
    const color = new THREE.Color();
    for (let i = 0; i < c.count; i++) c.setColorAt(i, color.setHSL(0.27 + r() * 0.06, 0.45, 0.28 + r() * 0.1));
    if (c.instanceColor) c.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }, dt) => {
    const g = grow.current;
    const k = 1 - Math.exp(-dt * (m < 1 ? 20 : 3));
    for (let i = 0; i < SAHEL_COUNTRIES; i++) {
      const goal = i < value ? 1 : 0;
      if (Math.abs(goal - g[i]) > 0.002) {
        g[i] += (goal - g[i]) * k;
        dirty.current = true;
      }
    }
    if (dirty.current && crowns.current && trunks.current && patches.current) {
      dirty.current = false;
      OFFSETS.forEach((o, n) => {
        const s = SITES[Math.floor(n / TREES)];
        const v = g[Math.floor(n / TREES)] * o.s;
        const y = s.y + dune(s.x + o.dx, s.z + o.dz) * DUNES - dune(s.x, s.z) * DUNES;
        dummy.position.set(s.x + o.dx, y + 0.35 * v, s.z + o.dz);
        dummy.scale.set(0.07 * v + 1e-4, 0.7 * v + 1e-4, 0.07 * v + 1e-4);
        dummy.updateMatrix();
        trunks.current!.setMatrixAt(n, dummy.matrix);
        dummy.position.y = y + 0.78 * v;
        dummy.scale.set(0.55 * v + 1e-4, 0.22 * v + 1e-4, 0.55 * v + 1e-4);
        dummy.updateMatrix();
        crowns.current!.setMatrixAt(n, dummy.matrix);
      });
      SITES.forEach((s, i) => {
        dummy.position.set(s.x, s.y + 0.03, s.z);
        dummy.scale.setScalar(2.1 * g[i] + 1e-4);
        dummy.updateMatrix();
        patches.current!.setMatrixAt(i, dummy.matrix);
      });
      trunks.current.instanceMatrix.needsUpdate = true;
      crowns.current.instanceMatrix.needsUpdate = true;
      patches.current.instanceMatrix.needsUpdate = true;
    }
    const b = beacon.current;
    if (b) {
      const next = SITES[Math.min(value, SAHEL_COUNTRIES - 1)];
      b.visible = value < SAHEL_COUNTRIES;
      b.position.set(next.x, next.y + 2, next.z);
      beam.opacity = 0.25 + 0.2 * Math.sin(clock.elapsedTime * 3 * m);
    }
  });

  const total = SAHEL_COUNTRIES * TREES;
  return (
    <group>
      <instancedMesh ref={patches} args={[disc, mat.standard('#6f8f3a', 1, 0), SAHEL_COUNTRIES]} frustumCulled={false} receiveShadow />
      <instancedMesh ref={trunks} args={[G.cylinder(6), mat.standard('#6b4a2b', 0.9, 0), total]} frustumCulled={false} castShadow />
      <instancedMesh ref={crowns} args={[G.sphere(10), mat.standard('#ffffff', 0.8, 0), total]} frustumCulled={false} castShadow />
      <mesh ref={beacon} geometry={G.cylinder(12)} material={beam} scale={[0.35, 4, 0.35]} />
      <mesh
        geometry={G.cylinder(8)}
        material={hit}
        position={[SITES[Math.min(value, SAHEL_COUNTRIES - 1)].x, FLOOR_Y + 1.5, SITES[Math.min(value, SAHEL_COUNTRIES - 1)].z]}
        scale={[1.2, 4, 1.2]}
        visible={value < SAHEL_COUNTRIES}
        onClick={(e) => {
          e.stopPropagation();
          useLab.getState().attempt(value + 1);
        }}
        {...pointer}
      />
    </group>
  );
}

function Shrubs() {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const r = rng(23);
    const d = new THREE.Object3D();
    for (let i = 0; i < 40; i++) {
      const x = (r() - 0.5) * 40;
      const z = -4 - r() * 24;
      d.position.set(x, FLOOR_Y + dune(x, z) * DUNES + 0.05, z);
      d.scale.set(0.2 + r() * 0.25, 0.12 + r() * 0.12, 0.2 + r() * 0.25);
      d.updateMatrix();
      ref.current?.setMatrixAt(i, d.matrix);
    }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <instancedMesh ref={ref} args={[G.ico(0), mat.standard('#8a6a3c', 1, 0), 40]} frustumCulled={false} />;
}

function Planter() {
  const value = useLab((s) => s.value);
  const ring = useRef<THREE.InstancedMesh>(null);
  const tree = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const m = useMotion();
  const color = useState(() => new THREE.Color())[0];
  useLayoutEffect(() => {
    const r = ring.current;
    if (!r) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < SAHEL_COUNTRIES; i++) {
      const a = Math.PI - (i / (SAHEL_COUNTRIES - 1)) * Math.PI;
      d.position.set(Math.cos(a) * 0.95, -0.55, Math.sin(a) * -0.35 + 0.2);
      d.scale.setScalar(0.07);
      d.updateMatrix();
      r.setMatrixAt(i, d.matrix);
      r.setColorAt(i, color.set(i < value ? '#7ed36b' : i === value ? '#ffe08a' : '#5a4a3a'));
    }
    r.instanceMatrix.needsUpdate = true;
    if (r.instanceColor) r.instanceColor.needsUpdate = true;
  }, [value, color]);
  useFrame((_, dt) => {
    const t = tree.current;
    if (t) t.scale.setScalar(THREE.MathUtils.lerp(t.scale.x, 0.25 + (0.75 * value) / SAHEL_COUNTRIES, 1 - Math.exp(-dt * 4)));
    if (spin.current) spin.current.rotation.y += dt * 0.2 * m;
  });
  return (
    <group>
      <mesh geometry={G.cylinder(32)} material={mat.standard('#c9925a', 1, 0)} position={[0, -0.62, 0]} scale={[1.15, 0.08, 1.15]} receiveShadow />
      <instancedMesh ref={ring} args={[G.sphere(12), mat.standard('#ffffff', 0.6, 0), SAHEL_COUNTRIES]} frustumCulled={false} />
      <group ref={spin} position={[0, -0.58, 0]}>
        <group ref={tree} scale={0.25}>
          <mesh geometry={G.cylinder(8)} material={mat.standard('#6b4a2b', 0.9, 0)} position={[0, 0.5, 0]} scale={[0.07, 1, 0.07]} castShadow />
          <mesh geometry={G.sphere(16)} material={mat.standard('#4f8a3a', 0.8, 0)} position={[0, 1.05, 0]} scale={[0.75, 0.22, 0.75]} castShadow />
          <mesh geometry={G.sphere(12)} material={mat.standard('#5c9a42', 0.8, 0)} position={[0.25, 0.9, 0.1]} scale={[0.4, 0.14, 0.4]} />
        </group>
      </group>
    </group>
  );
}

export function SahelScene({ show, scale }: LabSceneProps) {
  return (
    <>
      <hemisphereLight args={['#fff1d6', '#a0703f', 0.9]} />
      <directionalLight position={[-8, 6, -6]} intensity={1.6} color="#ffe2b0" />
      <Ground color="#d3a165" dunes={DUNES} />
      <Sun position={[-14, 6, -40]} radius={2.6} color="#fff4cf" />
      <Shrubs />
      <Belt />
      <group position={show} scale={scale}>
        <Planter />
      </group>
    </>
  );
}
