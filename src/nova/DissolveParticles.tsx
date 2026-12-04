import { useFrame } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import { useMotion } from '../exhibits/models';
import { novaDissolve } from './fx';

const vertex = /* glsl */ `
attribute float aSeed;
uniform float uTime;
uniform float uDissolve;
uniform float uScale;
varying float vAlpha;
float h(float n) { return fract(sin(n) * 43758.5453); }
void main() {
  float on = step(aSeed, uDissolve * 1.15);
  float life = fract(uTime * (0.16 + h(aSeed * 91.0) * 0.2) + h(aSeed * 17.0));
  vec3 dir = normalize(vec3(h(aSeed * 3.0) - 0.5, h(aSeed * 5.0) * 0.5 + 0.25, h(aSeed * 7.0) - 0.5));
  vec3 swirl = vec3(sin(uTime * 1.3 + aSeed * 40.0), 0.0, cos(uTime * 1.1 + aSeed * 30.0)) * 0.08;
  vec3 p = position + (dir * 0.9 + swirl) * life + vec3(0.0, life * life * 0.8, 0.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uScale * (1.0 - life * 0.55) / -mv.z;
  vAlpha = on * (1.0 - life) * smoothstep(0.0, 0.1, life);
}
`;

const fragment = /* glsl */ `
uniform vec3 uColor;
varying float vAlpha;
void main() {
  float a = smoothstep(0.5, 0.0, length(gl_PointCoord - 0.5)) * vAlpha;
  gl_FragColor = vec4(uColor * a, a);
}
`;

export function DissolveParticles({ count, children }: { count: number; children: ReactNode }) {
  const holder = useRef<THREE.Group>(null);
  const m = useMotion();
  const sampled = useRef('');
  const geometry = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    g.setAttribute('aSeed', new THREE.BufferAttribute(Float32Array.from({ length: count }, () => Math.random()), 1));
    return g;
  }, [count]);
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: vertex,
        fragmentShader: fragment,
        uniforms: { uTime: { value: 0 }, uDissolve: novaDissolve, uScale: { value: 1 }, uColor: { value: new THREE.Color('#cfe9ff') } },
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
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

  const sample = (root: THREE.Group) => {
    const meshes: THREE.Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && o.geometry.getAttribute('position')) meshes.push(o);
    });
    const key = meshes.map((x) => x.uuid).join();
    if (!meshes.length || key === sampled.current) return;
    sampled.current = key;
    root.updateWorldMatrix(true, true);
    const toLocal = root.matrixWorld.clone().invert();
    const weights = meshes.map((x) => {
      x.geometry.computeBoundingSphere();
      const s = new THREE.Vector3().setFromMatrixScale(x.matrixWorld);
      return ((x.geometry.boundingSphere?.radius ?? 1) * Math.max(s.x, s.y, s.z)) ** 2;
    });
    const total = weights.reduce((a, b) => a + b, 0) || 1;
    const pos = geometry.attributes.position as THREE.BufferAttribute;
    const p = new THREE.Vector3();
    let i = 0;
    meshes.forEach((mesh, j) => {
      const n = j === meshes.length - 1 ? count - i : Math.round((weights[j] / total) * count);
      const matrix = toLocal.clone().multiply(mesh.matrixWorld);
      const sampler = new MeshSurfaceSampler(mesh).build();
      for (let k = 0; k < n && i < count; k++, i++) {
        sampler.sample(p);
        p.applyMatrix4(matrix);
        pos.setXYZ(i, p.x, p.y, p.z);
      }
    });
    pos.needsUpdate = true;
  };

  useFrame(({ camera, size, gl }, dt) => {
    const root = holder.current;
    if (!root || novaDissolve.value < 0.001) return;
    sample(root);
    const fov = (camera as THREE.PerspectiveCamera).fov ?? 45;
    material.uniforms.uTime.value += dt * m;
    material.uniforms.uScale.value = (0.05 * size.height * gl.getPixelRatio()) / (2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2));
  });

  return (
    <>
      <group ref={holder}>{children}</group>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </>
  );
}
