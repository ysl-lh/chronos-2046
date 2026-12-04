import { useFrame } from '@react-three/fiber';
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import type { WingId } from '../data/types';
import { signTexture } from '../exhibits/label';
import { useMotion } from '../exhibits/models';
import { useContent, useLang, useT } from '../i18n';
import { goToPoint } from '../player/actions';
import { useGame, useQuality, type EffectiveQuality } from '../store/useGame';
import { useCull } from '../utils/cull';
import { holoFragment, holoVertex } from '../shaders/portal';
import { DOOR_WIDTH, LOBBY_COLUMNS, LOBBY_HALF, ROOMS, WALLS, WING_DIRS, wingFrame, type Room } from './layout';
import { G, mat } from './materials';
import { getTexture, type Pattern } from './textures';

type ThemeKey = 'lobby' | 'corridor' | WingId;

export const THEMES: Record<ThemeKey, { floor: Pattern; repeat: number; wall: string; trim: string; light: string; ceiling: string }> = {
  lobby: { floor: 'atrium', repeat: 10, wall: '#0b0d14', trim: '#f3cf7a', light: '#ffcf8a', ceiling: '#06070b' },
  corridor: { floor: 'corridor', repeat: 4, wall: '#0a0c12', trim: '#d9a441', light: '#ffd9a0', ceiling: '#05060a' },
  health: { floor: 'hex', repeat: 6, wall: '#08130f', trim: '#3fe0c0', light: '#6fffd8', ceiling: '#04100c' },
  energy: { floor: 'sand', repeat: 5, wall: '#160e07', trim: '#ffb84a', light: '#ffb060', ceiling: '#100a05' },
  technology: { floor: 'circuit', repeat: 5, wall: '#070a18', trim: '#6f7bff', light: '#7f9bff', ceiling: '#04060f' },
  space: { floor: 'stars', repeat: 3, wall: '#07061a', trim: '#b9a7ff', light: '#a898ff', ceiling: '#030309' },
};

const themeOf = (r: Room): ThemeKey => (r.id === 'lobby' ? 'lobby' : r.wing ? r.wing : 'corridor');

function Floors() {
  const floors = useMemo(
    () =>
      ROOMS.map((r) => {
        const theme = THEMES[themeOf(r)];
        const w = r.maxX - r.minX;
        const d = r.maxZ - r.minZ;
        const tex = getTexture(theme.floor, 1).clone();
        tex.repeat.set((w / 26) * theme.repeat, (d / 26) * theme.repeat);
        tex.needsUpdate = true;
        const material = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, metalness: 0.6 });
        return { r, theme, w, d, material };
      }),
    [],
  );
  useEffect(
    () => () => floors.forEach((f) => {
      f.material.map?.dispose();
      f.material.dispose();
    }),
    [floors],
  );
  return (
    <>
      {floors.map(({ r, theme, w, d, material }) => (
        <group key={r.id}>
          <mesh
            rotation-x={-Math.PI / 2}
            position={[(r.minX + r.maxX) / 2, 0, (r.minZ + r.maxZ) / 2]}
            scale={[w, d, 1]}
            geometry={G.plane()}
            material={material}
            onClick={(e) => {
              if (e.delta > 8) return;
              e.stopPropagation();
              goToPoint(e.point.x, e.point.z);
            }}
          />
          {r.wing !== 'space' && (
            <mesh rotation-x={Math.PI / 2} position={[(r.minX + r.maxX) / 2, r.height, (r.minZ + r.maxZ) / 2]} scale={[w, d, 1]} geometry={G.plane()} material={mat.standard(theme.ceiling, 0.9, 0.2)} />
          )}
        </group>
      ))}
    </>
  );
}

