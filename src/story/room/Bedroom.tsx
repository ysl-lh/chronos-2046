import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { aiFragment, aiVertex } from '../../shaders/ai';
import { G, geo, mat } from '../../world/materials';
import { PULL_MS } from '../script';
import { Child } from './Child';
import { paint, paintCity, paintCode, paintDunes, paintHalo, paintBeam, paintKeys, paintRug, paintSpace, paintWood } from './paint';

type V3 = [number, number, number];

const ease = (dt: number, speed = 2) => 1 - Math.exp(-dt * speed);

const AI_MONITOR: V3 = [-0.62, 0.76, -2.72];
const AI_YAW = 0.1;
const AI_SIZE = { w: 0.98, h: 0.55 };

export const RING = new THREE.Vector3(0, 0.17 + AI_SIZE.h * 0.56, 0.046).applyEuler(new THREE.Euler(0, AI_YAW, 0)).add(new THREE.Vector3(...AI_MONITOR));

export const pullState = { k: 0 };

interface Shot {
  pos: V3;
  look: V3;
  fov: number;
}

export function roomShot(awake: boolean, aspect: number): Shot {
  const tall = aspect < 0.9;
  if (awake) return tall ? { pos: [0.05, 1.52, -0.55], look: [-0.62, 0.78, -2.72], fov: 62 } : { pos: [0.15, 1.45, -0.75], look: [-0.62, 0.98, -2.72], fov: 42 };
  return tall ? { pos: [0.55, 1.62, 1.25], look: [-0.5, 0.62, -2.7], fov: 64 } : { pos: [1.45, 1.55, 2.5], look: [-0.3, 0.72, -2.6], fov: 45 };
}

function useRoom() {
  const r = useMemo(() => {
    const wood = paint(512, 512, paintWood, 3);
    wood.wrapS = wood.wrapT = THREE.RepeatWrapping;
    wood.repeat.set(2.5, 2.5);
    const code = paint(512, 320, paintCode, 9);
    code.wrapT = THREE.RepeatWrapping;
    const tex = {
      wood,
      code,
      city: paint(1024, 512, paintCity, 11),
      rug: paint(512, 340, paintRug),
      space: paint(256, 340, paintSpace, 5),
      dunes: paint(256, 340, paintDunes),
      keys: paint(256, 80, paintKeys),
      halo: paint(128, 128, paintHalo),
    };
    const halo = (color: string, opacity: number) =>
      new THREE.MeshBasicMaterial({
        map: tex.halo,
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      });
    const materials = {
      floor: new THREE.MeshStandardMaterial({
        map: tex.wood,
        roughness: 0.55,
        metalness: 0.05,
      }),
      rug: new THREE.MeshStandardMaterial({ map: tex.rug, roughness: 1 }),
      city: new THREE.MeshBasicMaterial({
        map: tex.city,
        fog: false,
        toneMapped: false,
      }),
      code: new THREE.MeshBasicMaterial({
        map: tex.code,
        color: '#9aa8c8',
        toneMapped: false,
      }),
      keys: new THREE.MeshBasicMaterial({
        map: tex.keys,
        color: '#8a8fa8',
        toneMapped: false,
      }),
      space: new THREE.MeshStandardMaterial({ map: tex.space, roughness: 0.7 }),
      dunes: new THREE.MeshStandardMaterial({ map: tex.dunes, roughness: 0.7 }),
      screenHalo: halo('#2a7dff', 0.55),
      lampHalo: halo('#ffb060', 0.5),
      flare: halo('#cfeaff', 0),
      glow: halo('#8fd0ff', 0),
      blob: new THREE.MeshBasicMaterial({ map: tex.halo, color: '#000000', transparent: true, opacity: 0.6, depthWrite: false }),
      ai: new THREE.ShaderMaterial({
        uniforms: {
          uTime: { value: 0 },
          uAwake: { value: 0 },
          uAspect: { value: 1.78 },
          uHover: { value: 0 },
          uPull: { value: 0 },
        },
        vertexShader: aiVertex,
        fragmentShader: aiFragment,
        toneMapped: false,
      }),
    };
    return { tex, materials };
  }, []);
  useEffect(
    () => () => {
      Object.values(r.tex).forEach((t) => t.dispose());
      Object.values(r.materials).forEach((m) => m.dispose());
    },
    [r],
  );
  return r;
}

type Room = ReturnType<typeof useRoom>;

