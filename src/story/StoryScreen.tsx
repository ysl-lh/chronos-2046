import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { sfx } from '../audio/engine';
import { speak, stopVoice, useVoice } from '../audio/voice';
import { EXHIBIT_BY_ID } from '../data/exhibits';
import { useCountdown } from '../hooks/useCountdown';
import { useMedia } from '../hooks/useMedia';
import { fmt, useContent, useLang, useT } from '../i18n';
import { useGame } from '../store/useGame';
import { Icon, KindBadge, LangSwitch, Modal } from '../ui/common';
import { startMuseum } from '../ui/Intro';
import { ExhibitBody } from '../ui/Panels';
import { PledgeForm } from '../ui/Pledge';
import { CityLegend } from './city/CityLegend';
import { ERAS } from './eras';
import { LabPanel } from './lab/LabPanel';
import { DOCK_QUERY, isLab } from './lab/labs';
import { useLab } from './lab/store';
import { clampStep, lastStep, PAST_EXHIBITS, STORY, yearOf, type Question } from './script';
import { novaState, remembers } from './state';
import { useStoryText } from './text';

const StageScene = lazy(() => import('./StageScene'));

type Utterance = { kind: 'line' } | { kind: 'answer'; q: Question } | { kind: 'remember'; id: string } | { kind: 'lab'; id: string };

function useTypewriter(text: string, active: boolean, instant: boolean) {
  const [n, setN] = useState(instant || !active ? text.length : 0);
  useEffect(() => {
    if (instant || !active) {
      setN(text.length);
      return;
    }
    setN(0);
    const id = setInterval(() => setN((v) => (v >= text.length ? v : v + 1)), 45);
    return () => clearInterval(id);
  }, [text, active, instant]);
  return text.slice(0, n);
}

