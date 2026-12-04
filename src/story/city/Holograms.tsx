import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { EXHIBIT_BY_ID } from '../../data/exhibits';
import { useMotion } from '../../exhibits/models';
import { useContent, useLang } from '../../i18n';
import { holoFragment } from '../../shaders/city';
import { useGame } from '../../store/useGame';
import { G, mat } from '../../world/materials';
import { useStoryText } from '../text';
import { type CityField, GROUND, HOLOGRAMS, shortTitle } from './data';
import { beamTexture, HOLO_H, HOLO_W, hologramTexture, type HoloText } from './paint';

const DEPTH = 16;
const CYCLE = 9;
const TAN = Math.tan(THREE.MathUtils.degToRad(22.5));
const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

function useHoloTexts(): HoloText[] {
  const st = useStoryText();
  const content = useContent();
  const rtl = useLang() === 'ar';
  return useMemo(
    () =>
      HOLOGRAMS.map((h) => ({
        field: h.field,
        name: st.city.fields[h.field],
        rtl,
        rows: [
          { year: EXHIBIT_BY_ID[h.real].year, title: shortTitle(content.exhibits[h.real].title), tag: st.ui.kind.real, real: true },
          { year: EXHIBIT_BY_ID[h.fiction].year, title: shortTitle(content.exhibits[h.fiction].title), tag: st.ui.kind.fiction, real: false },
        ],
      })),
    [st, content, rtl],
  );
}

function useTextures(texts: HoloText[]) {
  const fontsRev = useGame((s) => s.fontsRev);
  const textures = useMemo(() => (fontsRev >= 0 ? texts.map(hologramTexture) : []), [texts, fontsRev]);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  return textures;
}

interface Slot {
  x: number;
  y: number;
  width: number;
  fields: number[];
}

function slots(aspect: number): Slot[] {
  const hh = DEPTH * TAN;
  const hw = hh * aspect;
  if (aspect > 1.1) {
    const width = Math.min(3.1, hw * 0.3);
    return [-0.8, -0.35, 0.35, 0.8].map((f, i) => ({ x: f * hw, y: 0.4 + hh * (i % 3 ? 0.42 : 0.46), width, fields: [i] }));
  }
  const width = hw * 0.8;
  return [
    { x: -hw * 0.56, y: 0.4 + hh * 0.5, width, fields: [0, 2] },
    { x: hw * 0.56, y: 0.4 + hh * 0.5, width, fields: [1, 3] },
  ];
}

function Panel({ slot, index, textures, focus }: { slot: Slot; index: number; textures: THREE.Texture[]; focus: number }) {
  const group = useRef<THREE.Group>(null);
  const m = useMotion();
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: holoFragment,
        uniforms: { uMap: { value: null }, uTint: { value: new THREE.Color('#9fe1ff') }, uTime: { value: 0 }, uReveal: { value: 0 }, uFocus: { value: 0 } },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: THREE.DoubleSide,
      }),
    [],
  );
  const beam = useMemo(() => {
    const map = beamTexture();
    return new THREE.MeshBasicMaterial({ map, color: '#7fd4ff', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: THREE.DoubleSide, fog: false });
  }, []);
  useEffect(
    () => () => {
      material.dispose();
      beam.map?.dispose();
      beam.dispose();
    },
    [material, beam],
  );
  const clock = useRef({ age: -0.9 - index * 0.45, shown: -1 });
  useFrame(({ camera }, dt) => {
    const c = clock.current;
    const u = material.uniforms;
    c.age += dt;
    u.uTime.value += dt * m;
    const pinned = slot.fields.indexOf(focus);
    const pick = slot.fields.length === 1 ? 0 : pinned >= 0 ? pinned : Math.floor(Math.max(0, c.age) / CYCLE) % slot.fields.length;
    const field = slot.fields[pick];
    const phase = slot.fields.length > 1 && pinned < 0 ? (Math.max(0, c.age) % CYCLE) / CYCLE : 0.5;
    if (field !== c.shown) {
      c.shown = field;
      u.uMap.value = textures[field] ?? null;
      if (c.age > 0) u.uReveal.value = 0;
    }
    const target = c.age < 0 ? 0 : phase > 0.94 ? 0 : 1;
    u.uReveal.value += (target - u.uReveal.value) * Math.min(1, dt * (m < 1 ? 20 : 2.2));
    u.uFocus.value += ((field === focus ? 1 : 0) - u.uFocus.value) * Math.min(1, dt * 3);
    const g = group.current;
    if (g) {
      g.position.y = slot.y + Math.sin(u.uTime.value * 0.8 + index) * 0.08;
      g.lookAt(camera.position.x, g.position.y, camera.position.z);
    }
  });
  useEffect(() => {
    clock.current.shown = -1;
  }, [textures]);
  const h = slot.width * (HOLO_H / HOLO_W);
  const beamH = slot.y - h / 2 - GROUND;
  const z = 7 - DEPTH;
  return (
    <group position={[slot.x, 0, z]}>
      <group ref={group}>
        <mesh geometry={G.plane()} material={material} scale={[slot.width, h, 1]} />
      </group>
      <mesh geometry={G.cylinder(16)} material={mat.glow('#7fd4ff', 1.4)} position={[0, GROUND + 0.08, 0]} scale={[0.32, 0.16, 0.32]} />
      <mesh geometry={G.torus(0.04, 32)} material={mat.goldGlow()} position={[0, GROUND + 0.17, 0]} rotation-x={Math.PI / 2} scale={0.42} />
      <mesh material={beam} position={[0, GROUND + beamH / 2, 0]} rotation-x={Math.PI}>
        <cylinderGeometry args={[0.12, slot.width * 0.3, beamH, 16, 1, true]} />
      </mesh>
    </group>
  );
}

export function Holograms({ focus }: { focus: CityField | null }) {
  const aspect = useThree((s) => s.size.width / s.size.height);
  const textures = useTextures(useHoloTexts());
  const layout = useMemo(() => slots(aspect), [aspect]);
  const focusIndex = focus ? HOLOGRAMS.findIndex((h) => h.field === focus) : -1;
  return (
    <>
      {layout.map((slot, i) => (
        <Panel key={`${layout.length}-${i}`} slot={slot} index={i} textures={textures} focus={focusIndex} />
      ))}
    </>
  );
}
