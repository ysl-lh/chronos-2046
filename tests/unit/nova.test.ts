import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { NOVA_GLB_ASSET, NOVA_GLB_URL } from '../../src/nova/config';
import { EMOTIONS } from '../../src/nova/emotion';
import { clipFor, fit, FRAME, TALK_CLIP } from '../../src/nova/rig';

interface Gltf {
  asset: { version: string };
  extensionsUsed?: string[];
  extensionsRequired?: string[];
  materials: { name: string }[];
  animations: { name: string }[];
}

function readGlb() {
  const bytes = readFileSync(resolve(__dirname, '../../public/models/nova.glb'));
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const jsonLength = view.getUint32(12, true);
  return {
    bytes,
    magic: bytes.toString('latin1', 0, 4),
    version: view.getUint32(4, true),
    length: view.getUint32(8, true),
    chunk: bytes.toString('latin1', 16, 20),
    json: JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength)) as Gltf,
  };
}

describe('NOVA GLB asset', () => {
  const glb = readGlb();

  it('is an intact glTF 2.0 binary within the size budget', () => {
    expect(glb.magic).toBe('glTF');
    expect(glb.version).toBe(2);
    expect(glb.length).toBe(glb.bytes.byteLength);
    expect(glb.chunk).toBe('JSON');
    expect(glb.json.asset.version).toBe('2.0');
    expect(glb.bytes.byteLength).toBeLessThanOrEqual(1.5 * 1024 * 1024);
  });

  it('needs no external decoder', () => {
    expect(glb.json.extensionsRequired ?? []).toEqual([]);
    expect((glb.json.extensionsUsed ?? []).filter((e) => /draco|basisu|ktx/i.test(e))).toEqual([]);
  });

  it('has the clips every emotion and the voice use, and a Glow material', () => {
    const names = glb.json.animations.map((a) => a.name);
    for (const style of Object.values(EMOTIONS)) expect(names).toContain(style.clip);
    expect(names).toContain(TALK_CLIP);
    expect(glb.json.materials.map((m) => m.name)).toContain('Glow');
  });

  it('is kept in the bundle but disabled until the challenges allow an external model', () => {
    expect(NOVA_GLB_URL).toBeNull();
    expect(existsSync(resolve(__dirname, '../../public', `.${NOVA_GLB_ASSET}`))).toBe(true);
  });
});

describe('NOVA rig', () => {
  it('maps emotions to clips, case-insensitively, falling back to Idle and never to Talk', () => {
    expect(clipFor(['idle', 'happy'], 'joy')).toBe('happy');
    expect(clipFor(['Idle', 'Talk'], 'amazed')).toBe('Idle');
    expect(clipFor(['Talk', 'Spin'], 'calm')).toBe('Spin');
    expect(clipFor(['Talk'], 'calm')).toBeUndefined();
  });

  it('centres the model and fits its height to the frame', () => {
    const min = { x: -0.3, y: 0, z: -0.2 };
    const max = { x: 0.3, y: 1.2, z: 0.3 };
    for (const portrait of [false, true]) {
      const { scale, offset } = fit(min, max, portrait);
      const height = portrait ? FRAME.tall : FRAME.wide;
      expect((max.y - min.y) * scale).toBeCloseTo(height);
      expect(min.y * scale + offset[1]).toBeCloseTo(FRAME.center - height / 2);
      expect((min.x + max.x) * scale * 0.5 + offset[0]).toBeCloseTo(0);
      expect((min.z + max.z) * scale * 0.5 + offset[2]).toBeCloseTo(0);
    }
  });
});
