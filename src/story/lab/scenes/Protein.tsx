import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../../exhibits/models';
import { G, mat } from '../../../world/materials';
import { rng } from '../../city/data';
import { Grid, Ground, useOwned, type LabSceneProps } from '../common';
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
      <instancedMesh ref={beads} args={[G.sphere(12), mat.standard('#ffffff', 0.35, 0.1), PROTEIN_LENGTH]} frustumCulled={false} />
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

export function ProteinScene({ show, scale }: LabSceneProps) {
  return (
    <>
      <Ground color="#05181b" roughness={0.3} metalness={0.6} />
      <Grid color="#1f8f7f" opacity={0.3} />
      <Drift />
      <mesh geometry={G.sphere(48)} material={mat.translucent('#2fd4b4', 0.06)} position={[0, 2, -20]} scale={8} />
      <group position={show} scale={scale}>
        <Chain />
      </group>
    </>
  );
}
