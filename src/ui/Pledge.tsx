import { useState } from 'react';
import { useT } from '../i18n';
import { PLEDGE_MAX } from '../store/memory';
import { useGame } from '../store/useGame';

export function PledgeForm() {
  const t = useT();
  const pledge = useGame((s) => s.pledge);
  const setPledge = useGame((s) => s.setPledge);
  const [draft, setDraft] = useState(pledge);
  const [saved, setSaved] = useState(false);
  return (
    <form
      className="w-full border border-holo/30 bg-holo/5 p-4 text-start"
      data-testid="pledge-form"
      onSubmit={(e) => {
        e.preventDefault();
        setPledge(draft);
        setSaved(draft.trim().length > 0);
      }}
    >
      <label htmlFor="pledge-input" className="font-display text-xl text-holo-light">
        {t.pledgeTitle}
      </label>
      <p className="mt-1 text-sm text-white/75">{t.pledgeIntro}</p>
      <textarea
        id="pledge-input"
        data-testid="pledge-input"
        className="mt-3 w-full resize-none border border-white/20 bg-obsidian/80 p-3 text-white placeholder:text-white/40 focus:border-holo focus:outline-none"
        rows={2}
        maxLength={PLEDGE_MAX}
        value={draft}
        placeholder={t.pledgePlaceholder}
        onChange={(e) => {
          setDraft(e.target.value);
          setSaved(false);
        }}
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs text-white/50" dir="ltr">
          {draft.length}/{PLEDGE_MAX}
        </span>
        <button type="submit" className="btn-gold min-h-[44px]" data-testid="pledge-save" disabled={draft.trim().length === 0}>
          {t.pledgeSave}
        </button>
      </div>
      <p className="mt-2 min-h-[1.25rem] text-sm text-gold-light" role="status" aria-live="polite" data-testid="pledge-status">
        {saved ? t.pledgeSaved : ''}
      </p>
    </form>
  );
}
