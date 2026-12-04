import { useEffect, useState } from 'react';
import { sfx } from '../audio/engine';
import { canSpeak, speak, stopSpeaking } from '../audio/speech';
import { EPHEMERAL, EXHIBITS, EXHIBIT_BY_ID, inWing, LEADS_TO, QUIZ_ANSWERS, QUIZ_EXHIBIT, REQUIRED_MEMORIES, TIMELINE_END, TIMELINE_START, WINGS } from '../data/exhibits';
import type { ExhibitMeta, WingId } from '../data/types';
import { fmt, useContent, useLang, useT } from '../i18n';
import { tourOf } from '../data/tour';
import { closeAllPanels, goTourStep, showInMuseum } from '../player/actions';
import { player } from '../player/playerState';
import { releaseLock, requestLock } from '../player/pointerLock';
import { useMedia } from '../hooks/useMedia';
import { SahelSim } from './SahelSim';
import { useStoryText } from '../story/text';
import { MapPanel } from './MapPanel';
import { Onboarding } from './Onboarding';
import { anchorsOf, stability } from '../store/memory';
import { wingProgress } from '../store/progress';
import { useGame, type Quality } from '../store/useGame';
import { LangSwitch } from './common';
import { SPAWN } from '../world/layout';
import { closeAndResume, CollectionBadge, Icon, KindBadge, Modal, Segmented, Toggle } from './common';

export const WING_COLORS: Record<WingId, string> = {
  health: '#3fe0c0',
  energy: '#ffb84a',
  technology: '#7f9bff',
  space: '#b9a7ff',
};

function continueTour() {
  const { tourStep, tourId } = useGame.getState();
  closeAllPanels();
  goTourStep(Math.min(tourOf(tourId).length - 1, tourStep + 1));
}

