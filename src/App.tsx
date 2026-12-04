import { lazy, Suspense, useEffect } from 'react';
import { STRINGS } from './i18n/strings';
import { loadArabic } from './fonts';
import { player } from './player/playerState';
import { isPortalUnlocked } from './store/progress';
import { loadMuseum, startLoading, useLoader } from './scenes/loader';
import { useGame } from './store/useGame';
import { PLACEMENTS } from './world/layout';
import { AccessibleMuseum } from './ui/AccessibleMuseum';
import { Ending } from './ui/Ending';
import { Hud } from './ui/Hud';
import { Intro } from './ui/Intro';
import { useT } from './i18n';
import { Panels } from './ui/Panels';
import { StoryScreen } from './story/StoryScreen';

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

function ContextLost() {
  const t = useT();
  const lost = useGame((s) => s.contextLost);
  if (!lost) return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-obsidian/90 p-6 text-center" role="alertdialog" aria-live="assertive" aria-label={t.ctxLost} data-testid="context-lost">
      <div className="max-w-sm">
        <p className="mb-5 font-display text-lg text-gold-light">{t.ctxLost}</p>
        <button className="btn-gold" onClick={() => useGame.getState().setScreen('accessible')} data-testid="ctx-fallback">
          {t.ctxFallback}
        </button>
      </div>
    </div>
  );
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
    const params = new URLSearchParams(window.location.search);
    if (params.has('e2e')) window.__chronos = { game: useGame, player, loader: useLoader, isPortalUnlocked, placements: PLACEMENTS };
    if (params.has('jury')) useGame.getState().enterJury();
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = `CHRONOS 2046 — ${STRINGS[lang].subtitle}`;
    if (lang === 'ar') void loadArabic();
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
      {screen === 'story' && <StoryScreen />}
      {screen === 'museum' && webgl && (
        <>
          <Suspense fallback={<div className="fixed inset-0 grid place-items-center font-mono text-xs uppercase tracking-[0.3em] text-gold/70">CHRONOS 2046</div>}>
            <MuseumScene />
          </Suspense>
          <Hud />
          <Panels />
          <ContextLost />
        </>
      )}
      {screen === 'accessible' && <AccessibleMuseum />}
      {screen === 'ending' && <Ending />}
    </>
  );
}
