import { SPAWN } from '../world/layout';

export const player = {
  x: SPAWN.x,
  z: SPAWN.z,
  yaw: SPAWN.yaw,
  pitch: 0,
  teleport(x: number, z: number, yaw = 0) {
    this.x = x;
    this.z = z;
    this.yaw = yaw;
    this.pitch = 0;
  },
};

export const input = {
  moveX: 0,
  moveY: 0,
  lookX: 0,
  lookY: 0,
  keys: new Set<string>(),
  interact: 0,
};
