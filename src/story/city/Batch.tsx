import { useLayoutEffect, useRef } from 'react';
import * as THREE from 'three';

export type V3 = [number, number, number];

export interface Item {
  p: V3;
  s: V3 | number;
  r?: V3;
}

export function writeItem(o: THREE.Object3D, it: Item) {
  o.position.set(...it.p);
  o.rotation.set(...(it.r ?? [0, 0, 0]));
  if (typeof it.s === 'number') o.scale.setScalar(it.s);
  else o.scale.set(...it.s);
  o.updateMatrix();
}

export function tileByInstance<T extends THREE.MeshStandardMaterial>(material: T, perX: number, perY: number): T {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
#ifdef USE_INSTANCING
  vec2 tile = vec2(length(instanceMatrix[0].xyz) * ${perX.toFixed(3)}, length(instanceMatrix[1].xyz) * ${perY.toFixed(4)});
  vMapUv *= tile;
  vEmissiveMapUv *= tile;
#endif`,
    );
  };
  material.customProgramCacheKey = () => `tile:${perX}:${perY}`;
  return material;
}

export function Batch({ geometry, material, items, shadows = false }: { geometry: THREE.BufferGeometry; material: THREE.Material; items: Item[]; shadows?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    items.forEach((it, i) => {
      writeItem(o, it);
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} castShadow={shadows} receiveShadow={shadows} />;
}
