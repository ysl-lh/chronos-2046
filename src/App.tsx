import { lazy, Suspense, useEffect } from 'react';
import { STRINGS } from './i18n/strings';
import { player } from './player/playerState';
import { isPortalUnlocked } from './store/progress';
import { loadMuseum, startLoading, useLoader } from './scenes/loader';
import { useGame } from './store/useGame';
import { AccessibleMuseum } from './ui/AccessibleMuseum';
import { Ending } from './ui/Ending';
import { Hud } from './ui/Hud';
import { Intro } from './ui/Intro';
import { Panels } from './ui/Panels';

const MuseumScene = lazy(loadMuseum);

function hasWebGL() {
  try {
    if (new URLSearchParams(window.location.search).has('nowebgl')) return false;
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

declare global {
  interface Window {
    __chronos?: unknown;
  }
}

export default function App() {
  const screen = useGame((s) => s.screen);
  const lang = useGame((s) => s.settings.lang);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const webgl = useGame((s) => s.webgl);

  useEffect(() => {
    const ok = hasWebGL();
    useGame.getState().setWebgl(ok);
    startLoading(ok);
    if (new URLSearchParams(window.location.search).has('e2e')) {
      window.__chronos = { game: useGame, player, loader: useLoader, isPortalUnlocked };
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = `CHRONOS 2046 — ${STRINGS[lang].subtitle}`;
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reduced);
  }, [reduced]);

  useEffect(() => {
    if (!webgl && (screen === 'museum' || screen === 'ending')) useGame.getState().setScreen('accessible');
  }, [webgl, screen]);

  return (
    <>
      {screen === 'intro' && <Intro />}
      {screen === 'museum' && webgl && (
        <>
          <Suspense fallback={<div className="fixed inset-0 grid place-items-center font-mono text-xs uppercase tracking-[0.3em] text-gold/70">CHRONOS 2046</div>}>
            <MuseumScene />
          </Suspense>
          <Hud />
          <Panels />
        </>
      )}
      {screen === 'accessible' && <AccessibleMuseum />}
      {screen === 'ending' && <Ending />}
    </>
  );
}