function Related({ ids, title }: { ids: string[]; title: string }) {
  const content = useContent();
  const openExhibit = useGame((s) => s.openExhibit);
  if (ids.length === 0) return null;
  return (
    <div>
      <h4 className="hud-label mb-1">{title}</h4>
      <ul className="flex flex-wrap gap-2">
        {ids.map((id) => (
          <li key={id}>
            <button className="min-h-[40px] border border-white/20 px-3 py-1 text-start text-sm hover:border-gold/60" onClick={() => openExhibit(id, { discover: false })}>
              <span className="me-2 font-mono text-xs text-gold/80">{EXHIBIT_BY_ID[id].year}</span>
              {content.exhibits[id].title}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function MemoryAnchor({ id }: { id: string }) {
  const t = useT();
  const content = useContent();
  const discovered = useGame((s) => s.progress.discovered);
  const openExhibit = useGame((s) => s.openExhibit);
  const anchors = anchorsOf(id);
  if (anchors.length === 0) return null;
  const value = stability(discovered, id);
  const done = value === 1;
  return (
    <section className={`border px-3 py-2 ${done ? 'border-gold/40 bg-gold/5' : 'border-holo/30 bg-holo/5'}`} data-testid="memory-anchor">
      <p className={`hud-label ${done ? 'text-gold-light' : 'text-holo-light'}`}>
        {done ? t.memoryAnchored : t.memoryUnstable} · {Math.round(value * 100)} %
      </p>
      {!done && <p className="mt-1 text-sm text-white/75">{t.memoryAnchorHint}</p>}
      <ul className="mt-2 flex flex-wrap gap-2">
        {anchors.map((a) => {
          const got = discovered.includes(a);
          return (
            <li key={a}>
              <button
                className={`min-h-[40px] border px-3 py-1 text-start text-sm ${got ? 'border-gold/50 text-gold-light' : 'border-white/20 hover:border-holo/60'}`}
                onClick={() => openExhibit(a, { discover: false })}
              >
                <span aria-hidden="true" className="me-2">{got ? '◆' : '◇'}</span>
                {content.exhibits[a].title}
                <span className="sr-only"> · {got ? t.recovered : t.notRecovered}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function ListenButton({ id }: { id: string }) {
  const t = useT();
  const lang = useLang();
  const text = useContent().exhibits[id];
  const [speaking, setSpeaking] = useState(false);
  useEffect(() => {
    setSpeaking(false);
    stopSpeaking();
    return stopSpeaking;
  }, [id, lang]);
  if (!canSpeak()) return null;
  const toggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak([text.title, text.subtitle, text.achievement, text.impact, text.problem].join('. '), lang, () => setSpeaking(false));
  };
  return (
    <button type="button" className="btn-ghost flex min-h-[44px] items-center gap-2 !py-2 text-xs" onClick={toggle} aria-pressed={speaking} data-testid="listen">
      <span aria-hidden="true">{speaking ? '■' : '▶'}</span> {speaking ? t.listenStop : t.listen}
    </button>
  );
}

export function ExhibitBody({ id, expanded = false, headingLevel = 3 }: { id: string; expanded?: boolean; headingLevel?: 3 | 4 }) {
  const meta = EXHIBIT_BY_ID[id];
  const text = useContent().exhibits[id];
  const t = useT();
  const recovered = useGame((s) => s.progress.discovered.includes(id));
  const H = headingLevel === 3 ? 'h3' : 'h4';
  const D = headingLevel === 3 ? 'h4' : 'h5';
  return (
    <div className="space-y-5 text-[15px] leading-relaxed text-white/90">
      {meta.kind === 'fictional' && (
        <p className="border-s-2 border-holo/70 bg-holo/5 px-3 py-2 text-sm text-holo-light" data-testid="fictional-note">
          {t.fictionalNote}
        </p>
      )}
      <MemoryAnchor id={id} />
      <ListenButton id={id} />
      <section>
        <H className="hud-label mb-1">{t.keyIdea}</H>
        <p className="text-lg leading-snug text-white">{text.achievement}</p>
      </section>
      <section>
        <H className="hud-label mb-1">{t.impact}</H>
        <p>{text.impact}</p>
      </section>
      {id === 'sahel' && <SahelSim />}
      <details open={expanded || undefined} className="border border-white/10 [&[open]>summary]:border-b [&[open]>summary]:border-white/10" data-testid="go-deeper">
        <summary className="min-h-[44px] cursor-pointer select-none px-4 py-3 font-mono text-xs uppercase tracking-[0.15em] text-gold-light">{t.goDeeper}</summary>
        <div className="space-y-5 px-4 py-4">
          <section>
            <D className="hud-label mb-1">{t.problem}</D>
            <p>{text.problem}</p>
          </section>
          <section className="border border-gold/20 bg-gold/5 px-4 py-3">
            <D className="hud-label mb-1">{t.memoryFragment}</D>
            <p className={`font-display italic ${recovered ? 'text-gold-light' : 'text-white/60'}`}>{recovered ? text.memory : t.notRecovered}</p>
          </section>
          <Related ids={meta.inspiredBy ?? []} title={t.inspiredBy} />
          <Related ids={LEADS_TO[id] ?? []} title={t.leadsTo} />
          {meta.sources.length > 0 && (
            <section>
              <D className="hud-label mb-1">{t.sources}</D>
              <ul className="space-y-1 text-sm">
                {meta.sources.map((src) => (
                  <li key={src.url}>
                    <a href={src.url} target="_blank" rel="noopener noreferrer" className="text-holo-light underline decoration-holo/40 underline-offset-2 hover:decoration-holo">
                      {src.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </details>
    </div>
  );
}

function ExhibitPanel() {
  const id = useGame((s) => s.exhibitId);
  const tour = useGame((s) => s.tour);
  const content = useContent();
  const t = useT();
  if (!id) return null;
  const meta = EXHIBIT_BY_ID[id];
  const text = content.exhibits[id];
  const footer = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button className="btn-ghost flex min-h-[44px] items-center gap-2" onClick={() => showInMuseum(id)} data-testid="show-in-museum">
        <Icon name="eye" /> {t.showInMuseum}
      </button>
      {tour && (
        <button className="btn-gold min-h-[44px] !px-4 !tracking-[0.15em]" onClick={() => continueTour()} data-testid="exhibit-tour-next">
          {t.tourNext} →
        </button>
      )}
    </div>
  );
  return (
    <Modal title={text.title} label={`${meta.year} · ${meta.collection === 'ephemeral' ? t.collection.ephemeral : content.wings[meta.wing].name}`} testId="exhibit-panel" footer={footer}>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <KindBadge kind={meta.kind} />
        <CollectionBadge id={id} />
        <span className="text-sm text-white/70">{text.subtitle}</span>
      </div>
      <ExhibitBody id={id} />
    </Modal>
  );
}

function JournalItems({ list }: { list: ExhibitMeta[] }) {
  const t = useT();
  const content = useContent();
  const progress = useGame((s) => s.progress);
  const openExhibit = useGame((s) => s.openExhibit);
  return (
    <>
    {list.map((e) => {
      const got = progress.discovered.includes(e.id);
      return (
        <li key={e.id}>
          <button
            className={`w-full border px-3 py-2 text-start transition-colors hover:border-gold/50 ${got ? 'border-gold/30 bg-gold/5' : 'border-white/10'}`}
            onClick={() => openExhibit(e.id, { discover: false })}
          >
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm text-white/90">
                <span className="me-2 font-mono text-xs text-gold/70">{e.year}</span>
                {content.exhibits[e.id].title}
              </span>
              <span className={`text-xs ${got ? 'text-gold-light' : 'text-white/55'}`} aria-label={got ? t.recovered : t.notRecovered}>
                {got ? '◆' : '◇'}
              </span>
            </span>
            {got && <span className="mt-1 block font-display text-xs italic text-gold-light/80">{content.exhibits[e.id].memory}</span>}
          </button>
        </li>
      );
    })}
    </>
  );
}

function JournalPanel() {
  const t = useT();
  const content = useContent();
  const progress = useGame((s) => s.progress);
  return (
    <Modal title={t.journal} label={`${t.memories} · ${progress.discovered.length}/${EXHIBITS.length}`} wide testId="journal-panel">
      <div className="mb-5 h-1 w-full bg-white/10">
        <div className="h-full bg-gradient-to-r from-gold-dim to-gold-light transition-all" style={{ width: `${(progress.discovered.length / EXHIBITS.length) * 100}%` }} />
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="md:col-span-2">
          <h3 className="mb-2 flex items-baseline justify-between font-display text-lg text-[#8ff0dc]">
            {t.collection.ephemeral} · 2022–2026
            <span className="font-mono text-xs text-white/50">
              {EPHEMERAL.filter((e) => progress.discovered.includes(e.id)).length}/{EPHEMERAL.length}
            </span>
          </h3>
          <ul className="grid gap-2 md:grid-cols-2">
            <JournalItems list={EPHEMERAL} />
          </ul>
        </section>
        {WINGS.map((w) => {
          const wp = wingProgress(progress, w);
          return (
            <section key={w}>
              <h3 className="mb-2 flex items-baseline justify-between font-display text-lg" style={{ color: WING_COLORS[w] }}>
                {content.wings[w].name}
                <span className="font-mono text-xs text-white/50">
                  {wp.found}/{wp.total}
                </span>
              </h3>
              <ul className="space-y-2">
                <JournalItems list={inWing(w)} />
              </ul>
            </section>
          );
        })}
      </div>
    </Modal>
  );
}

export function TimelineView({ onOpen }: { onOpen: (id: string) => void }) {
  const content = useContent();
  const t = useT();
  const discovered = useGame((s) => s.progress.discovered);
  const span = TIMELINE_END - TIMELINE_START;
  const sorted = [...EXHIBITS].sort((a, b) => a.year - b.year);
  const lastInLane: number[] = [];
  const lanes = sorted.map((e) => {
    let lane = lastInLane.findIndex((y) => e.year - y >= 5);
    if (lane === -1) lane = lastInLane.length;
    lastInLane[lane] = e.year;
    return { e, lane };
  });
  const pct = (y: number) => ((y - TIMELINE_START) / span) * 100;
  return (
    <div className="overflow-x-auto pb-2" dir="ltr">
      <div className="relative min-w-[880px] pt-4" style={{ height: 120 + Math.max(...lanes.map((l) => l.lane)) * 52 + 60 }}>
        <div className="absolute inset-y-0 end-0 border-s border-dashed border-holo/30 bg-holo/[0.03]" style={{ left: `${pct(2026.5)}%` }}>
          <span className="absolute top-0 ms-2 font-mono text-[10px] uppercase tracking-[0.2em] text-holo-light/80">{t.fictional}</span>
        </div>
        <span className="absolute top-0 font-mono text-[10px] uppercase tracking-[0.2em] text-gold/70" style={{ left: '0.5%' }}>
          {t.historical}
        </span>
        <div className="absolute inset-x-0 bottom-10 h-px bg-gradient-to-r from-gold/70 via-gold/40 to-holo/70" />
        {[2006, 2011, 2016, 2021, 2026, 2031, 2036, 2041, 2046].map((y) => (
          <span key={y} className="absolute bottom-3 -translate-x-1/2 font-mono text-[11px] text-white/50" style={{ left: `${pct(y)}%` }}>
            {y}
          </span>
        ))}
        {lanes.map(({ e, lane }) => {
          const got = discovered.includes(e.id);
          const fict = e.kind === 'fictional';
          return (
            <button
              key={e.id}
              onClick={() => onOpen(e.id)}
              className="group absolute -translate-x-1/2 text-center"
              style={{ left: `${pct(e.year)}%`, bottom: 48 + lane * 52 }}
              aria-label={`${e.year} — ${content.exhibits[e.id].title}`}
            >
              <span
                className={`mx-auto block h-3 w-3 rotate-45 border transition-transform group-hover:scale-125 ${got ? (fict ? 'border-holo bg-holo' : 'border-gold bg-gold') : fict ? 'border-holo/70' : 'border-gold/70'}`}
              />
              <span className={`mt-1 block max-w-[110px] text-[11px] leading-tight ${got ? 'text-white/90' : 'text-white/55'} group-hover:text-white`}>
                {content.exhibits[e.id].title}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function TimelineList({ onOpen }: { onOpen: (id: string) => void }) {
  const content = useContent();
  const t = useT();
  const discovered = useGame((s) => s.progress.discovered);
  const sorted = [...EXHIBITS].sort((a, b) => a.year - b.year);
  const groups = [
    { title: t.realPast, items: sorted.filter((e) => e.kind === 'historical'), cls: 'text-gold-light' },
    { title: t.imaginedFuture, items: sorted.filter((e) => e.kind === 'fictional'), cls: 'text-holo-light' },
  ];
  return (
    <div className="space-y-5">
      {groups.map((g) => (
        <section key={g.title}>
          <h3 className={`hud-label mb-2 ${g.cls}`}>{g.title}</h3>
          <ol className="space-y-1.5">
            {g.items.map((e) => (
              <li key={e.id}>
                <button className="flex min-h-[48px] w-full items-center gap-3 border border-white/10 px-3 py-2 text-start hover:border-gold/50" onClick={() => onOpen(e.id)}>
                  <span className={`font-mono text-sm ${g.cls}`}>{e.year}</span>
                  <span className="flex-1 text-sm">{content.exhibits[e.id].title}</span>
                  <span className={discovered.includes(e.id) ? 'text-gold-light' : 'text-white/55'} aria-label={discovered.includes(e.id) ? t.recovered : t.notRecovered}>
                    {discovered.includes(e.id) ? '◆' : '◇'}
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function TimelinePanel() {
  const t = useT();
  const small = useMedia('(max-width: 760px)');
  const openExhibit = useGame((s) => s.openExhibit);
  const open = (id: string) => openExhibit(id, { discover: false });
  return (
    <Modal title={t.timeline} label={t.timelineHint} wide testId="timeline-panel">
      {small ? <TimelineList onOpen={open} /> : <TimelineView onOpen={open} />}
    </Modal>
  );
}

function ChallengesPanel() {
  const t = useT();
  const content = useContent();
  const solved = useGame((s) => s.progress.solved);
  const openQuiz = useGame((s) => s.openQuiz);
  return (
    <Modal title={t.challenges} label={`${solved.length}/4`} testId="challenges-panel">
      <ul className="space-y-2">
        {WINGS.map((w) => (
          <li key={w}>
            <button className="flex w-full items-center justify-between border border-white/10 px-4 py-3 text-start hover:border-gold/50" onClick={() => openQuiz(w)}>
              <span>
                <span className="block font-display" style={{ color: WING_COLORS[w] }}>
                  {content.wings[w].name}
                </span>
                <span className="text-sm text-white/60">{content.quizzes[w].question}</span>
              </span>
              <span className={`ms-3 shrink-0 font-mono text-[11px] uppercase tracking-[0.2em] ${solved.includes(w) ? 'text-gold-light' : 'text-white/55'}`}>{solved.includes(w) ? t.solved : '—'}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

export function QuizBody({ wing }: { wing: WingId }) {
  const t = useT();
  const content = useContent();
  const quiz = content.quizzes[wing];
  const solved = useGame((s) => s.progress.solved.includes(wing));
  const solveQuiz = useGame((s) => s.solveQuiz);
  const openExhibit = useGame((s) => s.openExhibit);
  const [picked, setPicked] = useState<number | null>(solved ? QUIZ_ANSWERS[wing] : null);
  const correct = picked === QUIZ_ANSWERS[wing];
  return (
    <fieldset>
      <legend className="mb-4 text-lg text-white/90">{quiz.question}</legend>
      <div className="space-y-2">
        {quiz.options.map((o, i) => {
          const isPicked = picked === i;
          const style = isPicked ? (correct ? 'border-gold bg-gold/15 text-gold-light' : 'border-red-400/70 bg-red-500/10 text-red-200') : 'border-white/15 hover:border-holo/60';
          return (
            <button
              key={i}
              data-testid={`quiz-${wing}-${i}`}
              className={`block w-full border px-4 py-3 text-start transition-colors ${style}`}
              aria-pressed={isPicked}
              onClick={() => {
                setPicked(i);
                if (i === QUIZ_ANSWERS[wing]) {
                  solveQuiz(wing);
                  sfx('correct');
                } else sfx('wrong');
              }}
            >
              <span className="me-3 font-mono text-xs text-white/55">{String.fromCharCode(65 + i)}</span>
              {o}
            </button>
          );
        })}
      </div>
      <p className="mt-4 min-h-[3rem] text-sm" role="status" aria-live="polite">
        {picked !== null && (correct ? <span className="text-gold-light">{t.answerCorrect} {quiz.explanation}</span> : <span className="text-red-200">{t.answerWrong}</span>)}
      </p>
      {picked !== null && !correct && (
        <button className="btn-ghost mt-1 min-h-[44px]" onClick={() => openExhibit(QUIZ_EXHIBIT[wing], { discover: false })} data-testid="quiz-hint">
          {fmt(t.reviewExhibit, { title: content.exhibits[QUIZ_EXHIBIT[wing]].title })}
        </button>
      )}
    </fieldset>
  );
}

function QuizPanel() {
  const wing = useGame((s) => s.quizWing);
  const content = useContent();
  const t = useT();
  if (!wing) return null;
  return (
    <Modal title={content.wings[wing].name} label={t.quizTerminal} testId="quiz-panel">
      <QuizBody key={wing} wing={wing} />
    </Modal>
  );
}

export function SettingsForm() {
  const t = useT();
  const st = useStoryText();
  const s = useGame((st) => st.settings);
  const update = useGame((st) => st.updateSettings);
  const openPanel = useGame((st) => st.openPanel);
  const screen = useGame((st) => st.screen);
  return (
    <div className="divide-y divide-white/5">
      <div className="flex flex-wrap items-center justify-between gap-3 py-2">
        <span className="text-sm text-white/80">{t.language}</span>
        <LangSwitch size="sm" />
      </div>
      <Segmented<Quality>
        id="set-quality"
        label={t.graphics}
        value={s.quality}
        options={(['auto', 'low', 'medium', 'high'] as Quality[]).map((q) => ({ value: q, label: t.quality[q] }))}
        onChange={(quality) => update({ quality })}
      />
      <Toggle id="set-motion" label={t.reducedMotion} value={s.reducedMotion} onChange={(reducedMotion) => update({ reducedMotion })} />
      <label className="flex items-center justify-between gap-4 py-2 text-sm text-white/80">
        {t.sensitivity}
        <span className="flex items-center gap-3">
          <input type="range" min={0.2} max={3} step={0.1} value={s.sensitivity} onChange={(e) => update({ sensitivity: Number(e.target.value) })} className="w-40 accent-[#d9a441]" />
          <span className="w-8 font-mono text-xs text-white/50">{s.sensitivity.toFixed(1)}</span>
        </span>
      </label>
      <Toggle id="set-invert" label={t.invertY} value={s.invertY} onChange={(invertY) => update({ invertY })} />
      <Toggle id="set-sound" label={t.sound} value={s.sound} onChange={(sound) => update({ sound })} />
      <label className="flex items-center justify-between gap-4 py-2 text-sm text-white/80">
        {t.volume}
        <input type="range" min={0} max={1} step={0.05} value={s.volume} onChange={(e) => update({ volume: Number(e.target.value) })} className="w-40 accent-[#d9a441]" disabled={!s.sound} />
      </label>
      <Toggle id="set-voice" label={st.ui.voiceSetting} value={s.voice} onChange={(voice) => update({ voice })} />
      <Toggle id="set-fps" label={t.fpsControls} value={s.fps} onChange={(fps) => update({ fps })} />
      <Toggle id="set-hints" label={t.hints} value={s.hints} onChange={(hints) => update({ hints })} />
      <Toggle id="set-fade" label={t.memoryFade} value={s.memoryFade} onChange={(memoryFade) => update({ memoryFade })} />
      <Toggle id="set-minimap" label={t.minimap} value={s.minimap} onChange={(minimap) => update({ minimap })} />
      {screen !== 'intro' && (
        <div className="pt-4">
          <button className="btn-ghost border-red-400/30 text-red-200/80 hover:border-red-400 hover:text-red-200" onClick={() => openPanel('reset')} data-testid="open-reset">
            {t.reset}
          </button>
        </div>
      )}
    </div>
  );
}

function SettingsPanel() {
  const t = useT();
  return (
    <Modal title={t.settings} testId="settings-panel">
      <SettingsForm />
    </Modal>
  );
}

function HelpPanel() {
  const t = useT();
  return (
    <Modal title={t.help} testId="help-panel">
      <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
        {t.controls.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-mono text-gold-light">{k}</dt>
            <dd className="text-white/75">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-5 border-t border-white/5 pt-4 text-sm text-white/60">{t.touchControls}</p>
    </Modal>
  );
}

function ResetPanel() {
  const t = useT();
  const reset = useGame((s) => s.resetProgress);
  const close = useGame((s) => s.closePanel);
  return (
    <Modal title={t.reset} onClose={close} testId="reset-panel">
      <p className="mb-6 text-white/80">{t.resetConfirm}</p>
      <div className="flex gap-3">
        <button
          className="btn-ghost border-red-400/60 text-red-200"
          data-testid="confirm-reset"
          onClick={() => {
            reset();
            player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
            sfx('denied');
            close();
          }}
        >
          {t.confirm}
        </button>
        <button className="btn-ghost" onClick={close} data-autofocus>
          {t.cancel}
        </button>
      </div>
    </Modal>
  );
}

function PausePanel() {
  const t = useT();
  const s = useGame();
  const missing = Math.max(0, REQUIRED_MEMORIES - s.progress.discovered.length);
  const resume = () => {
    s.closePanel();
    sfx('click');
    if (s.settings.fps) requestLock();
  };
  const items: { key: string; label: string; icon: string; action: () => void }[] = [
    { key: 'journal', label: t.journal, icon: 'journal', action: () => s.openPanel('journal') },
    { key: 'timeline', label: t.timeline, icon: 'timeline', action: () => s.openPanel('timeline') },
    { key: 'challenges', label: t.challenges, icon: 'quiz', action: () => s.openPanel('challenges') },
    { key: 'tour', label: s.tour ? t.tourOn : t.tourOff, icon: 'tour', action: () => s.setTour(!s.tour) },
    { key: 'settings', label: t.settings, icon: 'settings', action: () => s.openPanel('settings') },
    { key: 'help', label: t.help, icon: 'pause', action: () => s.openPanel('help') },
  ];
  return (
    <Modal title={t.pause} label="CHRONOS 2046" onClose={resume} testId="pause-panel">
      <button className="btn-gold mb-5 w-full" onClick={resume} data-testid="resume" data-autofocus>
        {t.resume}
      </button>
      <p className="mb-5 text-center font-mono text-xs uppercase tracking-[0.2em] text-white/50">
        {t.memories} {s.progress.discovered.length}/{EXHIBITS.length}
        {missing > 0 && ` · ${fmt(t.portalLocked, { n: missing })}`}
      </p>
      <div className="grid grid-cols-2 gap-2">
        {items.map((i) => (
          <button key={i.key} className="btn-ghost flex items-center gap-2 py-3" onClick={i.action} data-testid={`pause-${i.key}`}>
            <Icon name={i.icon} />
            {i.label}
          </button>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-2 border-t border-white/5 pt-4">
        <button
          className="btn-ghost"
          onClick={() => {
            player.teleport(SPAWN.x, SPAWN.z, SPAWN.yaw);
            resume();
          }}
        >
          {t.respawn}
        </button>
        <button
          className="btn-ghost"
          data-testid="pause-accessible"
          onClick={() => {
            releaseLock();
            s.setScreen('accessible');
          }}
        >
          {t.accessibleMode}
        </button>
        <button
          className="btn-ghost"
          onClick={() => {
            releaseLock();
            s.setScreen('intro');
          }}
        >
          {t.quit}
        </button>
      </div>
    </Modal>
  );
}

export function Panels() {
  const panel = useGame((s) => s.panel);
  switch (panel) {
    case 'exhibit':
      return <ExhibitPanel />;
    case 'journal':
      return <JournalPanel />;
    case 'timeline':
      return <TimelinePanel />;
    case 'challenges':
      return <ChallengesPanel />;
    case 'quiz':
      return <QuizPanel />;
    case 'settings':
      return <SettingsPanel />;
    case 'help':
      return <HelpPanel />;
    case 'reset':
      return <ResetPanel />;
    case 'pause':
      return <PausePanel />;
    case 'map':
      return <MapPanel />;
    case 'onboarding':
      return <Onboarding />;
    default:
      return null;
  }
}

export { closeAndResume };
