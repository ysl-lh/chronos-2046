import { sfx, unlockAudio } from '../audio/engine';
import { EPHEMERAL, EXHIBITS, EXHIBIT_BY_ID, ephemeralExhibit, inWing, REQUIRED_MEMORIES, WINGS } from '../data/exhibits';
import type { ExhibitMeta } from '../data/types';
import { fmt, useContent, useT } from '../i18n';
import { isPortalUnlocked } from '../store/progress';
import { useGame } from '../store/useGame';
import { CollectionBadge, KindBadge, LangSwitch } from './common';
import { ExhibitBody, QuizBody, SettingsForm, TimelineView, WING_COLORS } from './Panels';
import { PledgeForm } from './Pledge';

function ExhibitArticle({ e }: { e: ExhibitMeta }) {
  const t = useT();
  const content = useContent();
  const progress = useGame((s) => s.progress);
  const recover = useGame((s) => s.recover);
  const got = progress.discovered.includes(e.id);
  return (
    <article aria-labelledby={`ex-${e.id}`} className="border border-white/10 p-5" data-testid={`a11y-${e.id}`}>
      <p className="font-mono text-sm text-gold/80">{e.year}</p>
      <h3 id={`ex-${e.id}`} className="font-display text-2xl text-white" tabIndex={-1}>
        {content.exhibits[e.id].title}
      </h3>
      <div className="my-3 flex flex-wrap items-center gap-3">
        <KindBadge kind={e.kind} />
        <CollectionBadge id={e.id} />
        <span className="text-sm text-white/60">{content.exhibits[e.id].subtitle}</span>
      </div>
      <ExhibitBody id={e.id} expanded headingLevel={4} />
      <button
        className="btn-ghost mt-4"
        disabled={got}
        aria-pressed={got}
        data-testid={`recover-${e.id}`}
        onClick={() => {
          unlockAudio();
          if (recover(e.id)) sfx('memory');
        }}
      >
        {got ? `◆ ${t.recovered}` : t.markRead}
      </button>
    </article>
  );
}

