import { EXHIBIT_BY_ID, TOURS } from '../data/exhibits';
import { tourOf } from '../data/tour';
import { fmt, useContent, useT } from '../i18n';
import { crossPortal, goTourStep, openExhibitNow } from '../player/actions';
import { isPortalUnlocked, memoriesMissing } from '../store/progress';
import { useGame } from '../store/useGame';
import { CollectionBadge, Icon, KindBadge } from './common';

export function TourCard() {
  const t = useT();
  const content = useContent();
  const step = useGame((s) => s.tourStep);
  const progress = useGame((s) => s.progress);
  const setTour = useGame((s) => s.setTour);
  const tourId = useGame((s) => s.tourId);
  const steps = tourOf(tourId);
  const def = steps[step] ?? steps[0];
  const last = step === steps.length - 1;
  const unlocked = isPortalUnlocked(progress);
  const meta = def.kind === 'exhibit' ? EXHIBIT_BY_ID[def.id] : null;
  const text = def.kind === 'exhibit' ? content.exhibits[def.id] : null;
  return (
    <section
      className="hud-panel pointer-events-auto absolute inset-x-0 bottom-0 z-30 mx-auto flex max-h-[46vh] w-full max-w-2xl flex-col sm:bottom-5 sm:max-h-[40vh]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      aria-label={t.tour}
      data-testid="tour-card"
    >
      <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-2">
        <p className="hud-label" data-testid="tour-step">
          {fmt(t.tourStepOf, { n: step + 1, total: steps.length })}
        </p>
        <div className="hidden flex-1 gap-0.5 sm:flex" aria-hidden="true">
          {steps.map((_, i) => (
            <span key={i} className={`h-0.5 flex-1 ${i <= step ? 'bg-gold' : 'bg-white/15'}`} />
          ))}
        </div>
        <button className="flex min-h-[36px] items-center gap-1 px-2 font-mono text-[11px] uppercase tracking-[0.15em] text-white/70 hover:text-white" onClick={() => setTour(false)} data-testid="tour-exit">
          <Icon name="close" className="h-3.5 w-3.5" />
          {t.tourExit}
        </button>
      </div>
      <div className="flex-1 overflow-y-auto px-4 py-3">
        {def.kind === 'welcome' && (
          <>
            <h2 className="font-display text-xl text-gold-light">{t.tourWelcomeTitle}</h2>
            <p className="hud-label mt-1">{t.tourNames[tourId]}</p>
            <p className="mt-1 text-[15px] leading-snug text-white/85">{fmt(t.tourWelcomeText, { n: TOURS[tourId].length })}</p>
          </>
        )}
        {def.kind === 'finale' && (
          <>
            <h2 className="font-display text-xl text-gold-light">{unlocked ? t.tourFinaleTitle : t.portalLocked.split('·')[0].trim()}</h2>
            <p className="mt-1 text-[15px] leading-snug text-white/85">{unlocked ? t.tourFinaleText : fmt(t.tourFinaleLocked, { n: memoriesMissing(progress) })}</p>
          </>
        )}
        {meta && text && (
          <>
            <p className="font-mono text-xs text-gold/80">
              {meta.year} · {meta.collection === 'ephemeral' ? t.collection.ephemeral : content.wings[meta.wing].name}
            </p>
            <h2 className="mt-0.5 font-display text-xl text-white">{text.title}</h2>
            <div className="mt-1.5 flex flex-wrap gap-2">
              <KindBadge kind={meta.kind} />
              <CollectionBadge id={meta.id} />
            </div>
            <p className="mt-2 text-[15px] leading-snug text-white/85">{text.achievement}</p>
          </>
        )}
      </div>
      <div className="flex items-center gap-2 border-t border-white/10 px-3 py-2.5">
        <button className="btn-ghost flex min-h-[44px] items-center gap-1 disabled:opacity-30" disabled={step === 0} onClick={() => goTourStep(step - 1)} data-testid="tour-prev">
          <Icon name="prev" className="h-4 w-4 rtl:rotate-180" />
          <span className="hidden sm:inline">{t.tourPrev}</span>
        </button>
        {meta && (
          <button className="btn-ghost min-h-[44px] flex-1" onClick={() => openExhibitNow(def.kind === 'exhibit' ? def.id : '')} data-testid="tour-more">
            {t.tourLearnMore}
          </button>
        )}
        {def.kind === 'finale' && unlocked && (
          <button className="btn-gold min-h-[44px] flex-1 !px-3 !tracking-[0.15em]" onClick={crossPortal} data-testid="tour-cross">
            {t.tourFinaleCta}
          </button>
        )}
        {def.kind === 'welcome' && <span className="flex-1" />}
        {last && !unlocked && <span className="flex-1" />}
        {!last ? (
          <button className="btn-gold flex min-h-[44px] items-center gap-1 !px-4 !tracking-[0.15em]" onClick={() => goTourStep(step + 1)} data-testid="tour-next">
            {t.tourNext}
            <Icon name="next" className="h-4 w-4 rtl:rotate-180" />
          </button>
        ) : (
          <button className="btn-ghost min-h-[44px]" onClick={() => goTourStep(0)} data-testid="tour-restart">
            {t.tourRestart}
          </button>
        )}
      </div>
    </section>
  );
}
