import { describe, expect, it } from 'vitest';
import { EXHIBITS, REQUIRED_MEMORIES } from '../../src/data/exhibits';
import { discover, emptyProgress, isPortalUnlocked, memoriesMissing, nextObjective, sanitizeProgress, solve } from '../../src/store/progress';

describe('progress', () => {
  it('discovers each exhibit once', () => {
    const a = discover(emptyProgress(), 'crispr');
    expect(a.isNew).toBe(true);
    const b = discover(a.progress, 'crispr');
    expect(b.isNew).toBe(false);
    expect(b.progress.discovered).toEqual(['crispr']);
  });

  it('ignores unknown exhibits', () => {
    expect(discover(emptyProgress(), 'nope').isNew).toBe(false);
  });

  it('unlocks the portal at the required number of memories', () => {
    let p = emptyProgress();
    EXHIBITS.slice(0, REQUIRED_MEMORIES - 1).forEach((e) => (p = discover(p, e.id).progress));
    expect(isPortalUnlocked(p)).toBe(false);
    expect(memoriesMissing(p)).toBe(1);
    p = discover(p, EXHIBITS[REQUIRED_MEMORIES - 1].id).progress;
    expect(isPortalUnlocked(p)).toBe(true);
    expect(nextObjective(p, null)).toEqual({ kind: 'portal' });
  });

  it('solves quizzes idempotently', () => {
    const p = solve(solve(emptyProgress(), 'space'), 'space');
    expect(p.solved).toEqual(['space']);
  });

  it('prefers the current wing as objective', () => {
    const p = discover(emptyProgress(), 'crispr').progress;
    expect(nextObjective(p, 'energy')).toEqual({ kind: 'wing', wing: 'energy' });
    expect(nextObjective(emptyProgress(), null)).toEqual({ kind: 'start' });
  });

  it('sanitizes corrupted saves', () => {
    expect(sanitizeProgress(null)).toEqual(emptyProgress());
    expect(sanitizeProgress({ discovered: ['crispr', 'crispr', 'x', 3], solved: ['space', 'moon'], endingSeen: 'yes' })).toEqual({
      discovered: ['crispr'],
      solved: ['space'],
      endingSeen: false,
      story: 0,
    });
  });
});

describe('objectives with the temporary exhibition', () => {
  it('points to the hall once every wing is complete but a temporary exhibit is missing', () => {
    const p = emptyProgress();
    p.discovered = EXHIBITS.filter((e) => e.collection !== 'ephemeral').map((e) => e.id);
    expect(nextObjective({ ...p, endingSeen: true }, null)).toEqual({ kind: 'hall' });
    p.discovered = EXHIBITS.map((e) => e.id);
    expect(nextObjective({ ...p, endingSeen: true }, null)).toEqual({ kind: 'done' });
  });
});
