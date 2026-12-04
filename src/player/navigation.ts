import { EXHIBIT_BY_ID } from '../data/exhibits';
import type { WingId } from '../data/types';
import { useGame } from '../store/useGame';
import { PLACEMENTS, PLAYER_RADIUS, PORTAL, QUIZ_POINTS, roomAt, SPAWN, WORLD_BOUNDS, wingFrame } from '../world/layout';
import { isWalkable, resolve, type Vec2 } from './collision';
import { player } from './playerState';

export interface Dest {
  x: number;
  z: number;
  yaw?: number;
  pitch?: number;
}

const CELL = 0.5;
const CLEAR = PLAYER_RADIUS + 0.2;
const NX = Math.ceil((WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX) / CELL) + 1;
const NZ = Math.ceil((WORLD_BOUNDS.maxZ - WORLD_BOUNDS.minZ) / CELL) + 1;

let grid: Uint8Array | null = null;

const clearAt = (x: number, z: number, radius = CLEAR) => {
  if (!isWalkable({ x, z })) return false;
  const r = resolve({ x, z }, radius);
  return Math.abs(r.x - x) < 1e-6 && Math.abs(r.z - z) < 1e-6;
};

function getGrid() {
  if (grid) return grid;
  grid = new Uint8Array(NX * NZ);
  for (let iz = 0; iz < NZ; iz++) for (let ix = 0; ix < NX; ix++) grid[iz * NX + ix] = clearAt(WORLD_BOUNDS.minX + ix * CELL, WORLD_BOUNDS.minZ + iz * CELL) ? 1 : 0;
  return grid;
}

const cellOf = (v: Vec2) => ({ ix: Math.round((v.x - WORLD_BOUNDS.minX) / CELL), iz: Math.round((v.z - WORLD_BOUNDS.minZ) / CELL) });
const centerOf = (ix: number, iz: number): Vec2 => ({ x: WORLD_BOUNDS.minX + ix * CELL, z: WORLD_BOUNDS.minZ + iz * CELL });

function nearestFree(g: Uint8Array, v: Vec2, maxR = 6): { ix: number; iz: number } | null {
  const c = cellOf(v);
  for (let r = 0; r <= maxR; r++) {
    let best: { ix: number; iz: number } | null = null;
    let bestD = Infinity;
    for (let dz = -r; dz <= r; dz++)
      for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
        const ix = c.ix + dx;
        const iz = c.iz + dz;
        if (ix < 0 || iz < 0 || ix >= NX || iz >= NZ || !g[iz * NX + ix]) continue;
        const p = centerOf(ix, iz);
        const d = Math.hypot(p.x - v.x, p.z - v.z);
        if (d < bestD) {
          bestD = d;
          best = { ix, iz };
        }
      }
    if (best) return best;
  }
  return null;
}

function lineOfSight(a: Vec2, b: Vec2): boolean {
  const len = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.ceil(len / 0.25));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    if (!clearAt(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, CLEAR - 0.05)) return false;
  }
  return true;
}

export function findPath(from: Vec2, to: Vec2): Vec2[] | null {
  const g = getGrid();
  const s = nearestFree(g, from);
  const e = nearestFree(g, to);
  if (!s || !e) return null;
  const start = s.iz * NX + s.ix;
  const goal = e.iz * NX + e.ix;
  const prev = new Int32Array(NX * NZ).fill(-1);
  const queue = new Int32Array(NX * NZ);
  let head = 0;
  let tail = 0;
  queue[tail++] = start;
  prev[start] = start;
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  while (head < tail && prev[goal] === -1) {
    const cur = queue[head++];
    const cx = cur % NX;
    const cz = (cur - cx) / NX;
    for (const [dx, dz] of nb) {
      const nx = cx + dx;
      const nz = cz + dz;
      if (nx < 0 || nz < 0 || nx >= NX || nz >= NZ) continue;
      const ni = nz * NX + nx;
      if (prev[ni] !== -1 || !g[ni]) continue;
      if (dx !== 0 && dz !== 0 && (!g[cz * NX + nx] || !g[nz * NX + cx])) continue;
      prev[ni] = cur;
      queue[tail++] = ni;
    }
  }
  if (prev[goal] === -1) return null;
  const cells: Vec2[] = [];
  for (let c = goal; c !== start; c = prev[c]) cells.push(centerOf(c % NX, Math.floor(c / NX)));
  cells.push(centerOf(s.ix, s.iz));
  cells.reverse();
  const raw = [from, ...cells, to];
  const out: Vec2[] = [raw[0]];
  let i = 0;
  while (i < raw.length - 1) {
    let j = raw.length - 1;
    while (j > i + 1 && !lineOfSight(raw[i], raw[j])) j--;
    out.push(raw[j]);
    i = j;
  }
  return out;
}

const run = {
  active: false,
  path: [] as Vec2[],
  cum: [] as number[],
  total: 0,
  time: 0,
  duration: 1,
  startYaw: 0,
  startPitch: 0,
  finalYaw: undefined as number | undefined,
  finalPitch: 0,
  onArrive: undefined as (() => void) | undefined,
};

const norm = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const smooth = (t: number) => {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
};

export const isNavigating = () => run.active;

export function cancelNav() {
  if (!run.active) {
    useGame.getState().setNavBusy(false);
    return;
  }
  run.active = false;
  run.onArrive = undefined;
  useGame.getState().setNavBusy(false);
}

function finish() {
  const cb = run.onArrive;
  run.active = false;
  run.onArrive = undefined;
  useGame.getState().setNavBusy(false);
  cb?.();
}

