import { PerformanceMonitor } from '@react-three/drei';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Exhibits } from '../exhibits/Exhibits';
import { useMedia } from '../hooks/useMedia';
import { FirstPerson } from '../player/FirstPerson';
import { useGame, useQuality, type EffectiveQuality } from '../store/useGame';
import { Architecture } from '../world/Architecture';
import { WORLD_BOUNDS } from '../world/layout';

const FOG: Record<string, string> = { lobby: '#05060c', health: '#02130e', energy: '#150b04', technology: '#050822', space: '#08051f' };
const LEVELS: EffectiveQuality[] = ['low', 'medium', 'high'];

function Atmosphere() {
  const { scene } = useThree();
  const target = useMemo(() => new THREE.Color(), []);
  useFrame((_, dt) => {
    const wing = useGame.getState().currentWing;
    target.set(FOG[wing ?? 'lobby']);
    const fog = scene.fog as THREE.Fog | null;
    if (fog) fog.color.lerp(target, 1 - Math.exp(-dt * 2));
    if (scene.background instanceof THREE.Color && fog) scene.background.copy(fog.color);
  });
  return null;
}

function Dust({ count }: { count: number }) {
  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = THREE.MathUtils.lerp(WORLD_BOUNDS.minX, WORLD_BOUNDS.maxX, Math.random());
      pos[i * 3 + 1] = Math.random() * 9;
      pos[i * 3 + 2] = THREE.MathUtils.lerp(WORLD_BOUNDS.minZ, WORLD_BOUNDS.maxZ, Math.random());
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }, [count]);
  const material = useMemo(
    () => new THREE.PointsMaterial({ color: '#f3cf7a', size: 0.035, transparent: true, opacity: 0.45, depthWrite: false, blending: THREE.AdditiveBlending }),
    [],
  );
  return <points geometry={geo} material={material} frustumCulled={false} />;
}

function ProceduralEnvironment({ intensity }: { intensity: number }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const env = pmrem.fromScene(room, 0.04).texture;
    scene.environment = env;
    room.dispose();
    pmrem.dispose();
    return () => {
      scene.environment = null;
      env.dispose();
    };
  }, [gl, scene]);
  useEffect(() => {
    scene.environmentIntensity = intensity;
  }, [scene, intensity]);
  return null;
}

function Precompile() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    gl.compile(scene, camera);
  }, [gl, scene, camera]);
  return null;
}

export default function MuseumScene() {
  const quality = useQuality();
  const auto = useGame((s) => s.settings.quality === 'auto');
  const panel = useGame((s) => s.panel);
  const small = useMedia('(max-width: 640px)');
  const covered = small && panel !== null && panel !== 'exhibit' && panel !== 'onboarding';
  const dpr: [number, number] = quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [0.75, 1];
  const step = (dir: 1 | -1) => {
    const s = useGame.getState();
    const i = LEVELS.indexOf(s.autoQuality) + dir;
    if (i >= 0 && i < LEVELS.length) s.setAutoQuality(LEVELS[i]);
  };
  return (
    <Canvas
      className="!fixed inset-0"
      dpr={dpr}
      frameloop={covered ? 'never' : 'always'}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ fov: 70, near: 0.08, far: 140 }}
      onCreated={({ gl }) => {
        if (new URLSearchParams(window.location.search).has('e2e')) Object.assign((window.__chronos ?? {}) as object, { gl });
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
        const el = gl.domElement;
        useGame.getState().setContextLost(false);
        el.addEventListener('webglcontextlost', (e) => {
          e.preventDefault();
          if (el.isConnected) useGame.getState().setContextLost(true);
        });
        el.addEventListener('webglcontextrestored', () => useGame.getState().setContextLost(false));
      }}
      aria-label="CHRONOS 2046"
    >
      {auto && <PerformanceMonitor flipflops={3} onDecline={() => step(-1)} onIncline={() => step(1)} />}
      <color attach="background" args={['#05060c']} />
      <fog attach="fog" args={['#05060c', 18, quality === 'low' ? 60 : 85]} />
      <ProceduralEnvironment intensity={quality === 'low' ? 0.25 : 0.4} />
      <Architecture />
      <Exhibits />
      {quality !== 'low' && <Dust count={quality === 'high' ? 1400 : 600} />}
      <Atmosphere />
      <FirstPerson />
      <Precompile />
    </Canvas>
  );
}
