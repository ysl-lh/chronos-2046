import { useFrame } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { useGame } from '../../store/useGame';
import { G, geo } from '../../world/materials';
import { pillarTexture } from './paint';

export const ARRIVAL_DELAY = 3;
const START = ARRIVAL_DELAY;
const GROW = 2.4;
const END = START + GROW + 1.4;
const SPARKS = 90;

const smooth = (x: number) => {
  const t = THREE.MathUtils.clamp(x, 0, 1);
  return t * t * (3 - 2 * t);
};

export function Arrival({ play, skip, children }: { play: boolean; skip: number; children: ReactNode }) {
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [start] = useState(() => (play && !reduced ? 0 : END));
  const time = useRef(start);
  useEffect(() => {
    if (skip) time.current = END;
  }, [skip]);
  const body = useRef<THREE.Group>(null);
  const fx = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const mats = useMemo(() => {
    const map = pillarTexture();
    const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false } as const;
    return {
      map,
      beam: new THREE.MeshBasicMaterial({ map, color: '#bfefff', opacity: 0, side: THREE.DoubleSide, ...additive, blending: THREE.NormalBlending }),
      ring: new THREE.MeshBasicMaterial({ color: '#f3cf7a', opacity: 0, ...additive }),
      sparks: new THREE.PointsMaterial({ color: '#cfefff', size: 0.07, opacity: 0, ...additive }),
    };
  }, []);
  const sparks = useMemo(() => {
    const seeds = Array.from({ length: SPARKS }, (_, i) => ({ a: (i / SPARKS) * Math.PI * 12, h: (i / SPARKS) * 3.4 - 1.1, r: 1.3 + (i % 5) * 0.3 }));
    const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(SPARKS * 3), 3));
    return { seeds, geometry };
  }, []);
  useEffect(
    () => () => {
      mats.map.dispose();
      mats.beam.dispose();
      mats.ring.dispose();
      mats.sparks.dispose();
      sparks.geometry.dispose();
    },
    [mats, sparks],
  );
  useFrame((_, dt) => {
    const b = body.current;
    if (!b) return;
    if (time.current >= END) {
      if (fx.current?.visible) {
        fx.current.visible = false;
        b.scale.setScalar(1);
        b.position.y = 0;
        b.rotation.y = 0;
      }
      return;
    }
    time.current += dt;
    const t = time.current;
    const g = smooth((t - START) / GROW);
    b.scale.setScalar(Math.max(0.001, g));
    b.position.y = (1 - g) * 1.4;
    b.rotation.y = (1 - g) * Math.PI * 3;
    const lit = smooth((t - START + 0.8) / 0.8) * (1 - smooth((t - START - GROW) / 1.2));
    mats.beam.opacity = lit * 0.6;
    if (beam.current) beam.current.scale.set(0.4 + lit * 0.8, 9.4, 0.4 + lit * 0.8);
    const flash = smooth((t - START - GROW + 0.4) / 0.4) * (1 - smooth((t - START - GROW) / 1.2));
    mats.ring.opacity = flash;
    if (ring.current) ring.current.scale.setScalar(0.8 + smooth((t - START - GROW + 0.4) / 1.6) * 2);
    mats.sparks.opacity = lit * (1 - g * 0.6);
    const pos = sparks.geometry.attributes.position as THREE.BufferAttribute;
    sparks.seeds.forEach((s, i) => {
      const r = s.r * (1 - g) + 0.15;
      const a = s.a + t * 2.4;
      pos.setXYZ(i, Math.cos(a) * r, s.h * (1 - g * 0.7), Math.sin(a) * r);
    });
    pos.needsUpdate = true;
  });
  return (
    <>
      <group ref={body} scale={start >= END ? 1 : 0.001}>
        {children}
      </group>
      <group ref={fx} visible={start < END}>
        <mesh ref={beam} geometry={geo('city:beam', () => new THREE.CylinderGeometry(1, 1, 1, 24, 1, true))} material={mats.beam} position={[0, 3.6, 0]} scale={[0.4, 9.4, 0.4]} />
        <mesh ref={ring} geometry={G.torus(0.03, 64)} material={mats.ring} rotation-x={Math.PI / 2} position={[0, -1.05, 0]} />
        <points geometry={sparks.geometry} material={mats.sparks} frustumCulled={false} />
      </group>
    </>
  );
}