function Walls() {
  const byTheme = useMemo(() => {
    const groups = new Map<ThemeKey, { walls: THREE.Matrix4[]; trims: THREE.Matrix4[]; pilasters: THREE.Matrix4[] }>();
    for (const w of WALLS) {
      const room = ROOMS.find((r) => r.id === w.room)!;
      const key = themeOf(room);
      if (!groups.has(key)) groups.set(key, { walls: [], trims: [], pilasters: [] });
      const g = groups.get(key)!;
      const sx = w.maxX - w.minX;
      const sz = w.maxZ - w.minZ;
      const cx = (w.minX + w.maxX) / 2;
      const cz = (w.minZ + w.maxZ) / 2;
      const h = room.height;
      const q = new THREE.Quaternion();
      g.walls.push(new THREE.Matrix4().compose(new THREE.Vector3(cx, h / 2, cz), q, new THREE.Vector3(sx, h, sz)));
      const inward = w.side === 'n' ? [0, 1] : w.side === 's' ? [0, -1] : w.side === 'w' ? [1, 0] : [-1, 0];
      const off = 0.27;
      const horizontal = w.side === 'n' || w.side === 's';
      const len = horizontal ? sx : sz;
      g.trims.push(
        new THREE.Matrix4().compose(new THREE.Vector3(cx + inward[0] * off, 0.08, cz + inward[1] * off), q, new THREE.Vector3(horizontal ? len : 0.04, 0.04, horizontal ? 0.04 : len)),
        new THREE.Matrix4().compose(new THREE.Vector3(cx + inward[0] * off, h - 0.4, cz + inward[1] * off), q, new THREE.Vector3(horizontal ? len : 0.03, 0.03, horizontal ? 0.03 : len)),
      );
      if (room.id.startsWith('corridor')) continue;
      const count = Math.floor(len / 4);
      for (let i = 1; i < count; i++) {
        const t = (horizontal ? w.minX : w.minZ) + (i * len) / count;
        const px = horizontal ? t : cx + inward[0] * 0.35;
        const pz = horizontal ? cz + inward[1] * 0.35 : t;
        g.pilasters.push(new THREE.Matrix4().compose(new THREE.Vector3(px, h / 2, pz), q, new THREE.Vector3(horizontal ? 0.5 : 0.25, h, horizontal ? 0.25 : 0.5)));
      }
    }
    return [...groups.entries()];
  }, []);
  return (
    <>
      {byTheme.map(([key, g]) => (
        <ThemeWalls key={key} theme={key} {...g} />
      ))}
    </>
  );
}

function Instanced({ geometry, material, matrices }: { geometry: THREE.BufferGeometry; material: THREE.Material; matrices: THREE.Matrix4[] }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    if (!ref.current) return;
    matrices.forEach((m, i) => ref.current!.setMatrixAt(i, m));
    ref.current.instanceMatrix.needsUpdate = true;
    ref.current.computeBoundingSphere();
  }, [matrices]);
  if (matrices.length === 0) return null;
  return <instancedMesh ref={ref} args={[geometry, material, matrices.length]} frustumCulled={false} />;
}

function ThemeWalls({ theme, walls, trims, pilasters }: { theme: ThemeKey; walls: THREE.Matrix4[]; trims: THREE.Matrix4[]; pilasters: THREE.Matrix4[] }) {
  const t = THEMES[theme];
  return (
    <>
      <Instanced geometry={G.box()} material={mat.standard(t.wall, 0.45, 0.6)} matrices={walls} />
      <Instanced geometry={G.box()} material={mat.glow(t.trim, 1.2)} matrices={trims} />
      <Instanced geometry={G.box()} material={mat.standard('#12151f', 0.3, 0.85)} matrices={pilasters} />
    </>
  );
}

