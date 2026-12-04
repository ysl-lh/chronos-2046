import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { flowFragment, skyFragment, waterFragment, worldVertex } from '../../shaders/city';
import { G, geo, mat } from '../../world/materials';
import { Batch, type Item } from './Batch';
import { GROUND, PALETTE, SHORE, SUN_DIR } from './data';
import { paveTexture } from './paint';

const sun = new THREE.Vector3(...SUN_DIR).normalize();
const TANKS = [-15.5, -19, -22.5, -26];
const PLANT_X = -4.4;

const NO_OPTS: Partial<THREE.ShaderMaterialParameters> = {};

function useShader(fragment: string, uniforms: Record<string, THREE.IUniform>, opts = NO_OPTS) {
  const material = useMemo(() => new THREE.ShaderMaterial({ vertexShader: worldVertex, fragmentShader: fragment, uniforms, ...opts }), [fragment, uniforms, opts]);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

function useClock(materials: THREE.ShaderMaterial[], speed = 1) {
  const m = useMotion();
  useFrame((_, dt) => {
    for (const x of materials) x.uniforms.uTime.value += dt * speed * m;
  });
}

const SKY_OPTS = { side: THREE.BackSide, depthWrite: false, fog: false };
const FLOW_OPTS = { transparent: true, depthWrite: false, toneMapped: false };

function useMaterials(fogNear: number, fogFar: number) {
  const sky = useShader(
    skyFragment,
    useMemo(
      () => ({
        uZenith: { value: new THREE.Color(PALETTE.zenith) },
        uMid: { value: new THREE.Color(PALETTE.mid) },
        uHorizon: { value: new THREE.Color(PALETTE.horizon) },
        uSun: { value: new THREE.Color(PALETTE.sun) },
        uSunDir: { value: sun },
        uTime: { value: 0 },
      }),
      [],
    ),
    SKY_OPTS,
  );
  const water = useShader(
    waterFragment,
    useMemo(
      () => ({
        uDeep: { value: new THREE.Color(PALETTE.sea) },
        uSky: { value: new THREE.Color(PALETTE.mid) },
        uSun: { value: new THREE.Color(PALETTE.sun) },
        uSunDir: { value: sun },
        uFog: { value: new THREE.Color(PALETTE.horizon) },
        uFogNear: { value: fogNear },
        uFogFar: { value: fogFar },
        uTime: { value: 0 },
      }),
      [fogNear, fogFar],
    ),
  );
  const flowUniforms = (axis: number, repeat: number) => ({ uColor: { value: new THREE.Color('#46c2ea') }, uTime: { value: 0 }, uAxis: { value: axis }, uRepeat: { value: repeat } });
  const pipe = useShader(flowFragment, useMemo(() => flowUniforms(1, 22), []), FLOW_OPTS);
  const column = useShader(flowFragment, useMemo(() => flowUniforms(0, 7), []), FLOW_OPTS);
  useClock([sky, water]);
  useClock([pipe, column], 0.8);
  return { sky, water, pipe, column };
}

function usePave() {
  const r = useMemo(() => {
    const map = paveTexture();
    return { map, material: new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 }) };
  }, []);
  useEffect(
    () => () => {
      r.map.dispose();
      r.material.dispose();
    },
    [r],
  );
  return r.material;
}

