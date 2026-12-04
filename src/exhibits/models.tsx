import { useFrame } from '@react-three/fiber';
import { useLayoutEffect, useMemo, useRef, type ReactElement } from 'react';
import * as THREE from 'three';
import type { ModelKey } from '../data/types';
import { useGame } from '../store/useGame';
import { G, mat } from '../world/materials';

export const useMotion = () => useGame((s) => (s.settings.reducedMotion ? 0.12 : 1));

function seeded(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function useInstances(ref: React.RefObject<THREE.InstancedMesh | null>, matrices: THREE.Matrix4[]) {
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
  }, [ref, matrices]);
}

const compose = (x: number, y: number, z: number, s: number | [number, number, number] = 1, rot?: THREE.Euler | THREE.Quaternion) => {
  const q = rot instanceof THREE.Quaternion ? rot : new THREE.Quaternion().setFromEuler(rot ?? new THREE.Euler());
  const sc = Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), q, sc);
};

const between = (a: THREE.Vector3, b: THREE.Vector3, radius: number) => {
  const mid = a.clone().add(b).multiplyScalar(0.5);
  const dir = b.clone().sub(a);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return new THREE.Matrix4().compose(mid, q, new THREE.Vector3(radius, dir.length(), radius));
};

function Spin({ speed = 0.4, children, y = 0 }: { speed?: number; children: React.ReactNode; y?: number }) {
  const ref = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame((_, dt) => {
    if (ref.current) ref.current.rotation.y += dt * speed * m;
  });
  return (
    <group ref={ref} position-y={y}>
      {children}
    </group>
  );
}

function Dna() {
  const strand = useRef<THREE.InstancedMesh>(null);
  const rungs = useRef<THREE.InstancedMesh>(null);
  const n = 26;
  const { balls, bars } = useMemo(() => {
    const balls: THREE.Matrix4[] = [];
    const bars: THREE.Matrix4[] = [];
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = t * Math.PI * 5;
      const y = t * 1.7 - 0.85;
      const p1 = new THREE.Vector3(Math.cos(a) * 0.38, y, Math.sin(a) * 0.38);
      const p2 = new THREE.Vector3(Math.cos(a + Math.PI) * 0.38, y, Math.sin(a + Math.PI) * 0.38);
      balls.push(compose(p1.x, p1.y, p1.z, 0.06), compose(p2.x, p2.y, p2.z, 0.06));
      bars.push(between(p1, p2, 0.015));
    }
    return { balls, bars };
  }, []);
  useInstances(strand, balls);
  useInstances(rungs, bars);
  return (
    <Spin speed={0.6}>
      <instancedMesh ref={strand} args={[G.sphere(12), mat.goldGlow(), balls.length]} />
      <instancedMesh ref={rungs} args={[G.cylinder(6), mat.glow('#3fe0c0', 1.2), bars.length]} />
      <mesh geometry={G.cylinder(32)} material={mat.translucent('#3fe0c0', 0.06)} scale={[0.6, 2, 0.6]} />
    </Spin>
  );
}

function Mrna() {
  const spikes = useRef<THREE.InstancedMesh>(null);
  const strand = useMemo(() => {
    const r = seeded(7);
    const pts = Array.from({ length: 14 }, () => new THREE.Vector3((r() - 0.5) * 0.7, (r() - 0.5) * 0.7, (r() - 0.5) * 0.7));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.025, 6, false);
  }, []);
  const mx = useMemo(() => {
    const ico = new THREE.IcosahedronGeometry(0.62, 2);
    const pos = ico.attributes.position;
    const seen = new Set<string>();
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < pos.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(pos, i);
      const k = v.toArray().map((c) => c.toFixed(3)).join();
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(compose(v.x, v.y, v.z, 0.045));
    }
    ico.dispose();
    return out;
  }, []);
  useInstances(spikes, mx);
  return (
    <Spin speed={0.3}>
      <mesh geometry={G.sphere(32)} material={mat.translucent('#f39a6b', 0.18)} scale={0.6} />
      <mesh geometry={G.sphere(32)} material={mat.translucent('#f3cf7a', 0.08)} scale={0.66} />
      <mesh geometry={strand} material={mat.glow('#ff7b9c', 1.4)} />
      <instancedMesh ref={spikes} args={[G.sphere(8), mat.emissive('#f3cf7a', '#d9a441', 0.8), mx.length]} />
    </Spin>
  );
}

function Protein() {
  const tube = useMemo(() => {
    const r = seeded(42);
    const pts: THREE.Vector3[] = [];
    let p = new THREE.Vector3(0, -0.7, 0);
    for (let i = 0; i < 26; i++) {
      if (i % 9 < 4) {
        for (let k = 0; k < 4; k++) {
          const a = k * 1.6 + i;
          pts.push(p.clone().add(new THREE.Vector3(Math.cos(a) * 0.12, k * 0.05, Math.sin(a) * 0.12)));
        }
      }
      p = p.clone().add(new THREE.Vector3((r() - 0.5) * 0.45, (r() - 0.35) * 0.18, (r() - 0.5) * 0.45));
      p.clampLength(0, 0.75);
      pts.push(p.clone());
    }
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 400, 0.04, 8, false);
    const colors: number[] = [];
    const a = new THREE.Color('#3fb8ff');
    const b = new THREE.Color('#f3cf7a');
    const c = new THREE.Color('#ff6fa5');
    const count = g.attributes.position.count;
    for (let i = 0; i < count; i++) {
      const t = Math.floor(i / 9) / 400;
      const col = t < 0.5 ? a.clone().lerp(b, t * 2) : b.clone().lerp(c, (t - 0.5) * 2);
      colors.push(col.r, col.g, col.b);
    }
    g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    return g;
  }, []);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ vertexColors: true, emissive: '#1a2a44', roughness: 0.3, metalness: 0.4 }), []);
  return (
    <Spin speed={0.35}>
      <mesh geometry={tube} material={material} />
    </Spin>
  );
}

function Bioprint() {
  const head = useRef<THREE.Group>(null);
  const organ = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    if (head.current) {
      head.current.position.x = Math.sin(t * 1.7) * 0.35;
      head.current.position.z = Math.cos(t * 1.3) * 0.25;
    }
    if (organ.current) organ.current.scale.setScalar(0.85 + ((t * 0.08) % 1) * 0.15);
  });
  const posts: [number, number][] = [[-0.6, -0.45], [0.6, -0.45], [-0.6, 0.45], [0.6, 0.45]];
  return (
    <group position-y={-0.2}>
      {posts.map(([x, z]) => (
        <mesh key={`${x}${z}`} geometry={G.box()} material={mat.darkMetal()} position={[x, 0.3, z]} scale={[0.05, 1.6, 0.05]} />
      ))}
      <mesh geometry={G.box()} material={mat.gold()} position={[0, 1.1, 0]} scale={[1.26, 0.05, 0.96]} />
      <mesh geometry={G.box()} material={mat.obsidian()} position={[0, -0.48, 0]} scale={[1.3, 0.06, 1]} />
      <group ref={head} position-y={0.85}>
        <mesh geometry={G.box()} material={mat.white()} scale={[0.16, 0.14, 0.16]} />
        <mesh geometry={G.cylinder(8)} material={mat.glow('#ff8fb1', 1.5)} position-y={-0.3} scale={[0.008, 0.45, 0.008]} />
      </group>
      <group ref={organ} position-y={-0.2}>
        <mesh geometry={G.sphere(24)} material={mat.emissive('#c2405e', '#6a1028', 0.9)} position={[-0.09, 0, 0]} scale={[0.22, 0.3, 0.16]} />
        <mesh geometry={G.sphere(24)} material={mat.emissive('#c2405e', '#6a1028', 0.9)} position={[0.12, 0.02, 0]} scale={[0.16, 0.26, 0.14]} rotation-z={0.4} />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <mesh key={i} geometry={G.torus(0.01, 32)} material={mat.translucent('#ff8fb1', 0.5)} position-y={-0.25 + i * 0.1} rotation-x={Math.PI / 2} scale={0.3 - Math.abs(i - 2.5) * 0.04} />
        ))}
      </group>
    </group>
  );
}

