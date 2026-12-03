import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import * as THREE from 'three';
import { portalFragment, portalVertex } from '../shaders/portal';
import { G, mat } from '../world/materials';
import { useMotion } from '../exhibits/models';

interface Props {
  radius?: number;
  open?: number;
  particles?: number;
}

export function Portal({ radius = 2.6, open = 0, particles = 600 }: Props) {
  const m = useMotion();
  const rings = useRef<THREE.Group>(null);
  const dust = useRef<THREE.Points>(null);
  const openRef = useRef(open);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uOpen: { value: open },
      uSpeed: { value: 1 },
      uGold: { value: new THREE.Color('#d9a441') },
      uBlue: { value: new THREE.Color('#2a8fff') },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader: portalVertex,
        fragmentShader: portalFragment,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      }),
    [uniforms],
  );
  const dustGeo = useMemo(() => {
    const pos = new Float32Array(particles * 3);
    const seed = new Float32Array(particles);
    for (let i = 0; i < particles; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = radius * (0.9 + Math.random() * 1.4);
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.sin(a) * r;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
      seed[i] = Math.random();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    return g;
  }, [particles, radius]);
  const dustMat = useMemo(
    () => new THREE.PointsMaterial({ color: '#f3cf7a', size: 0.05, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true }),
    [],
  );

  useFrame((_, dt) => {
    openRef.current += (open - openRef.current) * Math.min(1, dt * 2);
    uniforms.uTime.value += dt * m;
    uniforms.uOpen.value = openRef.current;
    uniforms.uSpeed.value = 0.6 + openRef.current * 0.8;
    if (rings.current) {
      rings.current.children.forEach((c, i) => {
        c.rotation.z += dt * m * (i % 2 ? -0.25 : 0.35) * (1 + i * 0.3);
        c.rotation.x = Math.sin(uniforms.uTime.value * 0.3 + i) * 0.15 * (1 - openRef.current * 0.5);
      });
    }
    if (dust.current) dust.current.rotation.z -= dt * 0.12 * m;
  });

  return (
    <group>
      <mesh geometry={G.plane()} material={material} scale={radius * 2} />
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
      {particles > 0 && <points ref={dust} geometry={dustGeo} material={dustMat} />}
    </group>
  );
}