export function AccessibleMuseum() {
  const t = useT();
  const content = useContent();
  const progress = useGame((s) => s.progress);
  const setScreen = useGame((s) => s.setScreen);
  const webgl = useGame((s) => s.webgl);
  const unlocked = isPortalUnlocked(progress);
  const ephemeral = ephemeralExhibit(new Date());
  return (
    <div className="h-full overflow-y-auto bg-obsidian" data-testid="accessible-museum">
      <a href="#content" className="sr-only-focusable fixed start-4 top-4 z-50 bg-gold px-3 py-2 text-obsidian">
        {t.skipToContent}
      </a>
      <header className="border-b border-gold/20 bg-navy/40">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 py-6">
          <div>
            <p className="font-display text-2xl tracking-[0.25em] text-gold-light">CHRONOS 2046</p>
            <p className="font-mono text-xs uppercase tracking-[0.3em] text-white/60">
              {t.subtitle} · {t.accessibleMode}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <LangSwitch size="sm" />
            {webgl && (
              <button className="btn-gold" onClick={() => setScreen('museum')} data-testid="open-3d">
                {t.play3d}
              </button>
            )}
            <button className="btn-ghost" onClick={() => setScreen('intro')}>
              {t.quit}
            </button>
          </div>
        </div>
        <nav aria-label={t.wingsLabel} className="mx-auto max-w-5xl px-5 pb-4">
          <ul className="flex flex-wrap gap-3 text-sm">
            <li>
              <a href="#ephemeral" className="text-[#8ff0dc] underline-offset-4 hover:underline">
                {t.collection.ephemeral}
              </a>
            </li>
            {WINGS.map((w) => (
              <li key={w}>
                <a href={`#wing-${w}`} className="underline-offset-4 hover:underline" style={{ color: WING_COLORS[w] }}>
                  {content.wings[w].name}
                </a>
              </li>
            ))}
            <li>
              <a href="#timeline" className="text-white/70 hover:underline">
                {t.timeline}
              </a>
            </li>
            <li>
              <a href="#challenges" className="text-white/70 hover:underline">
                {t.challenges}
              </a>
            </li>
            <li>
              <a href="#settings" className="text-white/70 hover:underline">
                {t.settings}
              </a>
            </li>
          </ul>
        </nav>
      </header>

      <main id="content" className="mx-auto max-w-5xl space-y-14 px-5 py-10">
        <section aria-labelledby="story-h">
          <h1 id="story-h" className="mb-4 font-display text-3xl text-gold-light">
            {t.storyTitle}
          </h1>
          {content.intro.map((l) => (
            <p key={l} className="mb-2 font-display text-lg italic text-white/80">
              {l}
            </p>
          ))}
          <p className="mt-4 text-white/70">{t.accessibleIntro}</p>
          <p className="mt-4 font-mono text-sm text-white/70" role="status" data-testid="a11y-progress">
            {t.memories}: {progress.discovered.length}/{EXHIBITS.length} · {t.challenges}: {progress.solved.length}/4
          </p>
          <div className="mt-2 h-1 w-full max-w-md bg-white/10" aria-hidden="true">
            <div className="h-full bg-gold" style={{ width: `${(progress.discovered.length / EXHIBITS.length) * 100}%` }} />
          </div>
          {unlocked && (
            <div className="mt-6 border border-gold/40 bg-gold/5 p-5">
              <h2 className="font-display text-2xl text-gold-light">{content.ending.title}</h2>
              {content.ending.lines.map((l) => (
                <p key={l} className="mt-2 italic text-white/85">
                  {l}
                </p>
              ))}
            </div>
          )}
          {!unlocked && <p className="mt-2 text-sm text-white/50">{fmt(t.portalLocked, { n: REQUIRED_MEMORIES - progress.discovered.length })}</p>}
        </section>

        <section aria-labelledby="night-h" className="border border-white/10 p-5" data-testid="a11y-ephemeral">
          <h2 id="night-h" className="font-display text-2xl text-gold-light">
            {t.nightTitle}
          </h2>
          <p className="mt-2">
            <a href={`#ex-${ephemeral}`} className="text-lg text-white underline underline-offset-4">
              <span className="me-2 font-mono text-gold/80">{EXHIBIT_BY_ID[ephemeral].year}</span>
              {content.exhibits[ephemeral].title}
            </a>
          </p>
          <p className="mt-1 text-sm text-white/60">{content.exhibits[ephemeral].subtitle}</p>
        </section>

        <section aria-labelledby="edition-h">
          <h2 id="edition-h" className="mb-1 font-display text-2xl text-gold-light">
            {t.editionTitle}
          </h2>
          <p className="mb-4 text-white/70">{t.editionSub}</p>
          <PledgeForm />
        </section>

        <section id="ephemeral" aria-labelledby="ephemeral-h">
          <h2 id="ephemeral-h" className="font-display text-3xl text-[#8ff0dc]">
            {t.ephemeralTitle}
          </h2>
          <p className="text-white/70">{t.ephemeralDates}</p>
          <p className="mb-6 text-white/60">{t.ephemeralNote}</p>
          <div className="space-y-8">
            {EPHEMERAL.map((e) => (
              <ExhibitArticle key={e.id} e={e} />
            ))}
          </div>
          <p className="mt-8 text-white/60">
            <strong className="text-[#8ff0dc]">{t.curiousTitle}.</strong> {t.curiousNote}
          </p>
        </section>

        {WINGS.map((w) => (
          <section key={w} id={`wing-${w}`} aria-labelledby={`wing-${w}-h`}>
            <h2 id={`wing-${w}-h`} className="font-display text-3xl" style={{ color: WING_COLORS[w] }}>
              {content.wings[w].name}
            </h2>
            <p className="mb-6 text-white/60">{content.wings[w].tagline}</p>
            <div className="space-y-8">
              {inWing(w).map((e) => (
                <ExhibitArticle key={e.id} e={e} />
              ))}
            </div>
          </section>
        ))}

        <section id="timeline" aria-labelledby="timeline-h">
          <h2 id="timeline-h" className="mb-4 font-display text-3xl text-gold-light">
            {t.timeline}
          </h2>
          <ol className="space-y-1">
            {[...EXHIBITS]
              .sort((a, b) => a.year - b.year)
              .map((e) => (
                <li key={e.id}>
                  <a href={`#ex-${e.id}`} className="hover:underline">
                    <span className="me-3 font-mono text-gold/80">{e.year}</span>
                    {content.exhibits[e.id].title}
                    <span className={`ms-2 text-xs ${e.kind === 'fictional' ? 'text-holo-light' : 'text-gold/70'}`}>({e.kind === 'fictional' ? t.fictional : t.historical})</span>
                  </a>
                </li>
              ))}
          </ol>
          <div className="mt-6 hidden md:block" aria-hidden="true">
            <TimelineView onOpen={(id) => document.getElementById(`ex-${id}`)?.scrollIntoView({ behavior: 'smooth' })} />
          </div>
        </section>

        <section id="challenges" aria-labelledby="ch-h">
          <h2 id="ch-h" className="mb-4 font-display text-3xl text-gold-light">
            {t.challenges}
          </h2>
          <div className="grid gap-6 md:grid-cols-2">
            {WINGS.map((w) => (
              <div key={w} className="border border-white/10 p-5">
                <h3 className="mb-3 font-display text-xl" style={{ color: WING_COLORS[w] }}>
                  {content.wings[w].name}
                </h3>
                <QuizBody wing={w} />
              </div>
            ))}
          </div>
        </section>

        <section id="settings" aria-labelledby="set-h" className="max-w-xl">
          <h2 id="set-h" className="mb-4 font-display text-3xl text-gold-light">
            {t.settings}
          </h2>
          <SettingsForm />
        </section>
      </main>
    </div>
  );
}