export function flyTo(dest: Dest, onArrive?: () => void): boolean {
  const from = { x: player.x, z: player.z };
  const path = findPath(from, { x: dest.x, z: dest.z });
  if (!path) return false;
  const last = path[path.length - 1];
  const cum = [0];
  for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].z - path[i - 1].z));
  const total = cum[cum.length - 1];
  const s = useGame.getState();
  const prevSeg = path.length > 1 ? path[path.length - 2] : from;
  const heading = Math.atan2(-(last.x - prevSeg.x), -(last.z - prevSeg.z));
  run.path = path;
  run.cum = cum;
  run.total = total;
  run.time = 0;
  run.duration = Math.max(0.7, Math.min(5.5, total / 5.5));
  run.startYaw = player.yaw;
  run.startPitch = player.pitch;
  run.finalYaw = dest.yaw ?? (total > 0.5 ? heading : undefined);
  run.finalPitch = dest.pitch ?? 0;
  run.onArrive = onArrive;
  if (s.settings.reducedMotion || total < 0.3) {
    player.x = last.x;
    player.z = last.z;
    if (run.finalYaw !== undefined) player.yaw = run.finalYaw;
    if (dest.pitch !== undefined) player.pitch = dest.pitch;
    run.active = false;
    onArrive?.();
    return true;
  }
  run.active = true;
  s.setNavBusy(true);
  return true;
}

export function updateNav(dt: number) {
  if (!run.active) return;
  run.time += dt;
  const u = Math.min(1, run.time / run.duration);
  const e = smooth(u);
  const d = e * run.total;
  let i = 1;
  while (i < run.cum.length - 1 && run.cum[i] < d) i++;
  const a = run.path[i - 1];
  const b = run.path[i];
  const segLen = run.cum[i] - run.cum[i - 1] || 1;
  const t = Math.max(0, Math.min(1, (d - run.cum[i - 1]) / segLen));
  player.x = a.x + (b.x - a.x) * t;
  player.z = a.z + (b.z - a.z) * t;
  const heading = Math.atan2(-(b.x - a.x), -(b.z - a.z));
  let yaw = run.startYaw + norm(heading - run.startYaw) * smooth(u * 5);
  const target = run.finalYaw ?? heading;
  yaw = yaw + norm(target - yaw) * smooth((u - 0.55) / 0.45);
  player.yaw = yaw;
  player.pitch = run.startPitch + (run.finalPitch - run.startPitch) * smooth(u * 1.5);
  if (u >= 1) {
    if (run.finalYaw !== undefined) player.yaw = run.finalYaw;
    player.pitch = run.finalPitch;
    finish();
  }
}

const yawTo = (f: Vec2, t: Vec2) => Math.atan2(-(t.x - f.x), -(t.z - f.z));

export function exhibitView(id: string): Dest {
  const p = PLACEMENTS.find((x) => x.id === id)!;
  const pos = { x: p.x + Math.sin(p.rotY) * 3.1, z: p.z + Math.cos(p.rotY) * 3.1 };
  return { ...pos, yaw: yawTo(pos, p), pitch: -0.04 };
}

export function wingView(wing: WingId): Dest {
  const f = wingFrame(wing);
  const pos = f.toWorld(0, 1.8);
  return { ...pos, yaw: yawTo(pos, f.toWorld(0, 14)), pitch: 0 };
}

export function quizView(wing: WingId): Dest {
  const f = wingFrame(wing);
  const pos = f.toWorld(0, 7.8);
  return { ...pos, yaw: yawTo(pos, QUIZ_POINTS[wing]), pitch: -0.05 };
}

export const lobbyView = (): Dest => ({ x: SPAWN.x, z: SPAWN.z, yaw: SPAWN.yaw, pitch: 0 });
export const portalView = (): Dest => ({ x: 0, z: 6.6, yaw: yawTo({ x: 0, z: 6.6 }, PORTAL), pitch: 0.05 });

export const exhibitWing = (id: string): WingId => EXHIBIT_BY_ID[id].wing;

let pendingEntry: (() => void) | null = null;

/** Where a visitor waits before a wing: in its corridor, facing the entrance. */
export function gateView(wing: WingId): Dest {
  const f = wingFrame(wing);
  const pos = f.toWorld(0, -2.2);
  return { ...pos, yaw: yawTo(pos, f.toWorld(0, 10)), pitch: 0.02 };
}

/** Shows the entrance question; `onEnter` runs if the visitor accepts. */
export function askGate(wing: WingId, onEnter?: () => void) {
  pendingEntry = onEnter ?? null;
  useGame.getState().setGate(wing);
}

export function answerGate(enter: boolean) {
  const s = useGame.getState();
  const wing = s.gate;
  const next = pendingEntry;
  pendingEntry = null;
  s.setGate(null);
  if (!wing || !enter) return;
  s.setGateOpen(wing);
  next?.();
}

function dismissGate() {
  pendingEntry = null;
  useGame.getState().setGate(null);
}

/**
 * Like `flyTo`, but a trip into another wing stops in front of that wing's entrance
 * and continues only once the visitor agrees to enter.
 */
export function flyThroughGate(dest: Dest, onArrive?: () => void): boolean {
  dismissGate();
  const s = useGame.getState();
  const here = roomAt(player.x, player.z)?.wing ?? null;
  const there = roomAt(dest.x, dest.z)?.wing ?? null;
  if (!there || there === here || s.gateOpen === there) return flyTo(dest, onArrive);
  const enter = () => {
    if (!flyTo(dest, onArrive)) onArrive?.();
  };
  return flyTo(gateView(there), () => askGate(there, enter));
}
