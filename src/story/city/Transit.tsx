import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { G, geo, mat } from '../../world/materials';
import { Batch, type Item } from './Batch';
import { GROUND } from './data';

const CARS = 5;
const HUB: [number, number] = [8, -56];
const LANES = [
  { r: [26, 11], y: 10, speed: 0.05 },
  { r: [33, 15], y: 14, speed: -0.035 },
  { r: [22, 10], y: 18, speed: 0.042 },
];
const PER_LANE = 3;
const DRONES = 36;

function useRail() {
  return useMemo(() => {
    const pts = [
      [-90, 5.2, -44],
      [-30, 5.8, -30],
      [0, 6.2, -27],
      [20, 6.4, -32],
      [40, 6.8, -48],
      [95, 7.4, -84],
    ].map((p) => new THREE.Vector3(...p));
    const curve = new THREE.CatmullRomCurve3(pts);
    const beam = new THREE.TubeGeometry(curve, 220, 0.16, 6, false);
    const light = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => p.clone().setY(p.y - 0.2))), 220, 0.035, 4, false);
    const pylons: Item[] = [];
    for (let i = 1; i < 40; i++) {
      const p = curve.getPointAt(i / 40);
      if (p.x > -7 && p.x < 8 && p.z > -46) continue;
      const h = p.y - GROUND;
      pylons.push({ p: [p.x, GROUND + h / 2, p.z], s: [0.16, h, 0.16] });
    }
    return { curve, beam, light, pylons, length: curve.getLength() };
  }, []);
}

function Train({ curve, length }: { curve: THREE.CatmullRomCurve3; length: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const u = useRef(0.15);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), up: new THREE.Vector3(0, 1, 0), tan: new THREE.Vector3() }), []);
  const car = geo('city:car', () => new THREE.CapsuleGeometry(0.24, 1.5, 4, 10));
  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    u.current = (u.current + (dt * 9 * m) / length) % 1.25;
    for (let i = 0; i < CARS; i++) {
      const at = u.current - (i * 1.9) / length;
      const visible = at >= 0 && at <= 1;
      const k = THREE.MathUtils.clamp(at, 0, 1);
      curve.getPointAt(k, tmp.o.position);
      curve.getTangentAt(k, tmp.tan);
      tmp.o.position.y += 0.34;
      tmp.o.quaternion.setFromUnitVectors(tmp.up, tmp.tan);
      tmp.o.scale.setScalar(visible ? 1 : 0);
      tmp.o.updateMatrix();
      mesh.setMatrixAt(i, tmp.o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[car, mat.emissive('#cfd8e2', '#5fb8e8', 0.08), CARS]} frustumCulled={false} />;
}

function lanePoint(l: (typeof LANES)[number], a: number, out: THREE.Vector3) {
  return out.set(HUB[0] + Math.cos(a) * l.r[0], l.y, HUB[1] + Math.sin(a) * l.r[1]);
}

function heading(l: (typeof LANES)[number], a: number) {
  const s = Math.sign(l.speed);
  return Math.atan2(-Math.cos(a) * l.r[1] * s, -Math.sin(a) * l.r[0] * s);
}

function Shuttles() {
  const body = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<THREE.InstancedMesh>(null);
  const trails = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const o = useMemo(() => new THREE.Object3D(), []);
  const back = useMemo(() => new THREE.Vector3(), []);
  const count = LANES.length * PER_LANE;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    for (let i = 0; i < count; i++) {
      const l = LANES[i % LANES.length];
      const a = (Math.floor(i / LANES.length) / PER_LANE) * Math.PI * 2 + i * 0.7 + t * l.speed;
      const yaw = heading(l, a);
      lanePoint(l, a, o.position);
      o.position.y += Math.sin(t * 0.6 + i) * 0.4;
      o.rotation.set(0, yaw, Math.sin(t * 0.6 + i) * 0.05);
      o.scale.set(1.2, 0.3, 0.5);
      o.updateMatrix();
      body.current?.setMatrixAt(i, o.matrix);
      back.set(-Math.cos(yaw), 0, Math.sin(yaw));
      o.position.addScaledVector(back, 1.9);
      o.scale.set(2.6, 0.06, 0.06);
      o.updateMatrix();
      trails.current?.setMatrixAt(i, o.matrix);
      o.position.addScaledVector(back, -1.9);
      o.position.y -= 0.26;
      o.scale.setScalar(Math.sin(t * 3 + i * 2) > 0.2 ? 0.15 : 0.06);
      o.updateMatrix();
      lights.current?.setMatrixAt(i, o.matrix);
    }
    for (const r of [body, lights, trails]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={body} args={[G.sphere(16), mat.standard('#f3f4f6', 0.25, 0.5), count]} frustumCulled={false} />
      <instancedMesh ref={lights} args={[G.sphere(8), mat.glow('#9fe1ff', 1.8), count]} frustumCulled={false} />
      <instancedMesh ref={trails} args={[G.box(), mat.translucent('#9fe1ff', 0.35), count]} frustumCulled={false} />
    </>
  );
}

function Drones() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const o = useMemo(() => new THREE.Object3D(), []);
  const seeds = useMemo(() => Array.from({ length: DRONES }, (_, i) => ({ lane: LANES[i % LANES.length], a: (i / DRONES) * Math.PI * 2 * 5, dy: ((i * 37) % 10) / 10 - 0.5, k: 0.82 + ((i * 53) % 10) / 40 })), []);
  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    const t = clock.elapsedTime * m;
    seeds.forEach((s, i) => {
      const a = s.a + t * s.lane.speed * 2.2;
      o.position.set(HUB[0] + Math.cos(a) * s.lane.r[0] * s.k, s.lane.y - 1.6 + s.dy * 1.4 + Math.sin(t * 2 + i) * 0.1, HUB[1] + Math.sin(a) * s.lane.r[1] * s.k);
      o.scale.setScalar(0.09);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.sphere(6), mat.glow('#ffe2a8', 2), DRONES]} frustumCulled={false} />;
}

function Lanes() {
  return (
    <>
      {LANES.map((l) => (
        <mesh key={l.y} geometry={G.torus(0.012, 128)} material={mat.translucent('#7fd4ff', 0.16)} position={[HUB[0], l.y - 0.3, HUB[1]]} rotation-x={Math.PI / 2} scale={[l.r[0], l.r[1], 1]} />
      ))}
    </>
  );
}

export function Transit() {
  const rail = useRail();
  useEffect(
    () => () => {
      rail.beam.dispose();
      rail.light.dispose();
    },
    [rail],
  );
  return (
    <>
      <mesh geometry={rail.beam} material={mat.standard('#eef0f2', 0.35, 0.3)} />
      <mesh geometry={rail.light} material={mat.glow('#7fd4ff', 1.3)} />
      <Batch geometry={G.cylinder(8)} material={mat.standard('#e4e1da', 0.5, 0.2)} items={rail.pylons} />
      <Train curve={rail.curve} length={rail.length} />
      <Lanes />
      <Shuttles />
      <Drones />
    </>
  );
}