function Nanoswarm() {
  const swarm = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const orbits = useMemo(() => {
    const r = seeded(3);
    return Array.from({ length: 140 }, () => ({
      radius: 0.45 + r() * 0.45,
      speed: 0.4 + r() * 1.2,
      phase: r() * Math.PI * 2,
      tilt: new THREE.Euler(r() * Math.PI, r() * Math.PI, 0),
    }));
  }, []);
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), m: new THREE.Matrix4(), q: new THREE.Quaternion(), s: new THREE.Vector3(0.022, 0.022, 0.022) }), []);
  useFrame(({ clock }) => {
    const mesh = swarm.current;
    if (!mesh) return;
    const t = clock.elapsedTime * m;
    orbits.forEach((o, i) => {
      const a = o.phase + t * o.speed;
      tmp.v.set(Math.cos(a) * o.radius, 0, Math.sin(a) * o.radius).applyEuler(o.tilt);
      tmp.m.compose(tmp.v, tmp.q, tmp.s);
      mesh.setMatrixAt(i, tmp.m);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return (
    <group>
      <mesh geometry={G.ico(3)} material={mat.translucent('#ff5a7a', 0.25)} scale={0.32} />
      <mesh geometry={G.ico(2)} material={mat.emissive('#5a0d24', '#a01840', 0.7)} scale={0.2} />
      <instancedMesh ref={swarm} args={[G.octa(), mat.glow('#7fffe0', 1.4), orbits.length]} />
    </group>
  );
}

let waterTex: THREE.CanvasTexture | null = null;
function waterTexture() {
  if (waterTex) return waterTex;
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 16, 0);
    g.addColorStop(0, 'rgba(40,140,230,0.35)');
    g.addColorStop(0.5, 'rgba(90,190,255,0.9)');
    g.addColorStop(1, 'rgba(40,140,230,0.35)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 128);
    for (let y = 0; y < 128; y += 16) {
      ctx.fillStyle = 'rgba(235,250,255,0.85)';
      ctx.fillRect(5, y, 6, 4);
    }
  }
  waterTex = new THREE.CanvasTexture(c);
  waterTex.wrapS = waterTex.wrapT = THREE.RepeatWrapping;
  return waterTex;
}

/** A continuous falling stream: a translucent column whose texture scrolls down, with ripples where it lands. */
function WaterStream({ from, length, radius = 0.024 }: { from: [number, number, number]; length: number; radius?: number }) {
  const m = useMotion();
  const material = useMemo(() => new THREE.MeshBasicMaterial({ map: waterTexture().clone(), transparent: true, depthWrite: false, toneMapped: false }), []);
  const ripples = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    material.map!.repeat.set(1, length * 6);
    material.map!.needsUpdate = true;
  }, [material, length]);
  useFrame(({ clock }) => {
    material.map!.offset.y = clock.elapsedTime * 1.6 * m;
    ripples.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.8 * m + i / 2) % 1;
      c.scale.setScalar(0.03 + t * 0.12);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = 0.7 * (1 - t);
    });
  });
  return (
    <group position={from}>
      <mesh geometry={G.cylinder(10)} material={material} position-y={-length / 2} scale={[radius, length, radius]} />
      <group ref={ripples} position-y={-length + 0.005}>
        {[0, 1].map((i) => (
          <mesh key={i} geometry={G.torus(0.06, 32)} rotation-x={Math.PI / 2}>
            <meshBasicMaterial color="#7fd0ff" transparent depthWrite={false} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A young plant: a stem and a few leaves. */
function Plant({ position, size = 1 }: { position: [number, number, number]; size?: number }) {
  const leaf = mat.standard('#3c9a48', 0.7, 0);
  return (
    <group position={position} scale={size}>
      <mesh geometry={G.cylinder(5)} material={mat.standard('#4f7a2a', 0.8, 0)} position-y={0.06} scale={[0.006, 0.12, 0.006]} />
      {[0, 1, 2, 3].map((i) => {
        const a = (i / 4) * Math.PI * 2 + i * 0.3;
        return (
          <mesh
            key={i}
            geometry={G.sphere(8)}
            material={leaf}
            position={[Math.cos(a) * 0.035, 0.07 + i * 0.022, Math.sin(a) * 0.035]}
            rotation={[Math.sin(a) * 0.9, -a, Math.cos(a) * 0.9]}
            scale={[0.05, 0.006, 0.02]}
          />
        );
      })}
    </group>
  );
}

function GreenWall() {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const { t, c } = useMemo(() => {
    const r = seeded(11);
    const t: THREE.Matrix4[] = [];
    const c: THREE.Matrix4[] = [];
    for (let i = 0; i < 34; i++) {
      const u = i / 33;
      const x = (u - 0.5) * 1.8;
      const z = Math.sin(u * Math.PI * 2) * 0.18 + (r() - 0.5) * 0.18;
      const h = 0.12 + r() * 0.14;
      t.push(compose(x, h / 2, z, [0.012, h, 0.012]));
      const w = 0.07 + r() * 0.04;
      c.push(compose(x, h + 0.015, z, [w, 0.025 + r() * 0.012, w * (0.8 + r() * 0.3)]));
    }
    return { t, c };
  }, []);
  useInstances(trunks, t);
  useInstances(crowns, c);
  return (
    <Spin speed={0.15} y={-0.4}>
      <mesh geometry={G.sphere(32)} material={mat.standard('#a8743a', 0.95, 0)} scale={[1.1, 0.12, 0.75]} />
      <mesh geometry={G.torus(0.008, 64)} material={mat.glow('#f3cf7a', 1)} rotation-x={Math.PI / 2} scale={[1.12, 0.77, 1]} position-y={0.02} />
      <group position-y={0.08}>
        <instancedMesh ref={trunks} args={[G.cylinder(5), mat.standard('#4a3420', 0.9, 0), t.length]} />
        <instancedMesh ref={crowns} args={[G.sphere(10), mat.standard('#3f8f3a', 0.8, 0), c.length]} />
      </group>
    </Spin>
  );
}

function Battery() {
  const ions = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const seeds = useMemo(() => {
    const r = seeded(5);
    return Array.from({ length: 30 }, () => ({ a: r() * Math.PI * 2, r: r() * 0.22, p: r(), s: 0.2 + r() * 0.3 }));
  }, []);
  const tmp = useMemo(() => new THREE.Matrix4(), []);
  useFrame(({ clock }) => {
    if (!ions.current) return;
    const t = clock.elapsedTime * m;
    seeds.forEach((s, i) => {
      const y = (((s.p + t * s.s) % 1) - 0.5) * 1.1;
      tmp.makeScale(0.03, 0.03, 0.03).setPosition(Math.cos(s.a) * s.r, y, Math.sin(s.a) * s.r);
      ions.current!.setMatrixAt(i, tmp);
    });
    ions.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <Spin speed={0.25}>
      <mesh geometry={G.cylinder(40)} material={mat.glass()} scale={[0.4, 1.4, 0.4]} />
      <mesh geometry={G.cylinder(40)} material={mat.gold()} position-y={0.72} scale={[0.41, 0.06, 0.41]} />
      <mesh geometry={G.cylinder(24)} material={mat.gold()} position-y={0.8} scale={[0.12, 0.1, 0.12]} />
      <mesh geometry={G.cylinder(40)} material={mat.darkMetal()} position-y={-0.72} scale={[0.41, 0.06, 0.41]} />
      {[-0.45, -0.15, 0.15, 0.45].map((y, i) => (
        <mesh key={y} geometry={G.cylinder(32)} material={i % 2 ? mat.emissive('#2a6fd6', '#123b80', 0.8) : mat.emissive('#8a8f9c', '#2a2d36', 0.4)} position-y={y} scale={[0.33, 0.06, 0.33]} />
      ))}
      <instancedMesh ref={ions} args={[G.sphere(8), mat.glow('#9fe1ff', 1.6), seeds.length]} />
    </Spin>
  );
}

function SolarPanel({ position, rotation }: { position: [number, number, number]; rotation?: [number, number, number] }) {
  return (
    <group position={position} rotation={rotation}>
      <mesh geometry={G.box()} material={mat.standard('#c9ced6', 0.35, 0.8)} scale={[0.58, 0.02, 0.37]} />
      <mesh geometry={G.box()} material={mat.standard('#0e2350', 0.25, 0.6)} position-y={0.006} scale={[0.55, 0.012, 0.34]} />
      <mesh geometry={G.box()} material={mat.darkMetal()} position-y={-0.012} scale={[0.56, 0.004, 0.35]} />
      {[-0.205, -0.137, -0.068, 0, 0.068, 0.137, 0.205].map((x) => (
        <mesh key={x} geometry={G.box()} material={mat.standard('#9fb4d8', 0.3, 0.8)} position={[x, 0.0125, 0]} scale={[0.003, 0.002, 0.33]} />
      ))}
      {[-0.11, 0, 0.11].map((z) => (
        <mesh key={z} geometry={G.box()} material={mat.standard('#9fb4d8', 0.3, 0.8)} position={[0, 0.0125, z]} scale={[0.54, 0.002, 0.003]} />
      ))}
    </group>
  );
}

function Solar() {
  const sun = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    if (sun.current) sun.current.rotation.z = Math.sin(clock.elapsedTime * 0.3 * m) * 0.6;
  });
  const cells: [number, number][] = [[-0.62, -0.25], [0, -0.25], [0.62, -0.25], [-0.62, 0.25], [0, 0.25], [0.62, 0.25]];
  return (
    <group position-y={-0.35}>
      {cells.map(([x, z]) => (
        <group key={`${x}${z}`}>
          <mesh geometry={G.cylinder(8)} material={mat.darkMetal()} position={[x, 0.12, z]} scale={[0.02, 0.24, 0.02]} />
          <SolarPanel position={[x, 0.27, z]} rotation={[0.55, 0, 0]} />
        </group>
      ))}
      <group ref={sun}>
        <mesh geometry={G.sphere(24)} material={mat.glow('#ffd27a', 2)} position={[0, 1.2, 0.55]} scale={0.14} />
        <mesh geometry={G.sphere(24)} material={mat.translucent('#ffb84a', 0.25)} position={[0, 1.2, 0.55]} scale={0.24} />
      </group>
    </group>
  );
}

function Desalination() {
  const water = useRef<THREE.Mesh>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    if (!water.current) return;
    const lvl = 0.45 + ((Math.sin(clock.elapsedTime * 0.4 * m) + 1) / 2) * 0.3;
    water.current.scale.y = lvl;
    water.current.position.y = -0.18 + lvl / 2;
  });
  return (
    <group position-y={-0.3}>
      <mesh geometry={G.cylinder(32)} material={mat.standard('#c08a4a', 0.95, 0)} position-y={-0.24} scale={[1.05, 0.06, 1.05]} />
      {/* solar array on a frame, facing the sun */}
      <mesh geometry={G.cylinder(6)} material={mat.darkMetal()} position={[-0.55, 0.05, -0.1]} scale={[0.015, 0.5, 0.015]} />
      <mesh geometry={G.cylinder(6)} material={mat.darkMetal()} position={[-0.55, 0.05, 0.3]} scale={[0.015, 0.5, 0.015]} />
      <SolarPanel position={[-0.55, 0.32, -0.1]} rotation={[0.5, Math.PI / 2, 0]} />
      <SolarPanel position={[-0.55, 0.32, 0.3]} rotation={[0.5, Math.PI / 2, 0]} />
      <mesh geometry={G.cylinder(6)} material={mat.obsidian()} position={[-0.27, -0.18, 0.1]} rotation-z={Math.PI / 2} scale={[0.008, 0.36, 0.008]} />
      {/* treatment tank: brackish water in, clean water out */}
      <mesh geometry={G.cylinder(24)} material={mat.glass()} position={[0.05, 0.12, 0.1]} scale={[0.2, 0.62, 0.2]} />
      <mesh ref={water} geometry={G.cylinder(24)} material={mat.translucent('#4fb4f0', 0.75)} position={[0.05, 0, 0.1]} scale={[0.185, 0.5, 0.185]} />
      <mesh geometry={G.cylinder(24)} material={mat.darkMetal()} position={[0.05, 0.44, 0.1]} scale={[0.21, 0.03, 0.21]} />
      {/* pipe to the tap above the field */}
      <mesh geometry={G.cylinder(8)} material={mat.standard('#c9ced6', 0.35, 0.8)} position={[0.3, 0.38, 0.1]} rotation-z={Math.PI / 2} scale={[0.02, 0.5, 0.02]} />
      <mesh geometry={G.cylinder(8)} material={mat.standard('#c9ced6', 0.35, 0.8)} position={[0.55, 0.35, 0.1]} scale={[0.02, 0.06, 0.02]} />
      <mesh geometry={G.cylinder(12)} material={mat.standard('#c9ced6', 0.35, 0.8)} position={[0.55, 0.31, 0.1]} scale={[0.035, 0.03, 0.035]} />
      <mesh geometry={G.cylinder(8)} material={mat.gold()} position={[0.55, 0.39, 0.1]} rotation-x={Math.PI / 2} scale={[0.01, 0.07, 0.01]} />
      <WaterStream from={[0.55, 0.295, 0.1]} length={0.49} />
      {/* irrigation channel and a row of young plants */}
      <mesh geometry={G.box()} material={mat.standard('#5a3d22', 0.95, 0)} position={[0.55, -0.205, 0.1]} scale={[0.14, 0.02, 0.8]} />
      <mesh geometry={G.box()} material={mat.translucent('#4fb4f0', 0.7)} position={[0.55, -0.193, 0.1]} scale={[0.04, 0.004, 0.78]} />
      {[-0.22, -0.08, 0.06, 0.2, 0.34, 0.46].map((z, i) => (
        <Plant key={z} position={[0.55 + (i % 2 ? 0.05 : -0.05), -0.2, z - 0.02]} size={0.9 + (i % 3) * 0.15} />
      ))}
    </group>
  );
}

function Turbine({ position, scale = 1 }: { position: [number, number, number]; scale?: number }) {
  const rotor = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame((_, dt) => {
    if (rotor.current) rotor.current.rotation.z += dt * 1.8 * m;
  });
  return (
    <group position={position} scale={scale}>
      <mesh geometry={G.cylinder(8)} material={mat.white()} position-y={0.5} scale={[0.02, 1, 0.02]} />
      <group ref={rotor} position={[0, 1, 0.03]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} geometry={G.box()} material={mat.white()} rotation-z={(i * Math.PI * 2) / 3} position={[Math.cos((i * Math.PI * 2) / 3 + Math.PI / 2) * 0.17, Math.sin((i * Math.PI * 2) / 3 + Math.PI / 2) * 0.17, 0]} scale={[0.03, 0.34, 0.01]} />
        ))}
        <mesh geometry={G.sphere(8)} material={mat.gold()} scale={0.03} />
      </group>
    </group>
  );
}

