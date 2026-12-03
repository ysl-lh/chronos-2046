import { useEffect, useState } from 'react';
import { EXHIBITS } from '../data/exhibits';
import { fmt, useContent, useT } from '../i18n';
import { player } from '../player/playerState';
import { useGame } from '../store/useGame';
import { SPAWN } from '../world/layout';
import { LangSwitch } from './common';
import { PledgeForm } from './Pledge';

function useCountdown(from: number, to: number, ms: number, instant: boolean) {
  const [year, setYear] = useState(instant ? to : from);
  useEffect(() => {
    if (instant) return;
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const u = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - u, 3);
      setYear(Math.round(from + (to - from) * e));
      if (u < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, ms, instant]);
  return year;
}

export function Ending() {
  const t = useT();
  const content = useContent();
  const progress = useGame((s) => s.progress);
  const jury = useGame((s) => s.jury);
  const finish = useGame((s) => s.finishEnding);
  const setScreen = useGame((s) => s.setScreen);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const lines = content.ending.lines;
  const [shown, setShown] = useState(reduced ? lines.length : 0);
  const year = useCountdown(2046, 2026, 4200, reduced);

  useEffect(() => {
    if (!jury) finish();
  }, [finish, jury]);
  useEffect(() => {
    if (shown >= lines.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 3800 : 2300);
    return () => clearTimeout(id);
  }, [shown, lines.length]);

  const done = shown >= lines.length;
  return (
    <main className="fixed inset-0 overflow-y-auto bg-obsidian text-center" data-testid="ending">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(243,207,122,0.28),rgba(63,184,255,0.08)_35%,transparent_65%)]" />
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 grid place-items-center">
        <div className="h-64 w-64 rounded-full border border-gold/40" style={{ animation: 'pulse-ring 4s ease-out infinite' }} />
      </div>
      <div className="relative mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center px-6 py-10">
        <div className="mb-4 self-end">
          <LangSwitch size="sm" />
        </div>
        <p className="font-mono text-6xl tabular-nums text-gold-light drop-shadow-[0_0_24px_rgba(217,164,65,0.5)] sm:text-8xl" aria-label="2046 → 2026" data-testid="ending-year" dir="ltr">
          {year}
        </p>
        <h1 className="anim-logo mt-4 font-display text-3xl text-gold-light sm:text-5xl">{content.ending.title}</h1>
        <div className="mt-6 min-h-[8rem] space-y-3" aria-live="polite">
          {lines.slice(0, shown).map((l, i) => (
            <p key={i} className={`anim-fade-up font-display text-lg italic sm:text-xl ${i === lines.length - 1 ? 'text-gold-light' : 'text-white/90'}`}>
              {l}
            </p>
          ))}
        </div>
        {done && (
          <section className="anim-fade-up mt-6 w-full" aria-labelledby="carry-h">
            <h2 id="carry-h" className="hud-label mb-2">
              {t.endingCarry}
            </h2>
            {progress.discovered.length > 0 ? (
              <ul className="flex flex-wrap justify-center gap-1.5">
                {progress.discovered.map((id) => (
                  <li key={id} className="border border-gold/40 bg-gold/5 px-2 py-1 text-xs text-gold-light">
                    ◆ {content.exhibits[id].title}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-white/70">{t.endingNothing}</p>
            )}
            <p className="mt-4 font-mono text-xs uppercase tracking-[0.2em] text-white/60">{fmt(t.endingStats, { n: progress.discovered.length, total: EXHIBITS.length, q: progress.solved.length })}</p>
            <div className="mt-6">
              <PledgeForm />
            </div>
          </section>
        )}
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            className="btn-gold min-h-[48px]"
            data-testid="ending-explore"
            onClick={() => {
              player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
              setScreen('museum');
            }}
          >
            {t.explore}
          </button>
          <button
            className="btn-ghost min-h-[48px]"
            data-testid="ending-restart"
            onClick={() => {
              player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
              setScreen('intro');
            }}
          >
            {t.restart}
          </button>
        </div>
      </div>
    </main>
  );
}