const M = {
  wall: () => mat.standard('#2c3142', 0.95, 0),
  trim: () => mat.standard('#191b24', 0.6, 0.2),
  ceiling: () => mat.standard('#1c1f2a', 1, 0),
  walnut: () => mat.standard('#4a2f1f', 0.5, 0.05),
  oak: () => mat.standard('#6b4a30', 0.6, 0.05),
  frame: () => mat.standard('#14151b', 0.35, 0.7),
  plastic: () => mat.standard('#101116', 0.35, 0.3),
  fabric: () => mat.standard('#1a1c25', 0.95, 0),
  accent: () => mat.standard('#5c2f8f', 0.8, 0),
  blanket: () => mat.standard('#24375e', 1, 0),
  sheet: () => mat.standard('#cfc7b8', 1, 0),
  curtain: () => mat.standard('#3b2442', 0.95, 0),
  silver: () => mat.standard('#c9ccd4', 0.22, 1),
  white: () => mat.standard('#e8e9ee', 0.35, 0.1),
  leaf: () => mat.standard('#2f6b3a', 0.7, 0),
  clay: () => mat.standard('#a5532e', 0.85, 0),
  glass: () => mat.glass(),
  tea: () => mat.translucent('#b85a14', 0.6),
  foam: () => mat.standard('#f1e3c4', 0.9, 0),
  warm: () => mat.glow('#ffcf8a', 1.4),
  purple: () => mat.glow('#b26bff', 1.6),
  cyan: () => mat.glow('#5fd0ff', 1.4),
  eye: () => mat.glow('#7fd4ff', 2),
  shade: () => mat.emissive('#ffe1b0', '#ffb460', 1.6),
};

function Box({ p, s, r, m, cast = true }: { p: V3; s: V3; r?: V3; m: THREE.Material; cast?: boolean }) {
  return <mesh geometry={G.box()} material={m} position={p} scale={s} rotation={r} castShadow={cast} receiveShadow />;
}

function Cyl({ p, r, h, m, seg = 24 }: { p: V3; r: number; h: number; m: THREE.Material; seg?: number }) {
  return <mesh geometry={G.cylinder(seg)} material={m} position={p} scale={[r, h, r]} castShadow receiveShadow />;
}

function Shell({ room }: { room: Room }) {
  const wall = M.wall();
  const frame = M.trim();
  return (
    <group>
      <mesh geometry={G.plane()} material={room.materials.floor} rotation-x={-Math.PI / 2} position={[0.15, 0, 0]} scale={[6.3, 6.2, 1]} receiveShadow />
      <mesh geometry={G.plane()} material={M.ceiling()} rotation-x={Math.PI / 2} position={[0.15, 2.8, 0]} scale={[6.3, 6.2, 1]} />
      <Box p={[-1.075, 1.4, -3.05]} s={[3.85, 2.8, 0.1]} m={wall} />
      <Box p={[2.875, 1.4, -3.05]} s={[0.85, 2.8, 0.1]} m={wall} />
      <Box p={[1.65, 0.475, -3.05]} s={[1.6, 0.95, 0.1]} m={wall} />
      <Box p={[1.65, 2.525, -3.05]} s={[1.6, 0.55, 0.1]} m={wall} />
      <Box p={[-3.05, 1.4, 0]} s={[0.1, 2.8, 6.2]} m={wall} />
      <Box p={[3.35, 1.4, 0]} s={[0.1, 2.8, 6.2]} m={wall} />
      <Box p={[0.15, 0.05, -2.99]} s={[6.3, 0.1, 0.02]} m={frame} />
      <Box p={[-2.99, 0.05, 0]} s={[0.02, 0.1, 6.2]} m={frame} />
      <Box p={[1.65, 2.25, -3]} s={[1.7, 0.06, 0.14]} m={frame} />
      <Box p={[1.65, 0.92, -2.93]} s={[1.8, 0.05, 0.26]} m={frame} />
      <Box p={[0.85, 1.6, -3]} s={[0.06, 1.36, 0.14]} m={frame} />
      <Box p={[2.45, 1.6, -3]} s={[0.06, 1.36, 0.14]} m={frame} />
      <Box p={[1.65, 1.6, -3]} s={[0.04, 1.3, 0.1]} m={frame} />
      <Box p={[1.65, 1.78, -3]} s={[1.6, 0.03, 0.1]} m={frame} />
      <mesh geometry={G.plane()} material={M.glass()} position={[1.65, 1.6, -3.02]} scale={[1.6, 1.3, 1]} />
      <mesh geometry={G.plane()} material={room.materials.city} position={[2.3, 1.75, -6]} scale={[5.4, 2.7, 1]} />
      <mesh geometry={G.plane()} material={room.materials.rug} rotation-x={-Math.PI / 2} position={[0.05, 0.004, -1.35]} scale={[2.6, 1.72, 1]} receiveShadow />
    </group>
  );
}