function LivingCity() {
  const towers = useMemo(() => {
    const r = seeded(19);
    return Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      const d = i === 0 ? 0 : 0.3 + r() * 0.3;
      return { x: Math.cos(a) * d, z: Math.sin(a) * d, h: i === 0 ? 1.1 : 0.3 + r() * 0.6, w: 0.1 + r() * 0.08 };
    });
  }, []);
  return (
    <Spin speed={0.12} y={-0.5}>
      <mesh geometry={G.cylinder(48)} material={mat.standard('#1a2a22', 0.8, 0.1)} position-y={-0.03} scale={[0.95, 0.06, 0.95]} />
      {towers.map((t, i) => (
        <group key={i} position={[t.x, 0, t.z]}>
          <mesh geometry={G.box()} material={mat.navy()} position-y={t.h / 2} scale={[t.w, t.h, t.w]} />
          <mesh geometry={G.box()} material={mat.glow('#ffcf7a', 0.6)} position-y={t.h / 2} scale={[t.w * 1.01, t.h * 0.9, 0.004 + t.w * 0.2]} />
          <mesh geometry={G.box()} material={mat.standard('#3f8f3a', 0.85, 0)} position-y={t.h + 0.012} scale={[t.w * 0.9, 0.02, t.w * 0.9]} />
          <mesh geometry={G.box()} material={mat.standard('#3f8f3a', 0.85, 0)} position={[t.w * 0.505, t.h * 0.45, 0]} scale={[0.006, t.h * 0.7, t.w * 0.6]} />
        </group>
      ))}
      <Turbine position={[0.78, 0, 0.25]} scale={0.42} />
      <Turbine position={[-0.74, 0, -0.38]} scale={0.48} />
      <Turbine position={[0.12, 0, -0.84]} scale={0.38} />
    </Spin>
  );
}

