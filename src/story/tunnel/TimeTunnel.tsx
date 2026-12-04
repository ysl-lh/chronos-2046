import { useFrame } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useMotion } from '../../exhibits/models';
import { tunnelFragment, tunnelVertex } from '../../shaders/tunnel';
import { G, geo } from '../../world/materials';
import { paint } from '../room/paint';

const NEAR = 9;
const LENGTH = 70;
const FAR = NEAR - LENGTH;
const WIDE = 5.5;
const NARROW = 0.8;
const SPAN = 54;
const FIRST = 2026;
const LAST = 2046;
const COLS = 4;
const ROWS = Math.ceil((LAST - FIRST + 1) / COLS);
const STREAKS = 150;
const STREAK_COLORS = ['#9fe1ff', '#f3cf7a', '#ffffff', '#b89cff'].map((c) => new THREE.Color(c));

const radiusAt = (z: number) => NARROW + ((WIDE - NARROW) * (z - FAR)) / LENGTH;

function paintClock(c: CanvasRenderingContext2D, w: number) {
  const r = w / 2;
  c.translate(r, r);
  c.strokeStyle = 'rgba(255,214,140,0.95)';
  c.lineWidth = w * 0.018;
  c.beginPath();
  c.arc(0, 0, r * 0.94, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = w * 0.006;
  c.beginPath();
  c.arc(0, 0, r * 0.84, 0, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(140,210,255,0.8)';
  c.beginPath();
  c.arc(0, 0, r * 0.3, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    const long = i % 5 === 0;
    c.strokeStyle = long ? 'rgba(255,214,140,0.95)' : 'rgba(255,214,140,0.45)';
    c.lineWidth = long ? w * 0.012 : w * 0.005;
    c.beginPath();
    c.moveTo(Math.sin(a) * r * 0.84, -Math.cos(a) * r * 0.84);
    c.lineTo(Math.sin(a) * r * (long ? 0.74 : 0.79), -Math.cos(a) * r * (long ? 0.74 : 0.79));
    c.stroke();
  }
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  c.fillStyle = 'rgba(255,226,170,0.95)';
  c.font = `${Math.round(w * 0.075)}px Georgia, serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  numerals.forEach((n, i) => {
    const a = (i / 12) * Math.PI * 2;
    c.fillText(n, Math.sin(a) * r * 0.6, -Math.cos(a) * r * 0.6);
  });
}

function paintYears(c: CanvasRenderingContext2D, w: number, h: number) {
  const cw = w / COLS;
  const ch = h / ROWS;
  c.font = `600 ${Math.round(ch * 0.62)}px ui-monospace, Menlo, Consolas, monospace`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.shadowColor = 'rgba(255,190,90,0.9)';
  c.shadowBlur = ch * 0.18;
  c.fillStyle = 'rgba(255,232,190,1)';
  for (let y = FIRST; y <= LAST; y++) {
    const i = y - FIRST;
    c.fillText(String(y), (i % COLS) * cw + cw / 2, Math.floor(i / COLS) * ch + ch / 2);
  }
}

function paintCore(c: CanvasRenderingContext2D, w: number, h: number) {
  const g = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.25, 'rgba(255,224,160,0.8)');
  g.addColorStop(0.6, 'rgba(90,160,255,0.25)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
}

const yearGeometry = (year: number) =>
  geo(`tunnel:year:${year}`, () => {
    const g = new THREE.PlaneGeometry(1.6, 0.6);
    const i = year - FIRST;
    const u0 = (i % COLS) / COLS;
    const v1 = 1 - Math.floor(i / COLS) / ROWS;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let k = 0; k < uv.count; k++) uv.setXY(k, u0 + uv.getX(k) / COLS, v1 - (1 - uv.getY(k)) / ROWS);
    return g;
  });

function useTunnel() {
  const r = useMemo(() => {
    const tex = {
      clock: paint(256, 256, paintClock),
      years: paint(1024, Math.round((1024 / COLS) * 0.375 * ROWS), paintYears),
      core: paint(128, 128, paintCore),
    };
    const additive = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false } as const;
    const materials = {
      tunnel: new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uTravel: { value: 0 }, uRush: { value: 1 }, uLength: { value: LENGTH } },
        vertexShader: tunnelVertex,
        fragmentShader: tunnelFragment,
        side: THREE.BackSide,
        toneMapped: false,
      }),
      clock: new THREE.MeshBasicMaterial({ map: tex.clock, color: '#ffd28a', side: THREE.DoubleSide, ...additive }),
      hand: new THREE.MeshBasicMaterial({ color: '#ffe2aa', ...additive }),
      year: new THREE.MeshBasicMaterial({ map: tex.years, color: '#ffd9a0', ...additive }),
      core: new THREE.MeshBasicMaterial({ map: tex.core, color: '#fff1d6', ...additive }),
      streak: new THREE.MeshBasicMaterial({ color: '#ffffff', ...additive }),
    };
    return { tex, materials };
  }, []);
  useEffect(
    () => () => {
      Object.values(r.tex).forEach((t) => t.dispose());
      Object.values(r.materials).forEach((m) => m.dispose());
    },
    [r],
  );
  return r;
}

const tunnelGeometry = () => geo('tunnel:cone', () => new THREE.CylinderGeometry(WIDE, NARROW, LENGTH, 96, 1));

interface Clock {
  z: number;
  angle: number;
  k: number;
  size: number;
  tilt: number;
  spin: number;
}

export function TimeTunnel({ dir }: { dir: 1 | -1 }) {
  const m = useMotion();
  const r = useTunnel();
  const travel = useRef({ distance: 0, rush: 1 });
  const clockRefs = useRef<(THREE.Group | null)[]>([]);
  const handRefs = useRef<(THREE.Group | null)[]>([]);
  const yearRefs = useRef<(THREE.Mesh | null)[]>([]);
  const clocks = useMemo<Clock[]>(
    () =>
      Array.from({ length: 10 }, (_, i) => ({
        z: 6 - (i / 10) * SPAN,
        angle: i * 2.4 + 0.6,
        k: 0.5 + ((i * 37) % 10) / 40,
        size: 0.7 + ((i * 53) % 10) / 20,
        tilt: (((i * 71) % 10) / 10 - 0.5) * 1.2,
        spin: (i % 2 ? 1 : -1) * (0.2 + (i % 3) * 0.15),
      })),
    [],
  );
  const years = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => ({
        z: 2 - i * (SPAN / 6),
        angle: i * 2.1 + 0.9,
        n: i,
      })),
    [],
  );
  const streaks = useMemo(
    () =>
      Array.from({ length: STREAKS }, (_, i) => ({
        z: 8 - Math.random() * SPAN,
        angle: Math.random() * Math.PI * 2,
        k: 0.6 + Math.random() * 0.35,
        len: 0.6 + Math.random() * 2.2,
        tone: i % STREAK_COLORS.length,
      })),
    [],
  );
  const streakRef = useRef<THREE.InstancedMesh | null>(null);
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const next = useRef(years.length);
  const yearAt = (n: number) => {
    const i = n % (LAST - FIRST + 1);
    return dir > 0 ? FIRST + i : LAST - i;
  };
  useFrame(({ clock }, dt) => {
    const t = clock.elapsedTime * m;
    const st = travel.current;
    st.rush = Math.max(0, st.rush - dt * 0.4);
    const step = (6 + st.rush * st.rush * 30) * m * dt;
    st.distance += step;
    const u = r.materials.tunnel.uniforms;
    u.uTime.value = t;
    u.uTravel.value = st.distance;
    u.uRush.value = st.rush;
    clocks.forEach((c, i) => {
      c.z += step * 0.85;
      if (c.z > 8) c.z -= SPAN;
      const g = clockRefs.current[i];
      if (g) {
        const rad = radiusAt(c.z) * c.k;
        g.position.set(Math.cos(c.angle) * rad, Math.sin(c.angle) * rad, c.z);
        g.rotation.set(c.tilt, c.tilt * 0.6, t * c.spin);
        g.scale.setScalar(c.size);
      }
      const h = handRefs.current[i];
      if (h) {
        h.children[0].rotation.z = -dir * t * (1.5 + st.rush * 6);
        h.children[1].rotation.z = -dir * t * (14 + st.rush * 50);
      }
    });
    const sm = streakRef.current;
    if (sm) {
      const stretch = 0.5 + st.rush * 3;
      streaks.forEach((s, i) => {
        s.z += step * 1.35;
        if (s.z > 9) s.z -= SPAN + 8;
        const rad = radiusAt(s.z) * s.k;
        const a = s.angle + t * 0.05 * dir;
        dummy.position.set(Math.cos(a) * rad, Math.sin(a) * rad, s.z);
        dummy.scale.set(0.018, 0.018, s.len * stretch);
        dummy.updateMatrix();
        sm.setMatrixAt(i, dummy.matrix);
      });
      sm.instanceMatrix.needsUpdate = true;
    }
    years.forEach((y, i) => {
      y.z += step;
      if (y.z > 7) {
        y.z -= SPAN;
        y.n = next.current++;
      }
      const mesh = yearRefs.current[i];
      if (!mesh) return;
      const rad = radiusAt(y.z) * 0.42;
      mesh.position.set(Math.cos(y.angle) * rad * 1.3, Math.sin(y.angle) * rad * 0.8, y.z);
      mesh.geometry = yearGeometry(yearAt(y.n));
    });
  });
  return (
    <group>
      <mesh geometry={tunnelGeometry()} material={r.materials.tunnel} rotation-x={Math.PI / 2} position-z={NEAR - LENGTH / 2} frustumCulled={false} />
      <mesh geometry={G.plane()} material={r.materials.core} position-z={FAR + 2} scale={7} />
      <instancedMesh
        ref={(o) => {
          streakRef.current = o;
          if (o) streaks.forEach((s, i) => o.setColorAt(i, STREAK_COLORS[s.tone]));
        }}
        args={[G.box(), r.materials.streak, STREAKS]}
        frustumCulled={false}
      />
      {clocks.map((_, i) => (
        <group
          key={i}
          ref={(o) => {
            clockRefs.current[i] = o;
          }}
        >
          <mesh geometry={G.plane()} material={r.materials.clock} />
          <mesh geometry={G.ring(0.5, 0.012, 64)} material={r.materials.hand} />
          <group
            ref={(o) => {
              handRefs.current[i] = o;
            }}
          >
            <group>
              <mesh geometry={G.box()} material={r.materials.hand} position-y={0.11} scale={[0.022, 0.22, 0.004]} />
            </group>
            <group>
              <mesh geometry={G.box()} material={r.materials.hand} position-y={0.16} scale={[0.012, 0.32, 0.004]} />
            </group>
          </group>
        </group>
      ))}
      {years.map((y, i) => (
        <mesh
          key={i}
          ref={(o) => {
            yearRefs.current[i] = o;
          }}
          geometry={yearGeometry(yearAt(y.n))}
          material={r.materials.year}
        />
      ))}
    </group>
  );
}