function LobbyArchitecture({ quality }: { quality: EffectiveQuality }) {
  const capitals = useMemo(() => LOBBY_COLUMNS.map((c) => new THREE.Matrix4().compose(new THREE.Vector3(c.x, 11.2, c.z), new THREE.Quaternion(), new THREE.Vector3(1.1, 0.5, 1.1))), []);
  const shafts = useMemo(() => LOBBY_COLUMNS.map((c) => new THREE.Matrix4().compose(new THREE.Vector3(c.x, 6, c.z), new THREE.Quaternion(), new THREE.Vector3(c.r, 12, c.r))), []);
  const bases = useMemo(() => LOBBY_COLUMNS.map((c) => new THREE.Matrix4().compose(new THREE.Vector3(c.x, 0.25, c.z), new THREE.Quaternion(), new THREE.Vector3(1.05, 0.5, 1.05))), []);
  const strips = useMemo(() => LOBBY_COLUMNS.map((c) => new THREE.Matrix4().compose(new THREE.Vector3(c.x * 0.93, 6, c.z * 0.93), new THREE.Quaternion(), new THREE.Vector3(0.06, 10.5, 0.06))), []);
  const ring = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame((_, dt) => {
    if (ring.current) ring.current.rotation.y += dt * 0.05 * m;
  });
  return (
    <group>
      <Instanced geometry={G.cylinder(quality === 'low' ? 12 : 24)} material={mat.obsidian()} matrices={shafts} />
      <Instanced geometry={G.cylinder(8)} material={mat.gold()} matrices={capitals} />
      <Instanced geometry={G.cylinder(8)} material={mat.darkMetal()} matrices={bases} />
      <Instanced geometry={G.box()} material={mat.goldGlow()} matrices={strips} />
      <mesh geometry={G.cylinder(64)} material={mat.obsidian()} position-y={0.15} scale={[5.2, 0.3, 5.2]} />
      <mesh geometry={G.ring(5.2, 0.05)} material={mat.goldGlow()} position-y={0.31} rotation-x={Math.PI / 2} />
      <mesh geometry={G.ring(8, 0.03)} material={mat.holoGlow()} position-y={0.02} rotation-x={Math.PI / 2} />
      <mesh geometry={G.ring(12.5, 0.04)} material={mat.goldGlow()} position-y={0.02} rotation-x={Math.PI / 2} />
      <group ref={ring} position-y={11.5}>
        {[4, 7, 10].map((r, i) => (
          <mesh key={r} geometry={G.ring(r, i === 1 ? 0.04 : 0.08)} material={i === 1 ? mat.holoGlow() : mat.goldGlow()} rotation-x={Math.PI / 2} />
        ))}
        {Array.from({ length: 16 }, (_, i) => {
          const a = (i / 16) * Math.PI * 2;
          return <mesh key={i} geometry={G.box()} material={mat.gold()} position={[Math.cos(a) * 7, 0, Math.sin(a) * 7]} rotation-y={-a} scale={[6, 0.08, 0.08]} />;
        })}
      </group>
    </group>
  );
}

function EphemeralSign() {
  const t = useT();
  const lang = useLang();
  useGame((st) => st.fontsRev);
  const tex = signTexture(t.collection.ephemeral, `${t.ephemeralDates}`, '#8ff0dc', lang === 'ar');
  return (
    <mesh geometry={G.plane()} position={[0, 0.34, 4.35]} rotation-x={-Math.PI / 2 + 0.35} scale={[4, 0.62, 1]}>
      <meshBasicMaterial map={tex} transparent toneMapped={false} />
    </mesh>
  );
}

function EntranceArches() {
  const content = useContent();
  const lang = useLang();
  useGame((st) => st.fontsRev);
  return (
    <>
      {(Object.keys(WING_DIRS) as WingId[]).map((wing) => {
        const { dx, dz } = WING_DIRS[wing];
        const t = THEMES[wing];
        const rotY = Math.atan2(-dx, -dz);
        const tex = signTexture(content.wings[wing].name, content.wings[wing].tagline, t.trim, lang === 'ar');
        return (
          <group key={wing} position={[dx * (LOBBY_HALF - 0.3), 0, dz * (LOBBY_HALF - 0.3)]} rotation-y={rotY}>
            {[-1, 1].map((s) => (
              <mesh key={s} geometry={G.box()} material={mat.gold()} position={[s * (DOOR_WIDTH / 2 + 0.25), 3, 0]} scale={[0.5, 6, 0.9]} />
            ))}
            <mesh geometry={G.box()} material={mat.gold()} position={[0, 6.2, 0]} scale={[DOOR_WIDTH + 1, 0.5, 0.9]} />
            <mesh geometry={G.box()} material={mat.glow(t.trim, 1.4)} position={[0, 5.85, 0.46]} scale={[DOOR_WIDTH, 0.06, 0.02]} />
            <mesh geometry={G.box()} material={mat.standard('#0b0d14', 0.5, 0.6)} position={[0, 9.2, 0.0]} scale={[DOOR_WIDTH + 1, 5.6, 0.6]} />
            <mesh geometry={G.plane()} position={[0, 7.6, 0.32]} scale={[9, 1.4, 1]}>
              <meshBasicMaterial map={tex} transparent toneMapped={false} />
            </mesh>
          </group>
        );
      })}
    </>
  );
}