function Smartphone() {
  const rings = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    rings.current?.children.forEach((c, i) => {
      const t = ((clock.elapsedTime * 0.5 * m + i / 3) % 1) + 0.001;
      c.scale.setScalar(0.3 + t * 0.9);
      ((c as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.6;
    });
  });
  const ringMats = useMemo(() => [0, 1, 2].map(() => new THREE.MeshBasicMaterial({ color: '#3fb8ff', transparent: true, opacity: 0.5, depthWrite: false, toneMapped: false })), []);
  const icons = useMemo(() => {
    const out: [number, number, string][] = [];
    const cols = ['#3fb8ff', '#f3cf7a', '#ff6fa5', '#7fffa0'];
    for (let y = 0; y < 5; y++) for (let x = 0; x < 4; x++) out.push([(x - 1.5) * 0.11, 0.3 - y * 0.13, cols[(x + y) % 4]]);
    return out;
  }, []);
  return (
    <Spin speed={0.35}>
      <group rotation-x={-0.12}>
        <mesh geometry={G.box()} material={mat.darkMetal()} scale={[0.56, 1.1, 0.06]} />
        <mesh geometry={G.plane()} material={mat.emissive('#081a33', '#0b2a55', 0.8)} position-z={0.031} scale={[0.5, 1.0, 1]} />
        {icons.map(([x, y, c], i) => (
          <mesh key={i} geometry={G.plane()} material={mat.glow(c, 0.9)} position={[x, y, 0.033]} scale={0.075} />
        ))}
        <mesh geometry={G.plane()} material={mat.glow('#f3cf7a', 0.7)} position={[0, -0.4, 0.033]} scale={[0.4, 0.06, 1]} />
      </group>
      <group ref={rings} position-y={0.65} rotation-x={Math.PI / 2}>
        {ringMats.map((mm, i) => (
          <mesh key={i} geometry={G.torus(0.015, 48)} material={mm} />
        ))}
      </group>
    </Spin>
  );
}

const LAYERS = [-0.6, 0, 0.6];

function Transformer() {
  const lines = useRef<THREE.LineSegments>(null);
  const m = useMotion();
  const nodes = useMemo(() => LAYERS.flatMap((y) => Array.from({ length: 6 }, (_, i) => new THREE.Vector3((i - 2.5) * 0.24, y, 0))), []);
  const geom = useMemo(() => {
    const pts: number[] = [];
    for (let l = 0; l < 2; l++)
      for (let a = 0; a < 6; a++)
        for (let b = 0; b < 6; b++) {
          const p = nodes[l * 6 + a];
          const q = nodes[(l + 1) * 6 + b];
          pts.push(p.x, p.y, p.z, q.x, q.y, q.z);
        }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  }, [nodes]);
  const lineMat = useMemo(() => new THREE.LineBasicMaterial({ color: '#3fb8ff', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false }), []);
  useFrame(({ clock }) => {
    lineMat.opacity = 0.2 + 0.25 * (0.5 + 0.5 * Math.sin(clock.elapsedTime * 2 * m));
    if (lines.current) lines.current.rotation.y = Math.sin(clock.elapsedTime * 0.3 * m) * 0.5;
  });
  return (
    <group>
      <lineSegments ref={lines} geometry={geom} material={lineMat}>
        {nodes.map((p, i) => (
          <mesh key={i} geometry={G.sphere(12)} material={i >= 12 ? mat.goldGlow() : mat.holoGlow()} position={p} scale={0.05} />
        ))}
      </lineSegments>
      {LAYERS.map((y) => (
        <mesh key={y} geometry={G.box()} material={mat.translucent('#3fb8ff', 0.06)} position-y={y} scale={[1.5, 0.12, 0.2]} />
      ))}
    </group>
  );
}

