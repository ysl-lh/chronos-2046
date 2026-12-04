import { lazy, Suspense, useEffect, useState } from 'react';
import { sfx, startAmbient, unlockAudio } from '../audio/engine';
import { TOUR_IDS, TOURS, tourMinutes } from '../data/exhibits';
import { fmt, useContent, useT } from '../i18n';
import { goTourStep } from '../player/actions';
import { player } from '../player/playerState';
import { progressOf, STEPS, useLoader } from '../scenes/loader';
import { useGame } from '../store/useGame';
import { lastStep } from '../story/script';
import { useStoryText } from '../story/text';
import { SPAWN } from '../world/layout';
import { LangSwitch, Modal } from './common';
import { SettingsForm } from './Panels';

const IntroScene = lazy(() => import('../scenes/IntroScene'));

function ModeButton({ index, title, desc, tag, onClick, disabled, primary, testId }: { index: string; title: string; desc: string; tag?: string; onClick: () => void; disabled?: boolean; primary?: boolean; testId: string }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      data-testid={testId}
      className={`group flex w-full items-start gap-4 border px-4 py-3.5 text-start transition-colors disabled:cursor-wait disabled:opacity-50 ${primary ? 'border-gold/80 bg-gold/10 hover:bg-gold/20' : 'border-white/15 bg-obsidian/60 hover:border-holo/70 hover:bg-holo/5'}`}
    >
      <span className={`pt-0.5 font-mono text-xs ${primary ? 'text-gold-light' : 'text-white/50'}`} aria-hidden="true">
        {index}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className={`font-display text-lg ${primary ? 'text-gold-light' : 'text-white'}`}>{title}</span>
          {tag && <span className="border border-gold/60 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] text-gold-light">{tag}</span>}
        </span>
        <span className="mt-0.5 block text-sm leading-snug text-white/70">{desc}</span>
      </span>
      <span className="self-center text-xl text-white/55 transition-transform group-hover:translate-x-1 rtl:rotate-180 rtl:group-hover:-translate-x-1" aria-hidden="true">
        →
      </span>
    </button>
  );
}

export function startMuseum(mode: 'guided' | 'free') {
  const s = useGame.getState();
  unlockAudio();
  startAmbient();
  sfx('portal');
  player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
  s.setScreen('museum');
  if (mode === 'guided') goTourStep(s.tour && s.tourStep > 0 && s.progress.discovered.length > 0 ? s.tourStep : 0);
  else s.setTour(false);
  if (!s.onboarded && !s.jury) s.openPanel('onboarding');
}

export function startStory() {
  const s = useGame.getState();
  unlockAudio();
  startAmbient();
  sfx('open');
  if (s.progress.story >= lastStep) s.setStoryStep(0);
  s.setScreen('story');
}

