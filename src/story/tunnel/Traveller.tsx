import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { G, mat } from '../../world/materials';
import { Child } from '../room/Child';

const DELAY = 0.5;
const FALL = 8.9;
const EMERGE = 1.4;
const FROM = new THREE.Vector3(0.35, -0.2, 4.6);
const TO = new THREE.Vector3(0, 0, -46);

export function Traveller() {
  const m = useMotion();
  const ref = useRef<THREE.Group>(null);
  const time = useRef(0);
  useFrame((_, dt) => {
    const g = ref.current;
    if (!g) return;
    time.current += dt;
    const t = time.current;
    const x = m < 1 ? 0.25 : THREE.MathUtils.clamp((t - DELAY) / FALL, 0, 1);
    const p = x * x * (3 - 2 * x);
    g.position.lerpVectors(FROM, TO, p);
    g.position.x += Math.cos(t * 1.6) * 0.5 * (1 - p);
    g.position.y += Math.sin(t * 1.6) * 0.35 * (1 - p);
    g.rotation.set(0.6 + Math.sin(t * 0.9) * 0.3 * m, t * 1.4 * m, Math.sin(t * 0.7) * 0.5 * m);
    const e = m < 1 ? 1 : THREE.MathUtils.smoothstep(t, 0, EMERGE);
    g.scale.setScalar((1.2 - p * 0.4) * (0.05 + 0.95 * e));
    g.visible = p < 0.995;
  });
  return (
    <group ref={ref} position={FROM}>
      <group position-y={-0.62}>
        <Child awake />
      </group>
      <mesh geometry={G.sphere(20)} material={mat.translucent('#9fe1ff', 0.12)} scale={0.95} />
      <pointLight color="#ffd9a0" intensity={4} distance={4} decay={2} />
    </group>
  );
}