function Quantum() {
  const tiers = [0.75, 0.4, 0.05, -0.3, -0.6];
  const qubits = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    qubits.current?.children.forEach((c, i) => {
      c.scale.setScalar(0.03 + 0.015 * Math.sin(clock.elapsedTime * 3 * m + i));
    });
  });
  return (
    <Spin speed={0.2}>
      {tiers.map((y, i) => (
        <mesh key={y} geometry={G.cylinder(40)} material={mat.gold()} position-y={y} scale={[0.5 - i * 0.07, 0.03, 0.5 - i * 0.07]} />
      ))}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const a = (i / 6) * Math.PI * 2;
        return <mesh key={i} geometry={G.cylinder(6)} material={mat.gold()} position={[Math.cos(a) * 0.18, 0.08, Math.sin(a) * 0.18]} scale={[0.012, 1.35, 0.012]} />;
      })}
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => {
        const a = (i / 8) * Math.PI * 2;
        return <mesh key={i} geometry={G.torus(0.01, 24)} material={mat.gold()} position={[Math.cos(a) * 0.3, 0.22, Math.sin(a) * 0.3]} scale={0.05} />;
      })}
      <mesh geometry={G.box()} material={mat.emissive('#3fb8ff', '#1d5f8a', 1.4)} position-y={-0.68} scale={[0.16, 0.02, 0.16]} />
      <group ref={qubits} position-y={-0.68}>
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} geometry={G.sphere(8)} material={mat.holoGlow()} position={[((i % 3) - 1) * 0.05, 0.02, (Math.floor(i / 3) - 1) * 0.05]} />
        ))}
      </group>
    </Spin>
  );
}

function Robot() {
  const arm = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    if (arm.current) arm.current.rotation.x = -0.6 + Math.sin(t * 1.2) * 0.35;
    if (head.current) head.current.rotation.y = Math.sin(t * 0.6) * 0.5;
  });
  return (
    <group position-y={-0.75}>
      <mesh geometry={G.cylinder(32)} material={mat.darkMetal()} position-y={0.05} scale={[0.3, 0.1, 0.3]} />
      <mesh geometry={G.cylinder(24)} material={mat.white()} position-y={0.45} scale={[0.08, 0.7, 0.08]} />
      <mesh geometry={G.sphere(24)} material={mat.white()} position-y={0.95} scale={[0.26, 0.32, 0.2]} />
      <mesh geometry={G.torus(0.02, 48)} material={mat.glow('#3fb8ff', 1.2)} position-y={0.95} rotation-x={Math.PI / 2} scale={0.27} />
      <group ref={head} position-y={1.38}>
        <mesh geometry={G.sphere(24)} material={mat.white()} scale={[0.17, 0.15, 0.16]} />
        <mesh geometry={G.box()} material={mat.glow('#7fd4ff', 1.3)} position={[0, 0.01, 0.135]} scale={[0.22, 0.05, 0.04]} />
      </group>
      {[-1, 1].map((s) => (
        <group key={s} ref={s === 1 ? arm : undefined} position={[0.3 * s, 1.08, 0]}>
          <mesh geometry={G.sphere(12)} material={mat.gold()} scale={0.06} />
          <mesh geometry={G.cylinder(12)} material={mat.white()} position-y={-0.22} scale={[0.04, 0.42, 0.04]} />
          <mesh geometry={G.sphere(12)} material={mat.darkMetal()} position-y={-0.46} scale={0.06} />
        </group>
      ))}
    </group>
  );
}

function QuantumNet() {
  const photons = useRef<THREE.Group>(null);
  const m = useMotion();
  const arcs = useMemo(() => {
    const r = seeded(23);
    return Array.from({ length: 6 }, () => {
      const a = new THREE.Vector3().setFromSphericalCoords(0.55, r() * Math.PI, r() * Math.PI * 2);
      const b = new THREE.Vector3().setFromSphericalCoords(0.55, r() * Math.PI, r() * Math.PI * 2);
      const mid = a.clone().add(b).normalize().multiplyScalar(0.95);
      return new THREE.QuadraticBezierCurve3(a, mid, b);
    });
  }, []);
  const tubes = useMemo(() => arcs.map((c) => new THREE.TubeGeometry(c, 40, 0.006, 4, false)), [arcs]);
  useFrame(({ clock }) => {
    photons.current?.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.35 * m + i * 0.17) % 1;
      c.position.copy(arcs[i % arcs.length].getPoint(i >= arcs.length ? 1 - t : t));
    });
  });
  return (
    <Spin speed={0.18}>
      <mesh geometry={G.ico(2)} material={mat.emissive('#0b1e3f', '#0a2a66', 0.5)} scale={0.53} />
      <mesh geometry={G.ico(2)} material={useMemo(() => new THREE.MeshBasicMaterial({ color: '#3fb8ff', wireframe: true, transparent: true, opacity: 0.25 }), [])} scale={0.56} />
      {tubes.map((g, i) => (
        <mesh key={i} geometry={g} material={mat.translucent('#f3cf7a', 0.55)} />
      ))}
      <group ref={photons}>
        {Array.from({ length: arcs.length * 2 }, (_, i) => (
          <mesh key={i} geometry={G.sphere(8)} material={i < arcs.length ? mat.goldGlow() : mat.holoGlow()} scale={0.025} />
        ))}
      </group>
    </Spin>
  );
}

function Rocket() {
  const flame = useRef<THREE.Mesh>(null);
  const body = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    const cycle = (t * 0.15) % 1;
    const h = cycle < 0.8 ? (1 - cycle / 0.8) ** 2 * 0.5 : 0;
    if (body.current) body.current.position.y = h - 0.1;
    if (flame.current) {
      flame.current.visible = h > 0.06;
      const len = 0.22 + Math.random() * 0.08 * m;
      flame.current.scale.set(0.05, len, 0.05);
      flame.current.position.y = 0.15 - len / 2;
    }
  });
  return (
    <group position-y={-0.6}>
      <mesh geometry={G.cylinder(40)} material={mat.darkMetal()} scale={[0.55, 0.04, 0.55]} />
      <mesh geometry={G.box()} material={mat.goldGlow()} position-y={0.025} rotation-y={Math.PI / 4} scale={[0.5, 0.005, 0.04]} />
      <mesh geometry={G.box()} material={mat.goldGlow()} position-y={0.025} rotation-y={-Math.PI / 4} scale={[0.5, 0.005, 0.04]} />
      <group ref={body}>
        <mesh geometry={G.cylinder(24)} material={mat.white()} position-y={0.75} scale={[0.07, 1.2, 0.07]} />
        <mesh geometry={G.cylinder(24)} material={mat.obsidian()} position-y={1.38} scale={[0.072, 0.08, 0.072]} />
        {[0, 1, 2, 3].map((i) => {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          return (
            <group key={i}>
              <mesh geometry={G.box()} material={mat.obsidian()} position={[Math.cos(a) * 0.13, 0.22, Math.sin(a) * 0.13]} rotation={[Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5]} scale={[0.02, 0.32, 0.02]} />
              <mesh geometry={G.box()} material={mat.darkMetal()} position={[Math.cos(a) * 0.1, 1.28, Math.sin(a) * 0.1]} rotation-y={-a} scale={[0.005, 0.06, 0.06]} />
            </group>
          );
        })}
        <mesh ref={flame} geometry={G.cylinder(12)} material={mat.glow('#ffb24a', 2)} position-y={0.05} />
      </group>
    </group>
  );
}

