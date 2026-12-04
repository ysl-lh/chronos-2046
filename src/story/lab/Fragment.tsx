import { useFrame } from '@react-three/fiber';
import { useRef, useState } from 'react';
import * as THREE from 'three';
import { G } from '../../world/materials';
import { useOwned, type V3 } from './common';

const TRAIL = 10;

export function Fragment({ from, to, slow, onLand }: { from: V3; to: V3; slow: boolean; onLand: () => void }) {
  const shard = useRef<THREE.Mesh>(null);
  const trail = useRef<THREE.InstancedMesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  const landed = useRef(false);
  const history = useRef<THREE.Vector3[]>([]);
  const core = useOwned(() => new THREE.MeshBasicMaterial({ color: '#ffe6a3', toneMapped: false, transparent: true }));
  const glow = useOwned(() => new THREE.MeshBasicMaterial({ color: '#f3cf7a', toneMapped: false, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending }));
  const burst = useOwned(() => new THREE.MeshBasicMaterial({ color: '#f3cf7a', toneMapped: false, transparent: true, opacity: 0, depthWrite: false }));
  const [curve] = useState(() => {
    const a = new THREE.Vector3(...from);
    const b = new THREE.Vector3(...to);
    return new THREE.QuadraticBezierCurve3(a, new THREE.Vector3((a.x + b.x) / 2, Math.max(a.y, b.y) + 1.4, Math.max(a.z, b.z) + 1.2), b);
  });
  const [dummy] = useState(() => new THREE.Object3D());
  const duration = slow ? 1.8 : 0.35;

  useFrame((_, dt) => {
    t.current += dt;
    const p = Math.min(1, t.current / duration);
    const e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    const pos = curve.getPoint(e);
    const s = shard.current;
    if (s) {
      s.visible = p < 1;
      s.position.copy(pos);
      s.rotation.set(t.current * 5, t.current * 7, 0);
      s.scale.setScalar(0.12 + Math.sin(p * Math.PI) * 0.1);
    }
    history.current.unshift(pos.clone());
    history.current.length = Math.min(history.current.length, TRAIL);
    const tr = trail.current;
    if (tr) {
      for (let i = 0; i < TRAIL; i++) {
        const h = history.current[i] ?? pos;
        dummy.position.copy(h);
        dummy.scale.setScalar(p < 1 ? 0.09 * (1 - i / TRAIL) : 0);
        dummy.updateMatrix();
        tr.setMatrixAt(i, dummy.matrix);
      }
      tr.instanceMatrix.needsUpdate = true;
    }
    if (p >= 1 && !landed.current) {
      landed.current = true;
      burst.opacity = 0.9;
      ring.current?.scale.setScalar(0.3);
      onLand();
    }
    if (landed.current && ring.current && burst.opacity > 0) {
      ring.current.scale.multiplyScalar(1 + dt * 2.5);
      burst.opacity = Math.max(0, burst.opacity - dt * 1.2);
    }
  });

  return (
    <group>
      <mesh ref={shard} geometry={G.octa()} material={core} position={from} />
      <instancedMesh ref={trail} args={[G.sphere(8), glow, TRAIL]} frustumCulled={false} />
      <mesh ref={ring} geometry={G.torus(0.05, 48)} material={burst} position={to} scale={0.001} />
    </group>
  );
}
