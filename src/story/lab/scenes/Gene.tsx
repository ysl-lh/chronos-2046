import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../../exhibits/models';
import { G, mat } from '../../../world/materials';
import { rng } from '../../city/data';
import { BASE_COLOR } from '../colors';
import { Grid, Ground, hitMaterial, pointer, useOwned, type LabSceneProps } from '../common';
import { DNA_CHUNKS, showHint } from '../labs';
import { useLab } from '../store';

const PAIR: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };

const SEQ = DNA_CHUNKS.join('');
const CHUNK = DNA_CHUNKS[0].length;
const STEP = 0.1;
const TOP = 1.15;
const RADIUS = 0.32;
const CUT = 14;

const chunkY = (c: number) => TOP - (c * CHUNK + (CHUNK - 1) / 2) * STEP;

function Helix() {
  const { value, done, goal } = useLab();
  const hint = useLab(showHint);
  const beads = useRef<THREE.InstancedMesh>(null);
  const rungs = useRef<THREE.InstancedMesh>(null);
  const ring = useRef<THREE.Mesh>(null);
  const cas = useRef<THREE.Group>(null);
  const gap = useRef(-1);
  const since = useRef(0);
  const m = useMotion();
  const [d] = useState(() => new THREE.Object3D());
  const ringMat = useOwned(() => new THREE.MeshBasicMaterial({ color: '#f3cf7a', transparent: true, opacity: 0.9, toneMapped: false }));
  const casMat = useOwned(() => new THREE.MeshStandardMaterial({ color: '#b48cff', emissive: '#5a2fd0', emissiveIntensity: 0.6, transparent: true, opacity: 0.55, roughness: 0.2, depthWrite: false }));
  const hit = useOwned(hitMaterial);

  useLayoutEffect(() => {
    const r = rungs.current;
    if (!r) return;
    const c = new THREE.Color();
    for (let k = 0; k < SEQ.length; k++) {
      r.setColorAt(k * 2, c.set(BASE_COLOR[SEQ[k]]));
      r.setColorAt(k * 2 + 1, c.set(BASE_COLOR[PAIR[SEQ[k]]]));
    }
    if (r.instanceColor) r.instanceColor.needsUpdate = true;
  }, []);

  useFrame(({ clock }, dt) => {
    since.current = done ? since.current + dt : 0;
    const target = done ? (m < 1 || since.current > 1.1 ? 0.16 : 0) : 0;
    if (Math.abs(gap.current - target) > 1e-4 && beads.current && rungs.current) {
      gap.current = gap.current < 0 ? target : THREE.MathUtils.lerp(gap.current, target, 1 - Math.exp(-dt * 5));
      for (let k = 0; k < SEQ.length; k++) {
        const a = k * 0.6;
        const y = TOP - k * STEP + (k <= CUT ? gap.current : -gap.current);
        for (const s of [1, -1]) {
          const i = k * 2 + (s > 0 ? 0 : 1);
          const x = Math.cos(a) * RADIUS * s;
          const z = Math.sin(a) * RADIUS * s;
          d.position.set(x, y, z);
          d.rotation.set(0, 0, 0);
          d.scale.setScalar(0.05);
          d.updateMatrix();
          beads.current.setMatrixAt(i, d.matrix);
          d.position.set(x / 2, y, z / 2);
          d.rotation.set(0, -a, Math.PI / 2);
          d.scale.set(0.022, RADIUS, 0.022);
          d.updateMatrix();
          rungs.current.setMatrixAt(i, d.matrix);
        }
      }
      beads.current.instanceMatrix.needsUpdate = true;
      rungs.current.instanceMatrix.needsUpdate = true;
    }
    const r = ring.current;
    if (r) {
      const shown = done ? goal : value >= 0 ? value : hint ? goal : -1;
      r.visible = shown >= 0;
      if (shown >= 0) r.position.y = chunkY(shown);
      ringMat.color.set(done ? '#f3cf7a' : value >= 0 && value !== goal ? '#ff8a4a' : '#ffffff');
      ringMat.opacity = hint && value < 0 ? 0.4 + 0.4 * Math.sin(clock.elapsedTime * 5) : 0.9;
    }
    const c = cas.current;
    if (c) {
      const p = done ? Math.min(1, m < 1 ? 1 : since.current / 1) : 0;
      c.visible = done;
      c.position.set(THREE.MathUtils.lerp(1.6, 0, p), TOP - CUT * STEP - STEP / 2, THREE.MathUtils.lerp(0.6, 0.05, p));
      c.rotation.y = clock.elapsedTime * 0.6 * m;
    }
  });

  return (
    <group>
      <instancedMesh ref={beads} args={[G.sphere(10), mat.standard('#e8e4ff', 0.3, 0.2), SEQ.length * 2]} frustumCulled={false} />
      <instancedMesh ref={rungs} args={[G.cylinder(6), mat.standard('#ffffff', 0.5, 0), SEQ.length * 2]} frustumCulled={false} />
      <mesh ref={ring} geometry={G.torus(0.03, 48)} material={ringMat} rotation-x={Math.PI / 2} scale={[0.5, 0.5, 0.5]} visible={false} />
      <group ref={cas} visible={false}>
        <mesh geometry={G.sphere(24)} material={casMat} scale={[0.46, 0.34, 0.4]} />
        <mesh geometry={G.cylinder(8)} material={mat.glow('#f3cf7a')} rotation-z={Math.PI / 2} scale={[0.02, 0.5, 0.02]} />
      </group>
      {DNA_CHUNKS.map((_, c) => (
        <mesh
          key={c}
          geometry={G.box()}
          material={hit}
          position={[0, chunkY(c), 0]}
          scale={[1, CHUNK * STEP, 1]}
          onClick={(e) => {
            e.stopPropagation();
            useLab.getState().attempt(c);
          }}
          {...pointer}
        />
      ))}
    </group>
  );
}

