import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Exhibits } from '../exhibits/Exhibits';
import { FirstPerson } from '../player/FirstPerson';
import { useGame } from '../store/useGame';
import { Architecture } from '../world/Architecture';
import { WORLD_BOUNDS } from '../world/layout';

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
  return <points geometry={geo} material={material} />;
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
  const quality = useGame((s) => s.settings.quality);
  const dpr: [number, number] = quality === 'high' ? [1, 2] : quality === 'medium' ? [1, 1.5] : [0.75, 1];
  return (
    <Canvas
      className="!fixed inset-0"
      dpr={dpr}
      gl={{ antialias: quality !== 'low', powerPreference: 'high-performance' }}
      camera={{ fov: 70, near: 0.08, far: 140 }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.15;
      }}
      aria-label="CHRONOS 2046 museum 3D view"
    >
      <color attach="background" args={['#030409']} />
      <fog attach="fog" args={['#05060c', 18, quality === 'low' ? 60 : 85]} />
      <ProceduralEnvironment intensity={quality === 'low' ? 0.25 : 0.4} />
      <Architecture />
      <Exhibits />
      {quality !== 'low' && <Dust count={quality === 'high' ? 1600 : 700} />}
      <FirstPerson />
      <Precompile />
    </Canvas>
  );
}
