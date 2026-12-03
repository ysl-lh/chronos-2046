import { describe, expect, it } from 'vitest';
import { isWalkable, resolve, step } from '../../src/player/collision';
import { CIRCLE_COLLIDERS, LOBBY_HALF, PLACEMENTS, PLAYER_RADIUS, QUIZ_POINTS, SPAWN, WALLS, WORLD_BOUNDS } from '../../src/world/layout';

describe('collision', () => {
  it('spawn is free and walkable', () => {
    expect(isWalkable(SPAWN)).toBe(true);
    expect(resolve({ x: SPAWN.x, z: SPAWN.z })).toEqual({ x: SPAWN.x, z: SPAWN.z });
  });

  it('blocks walking through a lobby wall', () => {
    let p = { x: 8, z: 0 };
    for (let i = 0; i < 100; i++) p = step(p, { x: 0, z: 0.2 });
    expect(p.z).toBeLessThan(LOBBY_HALF);
  });

  it('allows walking through a doorway into a wing', () => {
    let p = { x: 0, z: -5 };
    for (let i = 0; i < 200; i++) p = step(p, { x: 0, z: -0.2 });
    expect(p.z).toBeLessThan(-30);
  });

  it('cannot tunnel with a huge step', () => {
    const p = step({ x: 8, z: 0 }, { x: 0, z: 40 });
    expect(p.z).toBeLessThan(LOBBY_HALF);
  });

  it('every exhibit and terminal is reachable from spawn', () => {
    const cell = 0.5;
    const key = (x: number, z: number) => `${x},${z}`;
    const free = (x: number, z: number) => {
      const p = { x: x * cell, z: z * cell };
      if (!isWalkable(p)) return false;
      const r = resolve(p);
      return Math.abs(r.x - p.x) < 1e-6 && Math.abs(r.z - p.z) < 1e-6;
    };
    const start = [Math.round(SPAWN.x / cell), Math.round(SPAWN.z / cell)];
    const seen = new Set([key(start[0], start[1])]);
    const queue = [start];
    while (queue.length) {
      const [x, z] = queue.shift()!;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx;
        const nz = z + dz;
        const k = key(nx, nz);
        if (seen.has(k) || nx * cell < WORLD_BOUNDS.minX || nx * cell > WORLD_BOUNDS.maxX || nz * cell < WORLD_BOUNDS.minZ || nz * cell > WORLD_BOUNDS.maxZ) continue;
        if (!free(nx, nz)) continue;
        seen.add(k);
        queue.push([nx, nz]);
      }
    }
    const near = (tx: number, tz: number, d: number) =>
      [...seen].some((k) => {
        const [x, z] = k.split(',').map(Number);
        return Math.hypot(x * cell - tx, z * cell - tz) < d;
      });
    for (const p of PLACEMENTS) expect(near(p.x, p.z, 2.2), p.id).toBe(true);
    for (const q of Object.values(QUIZ_POINTS)) expect(near(q.x, q.z, 2.2)).toBe(true);
    expect(near(0, 0, 4)).toBe(true);
  });

  it('colliders do not overlap walls', () => {
    for (const c of CIRCLE_COLLIDERS) {
      for (const w of WALLS) {
        const cx = Math.max(w.minX, Math.min(c.x, w.maxX));
        const cz = Math.max(w.minZ, Math.min(c.z, w.maxZ));
        expect(Math.hypot(c.x - cx, c.z - cz)).toBeGreaterThan(c.r + PLAYER_RADIUS * 2);
      }
    }
  });
});
