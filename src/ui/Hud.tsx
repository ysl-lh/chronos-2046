import { useEffect, useRef, useState } from 'react';
import { collectionOf, EXHIBITS, EXHIBIT_BY_ID, inWing, LEADS_TO, REQUIRED_MEMORIES } from '../data/exhibits';
import type { WingId } from '../data/types';
import { fmt, useContent, useT } from '../i18n';
import { goLobby, openPanelFromGame, stepExhibit } from '../player/actions';
import { answerGate } from '../player/navigation';
import { isTouchDevice } from '../player/pointerLock';
import { futureMemory } from '../store/memory';
import { isPortalUnlocked, memoriesMissing, nextObjective } from '../store/progress';
import { useGame } from '../store/useGame';
import { Icon } from './common';
import { JuryPanel as Jury } from './Jury';
import { Minimap } from './Minimap';
import { WING_COLORS } from './Panels';
import { TouchControls } from './TouchControls';
import { TourCard } from './Tour';

function FocusPrompt() {
  const focus = useGame((s) => s.focus);
  const hover = useGame((s) => s.hover);
  const progress = useGame((s) => s.progress);
  const content = useContent();
  const t = useT();
  const touch = isTouchDevice();
  const f = hover ?? focus;
  if (!f) return null;
  let title = '';
  const fps = useGame.getState().settings.fps;
  let action = hover || !fps ? (touch ? t.approachTouch : t.approach) : touch ? t.tap : t.pressE;
  let sub = '';
  if (f.kind === 'exhibit') {
    const meta = EXHIBIT_BY_ID[f.id];
    title = content.exhibits[f.id].title;
    const c = collectionOf(f.id);
    sub = `${meta.year} · ${meta.kind === 'fictional' ? t.fictional : t.historical}${c === 'permanent' ? '' : ` · ${t.collection[c]}`}`;
  } else if (f.kind === 'quiz') {
    title = t.quizTerminal;
    sub = content.wings[f.wing].name;
  } else {
    title = t.mapPortal;
    action = isPortalUnlocked(progress) ? (hover || !fps ? t.approach : t.portalOpen) : fmt(t.portalLocked, { n: memoriesMissing(progress) });
  }
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-28 z-20 text-center anim-fade-up sm:bottom-24" data-testid="focus-prompt">
      <p className="font-display text-lg text-white drop-shadow">{title}</p>
      {sub && <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/70">{sub}</p>}
      <p className="mt-2 inline-block border border-gold/50 bg-obsidian/80 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.2em] text-gold-light">{action}</p>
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
    const id = setTimeout(dismiss, 5000);
    return () => clearTimeout(id);
  }, [toast, dismiss]);
  if (!toast) return null;
  const anchors = LEADS_TO[toast.exhibitId] ?? [];
  return (
    <div key={toast.key} className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4 anim-fade-up sm:top-24" role="status" aria-live="polite" data-testid="memory-toast">
      <div className="hud-panel max-w-lg px-5 py-3 text-center">
        <p className="hud-label text-gold-light">◆ {t.memoryRecovered}</p>
        <p className="mt-1 font-display text-lg text-white">{content.exhibits[toast.exhibitId].title}</p>
        <p className="mt-1 hidden font-display text-sm italic text-gold-light/80 sm:block">{content.exhibits[toast.exhibitId].memory}</p>
        {anchors.length > 0 && (
          <p className="mt-1 font-mono text-[11px] text-holo-light" data-testid="toast-anchors">
            {fmt(t.anchorsToast, { list: anchors.map((a) => content.exhibits[a].title).join(' · ') })}
          </p>
        )}
      </div>
    </div>
  );
}

function Pulse() {
  const pulse = useGame((s) => s.pulse);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (pulse === 0 || reduced) return;
    setOn(true);
    const id = setTimeout(() => setOn(false), 1200);
    return () => clearTimeout(id);
  }, [pulse, reduced]);
  return <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-10 transition-opacity duration-1000" style={{ opacity: on ? 1 : 0, boxShadow: 'inset 0 0 140px 30px rgba(217,164,65,0.35)' }} />;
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
  return (
    <div className="max-w-[46vw] sm:max-w-xs" data-testid="objective">
      <p className="font-display text-sm tracking-[0.3em] text-gold-light">CHRONOS 2046</p>
      <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.2em] sm:tracking-[0.25em]" style={{ color: wing ? WING_COLORS[wing] : 'rgba(255,255,255,0.7)' }}>
        {wing ? content.wings[wing].name : t.lobby}
      </p>
      {hints && !tour && (
        <p className="mt-2 hidden border-s-2 border-gold/60 ps-3 text-sm text-white/85 sm:block">
          <span className="hud-label block">{t.objective}</span>
          {text}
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
    <div className="flex items-center gap-2" data-testid="memory-counter" aria-label={`${t.memories} ${n}/${total}`}>
      <div className="text-end">
        <p className="hud-label hidden sm:block">{t.memories}</p>
        <p className="font-display text-lg leading-none text-gold-light sm:text-xl">
          {String(n).padStart(2, '0')}
          <span className="text-sm text-white/50">/{total}</span>
        </p>
      </div>
      <svg viewBox="0 0 48 48" className="h-9 w-9 -rotate-90 sm:h-11 sm:w-11" aria-hidden="true">
        <circle cx="24" cy="24" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#d9a441" strokeWidth="2" strokeDasharray={c} strokeDashoffset={c * (1 - n / total)} className="transition-all duration-700" />
        <circle cx="24" cy="24" r={r} fill="none" stroke="#3fb8ff" strokeWidth="2" strokeDasharray={`1 ${c}`} strokeDashoffset={-c * (REQUIRED_MEMORIES / total)} />
      </svg>
    </div>
  );
}

