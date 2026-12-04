import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { useContent, useLang } from '../../i18n';
import { EXHIBIT_BY_ID } from '../../data/exhibits';
import { novaDissolve } from '../../nova/fx';
import { worldVertex } from '../../shaders/city';
import { fadedSkyFragment, shardFragment } from '../../shaders/fading';
import { useGame } from '../../store/useGame';
import { G } from '../../world/materials';
import { shortTitle } from '../city/data';
import { FUTURE_EXHIBITS } from '../script';
import { useStoryText } from '../text';
import { type Memory, memoryTexture, type Motif, shardGeometry } from './paint';
import { burnAt, fadeAt } from './timeline';

const ease = (dt: number, speed: number) => 1 - Math.exp(-dt * speed);

export function FadeDriver({ active }: { active: boolean }) {
  const clock = useRef(0);
  useEffect(() => {
    clock.current = 0;
  }, [active]);
  useEffect(
    () => () => {
      novaDissolve.value = 0;
    },
    [],
  );
  useFrame((_, dt) => {
    if (active) {
      clock.current += dt;
      novaDissolve.value = fadeAt(clock.current);
    } else if (novaDissolve.value > 0) {
      novaDissolve.value = novaDissolve.value < 0.002 ? 0 : novaDissolve.value * (1 - ease(dt, 2.5));
    }
  });
  return null;
}

function FadedSky() {
  const m = useMotion();
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: worldVertex,
        fragmentShader: fadedSkyFragment,
        uniforms: { uColor: { value: 1 }, uErode: { value: 0 }, uTime: { value: 0 } },
        side: THREE.BackSide,
        depthWrite: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  const clock = useRef(0);
  useFrame((_, dt) => {
    clock.current += dt;
    const f = fadeAt(clock.current);
    material.uniforms.uColor.value = 1 - f * 0.92;
    material.uniforms.uErode.value = f;
    material.uniforms.uTime.value += dt * m;
  });
  return <mesh geometry={G.sphere(32)} material={material} scale={60} renderOrder={-1} />;
}

interface Spot {
  angle: number;
  radius: number;
  y: number;
  size: number;
  memory: number;
}

const SPOTS: Spot[] = [
  { angle: 2.5, radius: 1.5, y: 0.55, size: 0.95, memory: 2 },
  { angle: 0.6, radius: 1.6, y: 0.75, size: 1, memory: 3 },
  { angle: 1.55, radius: 1.3, y: 1.35, size: 0.85, memory: 0 },
  { angle: 3.4, radius: 1.75, y: -0.15, size: 0.75, memory: 4 },
  { angle: -0.35, radius: 1.8, y: -0.05, size: 0.8, memory: 1 },
  { angle: 2.05, radius: 2.1, y: 1.6, size: 0.55, memory: 3 },
  { angle: 0.95, radius: 2.2, y: 1.55, size: 0.5, memory: 0 },
  { angle: 3.9, radius: 2.3, y: 1.05, size: 0.5, memory: 2 },
];

function useMemories(): Memory[] {
  const st = useStoryText();
  const content = useContent();
  const rtl = useLang() === 'ar';
  return useMemo(() => {
    const motifs: Record<string, Motif> = { sahel: 'sahel', robots: 'robots', bioprint: 'bioprint' };
    return [
      { motif: 'city', title: st.eras.future, tag: '2046', rtl },
      { motif: 'portal', title: st.eras.portal, tag: '', rtl },
      ...FUTURE_EXHIBITS.map((id) => ({ motif: motifs[id], title: shortTitle(content.exhibits[id].title), tag: `${st.ui.kind.fiction} · ${EXHIBIT_BY_ID[id].year}`, rtl })),
    ];
  }, [st, content, rtl]);
}

function Shard({ spot, index, texture }: { spot: Spot; index: number; texture: THREE.Texture | undefined }) {
  const mesh = useRef<THREE.Mesh>(null);
  const m = useMotion();
  const geometry = useMemo(() => shardGeometry(31 + index * 7, 1.15 * spot.size, 0.8 * spot.size), [index, spot.size]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: worldVertex,
        fragmentShader: shardFragment,
        uniforms: { uMap: { value: null }, uSat: { value: 1 }, uBurn: { value: 0 }, uAlpha: { value: 0 } },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        toneMapped: false,
      }),
    [],
  );
  useEffect(
    () => () => {
      geometry.dispose();
      material.dispose();
    },
    [geometry, material],
  );
  useEffect(() => {
    material.uniforms.uMap.value = texture ?? null;
  }, [material, texture]);
  const clock = useRef(0);
  useFrame(({ camera }, dt) => {
    const o = mesh.current;
    if (!o) return;
    clock.current += dt;
    const t = clock.current;
    const burn = burnAt(index, t);
    const u = material.uniforms;
    u.uBurn.value = burn;
    u.uSat.value = 1 - fadeAt(t) * 0.9;
    u.uAlpha.value = Math.min(0.92, t * 0.9);
    o.visible = burn < 1;
    const a = spot.angle + t * 0.07 * m;
    const r = spot.radius * (1 + burn * 0.5);
    o.position.set(Math.cos(a) * r, spot.y + burn * 0.6 + Math.sin(t * 0.8 + index) * 0.05 * m, -Math.abs(Math.sin(a)) * r * 0.6 - 0.2);
    o.lookAt(camera.position);
    o.rotateZ(Math.sin(index * 2.1) * 0.25 + burn * 0.6);
  });
  return <mesh ref={mesh} geometry={geometry} material={material} />;
}

function MemoryFragments() {
  const memories = useMemories();
  const fontsRev = useGame((s) => s.fontsRev);
  const textures = useMemo(() => (fontsRev >= 0 ? memories.map(memoryTexture) : []), [memories, fontsRev]);
  useEffect(() => () => textures.forEach((t) => t.dispose()), [textures]);
  return (
    <>
      {SPOTS.map((spot, i) => (
        <Shard key={i} spot={spot} index={i} texture={textures[spot.memory]} />
      ))}
    </>
  );
}

export function FadingScene({ novaPos, scale }: { novaPos: [number, number, number]; scale: number }) {
  return (
    <>
      <FadedSky />
      <group position={novaPos} scale={scale}>
        <MemoryFragments />
      </group>
    </>
  );
}
