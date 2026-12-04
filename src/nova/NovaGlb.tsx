import { useAnimations } from '@react-three/drei';
import { useFrame, useLoader } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { EMOTIONS, presence, type NovaProps } from './emotion';
import { dissolvable, dissolvedRestore, eyeLight } from './fx';

const findClip = (names: string[], wanted: string) => names.find((n) => n.toLowerCase() === wanted.toLowerCase());

export default function NovaGlb({ url, emotion, restore, speaking }: NovaProps & { url: string }) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useLoader(GLTFLoader, url);
  const { actions, names } = useAnimations(animations, group);
  const materials = useMemo(() => {
    const list: THREE.MeshStandardMaterial[] = [];
    scene.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      const own = (Array.isArray(o.material) ? o.material : [o.material]).map((mat: THREE.Material) => {
        const c = dissolvable(mat.clone(), 9, /glow|eye/i.test(mat.name) ? 0.25 : 1);
        c.transparent = true;
        return c;
      });
      o.material = Array.isArray(o.material) ? own : own[0];
      own.forEach((c) => c instanceof THREE.MeshStandardMaterial && list.push(c));
    });
    return list;
  }, [scene]);
  const glow = useMemo(() => materials.filter((mat) => /glow/i.test(mat.name)), [materials]);
  const color = useMemo(() => new THREE.Color(), []);

  useEffect(() => {
    const clip = findClip(names, EMOTIONS[emotion].clip) ?? findClip(names, 'Idle') ?? names[0];
    const action = clip ? actions[clip] : null;
    action?.reset().fadeIn(0.4).play();
    return () => void action?.fadeOut(0.4);
  }, [emotion, actions, names]);

  useEffect(() => {
    const clip = findClip(names, 'Talk');
    const action = clip ? actions[clip] : null;
    if (!action) return;
    if (speaking) action.reset().fadeIn(0.2).play();
    else action.fadeOut(0.3);
  }, [speaking, actions, names]);

  useFrame(({ clock }) => {
    const style = EMOTIONS[emotion];
    const r = dissolvedRestore(restore);
    const p = presence(r);
    const flicker = r < 0.6 && Math.sin(clock.elapsedTime * 23) > 0.6 + r * 0.6 ? 0.3 : 1;
    for (const mat of materials) mat.opacity = p * flicker;
    color.set(style.color);
    for (const mat of glow) {
      mat.emissive.copy(color);
      mat.emissiveIntensity = style.glow * p * flicker * eyeLight();
    }
  });

  return <primitive ref={group} object={scene} />;
}