function Curtain({ x, flip }: { x: number; flip: number }) {
  const m = useMotion();
  const geometry = useMemo(() => new THREE.PlaneGeometry(0.5, 2.3, 28, 1), []);
  const base = useMemo(() => Float32Array.from(geometry.attributes.position.array), [geometry]);
  useEffect(() => () => geometry.dispose(), [geometry]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    const a = geometry.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const loose = (1.15 - by) / 2.3;
      a.setZ(i, Math.sin(bx * 38) * 0.035 + Math.sin(t * 0.9 + bx * 5 + flip) * 0.03 * loose);
    }
    a.needsUpdate = true;
    geometry.computeVertexNormals();
  });
  return <mesh geometry={geometry} material={M.curtain()} position={[x, 1.45, -2.88]} castShadow receiveShadow material-side={THREE.DoubleSide} />;
}

function Monitor({ p, ry, w, h, screen }: { p: V3; ry: number; w: number; h: number; screen: THREE.Material }) {
  const frame = M.frame();
  return (
    <group position={p} rotation-y={ry}>
      <RoundedBox args={[w * 0.3, 0.016, 0.18]} radius={0.006} smoothness={2} position={[0, 0.008, 0.04]} material={frame} castShadow receiveShadow />
      <Box p={[0, 0.17, 0]} s={[0.045, 0.32, 0.03]} m={frame} />
      <RoundedBox args={[w + 0.036, h + 0.036, 0.03]} radius={0.012} smoothness={3} position={[0, 0.17 + h / 2, 0.028]} material={M.plastic()} castShadow receiveShadow />
      <mesh geometry={G.plane()} material={screen} position={[0, 0.17 + h / 2, 0.045]} scale={[w, h, 1]} />
    </group>
  );
}

function AiScreen({ room, awake, onScreen }: { room: Room; awake: boolean; onScreen: () => void }) {
  const m = useMotion();
  const hover = useRef(false);
  useEffect(
    () => () => {
      document.body.style.cursor = '';
    },
    [],
  );
  const light = useRef<THREE.PointLight>(null);
  const halo = useRef<THREE.Mesh>(null);
  const flare = useRef<THREE.Mesh>(null);
  useFrame(({ clock }, dt) => {
    const u = room.materials.ai.uniforms;
    const pull = pullState.k;
    u.uTime.value = clock.elapsedTime * m;
    u.uAwake.value += ((awake ? 1 : 0) - u.uAwake.value) * ease(dt, 1.2);
    u.uHover.value += ((hover.current ? 1 : 0) - u.uHover.value) * ease(dt, 6);
    u.uPull.value = pull;
    const k = u.uAwake.value + u.uHover.value * 0.4;
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * m * (2 + k * 5 + pull * 10));
    if (light.current) light.current.intensity = 2.2 + k * 3 + pulse * (0.6 + k) + pull * pull * 14;
    if (halo.current) halo.current.scale.setScalar(1 + k * 0.25 + pulse * 0.05 + pull * 0.8);
    if (flare.current) {
      flare.current.visible = pull > 0;
      flare.current.scale.setScalar(0.25 + pull * pull * 1.8 + pulse * 0.06 * pull);
      flare.current.rotation.z = clock.elapsedTime * 2 * m;
    }
    room.materials.flare.opacity = Math.min(1, pull * pull * 1.3);
    room.tex.code.offset.y += dt * 0.04 * m;
  });
  return (
    <group>
      <group
        onClick={(e) => {
          e.stopPropagation();
          onScreen();
        }}
        onPointerOver={(e) => {
          e.stopPropagation();
          hover.current = true;
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          hover.current = false;
          document.body.style.cursor = '';
        }}
      >
        <Monitor p={AI_MONITOR} ry={AI_YAW} w={AI_SIZE.w} h={AI_SIZE.h} screen={room.materials.ai} />
      </group>
      <mesh ref={flare} geometry={G.plane()} material={room.materials.flare} position={RING} rotation-y={AI_YAW} visible={false} />
      <Monitor p={[0.16, 0.76, -2.6]} ry={-0.5} w={0.6} h={0.36} screen={room.materials.code} />
      <mesh ref={halo} geometry={G.plane()} material={room.materials.screenHalo} position={[-0.62, 1.2, -2.98]} scale={[2.2, 1.5, 1]} />
      <pointLight ref={light} color="#3d8bff" position={[-0.6, 1.38, -2.42]} intensity={3} distance={4.5} decay={2} />
    </group>
  );
}

