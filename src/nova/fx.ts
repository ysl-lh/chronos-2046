import type * as THREE from 'three';

export const novaDissolve = { value: 0 };

export const dissolvedRestore = (restore: number) => Math.min(restore, 1 - novaDissolve.value * 0.7);

export const eyeLight = () => 1 - novaDissolve.value * 0.55;

const NOISE = /* glsl */ `
uniform float uDissolve;
varying vec3 vDissolvePos;
float dHash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float dNoise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(dHash(i), dHash(i + vec3(1.0, 0.0, 0.0)), f.x), mix(dHash(i + vec3(0.0, 1.0, 0.0)), dHash(i + vec3(1.0, 1.0, 0.0)), f.x), f.y),
    mix(mix(dHash(i + vec3(0.0, 0.0, 1.0)), dHash(i + vec3(1.0, 0.0, 1.0)), f.x), mix(dHash(i + vec3(0.0, 1.0, 1.0)), dHash(i + vec3(1.0, 1.0, 1.0)), f.x), f.y),
    f.z);
}
`;

export function dissolvable<T extends THREE.Material>(material: T, frequency = 9, strength = 1): T {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uDissolve = novaDissolve;
    shader.vertexShader = `varying vec3 vDissolvePos;\n${shader.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>\n  vDissolvePos = transformed;')}`;
    shader.fragmentShader = `${NOISE}\n${shader.fragmentShader
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
  float dN = dNoise(vDissolvePos * ${frequency.toFixed(1)}) * 0.7 + dNoise(vDissolvePos * ${(frequency * 2.7).toFixed(1)}) * 0.3;
  float dCut = uDissolve * ${(0.6 * strength).toFixed(3)};
  if (dN < dCut) discard;
  float dEdge = smoothstep(dCut + 0.07, dCut, dN) * step(0.001, uDissolve);`,
      )
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n  gl_FragColor.rgb += vec3(0.65, 0.85, 1.0) * dEdge * 1.6;')}`;
  };
  material.customProgramCacheKey = () => `nova-dissolve-${frequency}-${strength}`;
  return material;
}