function Helicopter() {
  const top = useRef<THREE.Group>(null);
  const bottom = useRef<THREE.Group>(null);
  const craft = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }, dt) => {
    if (top.current) top.current.rotation.y += dt * 14 * m;
    if (bottom.current) bottom.current.rotation.y -= dt * 14 * m;
    if (craft.current) craft.current.position.y = 0.1 + Math.sin(clock.elapsedTime * 0.8 * m) * 0.12;
  });
  return (
    <group position-y={-0.55}>
      <mesh geometry={G.sphere(32)} material={mat.standard('#b5502a', 0.95, 0)} scale={[1, 0.08, 1]} />
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} geometry={G.ico(0)} material={mat.standard('#7a3218', 0.95, 0)} position={[Math.cos(i * 1.3) * 0.6, 0.05, Math.sin(i * 1.3) * 0.6]} scale={0.05 + (i % 3) * 0.02} />
      ))}
      <group ref={craft}>
        <mesh geometry={G.box()} material={mat.standard('#c8c8c8', 0.4, 0.6)} position-y={0.3} scale={[0.16, 0.12, 0.13]} />
        <mesh geometry={G.cylinder(8)} material={mat.darkMetal()} position-y={0.55} scale={[0.012, 0.42, 0.012]} />
        <SolarPanel position={[0, 0.79, 0]} />
        {[-1, 1].flatMap((sx) =>
          [-1, 1].map((sz) => (
            <mesh key={`${sx}${sz}`} geometry={G.cylinder(6)} material={mat.gold()} position={[sx * 0.11, 0.12, sz * 0.11]} rotation={[-sz * 0.45, 0, sx * 0.45]} scale={[0.008, 0.28, 0.008]} />
          )),
        )}
        <group ref={top} position-y={0.66}>
          <mesh geometry={G.box()} material={mat.white()} scale={[0.95, 0.008, 0.05]} />
        </group>
        <group ref={bottom} position-y={0.56}>
          <mesh geometry={G.box()} material={mat.white()} scale={[0.95, 0.008, 0.05]} />
        </group>
      </group>
    </group>
  );
}

function Telescope() {
  const hexes = useMemo(() => {
    const out: [number, number][] = [];
    for (let q = -2; q <= 2; q++)
      for (let r = -2; r <= 2; r++) {
        const s = -q - r;
        const d = Math.max(Math.abs(q), Math.abs(r), Math.abs(s));
        if (d === 1 || d === 2) out.push([0.17 * (Math.sqrt(3) * q + (Math.sqrt(3) / 2) * r), 0.17 * 1.5 * r]);
      }
    return out;
  }, []);
  const hexMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f0c058', metalness: 1, roughness: 0.15, emissive: '#5a3a08', emissiveIntensity: 0.6 }), []);
  return (
    <Spin speed={0.2}>
      <group rotation-x={-0.35} position-y={0.15}>
        {hexes.map(([x, y], i) => (
          <mesh key={i} geometry={G.cylinder(6)} material={hexMat} position={[x, y, 0]} rotation={[Math.PI / 2, Math.PI / 2, 0]} scale={[0.095, 0.02, 0.095]} />
        ))}
        {[0, 1, 2].map((i) => {
          const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
          const base = new THREE.Vector3(Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0);
          return <instancedMesh key={i} args={[G.cylinder(6), mat.darkMetal(), 1]} onUpdate={(im) => { im.setMatrixAt(0, between(base, new THREE.Vector3(0, 0, 0.7), 0.008)); im.instanceMatrix.needsUpdate = true; }} />;
        })}
        <mesh geometry={G.cylinder(6)} material={hexMat} position-z={0.7} rotation-x={Math.PI / 2} scale={[0.05, 0.015, 0.05]} />
      </group>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} geometry={G.box()} material={mat.emissive('#b9a7e6', '#3a2a6a', 0.5)} position-y={-0.55 + i * 0.05} rotation-y={Math.PI / 4} scale={[1.1 - i * 0.06, 0.006, 0.6 - i * 0.03]} />
      ))}
    </Spin>
  );
}

function MarsBase() {
  return (
    <Spin speed={0.1} y={-0.55}>
      <mesh geometry={G.sphere(40)} material={mat.standard('#a8441f', 0.95, 0)} scale={[1.05, 0.1, 1.05]} />
      {[
        [0, 0, 0.32],
        [0.45, 0.2, 0.2],
        [-0.42, 0.25, 0.22],
        [0.05, -0.45, 0.18],
      ].map(([x, z, r], i) => (
        <group key={i} position={[x, 0.05, z]}>
          <mesh geometry={G.sphere(24)} material={mat.glass()} scale={[r, r * 0.85, r]} />
          <mesh geometry={G.sphere(24)} material={mat.standard('#d8cfc2', 0.6, 0.2)} scale={[r * 0.92, r * 0.5, r * 0.92]} />
          <mesh geometry={G.torus(0.02, 48)} material={mat.glow('#f3cf7a', 1.2)} rotation-x={Math.PI / 2} scale={r} />
        </group>
      ))}
      {[
        [0.45, 0.2],
        [-0.42, 0.25],
        [0.05, -0.45],
      ].map(([x, z], i) => (
        <instancedMesh key={i} args={[G.cylinder(10), mat.white(), 1]} onUpdate={(im) => { im.setMatrixAt(0, between(new THREE.Vector3(0, 0.08, 0), new THREE.Vector3(x, 0.08, z), 0.04)); im.instanceMatrix.needsUpdate = true; }} />
      ))}
      <mesh geometry={G.cylinder(6)} material={mat.darkMetal()} position={[0.7, 0.3, -0.35]} scale={[0.008, 0.6, 0.008]} />
      <mesh geometry={G.plane()} material={mat.glow('#3fb8ff', 0.9)} position={[0.77, 0.52, -0.35]} scale={[0.14, 0.09, 1]} />
    </Spin>
  );
}

function RingHabitat() {
  const ring = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.z += dt * 0.35 * m;
  });
  return (
    <group>
      <mesh geometry={G.sphere(48)} material={mat.emissive('#1f5fbf', '#0a2a66', 0.5)} position-y={-0.6} scale={0.28} />
      <mesh geometry={G.sphere(48)} material={mat.translucent('#7fd4ff', 0.15)} position-y={-0.6} scale={0.31} />
      <group position-y={0.25} rotation-x={-0.6}>
        <group ref={ring}>
          <mesh geometry={G.torus(0.09, 96)} material={mat.white()} scale={0.62} />
          <mesh geometry={G.torus(0.02, 96)} material={mat.glow('#f3cf7a', 1.2)} scale={0.62} position-z={0.05} />
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} geometry={G.cylinder(8)} material={mat.darkMetal()} rotation-z={(i * Math.PI) / 4 + Math.PI / 8} scale={[0.012, 1.24, 0.012]} />
          ))}
          <mesh geometry={G.cylinder(24)} material={mat.gold()} rotation-x={Math.PI / 2} scale={[0.09, 0.3, 0.09]} />
          {Array.from({ length: 16 }, (_, i) => {
            const a = (i / 16) * Math.PI * 2;
            return <mesh key={i} geometry={G.box()} material={mat.glow('#9fe1ff', 1)} position={[Math.cos(a) * 0.62, Math.sin(a) * 0.62, 0.09]} scale={0.03} />;
          })}
        </group>
      </group>
    </group>
  );
}

