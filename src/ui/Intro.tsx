import { lazy, Suspense, useEffect, useState } from 'react';
import { startAmbient, unlockAudio, sfx } from '../audio/engine';
import { useContent, useT } from '../i18n';
import { progressOf, STEPS, useLoader } from '../scenes/loader';
import { useGame } from '../store/useGame';
import { Modal } from './common';
import { SettingsForm } from './Panels';

const IntroScene = lazy(() => import('../scenes/IntroScene'));

export function Intro() {
  const t = useT();
  const content = useContent();
  const done = useLoader((s) => s.done);
  const webgl = useGame((s) => s.webgl);
  const discovered = useGame((s) => s.progress.discovered.length);
  const setScreen = useGame((s) => s.setScreen);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [line, setLine] = useState(reduced ? content.intro.length : 0);
  const [settings, setSettings] = useState(false);
  const progress = progressOf(done);
  const ready = progress >= 1;

  useEffect(() => {
    if (line >= content.intro.length) return;
    const id = setTimeout(() => setLine((l) => l + 1), line === 0 ? 1600 : 2600);
    return () => clearTimeout(id);
  }, [line, content.intro.length]);

  const enter = () => {
    unlockAudio();
    startAmbient();
    sfx('portal');
    setScreen('museum');
  };
  const accessible = () => {
    unlockAudio();
    sfx('click');
    setScreen('accessible');
  };

  return (
    <div className="fixed inset-0 overflow-hidden">
      {webgl && (
        <Suspense fallback={null}>
          <IntroScene />
        </Suspense>
      )}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(2,3,8,0.85)_85%)]" />
      <main className="relative z-10 flex h-full flex-col items-center overflow-y-auto px-6 py-6 text-center sm:py-10">
        <header>
          <h1 className="anim-logo font-display text-4xl font-semibold text-gold-light drop-shadow-[0_0_25px_rgba(217,164,65,0.45)] sm:text-6xl md:text-7xl" style={{ letterSpacing: '0.25em' }}>
            CHRONOS<span className="text-holo-light"> 2046</span>
          </h1>
          <p className="anim-fade-up mt-3 font-mono text-xs uppercase tracking-[0.5em] text-white/60" style={{ animationDelay: '1.2s' }}>
            {t.subtitle}
          </p>
        </header>

        <div className="flex-1" />

        <div className="w-full max-w-md lg:me-[6vw] lg:self-end lg:text-start">
        <section className="mb-6 min-h-[7.5rem] space-y-1.5 bg-[radial-gradient(ellipse_at_center,rgba(2,3,8,0.85),transparent_70%)] px-6" aria-live="polite" aria-label={t.storyTitle}>
          {content.intro.slice(0, line).map((l, i) => (
            <p key={i} className={`anim-fade-up font-display text-sm italic sm:text-base ${i === line - 1 ? 'text-white/90' : 'text-white/50'}`}>
              {l}
            </p>
          ))}
        </section>

        <div className="space-y-4">
          <div aria-live="polite">
            <div className="mb-2 flex justify-between font-mono text-[10px] uppercase tracking-[0.25em] text-white/50">
              <span>{ready ? t.ready : t.loading}</span>
              <span data-testid="load-progress">{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-px w-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={t.loading}>
              <div className="h-full bg-gradient-to-r from-holo to-gold-light transition-all duration-500" style={{ width: `${progress * 100}%` }} />
            </div>
            <ul className="mt-2 flex justify-between font-mono text-[9px] uppercase tracking-[0.15em]">
              {STEPS.map((s) => (
                <li key={s} className={done[s] ? 'text-gold/80' : 'text-white/25'}>
                  {done[s] ? '◆' : '◇'} {t.loadingSteps[s]}
                </li>
              ))}
            </ul>
          </div>
          {!webgl && <p className="border border-holo/40 bg-holo/10 px-3 py-2 text-sm text-holo-light">{t.webglMissing}</p>}
          <div className="flex flex-col gap-3">
            {webgl && (
              <button className="btn-gold bg-obsidian/50" disabled={!ready} onClick={enter} data-testid="enter-museum">
                {discovered > 0 ? t.continue : t.enter}
              </button>
            )}
            <div className="flex flex-wrap justify-center gap-2 lg:justify-start">
              {webgl && line < content.intro.length && (
                <button
                  className="btn-ghost"
                  onClick={() => (ready ? enter() : setLine(content.intro.length))}
                  data-testid="skip-intro"
                >
                  {t.skip}
                </button>
              )}
              <button className="btn-ghost" onClick={accessible} data-testid="open-accessible">
                {t.accessibleMode}
              </button>
              <button className="btn-ghost" onClick={() => setSettings(true)} data-testid="open-settings">
                {t.settings}
              </button>
            </div>
          </div>
          <p className="font-mono text-[9px] uppercase tracking-[0.3em] text-white/30">La Nuit de l'Info 2026 · 100% procedural</p>
        </div>
        </div>
      </main>
      {settings && (
        <Modal title={t.settings} onClose={() => setSettings(false)} testId="settings-panel">
          <SettingsForm />
        </Modal>
      )}
    </div>
  );
}
