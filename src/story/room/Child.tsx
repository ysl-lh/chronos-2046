import { RoundedBox } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { G, geo, mat } from '../../world/materials';

type V3 = [number, number, number];

const UP = new THREE.Vector3(0, 1, 0);
const UPPER = 0.2;
const FORE = 0.2;
const THIGH = 0.33;
const SHIN = 0.48;

export type Outfit = 'home' | 'future';
export type Pose = 'sit' | 'stand';

function useLook(outfit: Outfit) {
  return useMemo(() => {
    const future = outfit === 'future';
    const skin = new THREE.MeshPhysicalMaterial({ color: '#6e3f26', roughness: 0.6, sheen: 0.15, sheenColor: new THREE.Color('#ffb48a'), sheenRoughness: 0.8 });
    const robe = future
      ? new THREE.MeshPhysicalMaterial({ color: '#e9eef5', roughness: 0.35, metalness: 0.15, clearcoat: 0.6, sheen: 0.5, sheenColor: new THREE.Color('#9fe1ff') })
      : new THREE.MeshPhysicalMaterial({ color: '#1f5aa6', roughness: 0.9, sheen: 0.25, sheenColor: new THREE.Color('#8fc4ff'), sheenRoughness: 0.7 });
    const sarouel = future
      ? new THREE.MeshPhysicalMaterial({ color: '#1c2436', roughness: 0.5, metalness: 0.3, sheen: 0.4, sheenColor: new THREE.Color('#7fd4ff') })
      : new THREE.MeshPhysicalMaterial({ color: '#d9d0bf', roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#ffffff') });
    return { skin, robe, sarouel };
  }, [outfit]);
}

const capsule = (r: number, len: number) => geo(`child:cap:${r}:${len}`, () => new THREE.CapsuleGeometry(r, len, 6, 14));

function solve(root: THREE.Vector3, end: THREE.Vector3, a: number, b: number, pole: THREE.Vector3, out: THREE.Vector3, tmp: THREE.Vector3) {
  const d = tmp.subVectors(end, root);
  const len = THREE.MathUtils.clamp(d.length(), Math.abs(a - b) + 1e-3, a + b - 1e-3);
  d.normalize();
  const x = (a * a - b * b + len * len) / (2 * len);
  const y = Math.sqrt(Math.max(a * a - x * x, 0));
  const side = pole.clone().addScaledVector(d, -pole.dot(d)).normalize();
  end.copy(root).addScaledVector(d, len);
  out.copy(root).addScaledVector(d, x).addScaledVector(side, y);
}

function place(mesh: THREE.Mesh | null, a: THREE.Vector3, b: THREE.Vector3, dir: THREE.Vector3) {
  if (!mesh) return;
  mesh.position.addVectors(a, b).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(UP, dir.subVectors(b, a).normalize());
}

interface Arm {
  upper: THREE.Mesh | null;
  fore: THREE.Mesh | null;
  hand: THREE.Group | null;
}

const HIP = { sit: 0.6, stand: 0.8 } as const;

function Limbs({ side, pose, skin, robe, sarouel, shoe }: { side: 1 | -1; pose: Pose; skin: THREE.Material; robe: THREE.Material; sarouel: THREE.Material; shoe: THREE.Material }) {
  const thigh = useRef<THREE.Mesh>(null);
  const shin = useRef<THREE.Mesh>(null);
  const stand = pose === 'stand';
  const fx = side * (stand ? 0.095 : 0.11);
  const fz = stand ? -0.03 : -0.47;
  const v = useMemo(
    () => ({
      hip: new THREE.Vector3(side * 0.075, HIP[pose], 0),
      knee: new THREE.Vector3(),
      foot: pose === 'stand' ? new THREE.Vector3(side * 0.095, 0.07, 0) : new THREE.Vector3(side * 0.11, 0.07, -0.44),
      pole: pose === 'stand' ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(0, 1, -1),
      d: new THREE.Vector3(),
      t: new THREE.Vector3(),
    }),
    [side, pose],
  );
  useEffect(() => {
    const foot = v.foot.clone();
    solve(v.hip, foot, THIGH, SHIN, v.pole, v.knee, v.t);
    place(thigh.current, v.hip, v.knee, v.d);
    place(shin.current, v.knee, foot, v.d);
  }, [v]);
  return (
    <group>
      <mesh ref={thigh} geometry={capsule(0.062, THIGH)} material={robe} castShadow receiveShadow />
      <mesh ref={shin} geometry={capsule(0.045, SHIN)} material={sarouel} castShadow receiveShadow />
      <mesh geometry={G.sphere(12)} material={skin} position={[fx, 0.05, fz]} scale={[0.035, 0.03, 0.05]} castShadow />
      <RoundedBox args={[0.085, 0.022, 0.17]} radius={0.01} position={[fx, 0.012, fz]} material={shoe} castShadow />
    </group>
  );
}

function Hand({ skin, flip }: { skin: THREE.Material; flip: number }) {
  return (
    <group>
      <mesh geometry={G.sphere(14)} material={skin} position={[0, 0, -0.02]} scale={[0.034, 0.02, 0.045]} castShadow />
      {[-0.018, -0.006, 0.006, 0.018].map((x) => (
        <mesh key={x} geometry={G.sphere(8)} material={skin} position={[x * flip, -0.008, -0.06]} scale={[0.0075, 0.007, 0.018]} rotation-x={-0.4} />
      ))}
      <mesh geometry={G.sphere(8)} material={skin} position={[-0.03 * flip, -0.004, -0.035]} scale={[0.009, 0.008, 0.02]} rotation-y={0.6 * flip} />
    </group>
  );
}

function Hair({ material }: { material: THREE.Material }) {
  const cap = geo('child:hair', () => new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.62));
  const curls = useMemo(() => {
    const out: { p: V3; s: number }[] = [];
    for (let i = 0; i < 150; i++) {
      const y = 1 - (i / 149) * 1.35;
      const r = Math.sqrt(Math.max(0, 1 - y * y));
      const a = i * 2.39996;
      const z = Math.sin(a) * r;
      if (z < -0.35 && y < 0.62) continue;
      out.push({ p: [Math.cos(a) * r * 0.12, 0.01 + y * 0.12, z * 0.12 + 0.006], s: 0.013 + (i % 3) * 0.0025 });
    }
    return out;
  }, []);
  return (
    <group>
      <mesh geometry={cap} material={material} position={[0, 0.005, 0.006]} rotation-x={0.55} scale={[0.121, 0.124, 0.121]} castShadow />
      {curls.map((c, i) => (
        <mesh key={i} geometry={G.sphere(10)} material={material} position={c.p} scale={c.s} />
      ))}
    </group>
  );
}

function Head({ skin, visor }: { skin: THREE.Material; visor: boolean }) {
  const hair = mat.standard('#1b120d', 1, 0);
  const iris = mat.standard('#1a0f0a', 0.2, 0);
  const glint = mat.glow('#9fe1ff', 2);
  return (
    <group>
      <mesh geometry={G.sphere(28)} material={skin} scale={[0.112, 0.118, 0.11]} castShadow receiveShadow />
      <mesh geometry={G.sphere(16)} material={skin} position={[0, -0.05, -0.04]} scale={[0.08, 0.06, 0.075]} />
      <mesh geometry={G.sphere(12)} material={skin} position={[0, -0.005, -0.112]} scale={[0.017, 0.02, 0.018]} />
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh geometry={G.sphere(12)} material={skin} position={[s * 0.11, -0.005, 0.005]} scale={[0.02, 0.032, 0.022]} />
          <mesh geometry={G.sphere(12)} material={iris} position={[s * 0.04, 0.015, -0.098]} scale={[0.016, 0.02, 0.01]} />
          <mesh geometry={G.sphere(6)} material={glint} position={[s * 0.036, 0.021, -0.106]} scale={0.0045} />
        </group>
      ))}
      <Hair material={hair} />
      {visor && (
        <>
          <mesh geometry={G.torus(0.04, 48)} material={mat.glow('#7fd4ff', 1.6)} position={[0, 0.03, 0]} rotation-x={Math.PI / 2} scale={[0.118, 0.116, 0.4]} />
          <mesh geometry={G.box()} material={mat.translucent('#7fd4ff', 0.45)} position={[0, 0.02, -0.106]} scale={[0.15, 0.032, 0.008]} />
        </>
      )}
    </group>
  );
}