function Fusion() {
  const core = useRef<THREE.Mesh>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    if (core.current) core.current.scale.setScalar(0.07 + Math.max(0, Math.sin(clock.elapsedTime * 2.2 * m)) * 0.05);
  });
  const beams = useMemo(() => {
    const out: THREE.Matrix4[] = [];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      for (const y of [-0.55, 0.55]) out.push(between(new THREE.Vector3(Math.cos(a) * 0.75, y, Math.sin(a) * 0.75), new THREE.Vector3(0, y * 0.25, 0), 0.006));
    }
    return out;
  }, []);
  const ref = useRef<THREE.InstancedMesh>(null);
  useInstances(ref, beams);
  return (
    <Spin speed={0.25}>
      <instancedMesh ref={ref} args={[G.cylinder(6), mat.glow('#7fd4ff', 1.6), beams.length]} />
      <mesh geometry={G.cylinder(16)} material={mat.translucent('#f3cf7a', 0.35)} scale={[0.16, 0.38, 0.16]} />
      <mesh geometry={G.torus(0.02, 32)} material={mat.gold()} position-y={0.19} rotation-x={Math.PI / 2} scale={0.16} />
      <mesh geometry={G.torus(0.02, 32)} material={mat.gold()} position-y={-0.19} rotation-x={Math.PI / 2} scale={0.16} />
      <mesh ref={core} geometry={G.sphere(24)} material={mat.glow('#fff1c4', 2.4)} />
      <mesh geometry={G.torus(0.015, 48)} material={mat.darkMetal()} rotation-x={Math.PI / 2} scale={0.78} />
    </Spin>
  );
}

function Malaria() {
  const bug = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.7 * m;
    if (bug.current) bug.current.position.set(Math.cos(t) * 0.62, 0.35 + Math.sin(t * 2) * 0.08, Math.sin(t) * 0.62);
  });
  return (
    <group>
      <mesh geometry={G.cylinder(16)} material={mat.glass()} position-y={-0.15} scale={[0.17, 0.55, 0.17]} />
      <mesh geometry={G.cylinder(16)} material={mat.glow('#f3cf7a', 0.9)} position-y={-0.27} scale={[0.15, 0.3, 0.15]} />
      <mesh geometry={G.cylinder(16)} material={mat.standard('#a33a2a', 0.5, 0.2)} position-y={0.17} scale={[0.12, 0.1, 0.12]} />
      <mesh geometry={G.torus(0.012, 48)} material={mat.glow('#3fe0c0', 1.2)} rotation-x={Math.PI / 2} scale={0.5} />
      <group ref={bug} scale={1.3}>
        <mesh geometry={G.sphere(12)} material={mat.obsidian()} scale={[0.05, 0.05, 0.16]} />
        <mesh geometry={G.box()} material={mat.translucent('#d8dce6', 0.5)} position={[0.09, 0.03, 0]} rotation-z={0.4} scale={[0.16, 0.004, 0.06]} />
        <mesh geometry={G.box()} material={mat.translucent('#d8dce6', 0.5)} position={[-0.09, 0.03, 0]} rotation-z={-0.4} scale={[0.16, 0.004, 0.06]} />
      </group>
    </group>
  );
}

function HighSeas() {
  const zones = useMemo(
    () =>
      [
        [0.4, 0.5],
        [-0.6, 1.9],
        [0.9, 3.4],
        [-0.2, 4.6],
        [0.15, 2.7],
      ].map(([lat, lon]) => {
        const n = new THREE.Vector3(Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon));
        return { pos: n.clone().multiplyScalar(0.505), q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n) };
      }),
    [],
  );
  return (
    <Spin speed={0.18}>
      <mesh geometry={G.sphere(32)} material={mat.standard('#1d5fae', 0.35, 0.2)} scale={0.5} />
      {zones.map((z, i) => (
        <group key={i} position={z.pos} quaternion={z.q}>
          <mesh geometry={G.cylinder(24)} material={mat.translucent('#3fe0c0', 0.45)} rotation-x={Math.PI / 2} scale={[0.1, 0.004, 0.1]} />
          <mesh geometry={G.torus(0.04, 32)} material={mat.glow('#3fe0c0', 1.3)} scale={0.1} />
        </group>
      ))}
      <mesh geometry={G.torus(0.01, 48)} material={mat.glow('#3fe0c0', 1)} rotation-x={Math.PI / 2} scale={0.62} />
    </Spin>
  );
}

function Cathedral() {
  const stone = mat.standard('#d6c9a8', 0.85, 0);
  return (
    <Spin speed={0.15} y={-0.5}>
      <mesh geometry={G.box()} material={stone} position={[0, 0.3, 0]} scale={[0.5, 0.6, 1.1]} />
      <mesh geometry={G.box()} material={mat.standard('#3a4a5a', 0.6, 0.4)} position={[0, 0.67, 0]} rotation-z={Math.PI / 4} scale={[0.36, 0.36, 1.1]} />
      {[-0.18, 0.18].map((x) => (
        <mesh key={x} geometry={G.box()} material={stone} position={[x, 0.55, 0.62]} scale={[0.17, 1.1, 0.17]} />
      ))}
      <mesh geometry={G.box()} material={stone} position={[0, 0.42, 0.62]} scale={[0.2, 0.84, 0.14]} />
      <mesh geometry={G.cylinder(24)} material={mat.glow('#f3cf7a', 1.2)} position={[0, 0.62, 0.7]} rotation-x={Math.PI / 2} scale={[0.07, 0.01, 0.07]} />
      <mesh geometry={G.cylinder(4)} material={mat.gold()} position={[0, 1.18, -0.1]} scale={[0.04, 0.7, 0.04]} />
      <mesh geometry={G.box()} material={mat.gold()} position={[0, 1.55, -0.1]} scale={[0.008, 0.06, 0.04]} />
    </Spin>
  );
}

function Neanderthal() {
  const n = 16;
  const parts = useMemo(() => {
    const out = { ours: [] as THREE.Matrix4[], theirs: [] as THREE.Matrix4[], rungs: [] as THREE.Matrix4[] };
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1);
      const a = t * Math.PI * 3;
      const y = t * 1.4 - 0.7;
      for (const [cx, list] of [[-0.24, out.ours], [0.24, out.theirs]] as const) {
        const p1 = new THREE.Vector3(cx + Math.cos(a) * 0.13, y, Math.sin(a) * 0.13);
        const p2 = new THREE.Vector3(cx + Math.cos(a + Math.PI) * 0.13, y, Math.sin(a + Math.PI) * 0.13);
        list.push(compose(p1.x, p1.y, p1.z, 0.032), compose(p2.x, p2.y, p2.z, 0.032));
        out.rungs.push(between(p1, p2, 0.01));
      }
    }
    return out;
  }, []);
  const a = useRef<THREE.InstancedMesh>(null);
  const b = useRef<THREE.InstancedMesh>(null);
  const r = useRef<THREE.InstancedMesh>(null);
  useInstances(a, parts.ours);
  useInstances(b, parts.theirs);
  useInstances(r, parts.rungs);
  return (
    <Spin speed={0.3}>
      <instancedMesh ref={a} args={[G.sphere(10), mat.goldGlow(), parts.ours.length]} />
      <instancedMesh ref={b} args={[G.sphere(10), mat.glow('#3fe0c0', 0.9), parts.theirs.length]} />
      <instancedMesh ref={r} args={[G.cylinder(6), mat.white(), parts.rungs.length]} />
      {[-0.35, 0.05, 0.45].map((y) => (
        <mesh key={y} geometry={G.box()} material={mat.glow('#f3cf7a', 1.2)} position-y={y} scale={[0.22, 0.01, 0.01]} />
      ))}
    </Spin>
  );
}