function Cells() {
  const group = useRef<THREE.Group>(null);
  const m = useMotion();
  const cells = useState(() => {
    const r = rng(5);
    return Array.from({ length: 7 }, () => ({ x: (r() - 0.5) * 30, y: 0.5 + r() * 5, z: -12 - r() * 16, s: 1 + r() * 2.2, p: r() * 6 }));
  })[0];
  const shell = useOwned(() => new THREE.MeshBasicMaterial({ color: '#6a4bd8', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }));
  const nucleus = useOwned(() => new THREE.MeshBasicMaterial({ color: '#c98bff', transparent: true, opacity: 0.25, depthWrite: false, blending: THREE.AdditiveBlending }));
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      c.position.y = cells[i].y + Math.sin(clock.elapsedTime * 0.3 * m + cells[i].p) * 0.4;
    });
  });
  return (
    <group ref={group}>
      {cells.map((c, i) => (
        <group key={i} position={[c.x, c.y, c.z]} scale={c.s}>
          <mesh geometry={G.sphere(24)} material={shell} />
          <mesh geometry={G.sphere(16)} material={nucleus} position={[0.2, -0.1, 0.3]} scale={0.35} />
        </group>
      ))}
    </group>
  );
}

function Lamps() {
  const beam = useOwned(() => new THREE.MeshBasicMaterial({ color: '#8f7bff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending }));
  return (
    <group>
      {[-9, -3, 4, 10].map((x, i) => (
        <mesh key={x} geometry={G.cylinder(16)} material={beam} position={[x, 2, -8 - i * 2]} scale={[0.9, 8, 0.9]} />
      ))}
    </group>
  );
}

export function GeneScene({ show, scale }: LabSceneProps) {
  return (
    <>
      <Ground color="#0e0b1f" roughness={0.3} metalness={0.6} />
      <Grid color="#5b47c8" opacity={0.3} />
      <Lamps />
      <Cells />
      <group position={show} scale={scale}>
        <Helix />
      </group>
    </>
  );
}