function Warp({ from, to, tint, soft, onDone }: { from: number; to: number; tint: string; soft: boolean; onDone: () => void }) {
  const year = useCountdown(from, to, soft ? 2300 : 1500, false);
  useEffect(() => {
    const id = setTimeout(onDone, soft ? 3000 : 1900);
    return () => clearTimeout(id);
  }, [onDone, soft]);
  if (soft)
    return (
      <button
        className="anim-warp-soft fixed inset-0 z-30 grid cursor-pointer place-items-center overflow-hidden"
        style={{ background: `radial-gradient(circle at 50% 55%, ${tint}55 0%, #1a1006e6 45%, #050302f5 85%)` }}
        onClick={onDone}
        aria-hidden="true"
        tabIndex={-1}
        data-testid="story-warp"
      >
        <span className="anim-embers pointer-events-none absolute inset-0 bg-[radial-gradient(circle,rgba(243,207,122,0.55)_0_1.5px,transparent_2px)] [background-size:46px_46px]" />
        <span className="relative font-mono text-6xl tabular-nums text-gold-light/90 drop-shadow-[0_0_24px_rgba(243,207,122,0.6)] sm:text-8xl" dir="ltr">
          {year}
        </span>
      </button>
    );
  return (
    <button
      className="anim-warp fixed inset-0 z-30 grid cursor-pointer place-items-center overflow-hidden"
      style={{ background: `radial-gradient(circle at 50% 50%, ${tint}66 0%, #050818d9 38%, #02030af2 75%)` }}
      onClick={onDone}
      aria-hidden="true"
      tabIndex={-1}
      data-testid="story-warp"
    >
      <span className="anim-streaks pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[260vmax] bg-[repeating-conic-gradient(rgba(159,225,255,0.22)_0deg_0.6deg,transparent_0.6deg_7deg,rgba(243,207,122,0.2)_7deg_7.5deg,transparent_7.5deg_13deg)] [mask-image:radial-gradient(circle,transparent_4%,black_30%)]" />
      <span className="relative font-mono text-7xl tabular-nums text-gold-light drop-shadow-[0_0_30px_rgba(243,207,122,0.7)] sm:text-9xl" dir="ltr">
        {year}
      </span>
      <span className="anim-flash pointer-events-none absolute inset-0" style={{ background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${tint} 45%, transparent 85%)` }} />
    </button>
  );
}

function NovaOrb({ restore }: { restore: number }) {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed start-1/2 top-[18%] -translate-x-1/2 rtl:translate-x-1/2">
      <div className="h-24 w-24 rounded-full bg-[radial-gradient(circle_at_40%_35%,#ffffff,#9fe1ff_35%,#1d5f8a_70%,transparent_72%)] shadow-[0_0_60px_rgba(63,184,255,0.6)] transition-opacity duration-700" style={{ opacity: 0.2 + 0.8 * restore }} />
    </div>
  );
}

function MemoryGauge({ restore, discovered }: { restore: number; discovered: readonly string[] }) {
  const st = useStoryText();
  const content = useContent();
  const prev = useRef(restore);
  const [gain, setGain] = useState(0);
  useEffect(() => {
    const delta = Math.round((restore - prev.current) * 100);
    prev.current = restore;
    if (delta <= 0) return;
    setGain(delta);
    const id = setTimeout(() => setGain(0), 2600);
    return () => clearTimeout(id);
  }, [restore]);
  return (
    <div className="pointer-events-auto w-full max-w-xs" data-testid="nova-memory">
      <div className="mb-1 flex justify-between font-mono text-[10px] uppercase tracking-[0.2em] text-white/70">
        <span>{st.ui.novaMemory}</span>
        <span dir="ltr" className="flex items-center gap-2">
          {gain > 0 && (
            <span key={restore} className="anim-fade-up text-gold-light drop-shadow-[0_0_6px_rgba(243,207,122,0.8)]" aria-hidden="true">
              +{gain}%
            </span>
          )}
          {Math.round(restore * 100)}%
        </span>
      </div>
      <div className="h-1 w-full bg-white/10" role="progressbar" aria-label={st.ui.novaMemory} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(restore * 100)}>
        <div className="h-full bg-gradient-to-r from-holo to-gold-light transition-all duration-1000" style={{ width: `${restore * 100}%` }} />
      </div>
      <ul className="mt-1.5 flex gap-1.5">
        {PAST_EXHIBITS.map((id) => {
          const found = discovered.includes(id);
          return (
            <li key={id} title={found ? content.exhibits[id].title : undefined} className="flex-1">
              <span className={`block h-2 transition-colors duration-700 ${found ? 'bg-gold-light shadow-[0_0_8px_rgba(243,207,122,0.8)]' : 'bg-white/15'}`} />
              <span className={`mt-0.5 block text-center font-mono text-[9px] ${found ? 'text-gold-light/90' : 'text-white/40'}`} dir="ltr" aria-hidden="true">
                {EXHIBIT_BY_ID[id].year}
              </span>
              <span className="sr-only">{found ? content.exhibits[id].title : '—'}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function StoryScreen() {
  const t = useT();
  const st = useStoryText();
  const content = useContent();
  const lang = useLang();
  const step = useGame((s) => clampStep(s.progress.story));
  const discovered = useGame((s) => s.progress.discovered);
  const webgl = useGame((s) => s.webgl);
  const reduced = useGame((s) => s.settings.reducedMotion);
  const voiceOn = useGame((s) => s.settings.voice && s.settings.sound);
  const voice = useVoice();
  const [utter, setUtter] = useState<Utterance>({ kind: 'line' });
  const [asked, setAsked] = useState<Question[]>([]);
  const [warp, setWarp] = useState<{ from: number; to: number; tint: string; soft: boolean; key: number } | null>(null);
  const [details, setDetails] = useState(false);
  const [from, setFrom] = useState(yearOf(step));
  const primary = useRef<HTMLButtonElement>(null);
  const advance = useCallback(() => primary.current?.click(), []);

  const beat = STORY[step];
  const era = ERAS[beat.era];
  const nova = novaState(step, discovered);
  const meta = beat.exhibit ? EXHIBIT_BY_ID[beat.exhibit] : null;
  const exhibitText = beat.exhibit ? content.exhibits[beat.exhibit] : null;
  const found = beat.exhibit ? discovered.includes(beat.exhibit) : false;
  const year = useCountdown(from, yearOf(step), 900, reduced);
  const lab = beat.era === 'past' && isLab(beat.exhibit) ? beat.exhibit : null;
  const labDone = useLab((s) => !!lab && s.id === lab && s.done);
  const wasDone = useRef(labDone);
  const wide = useMedia(DOCK_QUERY);
  const dock = wide && !!lab;

  const titles = (ids: string[]) => ids.map((id) => content.exhibits[id].title).join(', ');
  const text =
    utter.kind === 'answer'
      ? utter.q === 'real'
        ? fmt(st.ui.fictionAnswer, { list: titles(meta?.inspiredBy ?? []) })
        : utter.q in st.answers
          ? st.answers[utter.q as keyof typeof st.answers]
          : (exhibitText?.[utter.q as 'problem' | 'achievement' | 'impact'] ?? '')
      : utter.kind === 'remember'
        ? [fmt(st.ui.rememberLine, { list: titles(remembers(utter.id)) }), isLab(utter.id) ? st.labs[utter.id].future : ''].join(' ').trim()
        : utter.kind === 'lab' && isLab(utter.id)
          ? st.labs[utter.id].done
          : st.lines[beat.id];
  const speaker = utter.kind === 'line' ? beat.speaker : 'nova';
  const shown = useTypewriter(text, beat.special === 'prompt' && utter.kind === 'line', reduced);

  useEffect(() => {
    if (speaker === 'child') return;
    speak(text, lang, speaker === 'narrator' ? 1 : 1.3);
  }, [text, lang, speaker, voiceOn]);
  useEffect(() => () => stopVoice(), []);

  useEffect(() => {
    setUtter({ kind: 'line' });
    setAsked([]);
  }, [beat.id]);

  useEffect(() => {
    if (lab && labDone && !wasDone.current && !found) {
      setUtter({ kind: 'lab', id: lab });
      requestAnimationFrame(() => primary.current?.focus());
    }
    wasDone.current = labDone;
  }, [lab, labDone, found]);

  const goTo = useCallback(
    (n: number) => {
      const next = clampStep(n);
      if (next === step) return;
      const a = yearOf(step);
      const b = yearOf(next);
      if (STORY[next].era !== beat.era && (a !== b || beat.era === 'portal') && !reduced) {
        const soft = beat.id === 'fading' && STORY[next].id === 'rewind';
        setWarp({ from: a, to: b, tint: ERAS[STORY[next].era].light, soft, key: Date.now() });
        sfx(soft ? 'memory' : 'portal');
      } else sfx('click');
      setFrom(a);
      setUtter({ kind: 'line' });
      setAsked([]);
      useGame.getState().setStoryStep(next);
    },
    [step, beat.era, beat.id, reduced],
  );

  const endWarp = useCallback(() => setWarp(null), []);

  const discover = () => {
    if (!beat.exhibit) return;
    useGame.getState().recover(beat.exhibit);
    sfx('memory');
    setUtter({ kind: 'remember', id: beat.exhibit });
  };

  const ask = (q: Question) => {
    sfx('open');
    setAsked((a) => (a.includes(q) ? a : [...a, q]));
    setUtter({ kind: 'answer', q });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (details || warp || el?.closest('input, textarea, select')) return;
      const rtl = document.documentElement.dir === 'rtl';
      const fwd = e.key === (rtl ? 'ArrowLeft' : 'ArrowRight');
      const bwd = e.key === (rtl ? 'ArrowRight' : 'ArrowLeft');
      if (fwd && beat.special !== 'finale') {
        e.preventDefault();
        primary.current?.click();
      } else if (bwd && step > 0) {
        e.preventDefault();
        goTo(step - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [beat.special, details, goTo, step, warp]);

  const needsDiscovery = !!beat.discover && !found;
  const locked = needsDiscovery && !!lab && !labDone;
  const kindLabel = beat.exhibit && meta ? (meta.kind === 'fictional' ? st.ui.kind.fiction : st.ui.kind.real) : st.ui.kind[era.kind];

  return (
    <div className="fixed inset-0 overflow-hidden" data-testid="story" data-step={beat.id}>
      <div className="fixed inset-0 transition-[background] duration-1000" style={{ background: era.css }} aria-hidden="true" />
      {webgl ? (
        <div className={`fixed inset-0 transition-[filter] ${beat.era === 'faded' ? `saturate-[.25] ${reduced ? 'duration-1000' : 'duration-[9000ms] ease-in'}` : 'duration-1000'}`}>
          <Suspense fallback={null}>
            <StageScene era={beat.era} onScreen={advance} />
          </Suspense>
        </div>
      ) : (
        nova.visible && <NovaOrb restore={nova.restore} />
      )}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(2,3,8,0.75)_100%)]" aria-hidden="true" />
      {beat.era === 'night' && <div className="pointer-events-none fixed inset-x-0 top-0 h-56 bg-gradient-to-b from-[#05040c]/80 to-transparent" aria-hidden="true" />}
      {beat.era === 'future' && <CityLegend />}
      {beat.era === 'faded' && <div className="anim-scan pointer-events-none fixed inset-0 bg-[repeating-linear-gradient(0deg,rgba(255,255,255,0.03)_0px,rgba(255,255,255,0.03)_1px,transparent_1px,transparent_3px)]" aria-hidden="true" />}

      <header className="relative z-10 flex items-start justify-between gap-2 p-2.5 sm:gap-3 sm:p-5">
        <div className="pointer-events-auto min-w-0">
          <p className={`font-mono text-2xl leading-none tabular-nums sm:text-5xl sm:leading-tight ${era.accent} drop-shadow-[0_0_18px_rgba(0,0,0,0.9)]`} dir="ltr" data-testid="story-year">
            {year}
          </p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-white/85 sm:text-sm">
            <span>{st.eras[beat.era]}</span>
            <span
              className={`border px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.15em] ${kindLabel === st.ui.kind.fiction ? 'border-holo/60 text-holo-light' : kindLabel === st.ui.kind.real ? 'border-gold/60 text-gold-light' : 'border-white/30 text-white/70'}`}
              data-testid="story-kind"
            >
              {kindLabel}
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center justify-end gap-1 sm:gap-2">
          <button
            className="btn-ghost grid min-h-[44px] min-w-[44px] place-items-center !p-0"
            aria-pressed={voiceOn}
            aria-label={voiceOn ? st.ui.voiceOff : st.ui.voiceOn}
            title={voiceOn ? st.ui.voiceOff : st.ui.voiceOn}
            data-testid="story-voice"
            onClick={() => useGame.getState().updateSettings(voiceOn ? { voice: false } : { voice: true, sound: true })}
          >
            <Icon name={voiceOn ? 'sound' : 'mute'} className="h-5 w-5" />
          </button>
          <LangSwitch size="sm" compact />
          <button className="btn-ghost flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 max-sm:!px-0" onClick={() => startMuseum('guided')} aria-label={st.ui.skip} title={st.ui.skip} data-testid="story-skip">
            <Icon name="map" className="h-5 w-5 sm:hidden" />
            <span className="max-sm:hidden">{st.ui.skip}</span>
          </button>
          <button className="btn-ghost grid min-h-[44px] min-w-[44px] place-items-center !p-0" aria-label={st.ui.home} title={st.ui.home} onClick={() => useGame.getState().setScreen('intro')} data-testid="story-home">
            <Icon name="home" className="h-5 w-5" />
          </button>
        </div>
      </header>

      {nova.visible && nova.restore < 1 && (
        <div className="relative z-10 flex justify-center px-4 sm:justify-start sm:px-5">
          <MemoryGauge restore={nova.restore} discovered={discovered} />
        </div>
      )}

      <main className={dock ? 'fixed bottom-5 end-5 top-28 z-20 flex w-[min(460px,38vw)] items-end' : 'fixed inset-x-0 bottom-0 z-20 flex justify-center p-2 sm:p-5'}>
        <section
          key={beat.id}
          className={`anim-fade-up hud-panel corner-frame flex ${dock ? 'max-h-full' : 'max-h-[58vh]'} w-full min-w-0 max-w-3xl flex-col bg-gradient-to-b from-[#0c1020]/85 to-obsidian/90 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.9),inset_0_1px_0_rgba(255,255,255,0.06)]`}
          aria-labelledby="story-speaker"
          data-dock={dock}
        >
          <div className="min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-4 py-4 [scrollbar-width:thin] sm:px-6 sm:py-5" data-testid="story-panel">
          <div className="mb-2 flex items-center justify-between gap-3">
            <h2 id="story-speaker" className={`font-mono text-[11px] uppercase tracking-[0.25em] ${speaker === 'nova' ? 'text-holo-light' : speaker === 'child' ? 'text-gold-light' : 'text-white/60'}`}>
              {speaker === 'nova' && voice.speaking ? '◉ ' : ''}
              {beat.special === 'prompt' && utter.kind === 'line' ? st.ui.promptLabel : st.speakers[speaker]}
            </h2>
            <span className="font-mono text-[10px] text-white/50" dir="ltr">
              {fmt(st.ui.step, { n: step + 1, total: lastStep + 1 })}
            </span>
          </div>

          {meta && exhibitText && (
            <div className="mb-3 flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-white/10 pb-3" data-testid="story-exhibit">
              <h3 className="font-display text-lg text-gold-light sm:text-xl">{exhibitText.title}</h3>
              <span className="font-mono text-xs text-white/60" dir="ltr">
                {meta.year}
              </span>
              <KindBadge kind={meta.kind} />
              {meta.kind === 'fictional' && <p className="w-full text-xs text-holo-light">{t.fictionalNote}</p>}
            </div>
          )}

          <p
            className={`min-h-[3rem] break-words text-[15px] leading-relaxed sm:text-lg ${beat.special === 'prompt' && utter.kind === 'line' ? 'border border-gold/30 bg-black/40 px-3 py-2 font-mono text-gold-light' : speaker === 'narrator' ? 'italic text-white/90' : 'text-white'} ${beat.era === 'faded' && utter.kind === 'line' ? 'anim-glitch' : ''}`}
            aria-live="polite"
            data-testid="story-text"
          >
            {beat.special === 'prompt' && utter.kind === 'line' ? (
              <>
                <span aria-hidden="true">{shown}</span>
                <span className="sr-only">{text}</span>
                <span className="ms-0.5 inline-block w-2 animate-pulse bg-gold-light" aria-hidden="true">
                  &nbsp;
                </span>
              </>
            ) : (
              text
            )}
          </p>

          {utter.kind === 'remember' && (
            <p className="anim-fade-up mt-2 font-mono text-[11px] uppercase tracking-[0.2em] text-gold-light" role="status">
              ◆ {st.ui.remembered}
            </p>
          )}

          {voiceOn && voice.ready && !voice.available[lang] && <p className="mt-2 text-xs text-white/55">{st.ui.voiceMissing}</p>}

          {lab && <LabPanel id={lab} found={found} />}

          {beat.questions && (
            <div className="mt-4" role="group" aria-label={st.ui.ask}>
              <ul className="flex flex-wrap gap-2">
                {beat.questions.map((q) => (
                  <li key={q}>
                    <button
                      className={`min-h-[44px] rounded-full border px-4 py-2 text-sm transition-colors ${utter.kind === 'answer' && utter.q === q ? 'border-holo bg-holo/20 text-white' : asked.includes(q) ? 'border-white/15 text-white/55' : 'border-holo/50 text-holo-light hover:bg-holo/10'}`}
                      onClick={() => ask(q)}
                      data-testid={`story-q-${q}`}
                    >
                      {asked.includes(q) ? '✓ ' : '? '}
                      {st.questions[q]}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {beat.special === 'pledge' && (
            <div className="mt-4">
              <PledgeForm />
            </div>
          )}

          {locked && (
            <p id="story-locked" className="mt-3 text-xs text-white/60">
              {st.lab.locked}
            </p>
          )}

          <nav className="mt-5 flex flex-wrap items-center gap-2" aria-label={st.ui.next}>
            {step > 0 && (
              <button className="btn-ghost flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 max-sm:!px-0" onClick={() => goTo(step - 1)} aria-label={st.ui.back} data-testid="story-back">
                <Icon name="prev" className="h-4 w-4 rtl:rotate-180" />
                <span className="max-sm:hidden">{st.ui.back}</span>
              </button>
            )}
            {voiceOn && voice.available[lang] && speaker !== 'child' && (
              <button className="btn-ghost flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 max-sm:!px-0" onClick={() => speak(text, lang, speaker === 'narrator' ? 1 : 1.3)} aria-label={st.ui.replay} data-testid="story-replay">
                <Icon name="sound" className="h-4 w-4" />
                <span className="max-sm:hidden">{st.ui.replay}</span>
              </button>
            )}
            {meta && (
              <button className="btn-ghost flex min-h-[44px] min-w-[44px] items-center justify-center gap-2 max-sm:!px-0" onClick={() => setDetails(true)} aria-label={st.ui.learnMore} data-testid="story-details">
                <Icon name="eye" className="h-4 w-4" />
                <span className="max-sm:hidden">{st.ui.learnMore}</span>
              </button>
            )}
            <div className="flex-1" />
            {beat.special === 'finale' ? (
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                <button className="btn-gold min-h-[48px]" onClick={() => startMuseum('guided')} data-testid="story-museum">
                  {st.ui.enterMuseum}
                </button>
                <button className="btn-ghost min-h-[48px]" onClick={() => goTo(0)} data-testid="story-replay-all">
                  {st.ui.replayStory}
                </button>
                <button className="btn-ghost min-h-[48px]" onClick={() => useGame.getState().setScreen('accessible')} data-testid="story-accessible">
                  {st.ui.accessible}
                </button>
              </div>
            ) : (
              <button
                ref={primary}
                className="btn-gold min-h-[48px] bg-gold/10 shadow-[0_0_28px_-6px_rgba(243,207,122,0.55)] disabled:cursor-not-allowed disabled:opacity-45 disabled:shadow-none max-sm:px-4 max-sm:tracking-[0.2em]"
                onClick={needsDiscovery ? discover : () => goTo(step + 1)}
                disabled={locked}
                aria-describedby={locked ? 'story-locked' : undefined}
                data-testid={needsDiscovery ? 'story-discover' : 'story-next'}
                autoFocus
              >
                {needsDiscovery ? `◆ ${lab ? st.lab.recover : st.ui.discover}` : st.ui.next}{' '}
                {!needsDiscovery && (
                  <span className="inline-block rtl:rotate-180" aria-hidden="true">
                    →
                  </span>
                )}
              </button>
            )}
          </nav>
          </div>
        </section>
      </main>

      {warp && <Warp key={warp.key} from={warp.from} to={warp.to} tint={warp.tint} soft={warp.soft} onDone={endWarp} />}
      {details && beat.exhibit && exhibitText && (
        <Modal title={exhibitText.title} label={exhibitText.subtitle} onClose={() => setDetails(false)} testId="story-details-panel">
          <ExhibitBody id={beat.exhibit} expanded />
        </Modal>
      )}
    </div>
  );
}
