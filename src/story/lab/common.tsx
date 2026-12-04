import { useFrame } from '@react-three/fiber';
import { useEffect, useState } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { worldVertex } from '../../shaders/city';
import { domeFragment } from '../../shaders/lab';
import { G, mat } from '../../world/materials';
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

export function KeyLight({ position, color, intensity }: { position: V3; color: string; intensity: number }) {
  return (
    <directionalLight
      position={position}
      color={color}
      intensity={intensity}
      castShadow
      shadow-mapSize={[1024, 1024]}
      shadow-bias={-0.0005}
      shadow-normalBias={0.02}
      shadow-camera-left={-10}
      shadow-camera-right={10}
      shadow-camera-top={8}
      shadow-camera-bottom={-6}
      shadow-camera-near={0.5}
      shadow-camera-far={50}
    />
  );
}

export function SkyDome({ top, horizon, bottom, glow = '#000000', glowDir = [0, 0.2, -1] }: { top: string; horizon: string; bottom: string; glow?: string; glowDir?: V3 }) {
  const material = useOwned(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: worldVertex,
        fragmentShader: domeFragment,
        uniforms: {
          uTop: { value: new THREE.Color(top) },
          uHorizon: { value: new THREE.Color(horizon) },
          uBottom: { value: new THREE.Color(bottom) },
          uGlow: { value: new THREE.Color(glow) },
          uGlowDir: { value: new THREE.Vector3(...glowDir) },
        },
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      }),
  );
  return <mesh geometry={G.sphere(32)} material={material} scale={60} renderOrder={-1} />;
}

export function useTicking(material: THREE.ShaderMaterial, speed = 1) {
  const m = useMotion();
  useFrame((_, dt) => void (material.uniforms.uTime.value += dt * speed * m));
}

export function hitMaterial() {
  return new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false });
}

export const pointer = {
  onPointerOver: () => void (document.body.style.cursor = 'pointer'),
  onPointerOut: () => void (document.body.style.cursor = ''),
};
