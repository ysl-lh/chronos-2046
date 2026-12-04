import { sfx, startAmbient, unlockAudio } from '../audio/engine';
import { useGame } from '../store/useGame';
import { type Beat, STORY } from './script';
import { useStoryText } from './text';

export type Destination = 'past' | 'present' | 'future' | 'museum';

const DESTINATIONS: { id: Destination; year?: string }[] = [
  { id: 'past', year: '2006' },
  { id: 'present', year: '2026' },
  { id: 'future', year: '2046' },
  { id: 'museum' },
];

const stepOf = (id: Beat['id']) => STORY.findIndex((b) => b.id === id);

export const TRAVEL_STEP: Record<Exclude<Destination, 'museum'>, number> = {
  past: stepOf('rewind'),
  present: stepOf('night'),
  future: stepOf('meet'),
};

export function destinationOf(beat: Beat): Destination {
  if (beat.era === 'past') return 'past';
  if (beat.era === 'future' || beat.id === 'portal') return 'future';
  return 'present';
}

export function enterStoryAt(dest: Exclude<Destination, 'museum'>) {
  const s = useGame.getState();
  unlockAudio();
  startAmbient();
  sfx('portal');
  s.setStoryStep(TRAVEL_STEP[dest]);
  s.setScreen('story');
}

export function TimeNav({ current, onTravel, className = '' }: { current: Destination; onTravel: (dest: Destination) => void; className?: string }) {
  const st = useStoryText();
  return (
    <nav className={`pointer-events-auto ${className}`} aria-label={st.ui.timeNav.label} data-testid="time-nav">
      <ul className="flex items-stretch gap-0.5 rounded-full border border-white/[0.12] bg-gradient-to-b from-white/[0.09] to-[#070a14]/60 p-1 shadow-[0_14px_40px_-18px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
        {DESTINATIONS.map(({ id, year }) => {
          const active = id === current;
          const label = st.ui.timeNav[id];
          return (
            <li key={id}>
              <button
                className={`group flex min-h-[44px] min-w-[56px] flex-col items-center justify-center rounded-full px-3 leading-none transition-all duration-300 ease-out sm:min-w-[76px] sm:px-4 ${active ? 'bg-gradient-to-b from-gold/30 to-gold/10 text-gold-light shadow-[0_0_22px_-6px_rgba(243,207,122,0.75),inset_0_0_0_1px_rgba(243,207,122,0.45)]' : 'text-white/70 hover:bg-white/[0.07] hover:text-white'}`}
                onClick={() => !active && onTravel(id)}
                aria-current={active ? 'step' : undefined}
                aria-label={id === 'museum' ? label : `${year} · ${label}`}
                title={id === 'museum' ? label : `${year} · ${label}`}
                data-testid={`time-nav-${id}`}
              >
                {id === 'museum' ? (
                  <span className="font-mono text-[11px] uppercase tracking-[0.14em] sm:text-xs">{label}</span>
                ) : (
                  <span className="font-mono text-sm font-semibold tabular-nums sm:text-[15px]" dir="ltr">
                    {year}
                  </span>
                )}
                {id !== 'museum' && <span className={`mt-1 hidden text-[10px] uppercase tracking-[0.18em] sm:block ${active ? 'text-gold-light/85' : 'text-white/45 group-hover:text-white/70'}`}>{label}</span>}
                <span className={`mt-1 h-1 w-1 rounded-full transition-all duration-300 ${active ? 'bg-gold-light shadow-[0_0_8px_2px_rgba(243,207,122,0.7)]' : 'bg-transparent'}`} aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
