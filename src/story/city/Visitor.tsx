import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { Child } from '../room/Child';
import { GROUND } from './data';

export function Visitor({ x, z, scale, facing }: { x: number; z: number; scale: number; facing: number }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    const g = ref.current;
    if (g) g.rotation.y += (facing - g.rotation.y) * (1 - Math.exp(-dt * 1.5));
  });
  return (
    <group position={[x, GROUND, z]} scale={scale}>
      <group ref={ref} rotation-y={0.15}>
        <Child outfit="future" pose="stand" />
      </group>
    </group>
  );
}
