import { sfx } from '../audio/engine';
import { NAV_ORDER } from '../data/exhibits';
import { tourOf } from '../data/tour';
import type { WingId } from '../data/types';
import { isPortalUnlocked } from '../store/progress';
import { useGame, type Focus } from '../store/useGame';
import { exhibitView, flyThroughGate, flyTo, lobbyView, portalView, quizView, wingView } from './navigation';
import { releaseLock } from './pointerLock';

const idle = () => {
  const s = useGame.getState();
  return s.screen === 'museum' && !s.travelling;
};

export function closeAllPanels() {
  useGame.setState({ panel: null, stack: [] });
}

export function openPanelFromGame(panel: Parameters<ReturnType<typeof useGame.getState>['openPanel']>[0]) {
  releaseLock();
  useGame.getState().openPanel(panel);
  sfx('click');
}

export function openExhibitNow(id: string) {
  const s = useGame.getState();
  const isNew = !s.progress.discovered.includes(id);
  s.openExhibit(id);
  sfx(isNew ? 'memory' : 'open');
}

export function approachExhibit(id: string) {
  if (!idle()) return;
  releaseLock();
  const s = useGame.getState();
  s.setNavIndex(NAV_ORDER.indexOf(id));
  if (!flyThroughGate(exhibitView(id), () => openExhibitNow(id))) openExhibitNow(id);
}

export function approachQuiz(wing: WingId) {
  if (!idle()) return;
  releaseLock();
  const open = () => {
    useGame.getState().openQuiz(wing);
    sfx('open');
  };
  if (!flyThroughGate(quizView(wing), open)) open();
}

export function goToPoint(x: number, z: number) {
  if (!idle() || useGame.getState().panel) return;
  flyTo({ x, z });
}

export function goLobby() {
  if (!idle()) return;
  closeAllPanels();
  flyTo(lobbyView());
}

export function goWing(wing: WingId) {
  if (!idle()) return;
  closeAllPanels();
  flyThroughGate(wingView(wing));
}

export function goPortalView() {
  if (!idle()) return;
  closeAllPanels();
  flyTo(portalView());
}

export function stepExhibit(dir: 1 | -1) {
  const s = useGame.getState();
  if (!idle()) return;
  const n = NAV_ORDER.length;
  const idx = s.navIndex < 0 ? (dir === 1 ? 0 : n - 1) : (s.navIndex + dir + n) % n;
  closeAllPanels();
  approachExhibit(NAV_ORDER[idx]);
}

export function crossPortal() {
  const s = useGame.getState();
  if (!idle()) return;
  if (!isPortalUnlocked(s.progress)) {
    sfx('denied');
    return;
  }
  releaseLock();
  closeAllPanels();
  sfx('portal');
  if (!flyTo(portalView(), () => useGame.getState().setTravelling(true))) s.setTravelling(true);
}

export function goTourStep(i: number) {
  const s = useGame.getState();
  const tour = tourOf(s.tourId);
  const step = Math.max(0, Math.min(tour.length - 1, i));
  const def = tour[step];
  releaseLock();
  closeAllPanels();
  s.setTour(true, step);
  if (!idle()) return;
  if (def.kind === 'exhibit') {
    const id = def.id;
    s.setNavIndex(NAV_ORDER.indexOf(id));
    flyThroughGate(exhibitView(id), () => {
      const isNew = useGame.getState().recover(id);
      sfx(isNew ? 'memory' : 'open');
    });
  } else flyTo(def.kind === 'welcome' ? lobbyView() : portalView());
}

export function interact(focus: Focus) {
  const s = useGame.getState();
  if (!focus || s.panel || s.travelling) return;
  if (focus.kind === 'exhibit') {
    releaseLock();
    openExhibitNow(focus.id);
  } else if (focus.kind === 'quiz') {
    releaseLock();
    s.openQuiz(focus.wing);
    sfx('open');
  } else crossPortal();
}

export function showInMuseum(id: string) {
  closeAllPanels();
  if (!idle()) return;
  useGame.getState().setNavIndex(NAV_ORDER.indexOf(id));
  flyThroughGate(exhibitView(id));
}
