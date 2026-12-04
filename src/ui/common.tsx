import { useEffect, useRef, type ReactNode } from 'react';
import { sfx } from '../audio/engine';
import { collectionOf } from '../data/exhibits';
import type { ExhibitKind } from '../data/types';
import { useT } from '../i18n';
import { requestLock } from '../player/pointerLock';
import { useGame } from '../store/useGame';

export function closeAndResume() {
  const s = useGame.getState();
  s.closePanel();
  sfx('close');
  const after = useGame.getState();
  if (after.screen === 'museum' && after.panel === null && after.settings.fps) requestLock();
}

interface ModalProps {
  title: string;
  label?: string;
  children: ReactNode;
  onClose?: () => void;
  wide?: boolean;
  testId?: string;
  footer?: ReactNode;
}

export function Modal({ title, label, children, onClose = closeAndResume, wide, testId, footer }: ModalProps) {
  const t = useT();
  const ref = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    const first = ref.current?.querySelector<HTMLElement>('[data-autofocus], button, a, input, select');
    first?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeRef.current();
      } else if (e.key === 'Tab' && ref.current) {
        const items = [...ref.current.querySelectorAll<HTMLElement>('button, a[href], input, select, [tabindex="0"]')].filter((el) => !el.hasAttribute('disabled'));
        if (items.length === 0) return;
        const a = items[0];
        const b = items[items.length - 1];
        if (e.shiftKey && document.activeElement === a) {
          e.preventDefault();
          b.focus();
        } else if (!e.shiftKey && document.activeElement === b) {
          e.preventDefault();
          a.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => {
      window.removeEventListener('keydown', onKey, true);
      prev?.focus?.();
    };
  }, []);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-3 sm:p-6 anim-fade-up" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        data-testid={testId}
        className={`hud-panel corner-frame flex !bg-obsidian/95 max-h-[92vh] w-full flex-col ${wide ? 'max-w-5xl' : 'max-w-2xl'}`}
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/5 px-5 py-4 sm:px-7">
          <div>
            {label && <p className="hud-label mb-1">{label}</p>}
            <h2 id="modal-title" className="font-display text-xl tracking-wide text-gold-light sm:text-2xl">
              {title}
            </h2>
          </div>
          <button className="btn-ghost grid min-h-[44px] min-w-[44px] shrink-0 place-items-center !p-0" onClick={onClose} aria-label={t.close} data-testid="modal-close">
            <Icon name="close" className="h-5 w-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-5 sm:px-7">{children}</div>
        {footer && <footer className="border-t border-white/5 px-5 py-3 sm:px-7">{footer}</footer>}
      </div>
    </div>
  );
}

export function KindBadge({ kind }: { kind: ExhibitKind }) {
  const t = useT();
  return kind === 'fictional' ? (
    <span className="inline-flex items-center gap-1 border border-holo/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-holo-light">◇ {t.fictional}</span>
  ) : (
    <span className="inline-flex items-center gap-1 border border-gold/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-gold-light">◆ {t.historical}</span>
  );
}

export function CollectionBadge({ id }: { id: string }) {
  const t = useT();
  const c = collectionOf(id);
  if (c === 'permanent') return null;
  return (
    <span className="inline-flex items-center gap-1 border border-[#3fe0c0]/60 px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.2em] text-[#8ff0dc]" data-testid={`collection-${c}`}>
      {c === 'ephemeral' ? '◷' : '✦'} {t.collection[c]}
    </span>
  );
}

export function Toggle({ label, value, onChange, id }: { label: string; value: boolean; onChange: (v: boolean) => void; id: string }) {
  const t = useT();
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span id={`${id}-l`} className="text-sm text-white/80">
        {label}
      </span>
      <button
        role="switch"
        aria-checked={value}
        aria-labelledby={`${id}-l`}
        data-testid={id}
        onClick={() => {
          onChange(!value);
          sfx('click');
        }}
        className={`min-w-[84px] border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.2em] transition-colors ${value ? 'border-gold/70 bg-gold/15 text-gold-light' : 'border-white/15 text-white/50'}`}
      >
        {value ? t.on : t.off}
      </button>
    </div>
  );
}

