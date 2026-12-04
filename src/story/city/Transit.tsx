import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { G, geo, mat } from '../../world/materials';
import { Batch, type Item } from './Batch';
import { GROUND } from './data';

const CARS = 5;
const SHUTTLES = [
  { r: [26, 11], y: 10, speed: 0.05, phase: 0 },
  { r: [32, 14], y: 13, speed: -0.035, phase: 2.2 },
  { r: [20, 9], y: 15.5, speed: 0.042, phase: 4 },
];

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

function Shuttles() {
  const body = useRef<THREE.InstancedMesh>(null);
  const lights = useRef<THREE.InstancedMesh>(null);
  const m = useMotion();
  const o = useMemo(() => new THREE.Object3D(), []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    SHUTTLES.forEach((s, i) => {
      const a = s.phase + t * s.speed;
      const x = 6 + Math.cos(a) * s.r[0];
      const z = -58 + Math.sin(a) * s.r[1];
      const y = s.y + Math.sin(t * 0.6 + i) * 0.4;
      o.position.set(x, y, z);
      o.rotation.set(0, -a - (s.speed > 0 ? 0 : Math.PI), Math.sin(t * 0.6 + i) * 0.05);
      o.scale.set(1.2, 0.34, 0.55);
      o.updateMatrix();
      body.current?.setMatrixAt(i, o.matrix);
      o.scale.setScalar(Math.sin(t * 3 + i * 2) > 0.2 ? 0.16 : 0.06);
      o.position.y -= 0.3;
      o.updateMatrix();
      lights.current?.setMatrixAt(i, o.matrix);
    });
    if (body.current) body.current.instanceMatrix.needsUpdate = true;
    if (lights.current) lights.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh ref={body} args={[G.sphere(16), mat.standard('#f3f4f6', 0.3, 0.4), SHUTTLES.length]} frustumCulled={false} />
      <instancedMesh ref={lights} args={[G.sphere(8), mat.glow('#9fe1ff', 1.8), SHUTTLES.length]} frustumCulled={false} />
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
      <Shuttles />
    </>
  );
}
