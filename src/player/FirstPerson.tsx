import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import type { InteractData } from '../exhibits/Exhibits';
import { useGame } from '../store/useGame';
import { EYE_HEIGHT, PORTAL, SPAWN, roomAt } from '../world/layout';
import { interact, openPanelFromGame } from './actions';
import { isWalkable, step } from './collision';
import { askGate, cancelNav, isNavigating, updateNav } from './navigation';
import { input, player } from './playerState';
import { registerLockTarget, requestLock } from './pointerLock';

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
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);

  useEffect(() => {
    camera.rotation.order = 'YXZ';
    const el = gl.domElement;
    el.style.touchAction = 'none';
    registerLockTarget(el);

    const onLockChange = () => {
      const locked = document.pointerLockElement === el;
      const s = useGame.getState();
      s.setLocked(locked);
      if (!locked && s.settings.fps && exploring()) s.openPanel('pause');
    };
    const clampPitch = () => {
      player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch));
    };
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement !== el || !exploring()) return;
      const s = useGame.getState();
      const k = 0.0022 * s.settings.sensitivity;
      cancelNav();
      player.yaw -= e.movementX * k;
      player.pitch -= e.movementY * k * (s.settings.invertY ? -1 : 1);
      clampPitch();
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!exploring() || (e.pointerType === 'mouse' && e.button !== 0)) return;
      drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      if (e.pointerType === 'mouse' && useGame.getState().settings.fps && document.pointerLockElement !== el) requestLock();
    };
    const onPointerMove = (e: PointerEvent) => {
      const d = drag.current;
      if (!d || d.id !== e.pointerId || document.pointerLockElement === el || !exploring()) return;
      const dx = e.clientX - d.x;
      const dy = e.clientY - d.y;
      if (!d.moved && Math.hypot(dx, dy) < 6) return;
      d.moved = true;
      d.x = e.clientX;
      d.y = e.clientY;
      const s = useGame.getState();
      const k = 0.0042 * s.settings.sensitivity;
      cancelNav();
      player.yaw += dx * k;
      player.pitch += dy * k * (s.settings.invertY ? -1 : 1);
      clampPitch();
    };
    const onPointerUp = (e: PointerEvent) => {
      if (drag.current?.id === e.pointerId) drag.current = null;
    };
    const onClick = () => {
      if (exploring() && document.pointerLockElement === el) interact(useGame.getState().focus);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      const s = useGame.getState();
      if (s.screen !== 'museum') return;
      if (MOVE_KEYS.has(e.code)) {
        input.keys.add(e.code);
        if (exploring()) {
          if (!e.code.startsWith('Shift')) cancelNav();
          if (e.code.startsWith('Arrow')) e.preventDefault();
        }
      }
      if (e.repeat || !exploring()) return;
      if (e.code === 'KeyE' || e.code === 'Enter') interact(s.focus);
      else if (e.code === 'KeyJ') openPanelFromGame('journal');
      else if (e.code === 'KeyT') openPanelFromGame('timeline');
      else if (e.code === 'KeyM') openPanelFromGame('map');
      else if (e.code === 'KeyH') openPanelFromGame('help');
      else if (e.code === 'Escape' && document.pointerLockElement !== el) s.openPanel('pause');
    };
    const onKeyUp = (e: KeyboardEvent) => input.keys.delete(e.code);
    const onBlur = () => input.keys.clear();

    document.addEventListener('pointerlockchange', onLockChange);
    document.addEventListener('mousemove', onMouseMove);
    el.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);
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
      el.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('click', onClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      unsub();
      registerLockTarget(null);
      if (document.pointerLockElement === el) document.exitPointerLock();
    };
  }, [camera, gl]);

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.1);
    const s = useGame.getState();
    const persp = camera as THREE.PerspectiveCamera;
    const aspect = state.size.width / state.size.height;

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
      persp.fov = 70 + 40 * e;
      persp.updateProjectionMatrix();
      if (t >= 1) {
        travel.current = 0;
        player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
        persp.fov = 70;
        persp.updateProjectionMatrix();
        s.setScreen('ending');
      }
      return;
    }

    const baseFov = aspect < 1 ? Math.min(90, 70 + (1 - aspect) * 45) : 70;
    if (Math.abs(persp.fov - baseFov) > 0.01) {
      persp.fov = baseFov;
      persp.updateProjectionMatrix();
    }

    const navigating = isNavigating();
    if (navigating) updateNav(dt);

    if (exploring()) {
      if (!navigating) {
        if (input.lookX || input.lookY) {
          const k = 0.005 * s.settings.sensitivity;
          player.yaw -= input.lookX * k;
          player.pitch -= input.lookY * k * (s.settings.invertY ? -1 : 1);
          player.pitch = Math.max(-1.35, Math.min(1.35, player.pitch));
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
          const next = step({ x: player.x, z: player.z }, { x: (-sin * fwd + cos * strafe) * speed * dt, z: (-cos * fwd - sin * strafe) * speed * dt });
          // Walking into a wing waits at its threshold until the visitor agrees to enter.
          const into = roomAt(next.x, next.z)?.wing ?? null;
          const from = roomAt(player.x, player.z)?.wing ?? null;
          if (into && into !== from && s.gateOpen !== into) {
            if (!s.gate) askGate(into);
          } else {
            player.x = next.x;
            player.z = next.z;
            bob.current += dt * speed * 1.6;
          }
        }
      }
      input.lookX = input.lookY = 0;
      if (!isWalkable(player)) player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
    } else if (!navigating) {
      input.keys.clear();
    }

    const bobY = s.settings.reducedMotion || navigating ? 0 : Math.sin(bob.current) * 0.035;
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
      if (room?.id === 'lobby') s.setGateOpen(null);
      else if (room?.wing && room.wing !== s.gateOpen) s.setGateOpen(room.wing);
      if (!exploring() || navigating) {
        if (navigating) s.setFocus(null);
        return;
      }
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