function SolarPlane() {
  const plane = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * 0.3 * m;
    if (plane.current) {
      plane.current.position.set(Math.cos(t) * 0.6, 0.25, Math.sin(t) * 0.6);
      // Fuselage along local x: turn it to the tangent of the orbit, banking into the turn.
      plane.current.rotation.set(0, -t - Math.PI / 2, 0.25);
    }
  });
  return (
    <group>
      <mesh geometry={G.sphere(24)} material={mat.standard('#1d5fae', 0.4, 0.2)} position-y={-0.15} scale={0.3} />
      <mesh geometry={G.torus(0.006, 48)} material={mat.glow('#f3cf7a', 1)} position-y={0.25} rotation-x={Math.PI / 2} scale={0.6} />
      <group ref={plane} scale={1.6}>
        <mesh geometry={G.box()} material={mat.standard('#0e2350', 0.3, 0.6)} scale={[0.08, 0.008, 0.62]} />
        <mesh geometry={G.box()} material={mat.white()} position-x={0.01} rotation-y={Math.PI / 2} scale={[0.3, 0.02, 0.02]} />
        <mesh geometry={G.box()} material={mat.standard('#0e2350', 0.3, 0.6)} position={[-0.13, 0.005, 0]} scale={[0.035, 0.006, 0.18]} />
        <mesh geometry={G.box()} material={mat.white()} position={[-0.14, 0.035, 0]} scale={[0.03, 0.06, 0.006]} />
        {[-0.2, -0.07, 0.07, 0.2].map((z) => (
          <mesh key={z} geometry={G.box()} material={mat.white()} position={[0.035, -0.012, z]} scale={[0.04, 0.02, 0.02]} />
        ))}
      </group>
    </group>
  );
}

function GoBoard() {
  const stone = useRef<THREE.Mesh>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    if (stone.current) stone.current.position.y = 0.06 + Math.abs(Math.sin(clock.elapsedTime * 1.2 * m)) * 0.12;
  });
  const stones = useMemo(() => {
    const rnd = seeded(37);
    const out: { x: number; z: number; black: boolean }[] = [];
    for (let i = 0; i < 22; i++) out.push({ x: Math.floor(rnd() * 9) - 4, z: Math.floor(rnd() * 9) - 4, black: i % 2 === 0 });
    return out;
  }, []);
  const cell = 0.1;
  return (
    <group position-y={-0.2} rotation={[0.6, 0.3, 0]}>
      <mesh geometry={G.box()} material={mat.standard('#c99a52', 0.7, 0)} scale={[0.98, 0.08, 0.98]} />
      {Array.from({ length: 9 }, (_, i) => (
        <group key={i}>
          <mesh geometry={G.box()} material={mat.obsidian()} position={[(i - 4) * cell, 0.041, 0]} scale={[0.004, 0.002, 0.8]} />
          <mesh geometry={G.box()} material={mat.obsidian()} position={[0, 0.041, (i - 4) * cell]} scale={[0.8, 0.002, 0.004]} />
        </group>
      ))}
      {stones.map((s, i) => (
        <mesh key={i} geometry={G.sphere(16)} material={s.black ? mat.obsidian() : mat.white()} position={[s.x * cell, 0.05, s.z * cell]} scale={[0.045, 0.018, 0.045]} />
      ))}
      <mesh ref={stone} geometry={G.sphere(16)} material={mat.obsidian()} position={[2 * cell, 0.06, -3 * cell]} scale={[0.045, 0.018, 0.045]} />
      <mesh geometry={G.torus(0.01, 32)} material={mat.goldGlow()} position={[2 * cell, 0.05, -3 * cell]} rotation-x={Math.PI / 2} scale={0.07} />
    </group>
  );
}

function Rover() {
  const notes = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    if (!notes.current) return;
    notes.current.children.forEach((c, i) => {
      const t = (clock.elapsedTime * 0.35 * m + i / 3) % 1;
      c.position.set(0.15 + t * 0.25, 0.45 + t * 0.6, Math.sin(t * 6 + i) * 0.08);
      c.scale.setScalar(1 - t * 0.6);
    });
  });
  return (
    <group position-y={-0.55}>
      <mesh geometry={G.sphere(32)} material={mat.standard('#b5502a', 0.95, 0)} scale={[1, 0.06, 1]} />
      <mesh geometry={G.box()} material={mat.standard('#d8cfc2', 0.6, 0.3)} position-y={0.3} scale={[0.5, 0.14, 0.32]} />
      {[-0.2, 0, 0.2].flatMap((x) =>
        [-0.2, 0.2].map((z) => (
          <mesh key={`${x}${z}`} geometry={G.cylinder(16)} material={mat.obsidian()} position={[x, 0.13, z]} rotation-x={Math.PI / 2} scale={[0.08, 0.06, 0.08]} />
        )),
      )}
      <mesh geometry={G.cylinder(8)} material={mat.darkMetal()} position={[0.17, 0.55, 0.08]} scale={[0.015, 0.36, 0.015]} />
      <mesh geometry={G.box()} material={mat.white()} position={[0.17, 0.75, 0.08]} scale={[0.1, 0.06, 0.06]} />
      <mesh geometry={G.cylinder(16)} material={mat.gold()} position={[-0.17, 0.42, -0.08]} scale={[0.04, 0.1, 0.04]} />
      <group ref={notes}>
        {[0, 1, 2].map((i) => (
          <group key={i}>
            <mesh geometry={G.sphere(10)} material={mat.goldGlow()} scale={[0.035, 0.028, 0.035]} />
            <mesh geometry={G.cylinder(6)} material={mat.goldGlow()} position={[0.03, 0.06, 0]} scale={[0.006, 0.12, 0.006]} />
          </group>
        ))}
      </group>
    </group>
  );
}

export const MODELS: Record<ModelKey, () => ReactElement> = {
  dna: Dna,
  mrna: Mrna,
  protein: Protein,
  bioprint: Bioprint,
  nanoswarm: Nanoswarm,
  greenwall: GreenWall,
  battery: Battery,
  solar: Solar,
  desalination: Desalination,
  livingcity: LivingCity,
  smartphone: Smartphone,
  transformer: Transformer,
  quantum: Quantum,
  robot: Robot,
  quantumnet: QuantumNet,
  rocket: Rocket,
  helicopter: Helicopter,
  telescope: Telescope,
  marsbase: MarsBase,
  ringhabitat: RingHabitat,
  fusion: Fusion,
  malaria: Malaria,
  highseas: HighSeas,
  cathedral: Cathedral,
  neanderthal: Neanderthal,
  solarplane: SolarPlane,
  goboard: GoBoard,
  rover: Rover,
};
