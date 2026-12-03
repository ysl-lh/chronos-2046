import { useEffect, useState } from 'react';
import { EXHIBITS, EXHIBIT_BY_ID, REQUIRED_MEMORIES } from '../data/exhibits';
import { fmt, useContent, useT } from '../i18n';
import { openPanelFromGame } from '../player/actions';
import { isTouchDevice } from '../player/pointerLock';
import { isPortalUnlocked, memoriesMissing, nextObjective, nextTourStop } from '../store/progress';
import { useGame } from '../store/useGame';
import { Icon } from './common';
import { Minimap } from './Minimap';
import { WING_COLORS } from './Panels';
import { TouchControls } from './TouchControls';

function FocusPrompt() {
  const focus = useGame((s) => s.focus);
  const progress = useGame((s) => s.progress);
  const content = useContent();
  const t = useT();
  const touch = isTouchDevice();
  if (!focus) return null;
  let title = '';
  let action = touch ? t.tap : t.pressE;
  let sub = '';
  if (focus.kind === 'exhibit') {
    const meta = EXHIBIT_BY_ID[focus.id];
    title = content.exhibits[focus.id].title;
    sub = `${meta.year} · ${meta.kind === 'fictional' ? t.fictional : t.historical}`;
  } else if (focus.kind === 'quiz') {
    title = t.quizTerminal;
    sub = content.wings[focus.wing].name;
  } else {
    title = 'CHRONOS';
    action = isPortalUnlocked(progress) ? (touch ? t.tap : t.portalOpen) : fmt(t.portalLocked, { n: memoriesMissing(progress) });
  }
  return (
    <div className="pointer-events-none absolute left-1/2 top-[58%] -translate-x-1/2 text-center anim-fade-up" data-testid="focus-prompt">
      <p className="font-display text-lg text-white drop-shadow">{title}</p>
      {sub && <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/60">{sub}</p>}
      <p className="mt-2 inline-block border border-gold/50 bg-obsidian/70 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-gold-light">{action}</p>
    </div>
  );
}

function MemoryToast() {
  const toast = useGame((s) => s.toast);
  const dismiss = useGame((s) => s.dismissToast);
  const content = useContent();
  const t = useT();
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(dismiss, 6000);
    return () => clearTimeout(id);
  }, [toast, dismiss]);
  if (!toast) return null;
  return (
    <div key={toast.key} className="pointer-events-none fixed inset-x-0 top-24 z-50 flex justify-center px-4 anim-fade-up" role="status" aria-live="polite" data-testid="memory-toast">
      <div className="hud-panel max-w-lg px-6 py-4 text-center">
        <p className="hud-label text-gold-light">◆ {t.memoryRecovered}</p>
        <p className="mt-1 font-display text-lg text-white">{content.exhibits[toast.exhibitId].title}</p>
        <p className="mt-1 font-display text-sm italic text-gold-light/80">{content.exhibits[toast.exhibitId].memory}</p>
      </div>
    </div>
  );
}

function Pulse() {
  const pulse = useGame((s) => s.pulse);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (pulse === 0) return;
    setOn(true);
    const id = setTimeout(() => setOn(false), 1200);
    return () => clearTimeout(id);
  }, [pulse]);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-1000"
      style={{ opacity: on ? 1 : 0, boxShadow: 'inset 0 0 160px 40px rgba(217,164,65,0.45)' }}
    />
  );
}

function Objective() {
  const t = useT();
  const content = useContent();
  const progress = useGame((s) => s.progress);
  const wing = useGame((s) => s.currentWing);
  const tour = useGame((s) => s.tour);
  const hints = useGame((s) => s.settings.hints);
  const o = nextObjective(progress, wing);
  const text = o.kind === 'wing' ? fmt(t.objectives.wing, { wing: content.wings[o.wing].name }) : t.objectives[o.kind];
  const stop = tour ? nextTourStop(progress) : null;
  return (
    <div className="max-w-[44vw] sm:max-w-xs" data-testid="objective">
      <p className="font-display text-sm tracking-[0.3em] text-gold-light">CHRONOS 2046</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.25em]" style={{ color: wing ? WING_COLORS[wing] : 'rgba(255,255,255,0.5)' }}>
        {wing ? content.wings[wing].name : t.lobby}
      </p>
      {hints && (
        <p className="mt-3 border-s-2 border-gold/60 ps-3 text-xs text-white/85 sm:text-sm">
          <span className="hud-label block">{t.objective}</span>
          {text}
        </p>
      )}
      {stop && (
        <p className="mt-2 border-s-2 border-holo/60 ps-3 text-xs text-white/80 sm:text-sm" data-testid="tour-next">
          <span className="hud-label block text-holo-light/80">
            {t.tour} · {t.tourNext}
          </span>
          {stop.year} — {content.exhibits[stop.id].title} <span className="text-white/50">({content.wings[stop.wing].name})</span>
        </p>
      )}
    </div>
  );
}