function Aqua({ pipe, column }: { pipe: THREE.ShaderMaterial; column: THREE.ShaderMaterial }) {
  const tube = useMemo(() => {
    const pts = [
      [PLANT_X + 1, GROUND + 0.5, TANKS[3] - 1],
      [-2.4, GROUND + 0.4, -28.5],
      [-0.6, GROUND + 0.35, -30.2],
      [0, GROUND + 0.3, -30.6],
    ].map((p) => new THREE.Vector3(...p));
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 48, 0.16, 8, false);
  }, []);
  useEffect(() => () => tube.dispose(), [tube]);
  const piles = useMemo<Item[]>(() => Array.from({ length: 6 }, (_, i) => ({ p: [SHORE - 1 - i * 2, GROUND - 0.2, -21], s: [0.12, 1.4, 0.12] })), []);
  return (
    <group>
      <mesh geometry={G.box()} material={mat.standard('#e7ddcc', 0.7, 0.05)} position={[PLANT_X, GROUND + 0.15, -20.8]} scale={[2.6, 0.3, 13.2]} />
      {TANKS.map((z) => (
        <group key={z} position={[PLANT_X, GROUND + 0.3, z]}>
          <mesh geometry={G.cylinder(24)} material={column} position={[0, 2.1, 0]} scale={[0.62, 4.2, 0.62]} />
          <mesh geometry={G.cylinder(24)} material={mat.glass()} position={[0, 2.3, 0]} scale={[0.85, 4.6, 0.85]} />
          <mesh geometry={G.torus(0.05, 32)} material={mat.standard('#f2efe8', 0.4, 0.3)} position={[0, 4.6, 0]} rotation-x={Math.PI / 2} scale={0.86} />
        </group>
      ))}
      <mesh geometry={G.box()} material={mat.standard('#16325e', 0.22, 0.75)} position={[PLANT_X, GROUND + 5.3, -20.8]} rotation-z={0.25} scale={[3.2, 0.08, 13.6]} />
      {[-14, -27.6].map((z) => (
        <mesh key={z} geometry={G.cylinder(8)} material={mat.standard('#f2efe8', 0.4, 0.3)} position={[PLANT_X, GROUND + 2.7, z]} scale={[0.08, 5.2, 0.08]} />
      ))}
      <mesh geometry={tube} material={pipe} />
      <mesh geometry={G.box()} material={mat.standard('#cdbfa6', 0.8, 0)} position={[SHORE - 6, GROUND + 0.45, -21]} scale={[12, 0.12, 0.9]} />
      <Batch geometry={G.cylinder(6)} material={mat.standard('#8d7f6a', 0.9, 0)} items={piles} />
      <mesh geometry={G.cylinder(16)} material={mat.glow('#7fe0ff', 1.2)} position={[SHORE - 12, GROUND + 0.6, -21]} scale={[0.35, 0.3, 0.35]} />
    </group>
  );
}

export function Waterfront({ fogNear, fogFar }: { fogNear: number; fogFar: number }) {
  const { sky, water, pipe, column } = useMaterials(fogNear, fogFar);
  const pave = usePave();
  const plane = G.plane();
  const lamps = useMemo(() => {
    const posts: Item[] = [];
    const bulbs: Item[] = [];
    for (let z = -5; z > -29; z -= 5)
      for (const x of [-1.45, 1.45]) {
        posts.push({ p: [x, GROUND + 0.8, z], s: [0.035, 1.6, 0.035] });
        bulbs.push({ p: [x, GROUND + 1.65, z], s: 0.09 });
      }
    return { posts, bulbs };
  }, []);
  const curb = geo('city:curb', () => new THREE.BoxGeometry(1, 1, 1));
  return (
    <>
      <mesh geometry={G.sphere(32)} material={sky} scale={180} renderOrder={-1} />
      <mesh geometry={plane} material={mat.standard('#d6b088', 1, 0)} position={[0, GROUND - 0.02, -150]} rotation-x={-Math.PI / 2} scale={[600, 400, 1]} />
      <mesh geometry={plane} material={water} position={[SHORE - 150, GROUND + 0.02, -100]} rotation-x={-Math.PI / 2} scale={[300, 260, 1]} />
      <mesh geometry={plane} material={pave} position={[0.25, GROUND, -13]} rotation-x={-Math.PI / 2} scale={[13.5, 40, 1]} />
      <mesh geometry={plane} material={water} position={[0, GROUND + 0.03, -12.5]} rotation-x={-Math.PI / 2} scale={[1.8, 36, 1]} />
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={curb} material={mat.standard('#f1e9da', 0.6, 0)} position={[s * 1, GROUND + 0.1, -12.5]} scale={[0.22, 0.2, 36]} />
      ))}
      <mesh geometry={curb} material={mat.standard('#f1e9da', 0.6, 0)} position={[SHORE + 0.1, GROUND + 0.12, -13]} scale={[0.25, 0.24, 40]} />
      <Batch geometry={G.cylinder(6)} material={mat.standard('#e8e4dc', 0.4, 0.4)} items={lamps.posts} />
      <Batch geometry={G.sphere(10)} material={mat.glow('#ffd9a0', 1.6)} items={lamps.bulbs} />
      <Aqua pipe={pipe} column={column} />
    </>
  );
}
