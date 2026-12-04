import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { mat } from '../../world/materials';
import type { LabId } from './labs';

export const FLOOR_Y = -1.1;

export type V3 = [number, number, number];

export interface LabLook {
  sky: string;
  fog: string;
  light: string;
}

export const LAB_LOOK: Record<LabId, LabLook> = {
  greenwall: { sky: '#e6b27a', fog: '#e9bd86', light: '#ffe2b0' },
  crispr: { sky: '#0a0b20', fog: '#120f2c', light: '#c4b2ff' },
  transformer: { sky: '#030814', fog: '#06112a', light: '#8fdcff' },
  solar: { sky: '#8cbbe0', fog: '#efd3a4', light: '#fff3d6' },
  alphafold: { sky: '#04161a', fog: '#082427', light: '#9af5dc' },
};

export interface LabSceneProps {
  show: V3;
  scale: number;
}

export function useOwned<T extends { dispose(): void }>(make: () => T): T {
  const [value] = useState(make);
  useEffect(() => () => value.dispose(), [value]);
  return value;
}

export const dune = (x: number, z: number) => 0.32 * Math.sin(x * 0.24 + z * 0.11) + 0.18 * Math.sin(x * 0.61 - z * 0.33) + 0.1 * Math.sin(z * 0.83 + 1.3);

export function Ground({ color, dunes = 0, roughness = 0.95, metalness = 0 }: { color: string; dunes?: number; roughness?: number; metalness?: number }) {
  const geo = useOwned(() => {
    const g = new THREE.PlaneGeometry(70, 50, dunes ? 70 : 1, dunes ? 50 : 1);
    g.rotateX(-Math.PI / 2);
    if (dunes) {
      const p = g.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) p.setY(i, dune(p.getX(i), p.getZ(i) - 15) * dunes);
      g.computeVertexNormals();
    }
    return g;
  });
  return <mesh geometry={geo} material={mat.standard(color, roughness, metalness)} position={[0, FLOOR_Y, -15]} receiveShadow />;
}

export function Grid({ color, opacity = 0.35 }: { color: string; opacity?: number }) {
  const grid = useOwned(() => {
    const g = new THREE.GridHelper(60, 60, color, color);
    const m = g.material as THREE.LineBasicMaterial;
    m.transparent = true;
    m.opacity = opacity;
    m.depthWrite = false;
    return g;
  });
  return <primitive object={grid} position={[0, FLOOR_Y + 0.01, -15]} />;
}

export function Sun({ position, radius, color }: { position: V3; radius: number; color: string }) {
  const core = useOwned(() => new THREE.MeshBasicMaterial({ color, fog: false, toneMapped: false }));
  const halo = useOwned(() => new THREE.MeshBasicMaterial({ color, fog: false, transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false }));
  const disc = useOwned(() => new THREE.CircleGeometry(1, 48));
  return (
    <group position={position}>
      <mesh geometry={disc} material={halo} scale={radius * 2.2} />
      <mesh geometry={disc} material={core} scale={radius} />
    </group>
  );
}

export function hitMaterial() {
  return new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
}

export const pointer = {
  onPointerOver: () => void (document.body.style.cursor = 'pointer'),
  onPointerOut: () => void (document.body.style.cursor = ''),
};
