import { CIRCLE_COLLIDERS, PLAYER_RADIUS, WALLS, roomAt, type Circle, type Rect } from '../world/layout';

export interface Vec2 {
  x: number;
  z: number;
}

function pushOutOfRect(p: Vec2, r: Rect, radius: number): boolean {
  const cx = Math.max(r.minX, Math.min(p.x, r.maxX));
  const cz = Math.max(r.minZ, Math.min(p.z, r.maxZ));
  const dx = p.x - cx;
  const dz = p.z - cz;
  const d2 = dx * dx + dz * dz;
  if (d2 >= radius * radius) return false;
  if (d2 > 1e-8) {
    const d = Math.sqrt(d2);
    p.x = cx + (dx / d) * radius;
    p.z = cz + (dz / d) * radius;
    return true;
  }
  const left = p.x - r.minX;
  const right = r.maxX - p.x;
  const top = p.z - r.minZ;
  const bottom = r.maxZ - p.z;
  const m = Math.min(left, right, top, bottom);
  if (m === left) p.x = r.minX - radius;
  else if (m === right) p.x = r.maxX + radius;
  else if (m === top) p.z = r.minZ - radius;
  else p.z = r.maxZ + radius;
  return true;
}

function pushOutOfCircle(p: Vec2, c: Circle, radius: number): boolean {
  const dx = p.x - c.x;
  const dz = p.z - c.z;
  const min = c.r + radius;
  const d2 = dx * dx + dz * dz;
  if (d2 >= min * min) return false;
  const d = Math.sqrt(d2) || 1e-4;
  const nx = d2 > 1e-8 ? dx / d : 0;
  const nz = d2 > 1e-8 ? dz / d : 1;
  p.x = c.x + nx * min;
  p.z = c.z + nz * min;
  return true;
}

export function resolve(p: Vec2, radius = PLAYER_RADIUS, walls: Rect[] = WALLS, circles: Circle[] = CIRCLE_COLLIDERS): Vec2 {
  const out = { ...p };
  for (let i = 0; i < 3; i++) {
    let hit = false;
    for (const w of walls) hit = pushOutOfRect(out, w, radius) || hit;
    for (const c of circles) hit = pushOutOfCircle(out, c, radius) || hit;
    if (!hit) break;
  }
  return out;
}

export function isWalkable(p: Vec2): boolean {
  return roomAt(p.x, p.z) !== null;
}

export function step(from: Vec2, delta: Vec2): Vec2 {
  const len = Math.hypot(delta.x, delta.z);
  const steps = Math.max(1, Math.ceil(len / 0.25));
  let cur = { ...from };
  for (let i = 0; i < steps; i++) {
    const next = resolve({ x: cur.x + delta.x / steps, z: cur.z + delta.z / steps });
    if (!isWalkable(next)) break;
    cur = next;
  }
  return cur;
}