function Desk({ room }: { room: Room }) {
  const frame = M.frame();
  return (
    <group>
      <RoundedBox args={[1.95, 0.045, 0.75]} radius={0.018} smoothness={3} position={[-0.6, 0.74, -2.55]} material={M.walnut()} castShadow receiveShadow />
      <Box p={[-1.5, 0.36, -2.55]} s={[0.05, 0.72, 0.66]} m={frame} />
      <Box p={[0.3, 0.36, -2.55]} s={[0.05, 0.72, 0.66]} m={frame} />
      <Box p={[-0.6, 0.62, -2.86]} s={[1.8, 0.05, 0.03]} m={frame} />
      <RoundedBox args={[0.22, 0.48, 0.46]} radius={0.02} smoothness={3} position={[-1.3, 1.0, -2.62]} material={M.plastic()} castShadow receiveShadow />
      <mesh geometry={G.torus(0.12, 32)} material={M.purple()} position={[-1.185, 1.12, -2.62]} rotation-y={Math.PI / 2} scale={0.075} />
      <mesh geometry={G.torus(0.12, 32)} material={M.purple()} position={[-1.185, 0.9, -2.62]} rotation-y={Math.PI / 2} scale={0.075} />
      <Box p={[-1.3, 1.0, -2.388]} s={[0.006, 0.4, 0.006]} m={M.cyan()} cast={false} />
      <pointLight color="#a35bff" position={[-1.0, 1.0, -2.5]} intensity={0.9} distance={1.6} decay={2} />
      <Box p={[-0.5, 0.762, -2.28]} s={[1.0, 0.004, 0.36]} m={M.plastic()} />
      <Box p={[-0.62, 0.774, -2.3]} s={[0.46, 0.02, 0.15]} m={M.plastic()} />
      <mesh geometry={G.plane()} material={room.materials.keys} rotation-x={-Math.PI / 2} position={[-0.62, 0.785, -2.3]} scale={[0.44, 0.13, 1]} />
      <mesh geometry={G.sphere(16)} material={M.plastic()} position={[-0.12, 0.772, -2.28]} scale={[0.03, 0.016, 0.05]} castShadow />
      <Headphones />
      <TeaSet />
      <Figurine />
      <Box p={[-1.0, 0.768, -2.32]} s={[0.2, 0.012, 0.27]} r={[0, 0.3, 0]} m={M.sheet()} />
      <Box p={[-0.75, 2.0, -2.88]} s={[1.5, 0.03, 0.22]} m={M.oak()} />
      <Box p={[-1.35, 1.94, -2.92]} s={[0.025, 0.1, 0.14]} m={M.frame()} />
      <Box p={[-0.15, 1.94, -2.92]} s={[0.025, 0.1, 0.14]} m={M.frame()} />
      <Box p={[-0.75, 1.982, -2.8]} s={[1.45, 0.008, 0.01]} m={M.warm()} cast={false} />
      <Books />
      <mesh geometry={G.sphere(24)} material={mat.standard('#2f6fa8', 0.6, 0.1)} position={[0.0, 2.14, -2.88]} scale={0.1} castShadow />
      <Cyl p={[0.0, 2.03, -2.88]} r={0.04} h={0.02} m={M.silver()} />
    </group>
  );
}

function Books() {
  const colors = ['#7a2a22', '#d9a441', '#24375e', '#2f6b3a', '#c9c3b8', '#5c2f8f', '#a5532e', '#1d4e63'];
  let x = -1.45;
  return (
    <group>
      {colors.map((c, i) => {
        const w = 0.035 + (i % 3) * 0.012;
        const h = 0.2 + ((i * 7) % 5) * 0.025;
        x += w + 0.004;
        return <Box key={c} p={[x, 2.015 + h / 2, -2.88]} s={[w, h, 0.16]} r={i === colors.length - 1 ? [0, 0, -0.25] : undefined} m={mat.standard(c, 0.8, 0)} />;
      })}
    </group>
  );
}

