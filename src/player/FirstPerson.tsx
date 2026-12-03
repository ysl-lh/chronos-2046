import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { InteractData } from '../exhibits/Exhibits';
import { useGame } from '../store/useGame';
import { EYE_HEIGHT, PORTAL, SPAWN, roomAt } from '../world/layout';
import { interact, openPanelFromGame } from './actions';
import { isWalkable, step } from './collision';
import { input, player } from './playerState';
import { isTouchDevice, registerLockTarget, requestLock } from './pointerLock';

const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight']);

const exploring = () => {
  const s = useGame.getState();
  return s.screen === 'museum' && s.panel === null && !s.travelling;
};

export function FirstPerson() {
  const { camera, gl, scene } = useThree();
  const targets = useRef<THREE.Object3D[]>([]);
  const ray = useRef(new THREE.Raycaster());
  const frame = useRef(0);
  const bob = useRef(0);
  const travel = useRef(0);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    const el = gl.domElement;
    registerLockTarget(el);

    const onLockChange = () => {
      const locked = document.pointerLockElement === el;
      const s = useGame.getState();
      s.setLocked(locked);
      if (!locked && s.screen === 'museum' && s.panel === null && !s.travelling) s.openPanel('pause');
    };
    const onMouseMove = (e: MouseEvent) => {
      const s = useGame.getState();
      if (!exploring()) return;
      const locked = document.pointerLockElement === el;
      if (!locked && !drag.current) return;
      const k = 0.0022 * s.settings.sensitivity;
      player.yaw -= e.movementX * k;
      player.pitch -= e.movementY * k * (s.settings.invertY ? -1 : 1);
      player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch));
    };
    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0 || !exploring()) return;
      if (document.pointerLockElement !== el) {
        drag.current = { x: e.clientX, y: e.clientY };
        requestLock();
      }
    };
    const onMouseUp = () => {
      drag.current = null;
    };
    const onClick = () => {
      if (!exploring()) return;
      if (document.pointerLockElement === el || isTouchDevice()) interact(useGame.getState().focus);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const s = useGame.getState();
      if (s.screen !== 'museum') return;
      if (MOVE_KEYS.has(e.code)) {
        input.keys.add(e.code);
        if (exploring() && e.code.startsWith('Arrow')) e.preventDefault();
      }
      if (e.repeat) return;
      if (exploring()) {
        if (e.code === 'KeyE' || e.code === 'Enter') interact(s.focus);
        else if (e.code === 'KeyJ') openPanelFromGame('journal');
        else if (e.code === 'KeyT') openPanelFromGame('timeline');
        else if (e.code === 'KeyM') s.updateSettings({ minimap: !s.settings.minimap });
        else if (e.code === 'KeyH') openPanelFromGame('help');
        else if (e.code === 'Escape' && document.pointerLockElement !== el) s.openPanel('pause');
      }
    };
    const onKeyUp = (e: KeyboardEvent) => input.keys.delete(e.code);
    const onBlur = () => input.keys.clear();

    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouseMove);
    el.addEventListener('mousedown', onMouseDown);
    window.addEventListener('mouseup', onMouseUp);
    el.addEventListener('click', onClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    const unsub = useGame.subscribe((s, prev) => {
      if (s.panel && !prev.panel && document.pointerLockElement === el) document.exitPointerLock();
    });
    return () => {
      document.removeEventListener('pointerlockchange', onLockChange);
      document.removeEventListener('mousemove', onMouseMove);
      el.removeEventListener('mousedown', onMouseDown);
      window.removeEventListener('mouseup', onMouseUp);
      el.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      unsub();
      registerLockTarget(null);
      if (document.pointerLockElement === el) document.exitPointerLock();
    };
  }, [camera, gl]);

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = useGame.getState();

    if (s.travelling) {
      travel.current += Math.min(rawDt, 0.5) / (s.settings.reducedMotion ? 0.6 : 2.6);
      const t = Math.min(1, travel.current);
      const e = t * t * (3 - 2 * t);
      const dx = PORTAL.x - player.x;
      const dz = PORTAL.z - player.z;
      const targetYaw = Math.atan2(-dx, -dz);
      let dyaw = targetYaw - player.yaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      camera.position.set(player.x + dx * e, EYE_HEIGHT + (3.6 - EYE_HEIGHT) * e, player.z + dz * e);
      camera.rotation.set(player.pitch * (1 - e), player.yaw + dyaw * Math.min(1, e * 2), 0);
      if (camera instanceof THREE.PerspectiveCamera) {
        camera.fov = 70 + 40 * e;
        camera.updateProjectionMatrix();
      }
      if (t >= 1) {
        travel.current = 0;
        player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
        if (camera instanceof THREE.PerspectiveCamera) {
          camera.fov = 70;
          camera.updateProjectionMatrix();
        }
        s.setScreen('ending');
      }
      return;
    }

    if (exploring()) {
      if (input.lookX || input.lookY) {
        const k = 0.005 * s.settings.sensitivity;
        player.yaw -= input.lookX * k;
        player.pitch -= input.lookY * k * (s.settings.invertY ? -1 : 1);
        player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch));
        input.lookX = input.lookY = 0;
      }
      const k = input.keys;
      let fwd = (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0) - (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0);
      let strafe = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
      fwd += input.moveY;
      strafe += input.moveX;
      const len = Math.hypot(fwd, strafe);
      if (len > 1) {
        fwd /= len;
        strafe /= len;
      }
      if (len > 0.01) {
        const speed = k.has('ShiftLeft') || k.has('ShiftRight') ? 7.5 : 4.2;
        const sin = Math.sin(player.yaw);
        const cos = Math.cos(player.yaw);
        const dx = (-sin * fwd + cos * strafe) * speed * dt;
        const dz = (-cos * fwd - sin * strafe) * speed * dt;
        const next = step({ x: player.x, z: player.z }, { x: dx, z: dz });
        player.x = next.x;
        player.z = next.z;
        bob.current += dt * speed * 1.6;
      }
      if (!isWalkable(player)) player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
    } else {
      input.keys.clear();
    }

    const bobY = s.settings.reducedMotion ? 0 : Math.sin(bob.current) * 0.035;
    camera.position.set(player.x, EYE_HEIGHT + bobY, player.z);
    camera.rotation.set(player.pitch, player.yaw, 0);

    frame.current++;
    if (frame.current % 30 === 1) {
      const found: THREE.Object3D[] = [];
      scene.traverse((o) => {
        if (o.name === 'interact') found.push(o);
      });
      targets.current = found;
    }
    if (frame.current % 3 === 0) {
      const room = roomAt(player.x, player.z);
      s.setCurrentWing(room?.wing ?? null);
      if (!exploring()) return;
      ray.current.setFromCamera(new THREE.Vector2(0, 0), camera);
      ray.current.far = 7.5;
      const hit = ray.current.intersectObjects(targets.current, false)[0];
      const data = hit?.object.userData as InteractData | undefined;
      let focus: ReturnType<typeof useGame.getState>['focus'] = null;
      if (data && hit) {
        if (data.kind === 'portal') focus = { kind: 'portal' };
        else if (hit.distance < 4.8 && data.kind === 'exhibit' && data.id) focus = { kind: 'exhibit', id: data.id };
        else if (hit.distance < 4.8 && data.kind === 'quiz' && data.wing) focus = { kind: 'quiz', wing: data.wing };
      }
      s.setFocus(focus);
    }
  });

  return null;
}
