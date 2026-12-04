import { TOUR_STOPS, WINGS } from '../data/exhibits';
import { useContent, useT } from '../i18n';
import { approachExhibit, approachQuiz, crossPortal, goTourStep, goWing, openPanelFromGame, showInMuseum } from '../player/actions';
import { useGame } from '../store/useGame';
import { useMedia } from '../hooks/useMedia';
import { enterStoryAt } from '../story/TimeNav';

const NEXT = { fr: 'ar', ar: 'en', en: 'fr' } as const;

export function JuryPanel() {
  const t = useT();
  const content = useContent();
  const small = useMedia('(max-width: 640px)');
  const lang = useGame((s) => s.settings.lang);
  const update = useGame((s) => s.updateSettings);
  const setScreen = useGame((s) => s.setScreen);
  const exitJury = useGame((s) => s.exitJury);
  const btn = 'btn-ghost !px-2 !py-1.5 text-start !text-[10px]';
  const finale = () => {
    const s = useGame.getState();
    TOUR_STOPS.forEach((id) => s.recover(id));
    crossPortal();
  };
  return (
    <details
      open={!small}
      className="hud-panel pointer-events-auto absolute right-3 top-[7.5rem] z-30 w-[min(17rem,calc(100vw-1.5rem))] text-sm sm:right-6 sm:top-36"
      data-testid="jury-panel"
    >
      <summary className="cursor-pointer select-none px-3 py-2 font-mono text-[11px] uppercase tracking-[0.2em] text-holo-light">◆ {t.juryTitle}</summary>
      <div className="max-h-[55vh] space-y-2 overflow-y-auto px-3 pb-3">
        <p className="text-xs text-white/60">{t.juryNote}</p>
        <button className={`${btn} w-full`} onClick={() => update({ lang: NEXT[lang] })} data-testid="jury-lang">
          1 · {t.juryLang} → {NEXT[lang].toUpperCase()}
        </button>
        <p className="hud-label">2 · {t.juryWings}</p>
        <div className="grid grid-cols-2 gap-1">
          {WINGS.map((w) => (
            <button key={w} className={btn} onClick={() => goWing(w)} data-testid={`jury-wing-${w}`}>
              {content.wings[w].name}
            </button>
          ))}
        </div>
        <button className={`${btn} w-full`} onClick={() => approachExhibit('falcon')} data-testid="jury-historical">
          3 · {t.juryHistorical}
        </button>
        <button className={`${btn} w-full`} onClick={() => approachExhibit('sahel')} data-testid="jury-fiction">
          4 · {t.juryFiction}
        </button>
        <button
          className={`${btn} w-full`}
          onClick={() => {
            update({ memoryFade: true });
            showInMuseum('quantumnet');
          }}
          data-testid="jury-fade"
        >
          5 · {t.juryFade}
        </button>
        <button className={`${btn} w-full`} onClick={() => openPanelFromGame('timeline')}>
          6 · {t.juryTimeline}
        </button>
        <button className={`${btn} w-full`} onClick={() => approachQuiz('space')}>
          7 · {t.juryQuiz}
        </button>
        <button className={`${btn} w-full`} onClick={() => goTourStep(0)}>
          8 · {t.juryTour}
        </button>
        <button className={`${btn} w-full`} onClick={() => setScreen('accessible')}>
          9 · {t.juryAccessible}
        </button>
        <button className={`${btn} w-full border-gold/50 text-gold-light`} onClick={finale} data-testid="jury-finale">
          10 · {t.juryFinale}
        </button>
        <p className="hud-label">11 · {t.juryStory}</p>
        <div className="grid grid-cols-3 gap-1" dir="ltr">
          {(['past', 'present', 'future'] as const).map((d, i) => (
            <button key={d} className={`${btn} text-center`} onClick={() => enterStoryAt(d)} data-testid={`jury-story-${d}`}>
              {['2006', '2026', '2046'][i]}
            </button>
          ))}
        </div>
        <button
          className={`${btn} w-full`}
          onClick={() => {
            exitJury();
            setScreen('intro');
          }}
          data-testid="jury-exit"
        >
          {t.juryExit}
        </button>
      </div>
    </details>
  );
}