interface ChildProps {
  position?: V3;
  awake?: boolean;
  outfit?: Outfit;
  pose?: Pose;
}

export function Child({ position = [0, 0, 0], awake = true, outfit = 'home', pose = 'sit' }: ChildProps) {
  const m = useMotion();
  const { skin, robe, sarouel } = useLook(outfit);
  const stand = pose === 'stand';
  const hip = HIP[pose];
  const future = outfit === 'future';
  const torso = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arms = useRef<Record<'l' | 'r', Arm>>({ l: { upper: null, fore: null, hand: null }, r: { upper: null, fore: null, hand: null } });
  const wake = useRef(0);
  const v = useMemo(
    () => ({
      shoulder: new THREE.Vector3(),
      elbow: new THREE.Vector3(),
      hand: new THREE.Vector3(),
      pole: new THREE.Vector3(),
      d: new THREE.Vector3(),
      t: new THREE.Vector3(),
      q: new THREE.Quaternion(),
      e: new THREE.Euler(),
    }),
    [],
  );
  useEffect(
    () => () => {
      skin.dispose();
      robe.dispose();
      sarouel.dispose();
    },
    [skin, robe, sarouel],
  );
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime * m;
    wake.current += ((awake ? 1 : 0) - wake.current) * (1 - Math.exp(-dt * 2.5));
    const w = wake.current;
    const breath = Math.sin(t * 1.7);
    const tr = torso.current;
    if (!tr) return;
    tr.rotation.x = stand ? 0.02 + breath * 0.01 : -0.2 + w * 0.12 + breath * 0.012;
    tr.rotation.y = Math.sin(t * 0.3) * (stand ? 0.12 : 0.03);
    tr.scale.set(1 + breath * 0.012, 1 + breath * 0.008, 1 + breath * 0.016);
    tr.updateMatrix();
    const glance = THREE.MathUtils.smoothstep(Math.sin(t * 0.45), 0.75, 0.95) * (1 - w);
    const point = stand ? THREE.MathUtils.smoothstep(Math.sin(t * 0.5 - 1), 0.2, 0.7) : 0;
    if (head.current && stand) {
      head.current.rotation.set(-0.2 - point * 0.25 + Math.sin(t * 0.7) * 0.05, Math.sin(t * 0.4) * 0.55, Math.sin(t * 0.3) * 0.05);
    } else if (head.current) {
      head.current.rotation.set(0.06 - glance * 0.32 + w * 0.12 + Math.sin(t * 0.8) * 0.02, Math.sin(t * 0.37) * 0.1 * (1 - w) + w * 0.06, Math.sin(t * 0.23) * 0.05 + w * 0.08);
    }
    for (const [key, s] of [
      ['l', -1],
      ['r', 1],
    ] as const) {
      const arm = arms.current[key];
      const tap = Math.max(0, Math.sin(t * (11 + s) + (s > 0 ? 1.7 : 0))) * (1 - w);
      v.shoulder.set(s * 0.135, 0.31, 0.005).applyMatrix4(tr.matrix);
      v.shoulder.y += hip;
      if (stand) {
        const up = s > 0 ? point : 0;
        v.hand.set(s * 0.2, hip - 0.04 + Math.sin(t * 1.1 + s) * 0.01, -0.03 + Math.sin(t * 0.9 + s) * 0.02);
        v.hand.lerp(v.t.set(s * 0.24, hip + 0.62, -0.3), up);
        v.pole.set(s, -0.3, 1);
      } else {
        v.hand.set(0.035 + s * 0.11 + Math.sin(t * 1.3 + s) * 0.02 * (1 - w), 0.815 + tap * 0.014 + w * 0.05, -0.43 + w * 0.06);
        v.pole.set(s, -1.2, 0.4);
      }
      solve(v.shoulder, v.hand, UPPER, FORE, v.pole, v.elbow, v.t);
      place(arm.upper, v.shoulder, v.elbow, v.d);
      place(arm.fore, v.elbow, v.hand, v.d);
      if (arm.hand) {
        arm.hand.position.copy(v.hand);
        arm.hand.rotation.set(stand ? 1.4 : -0.1 - tap * 0.15 + w * 0.3, -s * 0.15, s * 0.2);
      }
    }
  });
  const gold = future ? mat.glow('#7fd4ff', 1.5) : mat.gold();
  const shoe = future ? mat.standard('#eef3f8', 0.3, 0.2) : mat.standard('#5a3420', 0.7, 0);
  const collar = geo('child:collar', () => new THREE.TorusGeometry(0.058, 0.008, 8, 32));
  const body = geo('child:robe', () => {
    const pts = [
      [0, -0.02],
      [0.16, -0.02],
      [0.17, 0.08],
      [0.155, 0.2],
      [0.15, 0.28],
      [0.11, 0.35],
      [0.05, 0.38],
      [0, 0.385],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    return new THREE.LatheGeometry(pts, 32);
  });
  return (
    <group position={position}>
      <group position={[0, hip, 0]}>
        <group ref={torso}>
          <mesh geometry={body} material={robe} scale={[1, 1, 0.78]} castShadow receiveShadow />
          <mesh geometry={collar} material={gold} position={[0, 0.375, 0]} rotation-x={Math.PI / 2} scale={[1, 0.85, 1]} />
          <mesh geometry={G.box()} material={gold} position={[0, 0.25, 0.122]} scale={[0.014, 0.18, 0.006]} rotation-x={0.25} />
          <mesh geometry={G.box()} material={gold} position={[-0.06, 0.25, -0.128]} scale={[0.05, 0.06, 0.005]} rotation-x={-0.2} />
          {future && <mesh geometry={G.torus(0.04, 48)} material={gold} position={[0, 0.02, 0]} rotation-x={Math.PI / 2} scale={[0.165, 0.13, 0.3]} />}
          <mesh geometry={G.cylinder(16)} material={skin} position={[0, 0.41, 0]} scale={[0.04, 0.07, 0.04]} />
          <group ref={head} position={[0, 0.5, -0.01]}>
            <Head skin={skin} visor={future} />
          </group>
        </group>
      </group>
      {!stand && <mesh geometry={G.sphere(20)} material={robe} position={[0, 0.62, -0.14]} scale={[0.19, 0.06, 0.22]} castShadow receiveShadow />}
      <Limbs side={-1} pose={pose} skin={skin} robe={robe} sarouel={sarouel} shoe={shoe} />
      <Limbs side={1} pose={pose} skin={skin} robe={robe} sarouel={sarouel} shoe={shoe} />
      {(['l', 'r'] as const).map((k) => (
        <group key={k}>
          <mesh
            ref={(o) => {
              arms.current[k].upper = o;
            }}
            geometry={capsule(0.056, UPPER)}
            material={robe}
            castShadow
            receiveShadow
          />
          <mesh
            ref={(o) => {
              arms.current[k].fore = o;
            }}
            geometry={capsule(0.03, FORE)}
            material={skin}
            castShadow
            receiveShadow
          />
          <group
            ref={(o) => {
              arms.current[k].hand = o;
            }}
          >
            <Hand skin={skin} flip={k === 'l' ? -1 : 1} />
          </group>
        </group>
      ))}
    </group>
  );
}
