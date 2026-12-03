import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Portal } from '../components/Portal';
import { useMotion } from '../exhibits/models';
import { useGame } from '../store/useGame';
import { useLoader } from './loader';

function Stars({ count }: { count: number }) {
  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(20 + Math.random() * 40);
      pos.set([v.x, v.y, v.z - 10], i * 3);
    }
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }, [count]);
  const material = useMemo(() => new THREE.PointsMaterial({ color: '#cfd8ff', size: 0.08, transparent: true, opacity: 0.8, depthWrite: false }), []);
  return <points geometry={geo} material={material} />;
}

function Rig() {
  const m = useMotion();
  useFrame(({ camera, clock, pointer }) => {
    const t = clock.elapsedTime * m;
    camera.position.x += (pointer.x * 0.6 * m + Math.sin(t * 0.2) * 0.3 - camera.position.x) * 0.03;
    camera.position.y += (pointer.y * 0.4 * m + Math.cos(t * 0.15) * 0.2 - camera.position.y) * 0.03;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

function Ready() {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    gl.compile(scene, camera);
    const id = requestAnimationFrame(() => useLoader.getState().mark('shaders'));
    return () => cancelAnimationFrame(id);
  }, [gl, scene, camera]);
  return null;
}

function Placed({ children }: { children: React.ReactNode }) {
  const viewport = useThree((s) => s.viewport);
  const wide = viewport.aspect > 1.25;
  return (
    <group rotation={[0.1, wide ? 0.15 : -0.25, 0]} position={wide ? [-viewport.width * 0.17, -0.2, -2] : [0, 1.3, -2]} scale={wide ? 1.15 : 0.8}>
      {children}
    </group>
  );
}

export default function IntroScene() {
  const quality = useGame((s) => s.settings.quality);
  return (
    <Canvas
      className="!fixed inset-0"
      dpr={quality === 'high' ? [1, 2] : [1, 1.5]}
      camera={{ position: [0, 0, 11], fov: 50 }}
      gl={{ antialias: true }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
      aria-hidden="true"
    >
      <color attach="background" args={['#020308']} />
      <fog attach="fog" args={['#020308', 12, 60]} />
      <Placed>
        <Portal radius={1.9} open={0.2} particles={quality === 'low' ? 400 : 1400} />
      </Placed>
      <Stars count={quality === 'low' ? 800 : 2500} />
      <Rig />
      <Ready />
    </Canvas>
  );
}
