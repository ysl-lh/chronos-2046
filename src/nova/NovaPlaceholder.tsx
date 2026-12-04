import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../exhibits/models';
import { G } from '../world/materials';
import { EMOTIONS, presence, type NovaProps } from './emotion';
import { dissolvable, dissolvedRestore, eyeLight, novaDissolve } from './fx';

export function NovaPlaceholder({ emotion, restore, speaking }: NovaProps) {
  const root = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const eyes = useRef<(THREE.Mesh | null)[]>([]);
  const m = useMotion();
  const mats = useMemo(
    () => ({
      shell: dissolvable(new THREE.MeshStandardMaterial({ color: '#e9edf5', roughness: 0.35, metalness: 0.25, transparent: true }), 14),
      face: dissolvable(new THREE.MeshStandardMaterial({ color: '#0a0f1c', roughness: 0.2, metalness: 0.6, transparent: true }), 14, 0.45),
      glow: dissolvable(new THREE.MeshBasicMaterial({ color: '#7fd4ff', toneMapped: false, transparent: true }), 14, 0.25),
    }),
    [],
  );
  useEffect(() => () => Object.values(mats).forEach((x) => x.dispose()), [mats]);
  const color = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const style = EMOTIONS[emotion];
    const d = novaDissolve.value;
    const r = dissolvedRestore(restore);
    const p = presence(r);
    const flicker = r < 0.6 && Math.sin(t * 23) * Math.sin(t * 7.3) > 0.55 + r * 0.6 ? 0.25 : 1;
    const k = 1 - Math.exp(-dt * (d > 0 ? 0.8 : 4));
    color.set(style.color);
    mats.glow.color.lerp(color, k);
    const talk = speaking ? 0.75 + Math.abs(Math.sin(t * 14)) * 0.5 : 1;
    const intensity = style.glow * p * flicker * talk * eyeLight();
    mats.glow.opacity = Math.min(1, Math.max(0.3 + intensity * 0.35, d * 0.6));
    mats.shell.opacity = p * flicker;
    mats.face.opacity = Math.max(p * flicker, d * 0.75);
    if (root.current) {
      root.current.position.y = Math.sin(t * 1.6 * style.bob * m) * 0.08 * m;
      root.current.rotation.z += (style.tilt - root.current.rotation.z) * k;
    }
    if (head.current) {
      head.current.rotation.y = Math.sin(t * 0.7 * m) * 0.35 * m * (1 - d * 0.7);
      head.current.rotation.x = d * 0.32;
    }
    for (const eye of eyes.current) eye?.scale.set(0.06, (speaking ? 0.075 : 0.06) * (1 - d * 0.55), 0.03);
    if (halo.current) {
      halo.current.rotation.z += dt * 0.8 * m;
      halo.current.scale.setScalar(0.62 + intensity * 0.04);
    }
  });

  return (
    <group ref={root}>
      <group ref={head}>
        <mesh geometry={G.sphere(32)} material={mats.shell} scale={[0.5, 0.44, 0.46]} />
        <mesh geometry={G.sphere(32)} material={mats.face} position={[0, 0.02, 0.2]} scale={[0.38, 0.27, 0.3]} />
        {[-1, 1].map((s) => (
          <mesh key={s} ref={(el) => void (eyes.current[s < 0 ? 0 : 1] = el)} geometry={G.sphere(16)} material={mats.glow} position={[0.13 * s, 0.04, 0.47]} scale={[0.06, 0.06, 0.03]} />
        ))}
        <mesh geometry={G.cylinder(8)} material={mats.shell} position={[0, 0.5, 0]} scale={[0.015, 0.16, 0.015]} />
        <mesh geometry={G.sphere(12)} material={mats.glow} position={[0, 0.6, 0]} scale={0.045} />
      </group>
      <mesh geometry={G.sphere(24)} material={mats.shell} position={[0, -0.55, 0]} scale={[0.26, 0.2, 0.24]} />
      <mesh ref={halo} geometry={G.torus(0.025, 64)} material={mats.glow} position={[0, -0.55, 0]} rotation-x={Math.PI / 2} />
    </group>
  );
}