export function Segmented<T extends string>({ label, value, options, onChange, id }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; id: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-2" role="radiogroup" aria-labelledby={`${id}-l`}>
      <span id={`${id}-l`} className="text-sm text-white/80">
        {label}
      </span>
      <div className="flex">
        {options.map((o) => (
          <button
            key={o.value}
            role="radio"
            aria-checked={value === o.value}
            data-testid={`${id}-${o.value}`}
            onClick={() => {
              onChange(o.value);
              sfx('click');
            }}
            className={`border px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.15em] transition-colors -ms-px first:ms-0 ${value === o.value ? 'z-10 border-gold/70 bg-gold/15 text-gold-light' : 'border-white/15 text-white/55 hover:text-white'}`}
          >
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const paths: Record<string, string> = {
  journal: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4zm0 13a3 3 0 0 1 3-3h11',
  timeline: 'M3 12h18M7 8v8M12 6v12M17 9v6',
  quiz: 'M12 3l9 9-9 9-9-9 9-9zm0 5v5m0 3v.5',
  tour: 'M12 21s-7-6.2-7-11a7 7 0 1 1 14 0c0 4.8-7 11-7 11zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 12h2m12 0h2M12 4v2m0 12v2M6.3 6.3l1.4 1.4m8.6 8.6 1.4 1.4m0-11.4-1.4 1.4m-8.6 8.6-1.4 1.4',
  pause: 'M8 5v14M16 5v14',
  sound: 'M4 9v6h4l5 4V5L8 9H4zm12 0a4 4 0 0 1 0 6',
  mute: 'M4 9v6h4l5 4V5L8 9H4zm12 1 5 5m0-5-5 5',
  home: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  map: 'M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zm0 0v14m6-12v14',
  prev: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6 6 18',
  eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
};

export function Icon({ name, className = 'h-4 w-4' }: { name: keyof typeof paths | string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
}

export function LangSwitch({ className = '', size = 'md', compact = false }: { className?: string; size?: 'sm' | 'md'; compact?: boolean }) {
  const t = useT();
  const lang = useGame((s) => s.settings.lang);
  const update = useGame((s) => s.updateSettings);
  const items: { value: 'fr' | 'ar' | 'en'; label: string; short: string }[] = [
    { value: 'fr', label: 'Français', short: 'FR' },
    { value: 'ar', label: 'العربية', short: 'ع' },
    { value: 'en', label: 'English', short: 'EN' },
  ];
  return (
    <div role="group" aria-label={t.langLabel} className={`flex ${className}`} dir="ltr">
      {items.map((i) => (
        <button
          key={i.value}
          lang={i.value}
          aria-pressed={lang === i.value}
          aria-label={compact ? i.label : undefined}
          data-testid={`lang-${i.value}`}
          onClick={() => {
            update({ lang: i.value });
            sfx('click');
          }}
          className={`-ms-px min-h-[40px] border font-sans ${compact ? 'min-w-[40px] px-2 sm:px-3' : 'px-3'} transition-colors first:ms-0 ${size === 'sm' ? 'text-xs' : 'text-sm sm:px-4'} ${lang === i.value ? 'z-10 border-gold bg-gold/20 text-gold-light' : 'border-white/20 text-white/75 hover:border-holo/60 hover:text-white'}`}
          style={{ letterSpacing: 0 }}
        >
          {compact ? (
            <>
              <span className="sm:hidden" aria-hidden="true">
                {i.short}
              </span>
              <span className="max-sm:hidden">{i.label}</span>
            </>
          ) : (
            i.label
          )}
        </button>
      ))}
    </div>
  );
}