function Headphones() {
  const arc = geo('room:arc', () => new THREE.TorusGeometry(1, 0.12, 8, 24, Math.PI));
  return (
    <group position={[-1.02, 0.79, -2.18]} rotation={[-Math.PI / 2, 0, 0.5]}>
      <mesh geometry={arc} material={M.plastic()} scale={0.09} castShadow />
      <mesh geometry={G.cylinder(20)} material={M.plastic()} position={[0.09, 0, 0]} rotation-z={Math.PI / 2} scale={[0.045, 0.03, 0.045]} castShadow />
      <mesh geometry={G.cylinder(20)} material={M.plastic()} position={[-0.09, 0, 0]} rotation-z={Math.PI / 2} scale={[0.045, 0.03, 0.045]} castShadow />
      <mesh geometry={G.torus(0.2, 24)} material={M.cyan()} position={[0.106, 0, 0]} rotation-y={Math.PI / 2} scale={0.03} />
    </group>
  );
}

function TeaSet() {
  const pot = geo('room:teapot', () => {
    const pts = [
      [0, 0],
      [0.5, 0],
      [0.62, 0.15],
      [0.65, 0.4],
      [0.55, 0.62],
      [0.3, 0.72],
      [0.22, 0.85],
      [0.28, 0.92],
      [0.05, 1.02],
      [0, 1.05],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 24);
  });
  const spout = geo('room:spout', () => new THREE.CylinderGeometry(0.035, 0.09, 0.7, 10));
  return (
    <group position={[0.0, 0.762, -2.22]}>
      <Cyl p={[0, 0.005, 0]} r={0.14} h={0.01} m={M.silver()} seg={32} />
      <group position={[-0.04, 0.01, -0.02]} scale={0.09}>
        <mesh geometry={pot} material={M.silver()} castShadow />
        <mesh geometry={spout} material={M.silver()} position={[0.7, 0.55, 0]} rotation-z={-0.9} castShadow />
      </group>
      {[
        [0.07, 0.05],
        [0.08, -0.05],
        [-0.06, 0.08],
      ].map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0.01, z]}>
          <mesh geometry={G.cylinder(16)} material={M.tea()} position-y={0.028} scale={[0.017, 0.056, 0.017]} />
          <mesh geometry={G.cylinder(16)} material={M.foam()} position-y={0.054} scale={[0.017, 0.008, 0.017]} />
        </group>
      ))}
    </group>
  );
}

function Figurine() {
  return (
    <group position={[-0.98, 0.76, -2.6]} rotation-y={0.5}>
      <mesh geometry={G.sphere(20)} material={M.white()} position-y={0.05} scale={[0.04, 0.05, 0.036]} castShadow />
      <mesh geometry={G.sphere(20)} material={M.white()} position-y={0.125} scale={0.042} castShadow />
      <mesh geometry={G.sphere(20)} material={M.plastic()} position={[0, 0.127, 0.024]} scale={[0.03, 0.018, 0.02]} />
      <mesh geometry={G.sphere(8)} material={M.eye()} position={[0.011, 0.128, 0.042]} scale={0.0055} />
      <mesh geometry={G.sphere(8)} material={M.eye()} position={[-0.011, 0.128, 0.042]} scale={0.0055} />
    </group>
  );
}

function Chair({ p, ry }: { p: V3; ry: number }) {
  const fabric = M.fabric();
  return (
    <group position={p} rotation-y={ry}>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation-y={a}>
            <Box p={[0, 0.07, 0.15]} s={[0.04, 0.03, 0.3]} m={M.frame()} />
            <mesh geometry={G.sphere(10)} material={M.plastic()} position={[0, 0.03, 0.29]} scale={0.03} />
          </group>
        );
      })}
      <Cyl p={[0, 0.27, 0]} r={0.025} h={0.38} m={M.silver()} />
      <RoundedBox args={[0.52, 0.1, 0.5]} radius={0.04} position={[0, 0.48, 0]} material={fabric} castShadow receiveShadow />
      <group position={[0, 0.9, 0.26]} rotation-x={-0.12}>
        <RoundedBox args={[0.5, 0.7, 0.09]} radius={0.04} smoothness={4} material={fabric} castShadow receiveShadow />
        <Box p={[-0.13, 0, 0.047]} s={[0.05, 0.58, 0.006]} m={M.accent()} />
        <Box p={[0.13, 0, 0.047]} s={[0.05, 0.58, 0.006]} m={M.accent()} />
      </group>
      <Box p={[-0.27, 0.64, 0]} s={[0.04, 0.03, 0.32]} m={M.plastic()} />
      <Box p={[0.27, 0.64, 0]} s={[0.04, 0.03, 0.32]} m={M.plastic()} />
      <Box p={[-0.27, 0.57, 0.04]} s={[0.025, 0.14, 0.025]} m={M.frame()} />
      <Box p={[0.27, 0.57, 0.04]} s={[0.025, 0.14, 0.025]} m={M.frame()} />
    </group>
  );
}

