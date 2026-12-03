import { useState } from 'react';
import { sfx } from '../audio/engine';
import { fmt, useT } from '../i18n';
import { useGame } from '../store/useGame';
import { Modal } from './common';

const art = [
  <svg key="a" viewBox="0 0 120 70" className="h-20 w-full" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <ellipse cx="60" cy="52" rx="44" ry="10" className="text-gold/50" />
    <circle cx="60" cy="52" r="4" className="text-gold-light" fill="currentColor" />
    <path d="M60 46V18m0 0-6 8m6-8 6 8" className="text-holo-light" />
    <circle cx="60" cy="52" r="14" className="text-holo/60" strokeDasharray="3 3" />
  </svg>,
  <svg key="b" viewBox="0 0 120 70" className="h-20 w-full" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    <rect x="8" y="42" width="104" height="20" className="text-gold/50" />
    {[22, 48, 74, 100].map((x) => (
      <circle key={x} cx={x} cy="52" r="5" className="text-gold-light" />
    ))}
    <path d="M60 36V14m-5 5 5-5 5 5" className="text-holo-light" />
  </svg>,
  <svg key="c" viewBox="0 0 120 70" className="h-20 w-full" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
    {[20, 40, 60, 80, 100].map((x, i) => (
      <path key={x} d={`M${x} ${38 - (i % 2) * 8} l6 8 -6 8 -6 -8z`} className={i < 3 ? 'text-gold-light' : 'text-white/55'} fill={i < 3 ? 'currentColor' : 'none'} />
    ))}
    <circle cx="60" cy="14" r="8" className="text-holo-light" />
  </svg>,
];

export function Onboarding() {
  const t = useT();
  const [i, setI] = useState(0);
  const setOnboarded = useGame((s) => s.setOnboarded);
  const closePanel = useGame((s) => s.closePanel);
  const finish = () => {
    setOnboarded();
    closePanel();
  };
  const [title, text] = t.onboarding[i];
  const last = i === t.onboarding.length - 1;
  return (
    <Modal title={title} label={fmt(t.ofTotal, { n: i + 1, total: t.onboarding.length })} onClose={finish} testId="onboarding">
      <div className="text-gold-light">{art[i]}</div>
      <p className="mt-3 text-[16px] leading-relaxed text-white/90">{text}</p>
      <div className="mt-6 flex items-center justify-between gap-3">
        <button className="btn-ghost min-h-[44px]" onClick={finish} data-testid="onb-skip">
          {t.onbSkip}
        </button>
        <div className="flex gap-1.5" aria-hidden="true">
          {t.onboarding.map((_, k) => (
            <span key={k} className={`h-1.5 w-6 ${k === i ? 'bg-gold' : 'bg-white/20'}`} />
          ))}
        </div>
        <button
          className="btn-gold min-h-[44px] !px-5 !tracking-[0.15em]"
          data-autofocus
          data-testid="onb-next"
          onClick={() => {
            sfx('click');
            if (last) finish();
            else setI(i + 1);
          }}
        >
          {last ? t.onbStart : t.onbNext}
        </button>
      </div>
    </Modal>
  );
}
