import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../../exhibits/models';
import { G, mat } from '../../../world/materials';
import { worldVertex } from '../../../shaders/city';
import { causticFragment } from '../../../shaders/lab';
import { rng } from '../../city/data';
import { FLOOR_Y, Grid, Ground, KeyLight, SkyDome, useOwned, useTicking, type LabSceneProps, type V3 } from '../common';
import { FOLD_GOAL, foldAt, PROTEIN_LENGTH } from '../labs';
import { useLab } from '../store';

const LOW = new THREE.Color('#ff7d45');
const HIGH = new THREE.Color('#1f6fff');

function folded(): THREE.Vector3[] {
  const pts: THREE.Vector3[] = [];
  const helix = (cx: number, y0: number, dir: number, from: number) => {
    for (let i = 0; i < 14; i++) {
      const a = ((from + i) * 100 * Math.PI) / 180;
      pts.push(new THREE.Vector3(cx + Math.cos(a) * 0.22, y0 + dir * i * 0.075, Math.sin(a) * 0.22));
    }
  };
  helix(-0.32, 0.55, -1, 0);
  const a = pts[pts.length - 1].clone();
  const b = new THREE.Vector3(0.32 + 0.22, -0.48, 0);
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    pts.push(a.clone().lerp(b, t).add(new THREE.Vector3(0, -0.18 * Math.sin(t * Math.PI), 0.25 * Math.sin(t * Math.PI))));
  }
  helix(0.32, -0.48, 1, 0);
  for (let i = 0; i < PROTEIN_LENGTH - 32; i++) pts.push(new THREE.Vector3(0.25 - i * 0.11, 0.5 + (i % 2) * 0.08, 0.42));
  return pts;
}

const FOLDED = folded();
const STRAIGHT = FOLDED.map((_, i) => new THREE.Vector3(-1.45 + (2.9 * i) / (PROTEIN_LENGTH - 1), -0.1 + Math.sin(i * 0.9) * 0.06, 0));

function Chain() {
  const { value, done } = useLab();
  const beads = useRef<THREE.InstancedMesh>(null);
  const bonds = useRef<THREE.InstancedMesh>(null);
  const ghost = useRef<THREE.InstancedMesh>(null);
  const spin = useRef<THREE.Group>(null);
  const shown = useRef(-1);
  const m = useMotion();
  const [d] = useState(() => new THREE.Object3D());
  const [c] = useState(() => new THREE.Color());
  const [dir] = useState(() => new THREE.Vector3());
  const [pos] = useState(() => FOLDED.map(() => new THREE.Vector3()));
  const ghostMat = useOwned(() => new THREE.MeshBasicMaterial({ color: '#9af5dc', wireframe: true, transparent: true, opacity: 0.25, depthWrite: false, toneMapped: false }));

  useLayoutEffect(() => {
    const g = ghost.current;
    if (!g) return;
    FOLDED.forEach((p, i) => {
      d.position.copy(p);
      d.quaternion.identity();
      d.scale.setScalar(0.075);
      d.updateMatrix();
      g.setMatrixAt(i, d.matrix);
    });
    g.instanceMatrix.needsUpdate = true;
  }, [d]);

  useFrame((_, dt) => {
    const goal = value / FOLD_GOAL;
    const prev = shown.current;
    shown.current = shown.current < 0 || m < 1 ? goal : THREE.MathUtils.lerp(shown.current, goal, 1 - Math.exp(-dt * 5));
    ghostMat.opacity += ((done ? 0.6 : 0.22) - ghostMat.opacity) * (1 - Math.exp(-dt * 3));
    if (spin.current) spin.current.rotation.y += dt * (done ? 0.5 : 0.12) * m;
    const b = beads.current;
    const l = bonds.current;
    if (!b || !l || Math.abs(prev - shown.current) < 1e-4) return;
    for (let i = 0; i < PROTEIN_LENGTH; i++) {
      const f = foldAt(shown.current, i);
      pos[i].lerpVectors(STRAIGHT[i], FOLDED[i], f);
      d.position.copy(pos[i]);
      d.quaternion.identity();
      d.scale.setScalar(0.055);
      d.updateMatrix();
      b.setMatrixAt(i, d.matrix);
      b.setColorAt(i, c.lerpColors(LOW, HIGH, f));
    }
    for (let i = 0; i < PROTEIN_LENGTH - 1; i++) {
      dir.subVectors(pos[i + 1], pos[i]);
      d.position.copy(pos[i]).addScaledVector(dir, 0.5);
      d.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, dir.clone().normalize());
      d.scale.set(0.018, dir.length(), 0.018);
      d.updateMatrix();
      l.setMatrixAt(i, d.matrix);
    }
    b.instanceMatrix.needsUpdate = true;
    l.instanceMatrix.needsUpdate = true;
    if (b.instanceColor) b.instanceColor.needsUpdate = true;
  });

  return (
    <group ref={spin}>
      <instancedMesh ref={ghost} args={[G.ico(1), ghostMat, PROTEIN_LENGTH]} frustumCulled={false} />
      <instancedMesh ref={bonds} args={[G.cylinder(6), mat.standard('#cfe9ff', 0.4, 0.2), PROTEIN_LENGTH - 1]} frustumCulled={false} />
      <instancedMesh ref={beads} args={[G.sphere(12), mat.standard('#ffffff', 0.35, 0.1), PROTEIN_LENGTH]} frustumCulled={false} castShadow />
    </group>
  );
}

