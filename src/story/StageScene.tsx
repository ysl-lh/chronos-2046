import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useVoice } from '../audio/voice';
import { Portal } from '../components/Portal';
import { EXHIBIT_BY_ID } from '../data/exhibits';
import { MODELS, useMotion } from '../exhibits/models';
import { Nova } from '../nova/Nova';
import { useGame, useQuality } from '../store/useGame';
import { G } from '../world/materials';
import { ProceduralEnvironment } from '../world/ProceduralEnvironment';
import { Arrival } from './city/Arrival';
import { City2046 } from './city/City2046';
import { ERAS, type EraId } from './eras';
import { clampStep, STORY } from './script';
import { Bedroom, roomShot } from './room/Bedroom';
import { novaState } from './state';
import { TimeTunnel } from './tunnel/TimeTunnel';

const ease = (dt: number, speed = 2) => 1 - Math.exp(-dt * speed);

function Atmosphere({ era }: { era: EraId }) {
  const { scene, gl } = useThree();
  const ambient = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.PointLight>(null);
  const target = useMemo(() => ({ sky: new THREE.Color(), fog: new THREE.Color(), light: new THREE.Color() }), []);
  useFrame((_, dt) => {
    const e = ERAS[era];
    const k = ease(dt, 1.5);
    target.sky.set(e.sky);
    target.fog.set(e.fog);
    target.light.set(e.light);
    if (scene.background instanceof THREE.Color) scene.background.lerp(target.sky, k);
    if (scene.fog instanceof THREE.Fog) scene.fog.color.lerp(target.fog, k);
    const room = era === 'night';
    if (ambient.current) {
      ambient.current.color.lerp(target.light, k);
      ambient.current.intensity += ((room ? 0.06 : 0.55) - ambient.current.intensity) * k;
    }
    if (key.current) {
      key.current.color.lerp(target.light, k);
      key.current.intensity += ((room ? 0 : 30) - key.current.intensity) * k;
    }
    gl.toneMappingExposure += (e.exposure - gl.toneMappingExposure) * k;
  });
  return (
    <>
      <ambientLight ref={ambient} intensity={0.55} />
      <pointLight ref={key} position={[2, 3, 4]} intensity={30} distance={20} />
    </>
  );
}

function Particles({ era, count }: { era: EraId; count: number }) {
  const m = useMotion();
  const color = useMemo(() => new THREE.Color(), []);
  const geo = useMemo(() => {
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) pos.set([(Math.random() - 0.5) * 24, (Math.random() - 0.5) * 14, -Math.random() * 18], i * 3);
    return new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(pos, 3));
  }, [count]);
  const material = useMemo(() => new THREE.PointsMaterial({ size: 0.06, transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending }), []);
  const rise = useRef(0);
  useEffect(() => () => {
    geo.dispose();
    material.dispose();
  }, [geo, material]);
  useFrame((_, dt) => {
    const e = ERAS[era];
    color.set(e.particles);
    material.color.lerp(color, ease(dt));
    material.opacity += ((era === 'night' || era === 'portal' ? 0 : era === 'future' ? 0.3 : 0.75) - material.opacity) * ease(dt);
    rise.current += (e.rise - rise.current) * ease(dt);
    const a = geo.attributes.position as THREE.BufferAttribute;
    const step = rise.current * dt * 6 * m;
    for (let i = 0; i < count; i++) {
      let y = a.getY(i) + step * (0.5 + (i % 7) / 7);
      if (y > 7) y = -7;
      else if (y < -7) y = 7;
      a.setY(i, y);
    }
    a.needsUpdate = true;
  });
  return <points geometry={geo} material={material} frustumCulled={false} />;
}

function Gate({ era, particles }: { era: EraId; particles: number }) {
  const group = useRef<THREE.Group>(null);
  const open = era === 'portal' ? 0 : ERAS[era].portal;
  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    const s = THREE.MathUtils.lerp(g.scale.x, open > 0 ? 0.6 + open * 0.6 : 0.001, ease(dt, 1.8));
    g.scale.setScalar(s);
    g.visible = s > 0.01;
  });
  return (
    <group ref={group} position={[0, 0.4, -5]} scale={0.001}>
      <Portal radius={2.4} open={open} particles={particles} />
    </group>
  );
}

function Seed() {
  const ref = useRef<THREE.Mesh>(null);
  const m = useMotion();
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f3cf7a', wireframe: true, transparent: true, opacity: 0.7, toneMapped: false }), []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * m;
    if (!ref.current) return;
    ref.current.rotation.set(t * 0.4, t * 0.6, 0);
    ref.current.scale.setScalar(0.55 + Math.sin(t * 2) * 0.05);
    material.opacity = 0.45 + Math.sin(t * 3) * 0.2;
  });
  return <mesh ref={ref} geometry={G.ico(1)} material={material} />;
}

function Burst() {
  const ref = useRef<THREE.Mesh>(null);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f3cf7a', transparent: true, toneMapped: false }), []);
  useEffect(() => () => material.dispose(), [material]);
  useFrame((_, dt) => {
    const r = ref.current;
    if (!r || !r.visible) return;
    r.scale.multiplyScalar(1 + dt * 2.2);
    material.opacity = Math.max(0, material.opacity - dt * 0.9);
    if (material.opacity <= 0) r.visible = false;
  });
  return <mesh ref={ref} geometry={G.torus(0.02, 64)} material={material} scale={0.4} />;
}

