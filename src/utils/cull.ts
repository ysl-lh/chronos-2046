import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type * as THREE from 'three';
import { player } from '../player/playerState';

export function useCull(x: number, z: number, distance = 38) {
  const ref = useRef<THREE.Group>(null);
  const n = useRef(0);
  useFrame(() => {
    if (++n.current % 12 !== 0 || !ref.current) return;
    const vis = Math.hypot(player.x - x, player.z - z) < distance;
    if (ref.current.visible !== vis) ref.current.visible = vis;
  });
  return ref;
}