function MemoryCounter() {
  const t = useT();
  const n = useGame((s) => s.progress.discovered.length);
  const total = EXHIBITS.length;
  const r = 20;
  const c = 2 * Math.PI * r;
  return (
    <div className="flex items-center gap-3" data-testid="memory-counter" aria-label={`${t.memories} ${n}/${total}`}>
      <div className="text-end">
        <p className="hud-label">{t.memories}</p>
        <p className="font-display text-xl text-gold-light">
          {String(n).padStart(2, '0')}
          <span className="text-sm text-white/40">/{total}</span>
        </p>
      </div>
      <svg viewBox="0 0 48 48" className="h-11 w-11 -rotate-90" aria-hidden="true">
        <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#d9a441" strokeWidth="2" strokeDasharray={c} strokeDashoffset={c * (1 - n / total)} className="transition-all duration-700" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#3fb8ff" strokeWidth="2" strokeDasharray={`1 ${c}`} strokeDashoffset={-c * (REQUIRED_MEMORIES / total)} />
      </svg>
    </div>
  );
}

export function Hud() {
  const t = useT();
  const locked = useGame((s) => s.locked);
  const panel = useGame((s) => s.panel);
  const minimap = useGame((s) => s.settings.minimap);
  const tour = useGame((s) => s.tour);
  const setTour = useGame((s) => s.setTour);
  const touch = isTouchDevice();
  const buttons: { key: string; icon: string; label: string; run: () => void; active?: boolean }[] = [
    { key: 'journal', icon: 'journal', label: `${t.journal} (J)`, run: () => openPanelFromGame('journal') },
    { key: 'timeline', icon: 'timeline', label: `${t.timeline} (T)`, run: () => openPanelFromGame('timeline') },
    { key: 'challenges', icon: 'quiz', label: t.challenges, run: () => openPanelFromGame('challenges') },
    { key: 'tour', icon: 'tour', label: tour ? t.tourOn : t.tourOff, run: () => setTour(!tour), active: tour },
    { key: 'settings', icon: 'settings', label: t.settings, run: () => openPanelFromGame('settings') },
    { key: 'pause', icon: 'pause', label: `${t.pause} (Esc)`, run: () => openPanelFromGame('pause') },
  ];
  return (
    <div className="pointer-events-none fixed inset-0 z-20" dir="ltr" data-testid="hud">
      <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
        <Objective />
      </div>
      <div className="absolute right-4 top-4 flex flex-col items-end gap-3 sm:right-6 sm:top-6">
        <MemoryCounter />
        <nav className="pointer-events-auto grid grid-cols-3 gap-1 sm:flex" aria-label="HUD">
          {buttons.map((b) => (
            <button
              key={b.key}
              onClick={b.run}
              title={b.label}
              aria-label={b.label}
              aria-pressed={b.active}
              data-testid={`hud-${b.key}`}
              className={`grid h-9 w-9 place-items-center border bg-obsidian/60 transition-colors hover:border-gold/70 hover:text-gold-light ${b.active ? 'border-gold/70 text-gold-light' : 'border-white/10 text-white/70'}`}
            >
              <Icon name={b.icon} />
            </button>
          ))}
        </nav>
      </div>
      {minimap && (
        <div className={`absolute ${touch ? 'right-4 top-44' : 'bottom-4 left-4 sm:bottom-6 sm:left-6'}`}>
          <Minimap size={touch ? 110 : 170} />
        </div>
      )}
      {!panel && (
        <>
          <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 shadow-[0_0_8px_rgba(63,184,255,0.9)]" aria-hidden="true" />
          <FocusPrompt />
          {!locked && !touch && (
            <p className="absolute bottom-6 left-1/2 -translate-x-1/2 font-mono text-[11px] uppercase tracking-[0.25em] text-white/50" data-testid="click-hint">
              {t.clickToExplore}
            </p>
          )}
        </>
      )}
      {touch && !panel && <TouchControls />}
      <MemoryToast />
      <Pulse />
    </div>
  );
}
