import { useAnimations } from '@react-three/drei';
import { useFrame, useLoader, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { useMotion } from '../exhibits/models';
import { EMOTIONS, presence, type NovaProps } from './emotion';
import { dissolvable, dissolvedRestore, eyeLight, novaDissolve } from './fx';
import { clipFor, findClip, fit, TALK_CLIP } from './rig';

const SOFT = /glow|eye|oeil|pupille|reflet/i;
const SHELL = /coque/i;

interface Tuned {
  mat: THREE.MeshStandardMaterial;
  opacity: number;
  emissive: number;
}

function prepare(source: THREE.Object3D) {
  const root = clone(source);
  const all: THREE.Material[] = [];
  root.traverse((o) => {
    if (o instanceof THREE.Mesh) all.push(...(Array.isArray(o.material) ? o.material : [o.material]));
  });
  const shell = all.find((mat) => SHELL.test(mat.name));
  const tuned: Tuned[] = [];
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    const own = (Array.isArray(o.material) ? o.material : [o.material]).map((mat: THREE.Material) => {
      const base = !mat.name && shell ? shell : mat;
      const c = dissolvable(base.clone(), 9, SOFT.test(base.name) ? 0.25 : 1);
      c.transparent = true;
      if (c instanceof THREE.MeshStandardMaterial) tuned.push({ mat: c, opacity: c.opacity, emissive: c.emissiveIntensity });
      return c;
    });
    o.material = Array.isArray(o.material) ? own : own[0];
  });
  const box = new THREE.Box3().setFromObject(root);
  return { root, tuned, glow: tuned.filter((t) => /glow/i.test(t.mat.name)), box };
}

export default function NovaGlb({ url, emotion, restore, speaking }: NovaProps & { url: string }) {
  const float = useRef<THREE.Group>(null);
  const { scene, animations } = useLoader(GLTFLoader, url);
  const model = useMemo(() => prepare(scene), [scene]);
  useEffect(() => () => model.tuned.forEach((t) => t.mat.dispose()), [model]);
  const { actions, names, mixer } = useAnimations(animations, model.root);
  const portrait = useThree((s) => s.viewport.aspect <= 1.1);
  const frame = useMemo(() => fit(model.box.min, model.box.max, portrait), [model, portrait]);
  const m = useMotion();
  const tint = useMemo(() => new THREE.Color(EMOTIONS.calm.color), []);
  const target = useMemo(() => new THREE.Color(), []);
  const last = useRef(restore);
  const recall = useRef(0);

  const base = clipFor(names, emotion);
  useEffect(() => {
    const action = base ? actions[base] : null;
    action?.reset().fadeIn(0.5).play();
    return () => void action?.fadeOut(0.5);
  }, [base, actions]);

  const talk = findClip(names, TALK_CLIP);
  useEffect(() => {
    const action = talk ? actions[talk] : null;
    if (!action) return;
    if (speaking) action.reset().setEffectiveWeight(0.8).fadeIn(0.25).play();
    else action.fadeOut(0.35);
  }, [speaking, talk, actions]);

  useEffect(() => {
    if (restore > last.current + 0.01) recall.current = 1;
    last.current = restore;
  }, [restore]);

  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime;
    const style = EMOTIONS[emotion];
    const d = novaDissolve.value;
    const r = dissolvedRestore(restore);
    const p = presence(r);
    const flicker = r < 0.6 && Math.sin(t * 23) * Math.sin(t * 7.3) > 0.55 + r * 0.6 ? 0.25 : 1;
    const k = 1 - Math.exp(-dt * (d > 0 ? 0.8 : 4));
    recall.current = Math.max(0, recall.current - dt * 0.7);
    mixer.timeScale = (0.5 + 0.5 * m) * (0.55 + 0.45 * p) * (1 - d * 0.6) + recall.current * 0.4;
    tint.lerp(target.set(style.color), k);
    const voice = speaking ? 0.8 + Math.abs(Math.sin(t * 14)) * 0.45 : 1;
    for (const { mat, opacity } of model.tuned) mat.opacity = opacity * p * flicker;
    for (const { mat, emissive } of model.glow) {
      mat.emissive.copy(tint);
      mat.emissiveIntensity = emissive * (style.glow / EMOTIONS.calm.glow) * p * flicker * voice * eyeLight() * (1 + recall.current * 0.8);
      mat.opacity = Math.max(mat.opacity, d * 0.6);
    }
    if (float.current) {
      float.current.position.y = Math.sin(t * 1.6 * style.bob * m) * 0.05 * m;
      float.current.rotation.z += (style.tilt * 0.5 - float.current.rotation.z) * k;
    }
  });

  return (
    <group ref={float}>
      <group position={frame.offset} scale={frame.scale}>
        <primitive object={model.root} />
      </group>
    </group>
  );
}