function Showcase({ id, revealed }: { id: string; revealed: boolean }) {
  const grow = useRef<THREE.Group>(null);
  const m = useMotion();
  const Model = MODELS[EXHIBIT_BY_ID[id].model];
  useFrame((_, dt) => {
    const g = grow.current;
    if (!g) return;
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, revealed ? 1 : 0.001, ease(dt, 2.5)));
    g.rotation.y += dt * 0.25 * m;
  });
  return (
    <group>
      {!revealed && <Seed />}
      {revealed && <Burst />}
      <group ref={grow} scale={0.001}>
        <Model />
      </group>
    </group>
  );
}

function Layout({ onScreen }: { onScreen: () => void }) {
  const step = useGame((s) => clampStep(s.progress.story));
  const discovered = useGame((s) => s.progress.discovered);
  const speaking = useVoice((s) => s.speaking);
  const viewport = useThree((s) => s.viewport);
  const beat = STORY[step];
  const nova = novaState(step, discovered);
  const wide = viewport.aspect > 1.1;
  const { width: w, height: h } = viewport;
  const novaPos: [number, number, number] = wide ? [beat.exhibit ? -w * 0.2 : -w * 0.1, h * 0.16, 0] : [beat.exhibit ? -w * 0.24 : 0, h * 0.25, 0];
  const showPos: [number, number, number] = wide ? [w * 0.17, h * 0.13, -0.5] : [w * 0.2, h * 0.24, -0.5];
  const scale = wide ? Math.min(1, h / 6) : Math.min(0.8, w / 5);
  return (
    <>
      {nova.visible && (
        <group position={novaPos} scale={scale}>
          <Arrival play={beat.id === 'meet'}>
            <Nova emotion={nova.emotion} restore={nova.restore} speaking={speaking} />
          </Arrival>
        </group>
      )}
      {beat.era === 'portal' && <TimeTunnel key={beat.id} dir={beat.id === 'farewell' ? -1 : 1} />}
      {beat.era === 'future' && <City2046 beat={beat.id} />}
      {beat.era === 'night' && <Bedroom awake={beat.special === 'prompt'} onScreen={onScreen} />}
      {beat.exhibit && (
        <group position={showPos} scale={scale * 0.75}>
          <Showcase key={beat.exhibit} id={beat.exhibit} revealed={!beat.discover || discovered.includes(beat.exhibit)} />
        </group>
      )}
    </>
  );
}

function Rig({ era }: { era: EraId }) {
  const m = useMotion();
  const beat = useGame((s) => STORY[clampStep(s.progress.story)]);
  const look = useRef(new THREE.Vector3(0, 0.3, 0));
  const goal = useMemo(() => ({ pos: new THREE.Vector3(), look: new THREE.Vector3() }), []);
  const since = useRef(0);
  const arrived = useRef(Infinity);
  const prevEra = useRef(era);
  const camera = useThree((s) => s.camera);
  useEffect(() => {
    since.current = 0;
  }, [beat.id]);
  useEffect(() => {
    if (era === 'future' && prevEra.current === 'portal' && m === 1) {
      arrived.current = 0;
      camera.position.set(0, 2.8, 12.5);
      look.current.set(0, 1.6, 0);
    }
    prevEra.current = era;
  }, [era, camera, m]);
  useFrame(({ camera, clock, pointer, size }, dt) => {
    const t = clock.elapsedTime * m;
    const cam = camera as THREE.PerspectiveCamera;
    let fov = 45;
    let k = 0.03;
    if (era === 'night') {
      since.current += dt * m;
      const shot = roomShot(beat.special === 'prompt', size.width / size.height);
      goal.look.set(...shot.look);
      goal.pos.set(...shot.pos).lerp(goal.look, (1 - Math.exp(-since.current / 9)) * 0.12);
      goal.pos.x += pointer.x * 0.08 * m + Math.sin(t * 0.25) * 0.04;
      goal.pos.y += pointer.y * 0.05 * m + Math.cos(t * 0.2) * 0.025;
      fov = shot.fov;
      k = ease(dt, 1.4);
    } else {
      goal.pos.set(pointer.x * 0.3 * m + Math.sin(t * 0.2) * 0.15, 0.4 + pointer.y * 0.2 * m + Math.cos(t * 0.15) * 0.1, 7);
      goal.look.set(0, 0.3, 0);
      if (era === 'future') {
        arrived.current += dt;
        k = ease(dt, 0.25 + 1.55 * THREE.MathUtils.smootherstep(arrived.current, 0, 7));
      }
    }
    camera.position.lerp(goal.pos, k);
    look.current.lerp(goal.look, k);
    camera.lookAt(look.current);
    if (era === 'portal') camera.rotateZ(Math.sin(t * 0.35) * 0.08 + Math.sin(t * 1.7) * 0.01);
    if (Math.abs(cam.fov - fov) > 0.01) {
      cam.fov += (fov - cam.fov) * k;
      cam.updateProjectionMatrix();
    }
  });
  return null;
}

export default function StageScene({ era, onScreen }: { era: EraId; onScreen: () => void }) {
  const quality = useQuality();
  return (
    <Canvas
      className="!fixed inset-0"
      dpr={quality === 'high' ? [1, 2] : [1, 1.5]}
      camera={era === 'night' ? { position: [1.6, 1.6, 2.9], fov: 45 } : { position: [0, 0.4, 7], fov: 45 }}
      shadows={quality !== 'low'}
      gl={{ antialias: quality !== 'low' }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
      }}
      aria-hidden="true"
    >
      <color attach="background" args={[ERAS[era].sky]} />
      <fog attach="fog" args={[ERAS[era].fog, 8, 30]} />
      <ProceduralEnvironment intensity={0.45} />
      <Atmosphere era={era} />
      <Particles era={era} count={quality === 'low' ? 500 : 1500} />
      <Gate era={era} particles={quality === 'low' ? 300 : 900} />
      <Layout onScreen={onScreen} />
      <Rig era={era} />
    </Canvas>
  );
}
