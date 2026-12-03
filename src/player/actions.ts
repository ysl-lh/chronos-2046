import { sfx } from '../audio/engine';
import { isPortalUnlocked } from '../store/progress';
import { useGame, type Focus } from '../store/useGame';
import { releaseLock } from './pointerLock';

export function interact(focus: Focus) {
  const s = useGame.getState();
  if (!focus || s.panel || s.travelling) return;
  if (focus.kind === 'exhibit') {
    releaseLock();
    const isNew = !s.progress.discovered.includes(focus.id);
    s.openExhibit(focus.id);
    sfx(isNew ? 'memory' : 'open');
  } else if (focus.kind === 'quiz') {
    releaseLock();
    s.openQuiz(focus.wing);
    sfx('open');
  } else if (focus.kind === 'portal') {
    if (isPortalUnlocked(s.progress)) {
      releaseLock();
      sfx('portal');
      s.setTravelling(true);
    } else {
      sfx('denied');
    }
  }
}

export function openPanelFromGame(panel: Parameters<ReturnType<typeof useGame.getState>['openPanel']>[0]) {
  releaseLock();
  useGame.getState().openPanel(panel);
  sfx('click');
}