function FutureMemory() {
  const t = useT();
  const discovered = useGame((s) => s.progress.discovered);
  const fade = useGame((s) => s.settings.memoryFade);
  if (!fade) return null;
  const value = Math.round(futureMemory(discovered) * 100);
  const low = value < 40;
  return (
    <div className="w-28 sm:w-40" data-testid="future-memory">
      <p className="flex justify-between font-mono text-[9px] uppercase tracking-[0.15em] text-holo-light sm:text-[10px]">
        <span>{t.futureMemory}</span>
        <span className={low ? 'text-red-300' : ''}>{value}%</span>
      </p>
      <div role="meter" aria-label={t.futureMemory} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value} className="mt-1 h-1 w-full bg-white/10">
        <div className={`h-full transition-all duration-1000 ${low ? 'bg-red-400/80' : 'bg-holo'}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function NavBar() {
  const t = useT();
  const tour = useGame((s) => s.tour);
  const items = [
    { key: 'lobby', icon: 'home', label: t.navLobby, run: goLobby },
    { key: 'map', icon: 'map', label: t.navMap, run: () => openPanelFromGame('map') },
    { key: 'prev', icon: 'prev', label: t.navPrev, run: () => stepExhibit(-1) },
    { key: 'next', icon: 'next', label: t.navNext, run: () => stepExhibit(1) },
  ];
  return (
    <nav
      className="pointer-events-auto absolute inset-x-0 bottom-0 z-20 mx-auto flex w-full max-w-md justify-center gap-1 px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:bottom-4 sm:w-auto sm:max-w-none"
      aria-label={t.navMenu}
      data-testid="navbar"
    >
      {items.map((i) => (
        <button
          key={i.key}
          onClick={i.run}
          data-testid={`nav-${i.key}`}
          className="hud-panel flex min-h-[52px] min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 px-2 transition-colors hover:border-gold/70 hover:text-gold-light active:bg-gold/10 sm:min-w-[84px] sm:flex-none"
        >
          <Icon name={i.icon} className={`h-5 w-5 ${i.key === 'prev' || i.key === 'next' ? 'rtl:rotate-180' : ''}`} />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em]">{i.label}</span>
        </button>
      ))}
      {!tour && (
        <button
          onClick={() => useGame.getState().setTour(true)}
          data-testid="nav-tour"
          className="hud-panel flex min-h-[52px] min-w-[64px] flex-1 flex-col items-center justify-center gap-0.5 border-gold/60 px-2 text-gold-light transition-colors hover:bg-gold/15 sm:min-w-[84px] sm:flex-none"
        >
          <Icon name="tour" className="h-5 w-5" />
          <span className="font-mono text-[10px] uppercase tracking-[0.12em]">{t.tour}</span>
        </button>
      )}
    </nav>
  );
}

function wingSummary(w: WingId) {
  const list = inWing(w);
  const years = (kind: 'historical' | 'fictional') => {
    const y = list.filter((e) => e.kind === kind && e.collection !== 'curious').map((e) => e.year);
    return y.length ? `${Math.min(...y)}–${Math.max(...y)}` : '';
  };
  return { real: years('historical'), future: years('fictional'), curious: list.filter((e) => e.collection === 'curious').length };
}

/** Asks the visitor, at each wing entrance, whether they want to go in. */
function GatePrompt() {
  const t = useT();
  const content = useContent();
  const gate = useGame((s) => s.gate);
  const enterRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (gate) enterRef.current?.focus();
  }, [gate]);
  if (!gate) return null;
  const sum = wingSummary(gate);
  const color = WING_COLORS[gate];
  return (
    <div className="pointer-events-none absolute inset-x-0 top-[18%] z-40 flex justify-center px-4">
      <section
        role="dialog"
        aria-modal="false"
        aria-labelledby="gate-title"
        className="anim-fade-up pointer-events-auto w-full max-w-lg border-y px-6 py-5 text-center backdrop-blur-sm"
        style={{ borderColor: `${color}99`, background: 'rgba(5,6,10,0.85)' }}
        data-testid="gate-prompt"
      >
        <p className="font-mono text-[10px] uppercase tracking-[0.35em] text-white/60">{t.gateAsk}</p>
        <h2 id="gate-title" className="mt-1 font-display text-2xl sm:text-3xl" style={{ color }}>
          {content.wings[gate].name}
          {t.gateQ}
        </h2>
        <p className="mt-1 text-sm italic text-white/75">{content.wings[gate].tagline}</p>
        <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.15em] text-white/70">
          <span className="text-gold-light">◆ {fmt(t.gateReal, { years: sum.real })}</span>
          {sum.future && <span className="ms-3 text-holo-light">◇ {fmt(t.gateFuture, { years: sum.future })}</span>}
          {sum.curious > 0 && <span className="ms-3 text-[#8ff0dc]">✦ {t.collection.curious}</span>}
        </p>
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <button ref={enterRef} className="btn-gold min-h-[44px] min-w-[8rem]" onClick={() => answerGate(true)} data-testid="gate-enter">
            {t.gateEnterBtn}
          </button>
          <button className="btn-ghost min-h-[44px]" onClick={() => answerGate(false)} data-testid="gate-stay">
            {t.gateStay}
          </button>
        </div>
      </section>
    </div>
  );
}

export function Hud() {
  const t = useT();
  const locked = useGame((s) => s.locked);
  const panel = useGame((s) => s.panel);
  const minimap = useGame((s) => s.settings.minimap);
  const tour = useGame((s) => s.tour);
  const fps = useGame((s) => s.settings.fps);
  const jury = useGame((s) => s.jury);
  const update = useGame((s) => s.updateSettings);
  const touch = isTouchDevice();
  const desk = [
    { key: 'journal', icon: 'journal', label: `${t.journal} (J)`, run: () => openPanelFromGame('journal') },
    { key: 'timeline', icon: 'timeline', label: `${t.timeline} (T)`, run: () => openPanelFromGame('timeline') },
    { key: 'challenges', icon: 'quiz', label: t.challenges, run: () => openPanelFromGame('challenges') },
    { key: 'settings', icon: 'settings', label: t.settings, run: () => openPanelFromGame('settings') },
  ];
  return (
    <div className="pointer-events-none fixed inset-0 z-20" data-testid="hud">
      <div className="absolute start-3 top-3 sm:start-6 sm:top-5">
        <Objective />
      </div>
      <GatePrompt />
      <div className="absolute end-3 top-3 flex flex-col items-end gap-2 sm:end-6 sm:top-5">
        <div className="flex items-center gap-2">
          <MemoryCounter />
          <button
            className="pointer-events-auto grid h-11 w-11 place-items-center border border-white/20 bg-obsidian/70 text-white/90 hover:border-gold/70 hover:text-gold-light"
            onClick={() => openPanelFromGame('pause')}
            aria-label={`${t.navMenu} (Esc)`}
            data-testid="hud-pause"
          >
            <Icon name="menu" className="h-5 w-5" />
          </button>
        </div>
        <FutureMemory />
        <nav className="pointer-events-auto hidden gap-1 sm:flex" aria-label="HUD">
          {desk.map((b) => (
            <button
              key={b.key}
              onClick={b.run}
              title={b.label}
              aria-label={b.label}
              data-testid={`hud-${b.key}`}
              className="grid h-9 w-9 place-items-center border border-white/15 bg-obsidian/60 text-white/75 transition-colors hover:border-gold/70 hover:text-gold-light"
            >
              <Icon name={b.icon} />
            </button>
          ))}
        </nav>
      </div>
      {minimap && !touch && (
        <div className="absolute bottom-4 start-6 hidden sm:block">
          <Minimap size={150} />
        </div>
      )}
      {!touch && !tour && (
        <button
          className={`pointer-events-auto absolute bottom-4 end-6 hidden border px-3 py-2 font-mono text-[10px] uppercase tracking-[0.15em] sm:block ${fps ? 'border-gold/70 bg-gold/15 text-gold-light' : 'border-white/20 bg-obsidian/60 text-white/70 hover:text-white'}`}
          aria-pressed={fps}
          onClick={() => update({ fps: !fps })}
          data-testid="toggle-fps"
        >
          {t.fpsControls}
        </button>
      )}
      {!panel && (
        <>
          {fps && !touch && <div className="absolute left-1/2 top-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/80 shadow-[0_0_8px_rgba(63,184,255,0.9)]" aria-hidden="true" />}
          <FocusPrompt />
          {fps && !locked && !touch && (
            <p className="absolute inset-x-0 top-24 text-center font-mono text-[11px] uppercase tracking-[0.2em] text-white/70" data-testid="click-hint">
              {t.fpsHint}
            </p>
          )}
        </>
      )}
      {fps && touch && !panel && <TouchControls />}
      {tour ? <TourCard /> : <NavBar />}
      {jury && <Jury />}
      <MemoryToast />
      <Pulse />
    </div>
  );
}