function Bed() {
  return (
    <group position={[2.76, 0, -1.95]}>
      <Box p={[0, 0.16, 0]} s={[1.08, 0.24, 2.02]} m={M.oak()} />
      <Box p={[0, 0.6, -0.99]} s={[1.08, 0.9, 0.05]} m={M.oak()} />
      <RoundedBox args={[1.0, 0.2, 1.95]} radius={0.06} position={[0, 0.38, 0]} material={M.sheet()} castShadow receiveShadow />
      <RoundedBox args={[1.06, 0.07, 1.35]} radius={0.03} position={[0, 0.5, 0.32]} rotation-z={0.01} material={M.blanket()} castShadow receiveShadow />
      <RoundedBox args={[1.06, 0.09, 0.16]} radius={0.04} position={[0, 0.53, -0.32]} material={M.sheet()} castShadow />
      <RoundedBox args={[0.62, 0.13, 0.34]} radius={0.06} position={[0, 0.55, -0.72]} rotation-x={-0.15} material={M.sheet()} castShadow />
    </group>
  );
}

function Lamp({ room }: { room: Room }) {
  const shade = geo('room:shade', () => new THREE.CylinderGeometry(0.09, 0.15, 0.2, 28, 1, true));
  const spot = useRef<THREE.SpotLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (spot.current) spot.current.target = target;
  }, [target]);
  return (
    <group>
      <RoundedBox args={[0.44, 0.54, 0.4]} radius={0.02} smoothness={3} position={[1.72, 0.27, -2.74]} material={M.walnut()} castShadow receiveShadow />
      <Box p={[1.72, 0.3, -2.535]} s={[0.36, 0.01, 0.01]} m={M.silver()} cast={false} />
      <group position={[1.72, 0.54, -2.76]}>
        <Cyl p={[0, 0.015, 0]} r={0.07} h={0.03} m={M.silver()} />
        <Cyl p={[0, 0.18, 0]} r={0.008} h={0.32} m={M.silver()} />
        <mesh geometry={shade} material={M.shade()} position-y={0.38} />
        <mesh geometry={G.sphere(12)} material={M.warm()} position-y={0.34} scale={0.035} />
        <mesh geometry={G.plane()} material={room.materials.lampHalo} position={[0, 0.38, 0.05]} scale={0.9} />
        <primitive object={target} position={[0.3, -1, 1.2]} />
        <spotLight
          ref={spot}
          color="#ffb46b"
          position-y={0.33}
          intensity={9}
          distance={7}
          angle={1.25}
          penumbra={1}
          decay={2}
          castShadow
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.002}
          shadow-normalBias={0.02}
        />
        <pointLight color="#ffa95c" position-y={0.45} intensity={2.2} distance={5} decay={2} />
      </group>
      <Box p={[1.6, 0.555, -2.66]} s={[0.12, 0.03, 0.16]} r={[0, 0.4, 0]} m={mat.standard('#7a2a22', 0.8, 0)} />
    </group>
  );
}

