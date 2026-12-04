import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { flowFragment, worldVertex } from '../../shaders/city';
import { G, geo, mat } from '../../world/materials';
import { Batch, type Item } from './Batch';
import { rng } from './data';

const ISLANDS: { p: [number, number, number]; s: number }[] = [
  { p: [-27, 13, -60], s: 1 },
  { p: [-9, 22, -104], s: 0.75 },
  { p: [44, 17, -66], s: 0.6 },
];

function rockGeometry() {
  const g = new THREE.ConeGeometry(1, 1, 11, 4);
  g.rotateX(Math.PI);
  const r = rng(13);
  const p = g.attributes.position as THREE.BufferAttribute;
  const seen = new Map<string, number>();
  for (let i = 0; i < p.count; i++) {
    const key = `${p.getX(i).toFixed(3)}:${p.getY(i).toFixed(3)}:${p.getZ(i).toFixed(3)}`;
    let k = seen.get(key);
    if (k === undefined) {
      k = p.getY(i) > 0.49 ? 1 : 0.8 + r() * 0.4;
      seen.set(key, k);
    }
    p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k);
  }
  g.computeVertexNormals();
  return g;
}

function grove(seed: number) {
  const r = rng(seed);
  const trunks: Item[] = [];
  const crowns: Item[] = [];
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const d = 1.2 + r() * 3.4;
    const s = 0.7 + r() * 0.7;
    const x = Math.cos(a) * d;
    const z = Math.sin(a) * d;
    trunks.push({ p: [x, 0.3 + s * 0.5, z], s: [0.1 * s, s, 0.1 * s] });
    crowns.push({ p: [x, 0.3 + s * 1.15, z], s: [s * 0.9, s * 0.7, s * 0.9], r: [0, r() * 3, 0] });
  }
  return { trunks, crowns };
}

function useFalls() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: worldVertex,
        fragmentShader: flowFragment,
        uniforms: { uColor: { value: new THREE.Color('#bfeaff') }, uTime: { value: 0 }, uAxis: { value: 0 }, uRepeat: { value: 9 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  const m = useMotion();
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => void (material.uniforms.uTime.value -= dt * 1.4 * m));
  return material;
}

function Island({ p, s, index, falls }: { p: [number, number, number]; s: number; index: number; falls: THREE.Material }) {
  const ref = useRef<THREE.Group>(null);
  const m = useMotion();
  const trees = useMemo(() => grove(31 + index), [index]);
  const rock = geo('city:rock', rockGeometry);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    const t = clock.elapsedTime * m;
    g.position.y = p[1] + Math.sin(t * 0.35 + index * 2) * 0.5;
    g.rotation.y = index + t * 0.02;
  });
  return (
    <group ref={ref} position={p} scale={s}>
      <mesh geometry={rock} material={mat.standard('#8b6b4e', 0.95, 0)} position-y={-3.4} scale={[6, 7, 6]} />
      <mesh geometry={G.cylinder(32)} material={mat.standard('#5d9a45', 0.85, 0)} position-y={0.05} scale={[6.05, 0.4, 6.05]} />
      <Batch geometry={G.cylinder(5)} material={mat.standard('#6b4c33', 0.95, 0)} items={trees.trunks} />
      <Batch geometry={G.ico(1)} material={mat.standard('#4f8a3a', 0.85, 0)} items={trees.crowns} />
      <mesh geometry={G.sphere(24)} material={mat.glass()} position-y={0.25} scale={[1.3, 1.5, 1.3]} />
      <mesh geometry={G.cylinder(16)} material={mat.glow('#ffd9a0', 1.3)} position-y={0.35} scale={[0.5, 0.35, 0.5]} />
      <mesh geometry={G.plane()} material={falls} position={[5.6, -4.2, 0.6]} rotation-y={Math.PI / 2 + 0.2} scale={[1.4, 8.6, 1]} />
      <mesh geometry={G.torus(0.03, 64)} material={mat.holoGlow()} position-y={-7.6} rotation-x={Math.PI / 2} scale={1.6} />
      <mesh geometry={G.torus(0.02, 64)} material={mat.goldGlow()} position-y={-8.3} rotation-x={Math.PI / 2} scale={1} />
    </group>
  );
}

export function Sky({ density }: { density: number }) {
  const falls = useFalls();
  const shown = density < 0.6 ? ISLANDS.slice(0, 1) : ISLANDS;
  return (
    <>
      {shown.map((it, i) => (
        <Island key={i} p={it.p} s={it.s} index={i} falls={falls} />
      ))}
    </>
  );
}
