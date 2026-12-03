import { useEffect, useState } from 'react';
import { EXHIBITS } from '../data/exhibits';
import { fmt, useContent, useT } from '../i18n';
import { player } from '../player/playerState';
import { useGame } from '../store/useGame';
import { SPAWN } from '../world/layout';

export function Ending() {
  const t = useT();
  const content = useContent();
  const progress = useGame((s) => s.progress);
  const finish = useGame((s) => s.finishEnding);
  const setScreen = useGame((s) => s.setScreen);
  const reset = useGame((s) => s.resetProgress);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const [shown, setShown] = useState(reduced ? content.ending.lines.length : 0);

  useEffect(() => {
    finish();
  }, [finish]);
  useEffect(() => {
    if (shown >= content.ending.lines.length) return;
    const id = setTimeout(() => setShown((n) => n + 1), shown === 0 ? 1200 : 2400);
    return () => clearTimeout(id);
  }, [shown, content.ending.lines.length]);

  return (
    <main className="fixed inset-0 flex flex-col items-center justify-center overflow-hidden bg-obsidian px-6 text-center" data-testid="ending">
      <div aria-hidden="true" className="absolute inset-0 animate-[fade-up_3s_ease-out_both] bg-[radial-gradient(circle_at_center,rgba(243,207,122,0.35),rgba(63,184,255,0.08)_35%,transparent_65%)]" />
      <div aria-hidden="true" className="absolute inset-0 grid place-items-center">
        <div className="h-64 w-64 rounded-full border border-gold/40" style={{ animation: 'pulse-ring 4s ease-out infinite' }} />
      </div>
      <div className="relative max-w-2xl">
        <p className="hud-label mb-3">2046 → 2026</p>
        <h1 className="anim-logo font-display text-4xl text-gold-light sm:text-6xl">{content.ending.title}</h1>
        <div className="mt-8 space-y-3" aria-live="polite">
          {content.ending.lines.slice(0, shown).map((l, i) => (
            <p key={i} className={`anim-fade-up font-display text-lg italic sm:text-xl ${i === content.ending.lines.length - 1 ? 'text-gold-light' : 'text-white/85'}`}>
              {l}
            </p>
          ))}
        </div>
        <p className="mt-8 font-mono text-xs uppercase tracking-[0.25em] text-white/50">
          {fmt(t.endingStats, { n: progress.discovered.length, total: EXHIBITS.length, q: progress.solved.length })}
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            className="btn-gold"
            data-testid="ending-explore"
            onClick={() => {
              player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
              setScreen('museum');
            }}
          >
            {t.explore}
          </button>
          <button
            className="btn-ghost"
            onClick={() => {
              reset();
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
