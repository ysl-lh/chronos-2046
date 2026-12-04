import { useEffect } from 'react';
import { sfx } from '../../audio/engine';
import { EXHIBIT_BY_ID } from '../../data/exhibits';
import { fmt, useContent } from '../../i18n';
import { KindBadge } from '../../ui/common';
import { remembers } from '../state';
import { useStoryText } from '../text';
import { BASE_COLOR } from './colors';
import { DNA_CHUNKS, FOLD_GOAL, GUIDE_RNA, labGoal, SAHEL_COUNTRIES, showHint, SOLAR_HOUSES, type LabId } from './labs';
import { useLab } from './store';

const chip = 'min-h-[44px] rounded-full border bg-white/[0.03] px-3.5 py-2 text-sm backdrop-blur-sm transition-all duration-300 ease-out hover:-translate-y-px active:translate-y-0 disabled:cursor-default disabled:hover:translate-y-0';

function Letters({ text }: { text: string }) {
  return (
    <span className="inline-flex gap-0.5 font-mono text-sm font-semibold tracking-normal" dir="ltr">
      {[...text].map((l, i) => (
        <span key={i} style={{ color: BASE_COLOR[l === 'U' ? 'T' : l] }}>
          {l}
        </span>
      ))}
    </span>
  );
}

function Plant() {
  const st = useStoryText();
  const { value, done } = useLab();
  const next = st.lab.countries[Math.min(value, SAHEL_COUNTRIES - 1)];
  return (
    <div className="mt-3">
      <button className={`${chip} border-gold/60 bg-gold/10 text-gold-light hover:bg-gold/20 disabled:opacity-60`} disabled={done} onClick={() => useLab.getState().attempt(value + 1)} data-testid="lab-plant">
        <span aria-hidden="true">🌱 </span>
        {done ? fmt(st.lab.planted, { n: SAHEL_COUNTRIES, total: SAHEL_COUNTRIES }) : `${st.lab.plant} — ${next}`}
      </button>
      <ol className="mt-2 flex flex-wrap gap-1" aria-label={fmt(st.lab.planted, { n: value, total: SAHEL_COUNTRIES })}>
        {st.lab.countries.map((c, i) => (
          <li key={c} className={`rounded-sm px-1.5 py-0.5 text-[11px] transition-colors duration-500 ${i < value ? 'bg-[#4f8a3a]/70 text-white' : i === value ? 'border border-gold/50 text-gold-light' : 'bg-white/5 text-white/50'}`}>
            {i < value ? '✓ ' : ''}
            {c}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Choices({ items, render, label }: { items: number[]; render: (i: number) => React.ReactNode; label: (i: number) => string }) {
  const { value, done, goal, misses } = useLab();
  const hint = useLab(showHint);
  return (
    <ul className="mt-3 flex flex-wrap gap-2">
      {items.map((i) => {
        const right = done && i === goal;
        const wrong = misses.includes(i) && !right;
        return (
          <li key={i}>
            <button
              className={`${chip} ${right ? 'border-gold bg-gold/20 text-gold-light' : wrong ? 'border-[#ff8a4a]/70 text-[#ffb38a] line-through decoration-1' : hint && i === goal ? 'animate-pulse border-holo bg-holo/15 text-white' : 'border-holo/50 text-holo-light hover:bg-holo/10'} ${value === i && !done ? 'ring-1 ring-white/40' : ''}`}
              disabled={done}
              aria-pressed={value === i}
              aria-label={label(i)}
              onClick={() => useLab.getState().attempt(i)}
              data-testid={`lab-choice-${i}`}
            >
              {right ? '✓ ' : ''}
              {render(i)}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Crispr() {
  const st = useStoryText();
  const idx = DNA_CHUNKS.map((_, i) => i);
  return (
    <div className="mt-3">
      <p className="flex flex-wrap items-center gap-2 text-xs text-white/70">
        <span className="font-mono uppercase tracking-[0.15em]">{st.lab.guide}</span>
        <span className="border border-gold/40 bg-black/40 px-2 py-1">
          <Letters text={GUIDE_RNA} />
        </span>
      </p>
      <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.15em] text-white/60">{st.lab.strand}</p>
      <div dir="ltr">
        <Choices items={idx} render={(i) => <Letters text={DNA_CHUNKS[i]} />} label={(i) => `${st.lab.strand} ${i + 1} : ${[...DNA_CHUNKS[i]].join(' ')}`} />
      </div>
      <p className="mt-2 text-[11px] text-white/55">
        {st.lab.rnaNote} <span aria-hidden="true" dir="ltr">(U = T)</span>
      </p>
    </div>
  );
}

function Sentence() {
  const att = useStoryText().attention;
  const { value, done, goal, misses } = useLab();
  const hint = useLab(showHint);
  return (
    <p className="mt-3 flex flex-wrap items-center gap-x-1.5 gap-y-2 text-base leading-relaxed">
      {att.tokens.map((w, i) =>
        att.options.includes(i) ? (
          <button
            key={i}
            className={`min-h-[44px] rounded-md border px-2 transition-colors ${done && i === goal ? 'border-gold bg-gold/20 text-gold-light' : misses.includes(i) ? 'border-[#ff8a4a]/70 text-[#ffb38a]' : hint && i === goal ? 'animate-pulse border-holo bg-holo/15' : 'border-holo/50 text-holo-light hover:bg-holo/10'} ${value === i && !done ? 'ring-1 ring-white/40' : ''}`}
            disabled={done}
            aria-pressed={value === i}
            onClick={() => useLab.getState().attempt(i)}
            data-testid={`lab-choice-${i}`}
          >
            {w}
          </button>
        ) : (
          <span key={i} className={i === att.focus ? 'border-b-2 border-gold font-semibold text-gold-light' : 'text-white/85'}>
            {w}
          </span>
        ),
      )}
    </p>
  );
}

function Solar() {
  const st = useStoryText();
  return <Choices items={SOLAR_HOUSES.map((_, i) => i)} render={(i) => `${SOLAR_HOUSES[i]} ⌂`} label={(i) => fmt(st.lab.houses, { n: SOLAR_HOUSES[i] })} />;
}

function Fold() {
  const st = useStoryText();
  const { value, done } = useLab();
  return (
    <div className="mt-3">
      <label htmlFor="lab-fold" className="flex justify-between font-mono text-[10px] uppercase tracking-[0.15em] text-white/70">
        <span>{st.lab.fold}</span>
        <span dir="ltr">{value} %</span>
      </label>
      <input
        id="lab-fold"
        type="range"
        min={0}
        max={FOLD_GOAL}
        step={1}
        value={value}
        disabled={done}
        onChange={(e) => useLab.getState().attempt(Number(e.target.value))}
        className="mt-2 h-11 w-full cursor-pointer accent-[#f3cf7a]"
        data-testid="lab-fold"
      />
    </div>
  );
}

const CONTROLS: Record<LabId, () => React.ReactNode> = {
  greenwall: Plant,
  crispr: Crispr,
  transformer: Sentence,
  solar: Solar,
  alphafold: Fold,
};

function useSounds() {
  useEffect(
    () =>
      useLab.subscribe((s, prev) => {
        if (s.id !== prev.id) return;
        if (s.done && !prev.done) sfx('correct');
        else if (s.misses.length > prev.misses.length) sfx('wrong');
        else if (s.kind === 'plant' && s.value > prev.value) sfx('click');
      }),
    [],
  );
}

export function LabPanel({ id, found }: { id: LabId; found: boolean }) {
  const st = useStoryText();
  const content = useContent();
  const text = st.labs[id];
  const goal = labGoal(id, st.attention);
  const ready = useLab((s) => s.id === id);
  const { value, done, misses } = useLab();
  const hint = useLab(showHint);
  useSounds();
  useEffect(() => {
    const s = useLab.getState();
    s.begin(id, goal, found || (s.id === id && s.done));
  }, [id, goal, found]);

  const Controls = CONTROLS[id];
  const wrong = !done && misses.length > 0 && misses.includes(value);
  const status = done ? '' : wrong || hint ? text.wrong : id === 'greenwall' && value > 0 ? fmt(st.lab.planted, { n: value, total: SAHEL_COUNTRIES }) : '';
  const futures = remembers(id);

  return (
    <div className="mt-3 space-y-2.5" data-testid="lab" data-lab={id} data-done={ready && done}>
      <dl className="flex flex-wrap items-baseline gap-x-2 text-[13px]">
        <dt className="font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light/80">{st.lab.who}</dt>
        <dd className="text-white/85" data-testid="lab-who">
          {text.who}
        </dd>
      </dl>

      <section className="rounded-2xl border border-holo/20 bg-gradient-to-br from-[#0b2238]/55 to-[#060a14]/40 p-3.5 shadow-[inset_0_1px_0_rgba(159,225,255,0.12),0_12px_30px_-18px_rgba(63,184,255,0.45)] backdrop-blur-md" aria-labelledby="lab-title">
        <h4 id="lab-title" className="font-mono text-[10px] uppercase tracking-[0.25em] text-holo-light">
          <span aria-hidden="true">⚗ </span>
          {st.lab.experiment}
        </h4>
        <p className="mt-1 text-sm text-white/90">{fmt(text.task, { word: st.attention.tokens[st.attention.focus] })}</p>
        {ready && <Controls />}
        <p className={`mt-2 min-h-[1.25rem] text-xs ${wrong ? 'text-[#ffb38a]' : 'text-white/65'}`} role="status" aria-live="polite" data-testid="lab-status">
          {status}
        </p>
      </section>

      {found && futures.length > 0 && (
        <section className="anim-fade-up flex flex-wrap items-center gap-2 rounded-xl border border-holo/25 bg-holo/[0.06] p-3 text-sm" data-testid="lab-future">
          <h4 className="w-full font-mono text-[10px] uppercase tracking-[0.25em] text-holo-light">{st.lab.future}</h4>
          {futures.map((f) => (
            <span key={f} className="flex flex-wrap items-center gap-2">
              <span className="text-white">{content.exhibits[f].title}</span>
              <span className="font-mono text-xs text-white/60" dir="ltr">
                {EXHIBIT_BY_ID[f].year}
              </span>
              <KindBadge kind={EXHIBIT_BY_ID[f].kind} />
            </span>
          ))}
        </section>
      )}
    </div>
  );
}
