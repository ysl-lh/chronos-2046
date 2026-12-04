import { beforeEach, describe, expect, it } from 'vitest';
import { useGame } from '../../src/store/useGame';

describe('jury mode', () => {
  beforeEach(() => {
    localStorage.clear();
    useGame.setState({ jury: false, juryBackup: null, pledgeBackup: null });
    useGame.getState().resetProgress();
  });

  it('defaults to French', () => {
    expect(useGame.getState().settings.lang).toBe('fr');
  });

  it('never alters the saved progress', () => {
    useGame.getState().recover('crispr');
    useGame.getState().enterJury();
    expect(useGame.getState().progress.discovered).toEqual([]);
    useGame.getState().recover('mrna');
    useGame.getState().recover('solar');
    const saved = JSON.parse(localStorage.getItem('chronos-2046') ?? '{}');
    expect(saved.state.progress.discovered).toEqual(['crispr']);
    useGame.getState().exitJury();
    expect(useGame.getState().progress.discovered).toEqual(['crispr']);
  });

  it('never alters the saved adventure step', () => {
    useGame.getState().setStoryStep(5);
    useGame.getState().enterJury();
    expect(useGame.getState().progress.story).toBe(0);
    useGame.getState().setStoryStep(12);
    const saved = JSON.parse(localStorage.getItem('chronos-2046') ?? '{}');
    expect(saved.state.progress.story).toBe(5);
    useGame.getState().exitJury();
    expect(useGame.getState().progress.story).toBe(5);
  });

  it('never alters the saved pledge', () => {
    useGame.getState().setPledge('Une école du code dans chaque village');
    useGame.getState().enterJury();
    expect(useGame.getState().pledge).toBe('');
    useGame.getState().setPledge('Démo');
    const saved = JSON.parse(localStorage.getItem('chronos-2046') ?? '{}');
    expect(saved.state.pledge).toBe('Une école du code dans chaque village');
    useGame.getState().exitJury();
    expect(useGame.getState().pledge).toBe('Une école du code dans chaque village');
  });
});
