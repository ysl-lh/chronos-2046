import { EPHEMERAL, inWing } from '../data/exhibits';
import type { ModelKey, WingId } from '../data/types';

export type Side = 'n' | 's' | 'e' | 'w';

export interface Rect {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface Room extends Rect {
  id: WingId | 'lobby' | `corridor-${WingId}`;
  wing: WingId | null;
  height: number;
  doors: Partial<Record<Side, number>>;
  open: Side[];
}

export interface Circle {
  x: number;
  z: number;
  r: number;
}

export interface Placement {
  id: string;
  wing: WingId;
  model: ModelKey;
  x: number;
  z: number;
  rotY: number;
}

export const LOBBY_HALF = 15;
export const CORRIDOR_LEN = 12;
export const DOOR_WIDTH = 6;
export const WING_HALF = 13;
export const WING_DEPTH = 26;
export const WALL_T = 0.5;
export const PLAYER_RADIUS = 0.4;
export const EYE_HEIGHT = 1.7;
export const SPAWN = { x: 0, z: 9, yaw: 0 };
export const PORTAL = { x: 0, z: 0, r: 3.2 };

export const WING_DIRS: Record<WingId, { dx: number; dz: number; side: Side; back: Side }> = {
  space: { dx: 0, dz: -1, side: 'n', back: 's' },
  technology: { dx: 1, dz: 0, side: 'e', back: 'w' },
  health: { dx: 0, dz: 1, side: 's', back: 'n' },
  energy: { dx: -1, dz: 0, side: 'w', back: 'e' },
};

const WING_IDS = Object.keys(WING_DIRS) as WingId[];

export function wingFrame(wing: WingId) {
  const { dx, dz } = WING_DIRS[wing];
  const start = LOBBY_HALF + CORRIDOR_LEN;
  return {
    toWorld(u: number, v: number) {
      const d = start + v;
      return dz !== 0 ? { x: u * -dz, z: d * dz } : { x: d * dx, z: u * dx };
    },
    center: { x: dx * (start + WING_DEPTH / 2), z: dz * (start + WING_DEPTH / 2) },
  };
}

function spanRect(wing: WingId, from: number, to: number, half: number): Rect {
  const { dx, dz } = WING_DIRS[wing];
  if (dz !== 0) {
    const a = from * dz;
    const b = to * dz;
    return { minX: -half, maxX: half, minZ: Math.min(a, b), maxZ: Math.max(a, b) };
  }
  const a = from * dx;
  const b = to * dx;
  return { minX: Math.min(a, b), maxX: Math.max(a, b), minZ: -half, maxZ: half };
}

export const ROOMS: Room[] = [
  {
    id: 'lobby',
    wing: null,
    minX: -LOBBY_HALF,
    maxX: LOBBY_HALF,
    minZ: -LOBBY_HALF,
    maxZ: LOBBY_HALF,
    height: 12,
    doors: { n: 0, s: 0, e: 0, w: 0 },
    open: [],
  },
  ...WING_IDS.flatMap((wing): Room[] => {
    const { side, back } = WING_DIRS[wing];
    const corridorOpen: Side[] = side === 'n' || side === 's' ? ['n', 's'] : ['e', 'w'];
    return [
      {
        id: `corridor-${wing}`,
        wing: null,
        ...spanRect(wing, LOBBY_HALF, LOBBY_HALF + CORRIDOR_LEN, DOOR_WIDTH / 2),
        height: 6,
        doors: {},
        open: corridorOpen,
      },
      {
        id: wing,
        wing,
        ...spanRect(wing, LOBBY_HALF + CORRIDOR_LEN, LOBBY_HALF + CORRIDOR_LEN + WING_DEPTH, WING_HALF),
        height: 8,
        doors: { [back]: 0 },
        open: [],
      },
    ];
  }),
];

export function buildWalls(rooms: Room[] = ROOMS): (Rect & { room: Room['id']; side: Side })[] {
  const walls: (Rect & { room: Room['id']; side: Side })[] = [];
  const t = WALL_T / 2;
  for (const r of rooms) {
    for (const side of ['n', 's', 'e', 'w'] as Side[]) {
      if (r.open.includes(side)) continue;
      const horizontal = side === 'n' || side === 's';
      const fixed = side === 'n' ? r.minZ : side === 's' ? r.maxZ : side === 'w' ? r.minX : r.maxX;
      const lo = horizontal ? r.minX : r.minZ;
      const hi = horizontal ? r.maxX : r.maxZ;
      const door = r.doors[side];
      const spans: [number, number][] =
        door === undefined ? [[lo, hi]] : [[lo, door - DOOR_WIDTH / 2], [door + DOOR_WIDTH / 2, hi]];
      for (const [a, b] of spans) {
        if (b - a <= 0.01) continue;
        walls.push(
          horizontal
            ? { minX: a - t, maxX: b + t, minZ: fixed - t, maxZ: fixed + t, room: r.id, side }
            : { minX: fixed - t, maxX: fixed + t, minZ: a - t, maxZ: b + t, room: r.id, side },
        );
      }
    }
  }
  return walls;
}

export const WALLS = buildWalls();

const SLOTS: [number, number][] = [
  [-8.5, 6],
  [-8.5, 15.5],
  [0, 21.5],
  [8.5, 15.5],
  [8.5, 6],
];

const CURIOUS_SLOT: [number, number] = [-9, 23];

export const QUIZ_SLOT: [number, number] = [0, 11];

const WING_PLACEMENTS: Placement[] = WING_IDS.flatMap((wing) => {
  const frame = wingFrame(wing);
  const quiz = frame.toWorld(QUIZ_SLOT[0], QUIZ_SLOT[1]);
  const exhibits = inWing(wing);
  const permanent = exhibits.filter((e) => e.collection !== 'curious').sort((a, b) => a.year - b.year);
  const curious = exhibits.filter((e) => e.collection === 'curious');
  return [...permanent, ...curious].map((e, i) => {
    const [u, v] = e.collection === 'curious' ? CURIOUS_SLOT : SLOTS[i % SLOTS.length];
    const p = frame.toWorld(u, v);
    return { id: e.id, wing, model: e.model, x: p.x, z: p.z, rotY: Math.atan2(quiz.x - p.x, quiz.z - p.z) };
  });
});

const HALL_RADIUS = 8.6;
const HALL_PLACEMENTS: Placement[] = EPHEMERAL.map((e, i) => {
  const a = Math.PI / 4 + (i * Math.PI) / 2;
  const x = Math.round(Math.sin(a) * HALL_RADIUS * 100) / 100;
  const z = Math.round(Math.cos(a) * HALL_RADIUS * 100) / 100;
  return { id: e.id, wing: e.wing, model: e.model, x, z, rotY: Math.atan2(-x, -z) };
});

export const PLACEMENTS: Placement[] = [...HALL_PLACEMENTS, ...WING_PLACEMENTS];

export const QUIZ_POINTS: Record<WingId, { x: number; z: number }> = Object.fromEntries(
  WING_IDS.map((w) => {
    const p = wingFrame(w).toWorld(QUIZ_SLOT[0], QUIZ_SLOT[1]);
    return [w, p];
  }),
) as Record<WingId, { x: number; z: number }>;

export const LOBBY_COLUMNS: Circle[] = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
  return { x: Math.sin(a) * 10.5, z: Math.cos(a) * 10.5, r: 0.75 };
});

