import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { haloFragment, portalFragment, portalVertex, vortexFragment, vortexVertex } from '../shaders/portal';
import { G, mat } from '../world/materials';
import { useMotion } from '../exhibits/models';

interface Props {
  radius?: number;
  open?: number;
  particles?: number;
}

const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending } as const;

function vortexGeometry(count: number) {
  const seed = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) seed.set([Math.random() * Math.PI * 2, Math.random(), Math.random(), Math.random()], i * 4);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  g.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  return g;
}

export function Portal({ radius = 2.6, open = 0, particles = 600 }: Props) {
  const m = useMotion();
  const rings = useRef<THREE.Group>(null);
  const openRef = useRef(open);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpen: { value: open },
      uSpeed: { value: 1 },
      uRadius: { value: radius },
      uPx: { value: 400 },
      uGold: { value: new THREE.Color('#e0aa45') },
      uBlue: { value: new THREE.Color('#2f8cff') },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const r = useMemo(
    () => ({
      disc: new THREE.ShaderMaterial({ uniforms, vertexShader: portalVertex, fragmentShader: portalFragment, side: THREE.DoubleSide, ...additive }),
      halo: new THREE.ShaderMaterial({ uniforms, vertexShader: portalVertex, fragmentShader: haloFragment, side: THREE.DoubleSide, toneMapped: false, fog: false, ...additive }),
      dust: new THREE.ShaderMaterial({ uniforms, vertexShader: vortexVertex, fragmentShader: vortexFragment, toneMapped: false, ...additive }),
    }),
    [uniforms],
  );
  const dustGeo = useMemo(() => vortexGeometry(particles), [particles]);
  useEffect(() => () => Object.values(r).forEach((x) => x.dispose()), [r]);
  useEffect(() => () => dustGeo.dispose(), [dustGeo]);

  useFrame(({ gl }, dt) => {
    openRef.current += (open - openRef.current) * Math.min(1, dt * 2);
    uniforms.uTime.value += dt * m;
    uniforms.uOpen.value = openRef.current;
    uniforms.uSpeed.value = 0.55 + openRef.current * 0.8;
    uniforms.uRadius.value = radius;
    uniforms.uPx.value = gl.domElement.height * 0.5;
    if (rings.current) {
      rings.current.children.forEach((c, i) => {
        c.rotation.z += dt * m * (i % 2 ? -0.25 : 0.35) * (1 + i * 0.3);
        c.rotation.x = Math.sin(uniforms.uTime.value * 0.3 + i) * 0.15 * (1 - openRef.current * 0.5);
      });
    }
  });

  return (
    <group>
      <mesh geometry={G.plane()} material={r.halo} position-z={-0.08} scale={radius * 4.4} />
      <mesh geometry={G.plane()} material={r.disc} scale={radius * 2} />
      <group ref={rings}>
        {[1.04, 1.12, 1.22].map((s, i) => (
          <mesh key={s} geometry={G.ring(radius * s, i === 0 ? 0.045 : 0.018)} material={i === 1 ? mat.holoGlow() : mat.goldGlow()} />
        ))}
        <group scale={radius * 1.32}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i / 12) * Math.PI * 2;
            return <mesh key={i} geometry={G.box()} material={mat.gold()} position={[Math.cos(a), Math.sin(a), 0]} rotation-z={a} scale={[0.06, 0.02, 0.02]} />;
          })}
        </group>
      </group>
      {particles > 0 && <points geometry={dustGeo} material={r.dust} frustumCulled={false} />}
    </group>
  );
}