function Fairy({ awake }: { awake: boolean }) {
  const m = useMotion();
  const points = useMemo(() => {
    const out: THREE.Vector3[] = [];
    const swags: [V3, V3][] = [
      [
        [-2.95, 2.62, -2.95],
        [-1.6, 2.62, -2.95],
      ],
      [
        [-1.6, 2.62, -2.95],
        [-0.2, 2.62, -2.95],
      ],
      [
        [-0.2, 2.62, -2.95],
        [0.75, 2.62, -2.95],
      ],
      [
        [-2.95, 2.62, -2.95],
        [-2.95, 2.62, -1.0],
      ],
    ];
    for (const [a, b] of swags) {
      for (let i = 0; i <= 8; i++) {
        const k = i / 8;
        out.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * k, a[1] - Math.sin(k * Math.PI) * 0.16, a[2] + (b[2] - a[2]) * k));
      }
    }
    return out;
  }, []);
  const bulbs = useMemo(() => [0, 1].map(() => new THREE.MeshBasicMaterial({ color: '#ffcf8a', toneMapped: false })), []);
  useEffect(() => () => bulbs.forEach((b) => b.dispose()), [bulbs]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    bulbs.forEach((b, i) => {
      const flicker = awake ? 0.6 + Math.abs(Math.sin(t * 9 + i * 2)) * 0.9 : 1.1 + Math.sin(t * 1.4 + i * Math.PI) * 0.35;
      b.color.setRGB(1 * flicker, 0.78 * flicker, 0.48 * flicker);
    });
  });
  return (
    <group>
      {points.map((p, i) => (i % 9 === 0 && i > 0 ? null : <mesh key={i} geometry={G.sphere(8)} material={bulbs[i % 2]} position={p} scale={0.017} />))}
      <pointLight color="#ffc27a" position={[-1.5, 2.35, -2.5]} intensity={1.6} distance={4} decay={2} />
    </group>
  );
}

function Decor({ room }: { room: Room }) {
  const leaves = Array.from({ length: 11 }, (_, i) => i);
  return (
    <group>
      <group position={[-2.99, 0, 0]} rotation-y={Math.PI / 2}>
        <Box p={[1.9, 1.55, 0]} s={[0.6, 0.8, 0.02]} m={M.frame()} />
        <mesh geometry={G.plane()} material={room.materials.space} position={[1.9, 1.55, 0.012]} scale={[0.54, 0.74, 1]} />
        <Box p={[0.95, 1.45, 0]} s={[0.54, 0.72, 0.02]} m={M.frame()} />
        <mesh geometry={G.plane()} material={room.materials.dunes} position={[0.95, 1.45, 0.012]} scale={[0.48, 0.66, 1]} />
      </group>
      <group position={[-2.6, 0, -2.6]}>
        <mesh geometry={G.cylinder(24)} material={M.clay()} position-y={0.2} scale={[0.17, 0.4, 0.17]} castShadow receiveShadow />
        {leaves.map((i) => {
          const a = (i / leaves.length) * Math.PI * 2;
          return (
            <mesh
              key={i}
              geometry={G.sphere(12)}
              material={M.leaf()}
              position={[Math.cos(a) * 0.12, 0.62 + (i % 3) * 0.08, Math.sin(a) * 0.12]}
              rotation={[Math.sin(a) * 0.5, a, Math.cos(a) * -0.5]}
              scale={[0.06, 0.32, 0.018]}
              castShadow
            />
          );
        })}
      </group>
      <Box p={[1.65, 2.62, -2.9]} s={[2.4, 0.02, 0.02]} m={M.silver()} />
    </group>
  );
}

function MoonBeam() {
  const r = useMemo(() => {
    const quad = (a: V3, b: V3, c: V3, d: V3) => {
      const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...c, ...d], 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2));
      g.setIndex([0, 2, 1, 1, 2, 3]);
      return g;
    };
    const map = paint(4, 128, paintBeam);
    return {
      map,
      geometries: [
        quad([0.9, 2.22, -2.98], [2.4, 2.22, -2.98], [-0.45, 0.01, 0.25], [1.05, 0.01, 0.25]),
        quad([0.9, 0.97, -2.98], [2.4, 0.97, -2.98], [0.35, 0.01, -1.6], [1.85, 0.01, -1.6]),
      ],
      material: new THREE.MeshBasicMaterial({
        map,
        color: '#5b78ff',
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    };
  }, []);
  useEffect(
    () => () => {
      r.map.dispose();
      r.material.dispose();
      r.geometries.forEach((g) => g.dispose());
    },
    [r],
  );
  return (
    <>
      {r.geometries.map((g, i) => (
        <mesh key={i} geometry={g} material={r.material} />
      ))}
    </>
  );
}

function Moonlight() {
  const light = useRef<THREE.DirectionalLight>(null);
  const target = useMemo(() => new THREE.Object3D(), []);
  useEffect(() => {
    if (light.current) light.current.target = target;
  }, [target]);
  return (
    <>
      <primitive object={target} position={[0.6, 0, -0.6]} />
      <directionalLight
        ref={light}
        color="#7f9bff"
        position={[3.2, 4.4, -7]}
        intensity={1.4}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.001}
        shadow-normalBias={0.02}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-camera-near={1}
        shadow-camera-far={16}
      />
      <hemisphereLight args={['#2a3766', '#2a1a12', 0.35]} />
      <MoonBeam />
    </>
  );
}

