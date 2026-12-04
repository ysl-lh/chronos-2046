import { useFrame } from '@react-three/fiber';
import { memo, useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { Portal } from '../components/Portal';
import { collectionOf, EXHIBIT_BY_ID, ephemeralExhibit } from '../data/exhibits';
import type { WingId } from '../data/types';
import { useContent, useLang, useT } from '../i18n';
import { tourOf } from '../data/tour';
import { approachExhibit, approachQuiz, crossPortal } from '../player/actions';
import { useCull } from '../utils/cull';
import { haze, scramble, stability } from '../store/memory';
import { isPortalUnlocked } from '../store/progress';
import { useGame, useQuality } from '../store/useGame';
import { PLACEMENTS, PLAQUES, PORTAL, QUIZ_POINTS, type Placement } from '../world/layout';
import { G, mat } from '../world/materials';
import { THEMES } from '../world/Architecture';
import { noiseTexture } from '../world/textures';
import { labelTexture, plaqueTexture, type PlaqueText } from './label';
import { MODELS, useMotion } from './models';

export interface InteractData {
  kind: 'exhibit' | 'quiz' | 'portal';
  id?: string;
  wing?: WingId;
}

const hitMaterial = new THREE.MeshBasicMaterial({ visible: false });

function hitProps(data: InteractData, run: () => void) {
  const set = useGame.getState().setHover;
  const hover = data.kind === 'exhibit' ? { kind: 'exhibit' as const, id: data.id! } : data.kind === 'quiz' ? { kind: 'quiz' as const, wing: data.wing! } : { kind: 'portal' as const };
  return {
    userData: data,
    name: 'interact',
    onClick: (e: { stopPropagation: () => void; delta: number }) => {
      e.stopPropagation();
      if (e.delta < 8) run();
    },
    onPointerOver: (e: { stopPropagation: () => void }) => {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
      set(hover);
    },
    onPointerOut: () => {
      document.body.style.cursor = '';
      set(null);
    },
  };
}

const Stand = memo(function Stand({ p, discovered, focused, stab, fade }: { p: Placement; discovered: boolean; focused: boolean; stab: number; fade: boolean }) {
  const cull = useCull(p.x, p.z);
  const meta = EXHIBIT_BY_ID[p.id];
  const content = useContent();
  const t = useT();
  const lang = useLang();
  const Model = MODELS[p.model];
  const float = useRef<THREE.Group>(null);
  const halo = useRef<THREE.Mesh>(null);
  const m = useMotion();
  const fictional = meta.kind === 'fictional';
  const ghost = fictional && fade && stab < 1;
  const solid = Math.round((0.2 + stab * 0.4) * 10) / 10;
  const accent = fictional ? '#3fb8ff' : '#d9a441';
  const theme = THEMES[p.wing];
  useGame((st) => st.fontsRev);
  const title = content.exhibits[p.id].title;
  const c = collectionOf(p.id);
  const kindLabel = c === 'permanent' ? (fictional ? t.fictional : t.historical) : t.collection[c];
  const tex = labelTexture(p.id + lang, fade ? scramble(title, (1 - stab) * 0.45) : title, meta.year, kindLabel, fictional, lang === 'ar');
  const phase = useMemo(() => (p.x * 13.1 + p.z * 7.7) % 6.28, [p.x, p.z]);
  const veil = useMemo(
    () => (fictional ? new THREE.MeshBasicMaterial({ map: noiseTexture(), color: '#a9bcd8', transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }) : null),
    [fictional],
  );
  useEffect(() => () => veil?.dispose(), [veil]);
  useFrame(({ clock }) => {
    const time = clock.elapsedTime;
    const h = veil && fade ? haze(stab) : 0;
    if (float.current) {
      float.current.position.y = 2.15 + Math.sin(time * 0.9 + phase) * 0.08 * m;
      const glitch = m === 1 && h > 0 && Math.random() < h * 0.06;
      float.current.visible = !glitch;
      float.current.position.x = glitch ? 0 : m === 1 ? Math.sin(time * 31 + phase) * 0.03 * h * h : 0;
    }
    if (veil) {
      veil.opacity = h * (m === 1 ? 0.5 + 0.2 * Math.sin(time * 23 + phase) * Math.sin(time * 7.3) : 0.55);
      if (veil.map && m === 1) veil.map.offset.y = time * 0.7;
    }
    if (halo.current) {
      const s = focused ? 1.35 + Math.sin(time * 4) * 0.05 : 1.2;
      halo.current.scale.setScalar(s);
    }
  });
  const data: InteractData = { kind: 'exhibit', id: p.id };
  return (
    <group ref={cull} position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      {ghost ? (
        <>
          <mesh geometry={G.cylinder(32)} material={mat.translucent('#7fd4ff', 0.06)} position-y={0.45} scale={[0.85, 0.9, 0.85]} />
          <mesh geometry={G.cylinder(12)} material={mat.ghost(solid)} position-y={0.45} scale={[0.86, 0.9, 0.86]} />
          <mesh geometry={G.cylinder(12)} material={mat.ghost(solid)} position-y={0.94} scale={[0.95, 0.08, 0.95]} />
        </>
      ) : (
        <>
          <mesh geometry={G.cylinder(32)} material={mat.obsidian()} position-y={0.45} scale={[0.85, 0.9, 0.85]} />
          <mesh geometry={G.cylinder(32)} material={mat.darkMetal()} position-y={0.94} scale={[0.95, 0.08, 0.95]} />
        </>
      )}
      <mesh geometry={G.torus(0.025, 64)} material={discovered ? mat.goldGlow() : ghost ? mat.translucent('#7fd4ff', solid) : mat.glow(theme.trim, 1)} position-y={0.99} rotation-x={Math.PI / 2} scale={0.95} />
      <mesh ref={halo} geometry={G.torus(0.015, 64)} material={focused ? mat.glow('#ffffff', 1.6) : discovered ? mat.goldGlow() : mat.translucent(theme.trim, 0.5)} position-y={0.03} rotation-x={Math.PI / 2} />
      <mesh geometry={G.cylinder(24)} material={mat.translucent(accent, discovered ? 0.1 : 0.05)} position-y={2.05} scale={[0.95, 2.2, 0.95]} />
      <group ref={float} scale={1.2}>
        <Model />
      </group>
      {veil && <mesh geometry={G.cylinder(24)} material={veil} position-y={2.05} scale={[1, 2.2, 1]} />}
      <group position={[0, 0.62, 0.98]} rotation-x={-0.5}>
        <mesh geometry={G.box()} material={mat.darkMetal()} scale={[1.08, 0.42, 0.04]} />
        <mesh geometry={G.plane()} position-z={0.022} scale={[1.02, 0.38, 1]}>
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>
      <mesh geometry={G.cylinder(12)} material={hitMaterial} position-y={1.6} scale={[1.2, 3.2, 1.2]} {...hitProps(data, () => approachExhibit(p.id))} />
    </group>
  );
});

function QuizTerminal({ wing, solved, focused }: { wing: WingId; solved: boolean; focused: boolean }) {
  const p = QUIZ_POINTS[wing];
  const cull = useCull(p.x, p.z);
  const theme = THEMES[wing];
  const rings = useRef<THREE.Group>(null);
  const m = useMotion();
  useFrame((_, dt) => {
    if (!rings.current) return;
    rings.current.children.forEach((c, i) => {
      c.rotation.x += dt * (0.3 + i * 0.2) * m;
      c.rotation.y += dt * (0.2 + i * 0.1) * m;
    });
  });
  const data: InteractData = { kind: 'quiz', wing };
  return (
    <group ref={cull} position={[p.x, 0, p.z]}>
      <mesh geometry={G.cylinder(6)} material={mat.obsidian()} position-y={0.2} scale={[1, 0.4, 1]} />
      <mesh geometry={G.octa()} material={mat.darkMetal()} position-y={1.4} scale={[0.35, 1.1, 0.35]} />
      <mesh geometry={G.octa()} material={mat.translucent(theme.trim, 0.35)} position-y={1.4} scale={[0.42, 1.25, 0.42]} />
      <group ref={rings} position-y={2.8}>
        {[0.55, 0.75, 0.95].map((s, i) => (
          <mesh key={s} geometry={G.torus(0.02, 64)} material={solved ? mat.goldGlow() : focused && i === 0 ? mat.glow('#ffffff', 1.5) : mat.glow(theme.trim, 1.2)} scale={s} />
        ))}
        <mesh geometry={G.ico(1)} material={solved ? mat.goldGlow() : mat.glow(theme.trim, 1.4)} scale={0.18} />
      </group>
      <mesh geometry={G.cylinder(12)} material={hitMaterial} position-y={1.6} scale={[1.1, 3.4, 1.1]} {...hitProps(data, () => approachQuiz(wing))} />
    </group>
  );
}

function Beacon({ x, z }: { x: number; z: number }) {
  const ref = useRef<THREE.Mesh>(null);
  const m = useMotion();
  useFrame(({ clock }) => {
    if (ref.current) (ref.current.material as THREE.MeshBasicMaterial).opacity = 0.12 + 0.08 * Math.sin(clock.elapsedTime * 3 * m);
  });
  const material = useMemo(() => new THREE.MeshBasicMaterial({ color: '#f3cf7a', transparent: true, opacity: 0.15, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }), []);
  return <mesh ref={ref} geometry={G.cylinder(24)} material={material} position={[x, 6, z]} scale={[0.6, 12, 0.6]} />;
}

function CentralPortal({ unlocked, focused }: { unlocked: boolean; focused: boolean }) {
  const quality = useQuality();
  const data: InteractData = { kind: 'portal' };
  return (
    <group position={[PORTAL.x, 0, PORTAL.z]}>
      <group position-y={3.6}>
        <Portal radius={2.6} open={unlocked ? 1 : focused ? 0.25 : 0} particles={quality === 'low' ? 200 : quality === 'medium' ? 500 : 900} />
      </group>
      <pointLight position={[0, 3.6, 0]} color={unlocked ? '#ffd38a' : '#5fb0ff'} intensity={unlocked ? 40 : 18} distance={16} decay={1.5} />
      <mesh geometry={G.cylinder(12)} material={hitMaterial} position-y={3} scale={[3.3, 6, 3.3]} {...hitProps(data, crossPortal)} />
    </group>
  );
}

function Plaque({ at, text, accent, onSelect, hover }: { at: keyof typeof PLAQUES; text: PlaqueText; accent: string; onSelect?: () => void; hover?: InteractData }) {
  const lang = useLang();
  useGame((st) => st.fontsRev);
  const p = PLAQUES[at];
  const cull = useCull(p.x, p.z);
  const tex = plaqueTexture(text, accent, lang === 'ar');
  return (
    <group ref={cull} position={[p.x, 0, p.z]} rotation-y={p.rotY}>
      <mesh geometry={G.box()} material={mat.obsidian()} position-y={0.35} scale={[1.6, 0.7, 0.8]} />
      <mesh geometry={G.box()} material={mat.darkMetal()} position-y={1.1} scale={[0.18, 1.5, 0.18]} />
      <group position-y={2.4} rotation-x={-0.12}>
        <mesh geometry={G.box()} material={mat.gold()} scale={[2.56, 1.96, 0.08]} />
        <mesh geometry={G.plane()} position-z={0.045} scale={[2.4, 1.8, 1]}>
          <meshBasicMaterial map={tex} toneMapped={false} />
        </mesh>
      </group>
      <mesh geometry={G.box()} material={mat.glow(accent, 1.2)} position={[0, 0.72, 0.41]} scale={[1.5, 0.03, 0.02]} />
      {onSelect && hover && <mesh geometry={G.box()} material={hitMaterial} position-y={1.8} scale={[2.6, 3.4, 1]} {...hitProps(hover, onSelect)} />}
    </group>
  );
}

function LobbyPlaques() {
  const t = useT();
  const content = useContent();
  const pledge = useGame((s) => s.pledge);
  const id = useMemo(() => ephemeralExhibit(new Date()), []);
  const meta = EXHIBIT_BY_ID[id];
  return (
    <>
      <Plaque
        at="edition"
        accent="#f3cf7a"
        text={{ heading: t.subtitle, title: t.editionTitle, sub: t.editionSub, caption: t.pledgeLabel, body: pledge || t.pledgeEmpty }}
      />
      <Plaque
        at="ephemeral"
        accent={meta.kind === 'fictional' ? '#7fd4ff' : '#f3cf7a'}
        text={{ heading: t.nightTitle, title: content.exhibits[id].title, sub: content.exhibits[id].subtitle, caption: `${meta.year} · ${meta.kind === 'fictional' ? t.fictional : t.historical}`, body: t.nightHint }}
        hover={{ kind: 'exhibit', id }}
        onSelect={() => approachExhibit(id)}
      />
    </>
  );
}

export function Exhibits() {
  const discovered = useGame((s) => s.progress.discovered);
  const solved = useGame((s) => s.progress.solved);
  const progress = useGame((s) => s.progress);
  const focus = useGame((s) => s.focus);
  const hover = useGame((s) => s.hover);
  const tour = useGame((s) => s.tour);
  const tourStep = useGame((s) => s.tourStep);
  const fade = useGame((s) => s.settings.memoryFade);
  const tourId = useGame((s) => s.tourId);
  const unlocked = isPortalUnlocked(progress);
  const def = tour ? tourOf(tourId)[tourStep] : null;
  const target = def?.kind === 'exhibit' ? PLACEMENTS.find((p) => p.id === def.id) : null;
  const lit = (kind: string, key?: string) => (focus?.kind === kind && (focus as { id?: string; wing?: string }).id === key) || (hover?.kind === kind && (hover as { id?: string; wing?: string }).id === key);
  return (
    <group>
      {PLACEMENTS.map((p) => (
        <Stand key={p.id} p={p} discovered={discovered.includes(p.id)} focused={!!lit('exhibit', p.id)} stab={stability(discovered, p.id)} fade={fade} />
      ))}
      {(Object.keys(QUIZ_POINTS) as WingId[]).map((w) => (
        <QuizTerminal key={w} wing={w} solved={solved.includes(w)} focused={focus?.kind === 'quiz' && focus.wing === w || hover?.kind === 'quiz' && hover.wing === w} />
      ))}
      <LobbyPlaques />
      <CentralPortal unlocked={unlocked} focused={focus?.kind === 'portal' || hover?.kind === 'portal'} />
      {target && !discovered.includes(target.id) && <Beacon x={target.x} z={target.z} />}
      {def?.kind === 'finale' && <Beacon x={0} z={0} />}
    </group>
  );
}