const PLAQUE_OFFSET = 11.4;

export const PLAQUES: Record<'edition' | 'ephemeral', { x: number; z: number; rotY: number }> = {
  edition: { x: PLAQUE_OFFSET, z: -PLAQUE_OFFSET, rotY: Math.atan2(-PLAQUE_OFFSET, PLAQUE_OFFSET) },
  ephemeral: { x: -PLAQUE_OFFSET, z: -PLAQUE_OFFSET, rotY: Math.atan2(PLAQUE_OFFSET, PLAQUE_OFFSET) },
};

export const CIRCLE_COLLIDERS: Circle[] = [
  { ...PORTAL },
  ...LOBBY_COLUMNS,
  ...PLACEMENTS.map((p) => ({ x: p.x, z: p.z, r: 1.15 })),
  ...WING_IDS.map((w) => ({ ...QUIZ_POINTS[w], r: 1.0 })),
  ...Object.values(PLAQUES).map((p) => ({ x: p.x, z: p.z, r: 1.1 })),
];

export function roomAt(x: number, z: number): Room | null {
  for (const r of ROOMS) if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) return r;
  return null;
}

export const WORLD_BOUNDS: Rect = {
  minX: -(LOBBY_HALF + CORRIDOR_LEN + WING_DEPTH),
  maxX: LOBBY_HALF + CORRIDOR_LEN + WING_DEPTH,
  minZ: -(LOBBY_HALF + CORRIDOR_LEN + WING_DEPTH),
  maxZ: LOBBY_HALF + CORRIDOR_LEN + WING_DEPTH,
};