function HoloPillar({ position, color, height }: { position: [number, number, number]; color: string; height: number }) {
  const m = useMotion();
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uColor: { value: new THREE.Color(color) }, uOpacity: { value: 0.9 } },
        vertexShader: holoVertex,
        fragmentShader: holoFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [color],
  );
  useFrame((_, dt) => {
    material.uniforms.uTime.value += dt * m;
  });
  return (
    <group position={position}>
      <mesh geometry={G.cylinder(24)} material={material} position-y={height / 2} scale={[0.5, height, 0.5]} />
      <mesh geometry={G.cylinder(24)} material={mat.darkMetal()} position-y={0.1} scale={[0.7, 0.2, 0.7]} />
    </group>
  );
}

const cellWire = new THREE.MeshBasicMaterial({ color: '#3fe0c0', wireframe: true, transparent: true, opacity: 0.45, toneMapped: false });
const dome = new THREE.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);

function WingDecor({ wing }: { wing: WingId }) {
  const frame = wingFrame(wing);
  const t = THEMES[wing];
  const c = frame.center;
  const m = useMotion();
  const spin = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (spin.current) spin.current.rotation.y += dt * 0.06 * m;
  });
  const corners = [
    frame.toWorld(-11.5, 1.5),
    frame.toWorld(11.5, 1.5),
    frame.toWorld(-11.5, 24.5),
    frame.toWorld(11.5, 24.5),
  ];
  const { dx, dz } = WING_DIRS[wing];
  const archRot = Math.atan2(dx, dz);
  const cull = useCull(c.x, c.z, 46);
  const door = frame.toWorld(0, 0);
  const alongX = dz !== 0;
  return (
    <group ref={cull}>
      <mesh geometry={G.box()} material={mat.standard(t.wall, 0.45, 0.6)} position={[door.x, 7, door.z]} scale={alongX ? [DOOR_WIDTH, 2, 0.5] : [0.5, 2, DOOR_WIDTH]} />
      <mesh geometry={G.box()} material={mat.glow(t.trim, 1.3)} position={[door.x, 6, door.z]} scale={alongX ? [DOOR_WIDTH, 0.08, 0.6] : [0.6, 0.08, DOOR_WIDTH]} />
      {corners.map((p, i) => (
        <HoloPillar key={i} position={[p.x, 0, p.z]} color={t.trim} height={wing === 'space' ? 10 : 7.5} />
      ))}
      {wing === 'health' &&
        [6, 13, 20].map((v) => {
          const p = frame.toWorld(0, v);
          return (
            <mesh key={v} geometry={G.arch(12.4, 7.6, 0.07)} material={mat.glow(t.trim, 0.9)} position={[p.x, 0, p.z]} rotation-y={archRot} />
          );
        })}
      {wing === 'health' && (
        <group ref={spin} position={[c.x, 6.4, c.z]}>
          {Array.from({ length: 9 }, (_, i) => {
            const a = (i / 9) * Math.PI * 2;
            return <mesh key={i} geometry={G.ico(1)} material={cellWire} position={[Math.cos(a) * 5, Math.sin(i) * 0.5, Math.sin(a) * 5]} scale={0.4 + (i % 3) * 0.2} />;
          })}
        </group>
      )}
      {wing === 'energy' && (
        <group>
          <mesh geometry={G.cylinder(64)} material={mat.glow('#ffc46a', 1.05)} position={[c.x, 7.9, c.z]} scale={[1.9, 0.05, 1.9]} />
          <mesh geometry={G.ring(3, 0.04)} material={mat.glow('#ffb84a', 1.2)} position={[c.x, 7.8, c.z]} rotation-x={Math.PI / 2} />
          <group ref={spin} position={[c.x, 7.7, c.z]}>
            {Array.from({ length: 12 }, (_, i) => {
              const a = (i / 12) * Math.PI * 2;
              return <mesh key={i} geometry={G.box()} material={mat.glow('#ffb84a', 0.8)} position={[Math.cos(a) * 6, 0, Math.sin(a) * 6]} rotation-y={-a} scale={[2.2, 0.04, 0.12]} />;
            })}
          </group>
        </group>
      )}
      {wing === 'technology' && (
        <group position={[c.x, 7.95, c.z]}>
          {Array.from({ length: 9 }, (_, i) => (
            <group key={i}>
              <mesh geometry={G.box()} material={mat.glow(i % 3 === 0 ? '#b07bff' : '#3fb8ff', 0.8)} position-x={(i - 4) * 3} scale={[0.04, 0.04, 26]} />
              <mesh geometry={G.box()} material={mat.glow('#3fb8ff', 0.6)} position-z={(i - 4) * 3} scale={[26, 0.04, 0.04]} />
            </group>
          ))}
        </group>
      )}
      {wing === 'space' && (
        <group>
          <mesh position={[c.x, 7.95, c.z]} geometry={dome} scale={[18.5, 7, 18.5]}>
            <meshBasicMaterial map={getTexture('stars', 4)} side={THREE.BackSide} toneMapped={false} />
          </mesh>
          <group ref={spin} position={[c.x, 9.5, c.z]}>
            <mesh geometry={G.sphere(48)} material={mat.emissive('#3a2a6a', '#22164a', 0.7)} scale={2.2} />
            <mesh geometry={G.ring(3.6, 0.5, 96)} material={mat.translucent('#b9a7ff', 0.3)} rotation-x={Math.PI / 2.3} scale={[1, 1, 0.08]} />
            <mesh geometry={G.sphere(24)} material={mat.white()} position={[5.5, 0.6, 0]} scale={0.45} />
          </group>
        </group>
      )}
    </group>
  );
}

