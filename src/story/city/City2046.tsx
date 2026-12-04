import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import * as THREE from 'three';
import { useQuality } from '../../store/useGame';
import type { BeatId } from '../script';
import { FOCUS, SUN_DIR } from './data';
import { Greenery } from './Greenery';
import { Holograms } from './Holograms';
import { Life } from './Life';
import { Skyline } from './Skyline';
import { Sky } from './Sky';
import { Spires } from './Spires';
import { Transit } from './Transit';
import { Waterfront } from './Waterfront';

const FOG_NEAR = 24;
const FOG_FAR = 125;
const DENSITY = { low: 0.5, medium: 0.75, high: 1 } as const;
const sunPos = new THREE.Vector3(...SUN_DIR).normalize().multiplyScalar(60);

function FogRange() {
  const fog = useThree((s) => s.scene.fog);
  useLayoutEffect(() => {
    if (!(fog instanceof THREE.Fog)) return;
    const { near, far } = fog;
    fog.near = FOG_NEAR;
    fog.far = FOG_FAR;
    return () => {
      fog.near = near;
      fog.far = far;
    };
  }, [fog]);
  return null;
}

export function City2046({ beat }: { beat: BeatId }) {
  const density = DENSITY[useQuality()];
  return (
    <group>
      <FogRange />
      <hemisphereLight args={['#a9c8f0', '#b07a4c', 0.4]} />
      <directionalLight position={sunPos} intensity={1.7} color="#ffc283" />
      <directionalLight position={[18, 26, 40]} intensity={0.55} color="#a8cfff" />
      <Waterfront fogNear={FOG_NEAR} fogFar={FOG_FAR} />
      <Skyline density={density} />
      <Spires density={density} />
      <Sky density={density} />
      <Greenery density={density} />
      <Transit />
      <Life />
      <Holograms focus={FOCUS[beat] ?? null} />
    </group>
  );
}