function Drift() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const count = 26;
  const [d] = useState(() => new THREE.Object3D());
  const seeds = useState(() => {
    const r = rng(17);
    return Array.from({ length: count }, () => ({ x: (r() - 0.5) * 32, y: r() * 6, z: -6 - r() * 20, s: 0.25 + r() * 0.6, p: r() * 6 }));
  })[0];
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime * m;
    seeds.forEach((s, i) => {
      d.position.set(s.x + Math.sin(t * 0.2 + s.p) * 0.5, s.y + Math.sin(t * 0.3 + s.p) * 0.4, s.z);
      d.rotation.set(t * 0.2 + s.p, t * 0.15, 0);
      d.scale.setScalar(s.s);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.ico(0), mat.emissive('#1f8f7f', '#0c5a50', 0.6), count]} frustumCulled={false} />;
}

function ribbon(seed: number) {
  const r = rng(seed);
  const pts: THREE.Vector3[] = [];
  let p = new THREE.Vector3(0, 0, 0);
  for (let i = 0; i < 7; i++) {
    p = p.clone().add(new THREE.Vector3((r() - 0.5) * 2.2, (r() - 0.5) * 2.2, (r() - 0.5) * 2.2));
    pts.push(p);
  }
  const base = new THREE.CatmullRomCurve3(pts);
  const coil: THREE.Vector3[] = [];
  const n = new THREE.Vector3();
  for (let i = 0; i <= 160; i++) {
    const t = i / 160;
    const at = base.getPointAt(t);
    const helical = Math.sin(t * Math.PI * 3) > 0 ? 0.28 : 0.05;
    n.set(Math.cos(t * 70), Math.sin(t * 70), Math.cos(t * 35)).multiplyScalar(helical);
    coil.push(at.add(n));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coil), 480, 0.07, 6, false);
}

const RIBBONS = [
  { seed: 3, p: [-8, 3, -14] as V3, color: '#2fd4b4' },
  { seed: 8, p: [9, 4.5, -16] as V3, color: '#ff9a5a' },
  { seed: 14, p: [-3, 6.5, -22] as V3, color: '#7fd4ff' },
  { seed: 21, p: [13, 1.5, -10] as V3, color: '#c9a0ff' },
];

function Ribbons() {
  const group = useRef<THREE.Group>(null);
  const m = useMotion();
  const geos = useOwned(() => {
    const list = RIBBONS.map((x) => ribbon(x.seed));
    return { list, dispose: () => list.forEach((g) => g.dispose()) };
  });
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    group.current?.children.forEach((c, i) => {
      c.rotation.set(t * 0.05 + i, t * 0.08 + i * 2, 0);
      c.position.y = RIBBONS[i].p[1] + Math.sin(t * 0.3 + i) * 0.3;
    });
  });
  return (
    <group ref={group}>
      {RIBBONS.map((x, i) => (
        <mesh key={x.seed} geometry={geos.list[i]} material={mat.emissive(x.color, x.color, 0.55)} position={x.p} />
      ))}
    </group>
  );
}

function Bubbles() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const count = 60;
  const [d] = useState(() => new THREE.Object3D());
  const seeds = useState(() => {
    const r = rng(71);
    return Array.from({ length: count }, () => ({ x: (r() - 0.5) * 30, y: r() * 10, z: -4 - r() * 20, v: 0.3 + r() * 0.6, s: 0.03 + r() * 0.07 }));
  })[0];
  useFrame(({ clock }, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime * m;
    seeds.forEach((b, i) => {
      b.y += dt * b.v * m;
      if (b.y > 10) b.y = 0;
      d.position.set(b.x + Math.sin(t + i) * 0.15, FLOOR_Y + b.y, b.z);
      d.scale.setScalar(b.s);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.sphere(8), mat.translucent('#bffff0', 0.35), count]} frustumCulled={false} />;
}

function Caustics() {
  const material = useOwned(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: worldVertex,
        fragmentShader: causticFragment,
        uniforms: { uColor: { value: new THREE.Color('#6ff7dc') }, uTime: { value: 0 } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
  );
  useTicking(material);
  return <mesh geometry={G.plane()} material={material} position={[0, FLOOR_Y + 0.015, -12]} rotation-x={-Math.PI / 2} scale={[60, 40, 1]} />;
}

function Shafts() {
  return (
    <group>
      {[-7, -2, 4, 9].map((x, i) => (
        <mesh key={x} geometry={G.cylinder(16)} material={mat.translucent('#9af5dc', 0.045)} position={[x, 4, -9 - i * 2.5]} rotation-z={0.22 - i * 0.05} scale={[0.7 + (i % 2) * 0.5, 12, 0.7 + (i % 2) * 0.5]} />
      ))}
    </group>
  );
}

export function ProteinScene({ show, scale }: LabSceneProps) {
  return (
    <>
      <SkyDome top="#01080a" horizon="#082427" bottom="#020a0b" glow="#0e5a52" glowDir={[0, 1, -0.4]} />
      <KeyLight position={[1, 12, 3]} intensity={1.1} color="#9af5dc" />
      <Ground color="#05181b" roughness={0.3} metalness={0.6} />
      <Caustics />
      <Shafts />
      <Ribbons />
      <Bubbles />
      <Grid color="#1f8f7f" opacity={0.3} />
      <Drift />
      <mesh geometry={G.sphere(48)} material={mat.translucent('#2fd4b4', 0.06)} position={[0, 2, -20]} scale={8} />
      <group position={show} scale={scale}>
        <Chain />
      </group>
    </>
  );
}