function RoomLights({ quality }: { quality: EffectiveQuality }) {
  const lights = useMemo(() => {
    const out: { pos: [number, number, number]; color: string; intensity: number; distance: number }[] = [
      { pos: [0, 9, 0], color: THEMES.lobby.light, intensity: 120, distance: 34 },
    ];
    (Object.keys(WING_DIRS) as WingId[]).forEach((w) => {
      const c = wingFrame(w).center;
      out.push({ pos: [c.x, 6.5, c.z], color: THEMES[w].light, intensity: 110, distance: 32 });
    });
    if (quality === 'high') {
      out.push({ pos: [0, 3, -6], color: '#7fc8ff', intensity: 20, distance: 14 });
      out.push({ pos: [0, 3, 6], color: '#ffcf8a', intensity: 20, distance: 14 });
    }
    return out;
  }, [quality]);
  return (
    <>
      <hemisphereLight args={['#3a4a7a', '#0a0805', quality === 'low' ? 1.1 : 0.7]} />
      <ambientLight intensity={quality === 'low' ? 0.5 : 0.25} />
      {lights.map((l, i) => (
        <pointLight key={i} position={l.pos} color={l.color} intensity={l.intensity} distance={l.distance} decay={1.6} />
      ))}
    </>
  );
}

export function Architecture() {
  const quality = useQuality();
  return (
    <group>
      <RoomLights quality={quality} />
      <Floors />
      <Walls />
      <LobbyArchitecture quality={quality} />
      <EntranceArches />
      <EphemeralSign />
      {(Object.keys(WING_DIRS) as WingId[]).map((w) => (
        <WingDecor key={w} wing={w} />
      ))}
    </group>
  );
}