const SEAT: V3 = [-0.66, 0, -1.88];
const BODY = 0.8;
const LIFT = 0.16;

const smooth = (a: number, b: number, x: number) => THREE.MathUtils.smoothstep(x, a, b);

function Pulled({ room, active, children }: { room: Room; active: boolean; children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const glow = useRef<THREE.Mesh>(null);
  const time = useRef(0);
  const v = useMemo(() => ({ start: new THREE.Vector3(SEAT[0], SEAT[1] + BODY, SEAT[2]), dir: new THREE.Vector3(), side: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion() }), []);
  useEffect(
    () => () => {
      pullState.k = 0;
    },
    [],
  );
  useFrame(({ camera }, dt) => {
    const g = ref.current;
    if (!g) return;
    time.current = active ? time.current + dt : 0;
    const k = Math.min(1, time.current / ((PULL_MS / 1000) * 0.94));
    pullState.k = k;
    const lift = smooth(0, 0.22, k);
    const x = THREE.MathUtils.clamp((k - 0.14) / 0.86, 0, 1);
    const travel = x * x * x * (x * (x * 6 - 15) + 10) * 0.35 + x * x * x * 0.65;
    const shake = (1 - travel) * lift * 0.012;
    g.position.copy(v.start).lerp(RING, travel);
    g.position.y += lift * LIFT * (1 - travel) + Math.sin(time.current * 31) * shake;
    g.position.x += Math.cos(time.current * 27) * shake;
    v.dir.subVectors(RING, v.start).normalize();
    v.side.crossVectors(v.dir, v.up).normalize();
    const orbit = Math.sin(travel * Math.PI) * 0.16 * (1 - travel);
    const a = travel * Math.PI * 5;
    g.position.addScaledVector(v.side, Math.cos(a) * orbit).addScaledVector(v.up, Math.sin(a) * orbit);
    g.rotation.set(-lift * 0.25 - travel * 0.9, -0.45 + travel * Math.PI * 3, Math.sin(time.current * 3) * 0.1 * lift + travel * 1.2);
    g.scale.setScalar(Math.max(0.001, 1 - smooth(0.35, 1, travel) * 0.999));
    if (glow.current) {
      glow.current.visible = k > 0;
      glow.current.quaternion.copy(camera.quaternion).premultiply(v.q.copy(g.quaternion).invert());
      glow.current.scale.setScalar(0.9 + travel * 0.8);
    }
    room.materials.glow.opacity = lift * 0.35 + travel * 0.65;
  });
  return (
    <group ref={ref} position={v.start} rotation-y={-0.45}>
      <group position-y={-BODY}>{children}</group>
      <mesh ref={glow} geometry={G.plane()} material={room.materials.glow} visible={false} />
    </group>
  );
}

export function Bedroom({ awake, pull, onScreen }: { awake: boolean; pull: boolean; onScreen: () => void }) {
  const room = useRoom();
  return (
    <group>
      <Shell room={room} />
      <Curtain x={0.62} flip={0} />
      <Curtain x={2.68} flip={2} />
      <Desk room={room} />
      <AiScreen room={room} awake={awake} onScreen={onScreen} />
      <Chair p={[-0.66, 0, -1.88]} ry={-0.45} />
      <Pulled room={room} active={pull}>
        <group rotation-y={0.45}>
          <Child awake={awake} />
        </group>
      </Pulled>
      <mesh geometry={G.plane()} material={room.materials.blob} rotation-x={-Math.PI / 2} position={[-0.66, 0.007, -1.98]} scale={[1.1, 1.1, 1]} />
      <mesh geometry={G.plane()} material={room.materials.blob} rotation-x={-Math.PI / 2} position={[-0.6, 0.006, -2.62]} scale={[2.4, 1.1, 1]} />
      <mesh geometry={G.plane()} material={room.materials.blob} rotation-x={-Math.PI / 2} position={[2.76, 0.006, -1.95]} scale={[1.6, 2.6, 1]} />
      <pointLight color="#ffb070" position={[0.1, 1.55, -1.35]} intensity={0.7} distance={1.8} decay={2} />
      <Bed />
      <Lamp room={room} />
      <Fairy awake={awake} />
      <Decor room={room} />
      <Moonlight />
    </group>
  );
}