export function Intro() {
  const t = useT();
  const st = useStoryText();
  const story = useGame((s) => s.progress.story);
  const content = useContent();
  const done = useLoader((s) => s.done);
  const webgl = useGame((s) => s.webgl);
  const jury = useGame((s) => s.jury);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const tourId = useGame((s) => s.tourId);
  const setTourId = useGame((s) => s.setTourId);
  const [line, setLine] = useState(0);
  const [settings, setSettings] = useState(false);
  const progress = progressOf(done);
  const ready = progress >= 1;
  const lines = content.intro;

  useEffect(() => {
    if (reduced || line >= lines.length - 1) return;
    const id = setTimeout(() => setLine((l) => l + 1), line === 0 ? 2400 : 3200);
    return () => clearTimeout(id);
  }, [line, lines.length, reduced]);
  const shown = reduced ? lines.length - 1 : line;

  return (
    <div className="fixed inset-0 overflow-hidden">
      {webgl && (
        <Suspense fallback={null}>
          <IntroScene />
        </Suspense>
      )}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_30%,rgba(2,3,8,0.85)_85%)]" />
      <main className="relative z-10 flex h-full flex-col items-center overflow-y-auto px-5 py-5 text-center sm:py-8">
        <div className="flex w-full max-w-6xl justify-center sm:justify-end">
          <LangSwitch />
        </div>
        <header className="mt-4 sm:mt-6">
          <h1 className="anim-logo font-display text-4xl font-semibold text-gold-light drop-shadow-[0_0_25px_rgba(217,164,65,0.45)] sm:text-6xl md:text-7xl" style={{ letterSpacing: '0.25em' }}>
            CHRONOS<span className="text-holo-light"> 2046</span>
          </h1>
          <p className="anim-fade-up mt-3 font-mono text-xs uppercase tracking-[0.5em] text-white/70" style={{ animationDelay: '1.2s' }}>
            {t.subtitle}
          </p>
        </header>

        <div className="flex-1" />

        <div className="w-full max-w-md rounded-sm py-4 max-lg:bg-obsidian/80 max-lg:px-4 max-lg:backdrop-blur-sm lg:ml-auto lg:mr-[5vw] lg:text-start">
          <p key={shown} className="anim-fade-up mb-5 min-h-[3.5rem] font-display text-base italic leading-snug text-white/90 sm:text-lg" aria-live="polite" aria-label={t.storyTitle}>
            {lines[shown]}
          </p>

          <div className="mb-4" aria-live="polite">
            <div className="mb-1.5 flex justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-white/60">
              <span>{ready ? t.ready : t.loading}</span>
              <span data-testid="load-progress">{Math.round(progress * 100)}%</span>
            </div>
            <div className="h-px w-full bg-white/15" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-label={t.loading}>
              <div className="h-full bg-gradient-to-r from-holo to-gold-light transition-all duration-500" style={{ width: `${progress * 100}%` }} />
            </div>
            <ul className="mt-1.5 flex justify-between gap-1 font-mono text-[9px] uppercase tracking-[0.1em]">
              {STEPS.map((s) => (
                <li key={s} className={done[s] ? 'text-gold/90' : 'text-white/50'}>
                  {done[s] ? '◆' : '◇'} {t.loadingSteps[s]}
                </li>
              ))}
            </ul>
          </div>

          <h2 className="hud-label mb-2">{t.modesTitle}</h2>
          {!webgl && <p className="mb-3 border border-holo/40 bg-holo/10 px-3 py-2 text-sm text-holo-light">{t.webglMissing}</p>}
          <div className="space-y-2">
            <ModeButton index="01" primary tag={t.recommended} title={story > 0 && story < lastStep ? st.ui.resume : st.ui.adventure} desc={st.ui.adventureDesc} onClick={startStory} testId="mode-story" />
            {webgl && (
              <ModeButton
                index="02"
                title={`${t.modeGuided} · ${t.tourNames[tourId]}`}
                desc={fmt(t.modeGuidedDesc, { n: TOURS[tourId].length, min: tourMinutes(tourId) })}
                disabled={!ready}
                onClick={() => startMuseum('guided')}
                testId="mode-guided"
              />
            )}
            {webgl && (
              <fieldset className="flex flex-wrap items-center gap-1.5 ps-1" data-testid="tour-choice">
                <legend className="sr-only">{t.chooseTour}</legend>
                <span className="me-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/55" aria-hidden="true">
                  {t.chooseTour}
                </span>
                {TOUR_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={tourId === id}
                    onClick={() => setTourId(id)}
                    className={`min-h-[36px] border px-2.5 py-1 text-xs ${tourId === id ? 'border-gold/70 bg-gold/10 text-gold-light' : 'border-white/15 text-white/70 hover:border-white/40'}`}
                    data-testid={`tour-${id}`}
                  >
                    {t.tourNames[id]}
                  </button>
                ))}
              </fieldset>
            )}
            {webgl && <ModeButton index="03" title={t.modeFree} desc={t.modeFreeDesc} disabled={!ready} onClick={() => startMuseum('free')} testId="mode-free" />}
            <ModeButton
              index={webgl ? '04' : '02'}
              title={t.accessibleMode}
              desc={t.modeAccessibleDesc}
              onClick={() => {
                unlockAudio();
                sfx('click');
                useGame.getState().setScreen('accessible');
              }}
              testId="mode-accessible"
            />
          </div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
            <button className="btn-ghost" onClick={() => setSettings(true)} data-testid="open-settings">
              {t.settings}
            </button>
            <button
              className={`btn-ghost ${jury ? 'border-holo/70 text-holo-light' : ''}`}
              aria-pressed={jury}
              data-testid="toggle-jury"
              onClick={() => (jury ? useGame.getState().exitJury() : useGame.getState().enterJury())}
            >
              {jury ? '◆ ' : ''}
              {t.juryDemo}
            </button>
          </div>
          <p className="mt-4 font-mono text-[9px] uppercase tracking-[0.25em] text-white/50">La Nuit de l’Info 2026 · 100 % {t.proceduralLabel}</p>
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
