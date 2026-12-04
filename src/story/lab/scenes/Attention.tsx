import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../../exhibits/models';
import { useLang } from '../../../i18n';
import { G, mat } from '../../../world/materials';
import { rng } from '../../city/data';
import { useStoryText } from '../../text';
import { Batch, type Item } from '../../city/Batch';
import { FLOOR_Y, Grid, Ground, hitMaterial, KeyLight, pointer, SkyDome, useOwned, type LabSceneProps } from '../common';
import { attentionWeights, showHint } from '../labs';
import { useLab } from '../store';

const GOLD = new THREE.Color('#f3cf7a');
const HOLO = new THREE.Color('#7fd4ff');
const DIM = new THREE.Color('#2b4a6e');
const WRONG = new THREE.Color('#ff8a4a');

function Graph() {
  const att = useStoryText().attention;
  const rtl = useLang() === 'ar';
  const { value, done } = useLab();
  const hint = useLab(showHint);
  const n = att.tokens.length;
  const nodes = useRef<THREE.InstancedMesh>(null);
  const links = useRef<THREE.InstancedMesh>(null);
  const weights = useRef(new Float32Array(n));
  const m = useMotion();
  const [d] = useState(() => new THREE.Object3D());
  const [c] = useState(() => new THREE.Color());
  const [dir] = useState(() => new THREE.Vector3());
  const linkMat = useOwned(() => new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  const hit = useOwned(hitMaterial);

  const pos = att.tokens.map((_, i) => {
    const a = Math.PI * (1.08 - (i / (n - 1)) * 1.16);
    const s = rtl ? -1 : 1;
    return new THREE.Vector3(Math.cos(a) * 1.15 * s, Math.sin(a) * 0.75 - 0.15, 0);
  });

  useLayoutEffect(() => {
    weights.current = new Float32Array(n);
  }, [n]);

  useFrame(({ clock }, dt) => {
    const nm = nodes.current;
    const lm = links.current;
    if (!nm || !lm) return;
    const goal = attentionWeights(att, value, done);
    const t = clock.elapsedTime * m;
    const k = 1 - Math.exp(-dt * 4);
    for (let i = 0; i < n; i++) {
      const sweep = !done && value < 0 ? 0.12 * Math.max(0, Math.sin(t * 2 - i * 0.6)) : 0;
      weights.current[i] += (goal[i] + sweep - weights.current[i]) * k;
      const focus = i === att.focus;
      const option = att.options.includes(i);
      d.position.copy(pos[i]);
      d.rotation.set(0, 0, 0);
      d.scale.setScalar(focus ? 0.13 : option ? 0.1 : 0.065);
      d.updateMatrix();
      nm.setMatrixAt(i, d.matrix);
      const pulse = hint && i === att.answer ? 0.5 + 0.5 * Math.sin(t * 6) : 1;
      nm.setColorAt(i, focus ? GOLD : done && i === att.answer ? GOLD : value === i && !done ? WRONG : option ? c.copy(HOLO).multiplyScalar(pulse) : DIM);
      const from = pos[att.focus];
      const to = pos[i];
      const w = weights.current[i];
      d.position.copy(from).add(to).multiplyScalar(0.5);
      d.quaternion.setFromUnitVectors(THREE.Object3D.DEFAULT_UP, dir.subVectors(to, from).normalize());
      d.scale.set(0.004 + w * 0.035, focus ? 1e-4 : from.distanceTo(to), 0.004 + w * 0.035);
      d.updateMatrix();
      lm.setMatrixAt(i, d.matrix);
      lm.setColorAt(i, c.copy(done && i === att.answer ? GOLD : value === i && !done ? WRONG : HOLO).multiplyScalar(0.3 + w));
    }
    nm.instanceMatrix.needsUpdate = true;
    lm.instanceMatrix.needsUpdate = true;
    if (nm.instanceColor) nm.instanceColor.needsUpdate = true;
    if (lm.instanceColor) lm.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      <instancedMesh key={`l${n}`} ref={links} args={[G.cylinder(6), linkMat, n]} frustumCulled={false} />
      <instancedMesh key={`n${n}`} ref={nodes} args={[G.sphere(16), mat.glow('#ffffff'), n]} frustumCulled={false} />
      {att.options.map((i) => (
        <mesh
          key={`${i}-${n}`}
          geometry={G.sphere(8)}
          material={hit}
          position={pos[i]}
          scale={0.28}
          onClick={(e) => {
            e.stopPropagation();
            useLab.getState().attempt(i);
          }}
          {...pointer}
        />
      ))}
    </group>
  );
}

function Streams() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const count = 48;
  const [d] = useState(() => new THREE.Object3D());
  const seeds = useState(() => {
    const r = rng(3);
    return Array.from({ length: count }, () => ({ x: (r() - 0.5) * 34, z: -5 - r() * 22, y: r() * 9, v: 0.6 + r() * 1.6, h: 0.4 + r() * 1.4 }));
  })[0];
  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    seeds.forEach((s, i) => {
      s.y += dt * s.v * m;
      if (s.y > 9) s.y = -1;
      d.position.set(s.x, s.y - 1, s.z);
      d.scale.set(0.03, s.h, 0.03);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.box(), mat.glow('#3fb8ff', 0.8), count]} frustumCulled={false} />;
}

function monoliths() {
  const r = rng(61);
  const blocks: Item[] = [];
  const strips: Item[] = [];
  for (const side of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const x = side * (6 + i * 0.9 + r() * 0.6);
      const z = -4 - i * 4;
      const h = 3 + r() * 5;
      blocks.push({ p: [x, FLOOR_Y + h / 2, z], s: [0.9, h, 1.6] });
      for (const dz of [-0.45, 0.45]) strips.push({ p: [x - side * 0.46, FLOOR_Y + h / 2, z + dz], s: [0.02, h * 0.92, 0.05] });
    }
  return { blocks, strips };
}

const CELLS = 12;

function Matrix() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const [c] = useState(() => new THREE.Color());
  const material = useOwned(() => new THREE.MeshBasicMaterial({ color: '#b3b3b3', toneMapped: false, fog: false }));
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const d = new THREE.Object3D();
    for (let i = 0; i < CELLS * CELLS; i++) {
      d.position.set((i % CELLS) * 0.62 - (CELLS - 1) * 0.31, 6.6 - Math.floor(i / CELLS) * 0.62, 0);
      d.scale.set(0.54, 0.54, 1);
      d.updateMatrix();
      mesh.setMatrixAt(i, d.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  }, []);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime * m;
    for (let i = 0; i < CELLS * CELLS; i++) {
      const row = Math.floor(i / CELLS);
      const col = i % CELLS;
      const diag = Math.exp(-((row - col) ** 2) / 3);
      const wave = 0.5 + 0.5 * Math.sin(t * 0.9 + row * 0.7 - col * 0.45);
      const w = Math.min(1, diag * 0.7 + wave * wave * 0.35 + (row * 7 + col * 3) % 11 / 40);
      mesh.setColorAt(i, c.copy(DIM).lerp(w > 0.62 ? GOLD : HOLO, w));
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.plane(), material, CELLS * CELLS]} position={[0, 0, -19]} frustumCulled={false} />;
}

export function AttentionScene({ show, scale }: LabSceneProps) {
  const hall = useState(monoliths)[0];
  return (
    <>
      <SkyDome top="#010309" horizon="#06112a" bottom="#020409" glow="#0f3a7a" glowDir={[0, 0.25, -1]} />
      <KeyLight position={[-3, 9, 5]} intensity={0.9} color="#9fd8ff" />
      <Ground color="#040814" roughness={0.25} metalness={0.7} />
      <Batch geometry={G.box()} material={mat.standard('#0b1222', 0.3, 0.8)} items={hall.blocks} shadows />
      <Batch geometry={G.box()} material={mat.glow('#3fb8ff', 1.4)} items={hall.strips} />
      <Matrix />
      <Grid color="#1d6fb8" opacity={0.35} />
      <Streams />
      <mesh geometry={G.torus(0.01, 128)} material={mat.translucent('#3fb8ff', 0.25)} position={[0, 3, -22]} scale={9} />
      <mesh geometry={G.torus(0.01, 128)} material={mat.translucent('#f3cf7a', 0.15)} position={[0, 3, -22]} scale={6.5} />
      <group position={show} scale={scale}>
        <Graph />
      </group>
    </>
  );
}
