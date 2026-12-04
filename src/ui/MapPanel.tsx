import { EPHEMERAL, inWing, WINGS } from '../data/exhibits';
import { useContent, useT } from '../i18n';
import { approachExhibit, closeAllPanels, goLobby, goPortalView, goWing } from '../player/actions';
import { player } from '../player/playerState';
import { PLACEMENTS, PORTAL, ROOMS, WORLD_BOUNDS } from '../world/layout';
import { useGame } from '../store/useGame';
import { Icon, Modal } from './common';
import { WING_COLORS } from './Panels';

const PAD = 7;
const SIZE = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX + PAD * 2;

function Hit({ x, z, label, run, children }: { x: number; z: number; label: string; run: () => void; children: React.ReactNode }) {
  return (
    <g
      role="button"
      tabIndex={0}
      aria-label={label}
      className="cursor-pointer outline-none [&:focus-visible_.ring]:stroke-white"
      onClick={run}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          run();
        }
      }}
    >
      <title>{label}</title>
      <circle cx={x} cy={z} r={3.4} fill="transparent" className="ring" strokeWidth={0.5} stroke="transparent" />
      {children}
    </g>
  );
}

export function MapPanel() {
  const t = useT();
  const content = useContent();
  const discovered = useGame((s) => s.progress.discovered);
  const go = (fn: () => void) => () => {
    closeAllPanels();
    fn();
  };
  return (
    <Modal title={t.mapTitle} label={t.mapHint} wide testId="map-panel">
      <div className="grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div dir="ltr" className="contents"><svg viewBox={`${WORLD_BOUNDS.minX - PAD} ${WORLD_BOUNDS.minZ - PAD} ${SIZE} ${SIZE}`} className="mx-auto aspect-square w-full max-w-[520px] border border-white/10 bg-black/30" role="group" aria-label={t.mapTitle}>
          {ROOMS.map((r) => {
            const c = r.wing ? WING_COLORS[r.wing] : '#d9a441';
            return <rect key={r.id} x={r.minX} y={r.minZ} width={r.maxX - r.minX} height={r.maxZ - r.minZ} fill={`${c}14`} stroke={`${c}99`} strokeWidth={0.3} />;
          })}
          {WINGS.map((w) => {
            const r = ROOMS.find((x) => x.id === w)!;
            const below = w === 'health';
            const anchor = w === 'energy' ? 'start' : w === 'technology' ? 'end' : 'middle';
            const x = w === 'energy' ? r.minX : w === 'technology' ? r.maxX : (r.minX + r.maxX) / 2;
            return (
              <text key={w} x={x} y={below ? r.maxZ + 3.6 : r.minZ - 1.4} fill={WING_COLORS[w]} fontSize={2.5} textAnchor={anchor} style={{ letterSpacing: 0 }}>
                {content.wings[w].name}
              </text>
            );
          })}
          <Hit x={PORTAL.x} z={PORTAL.z} label={t.mapPortal} run={go(goPortalView)}>
            <circle cx={0} cy={0} r={3.2} fill="#3fb8ff33" stroke="#7fd4ff" strokeWidth={0.5} />
          </Hit>
          <Hit x={0} z={9} label={t.lobby} run={go(goLobby)}>
            <circle cx={0} cy={9} r={1.2} fill="#f3cf7a" />
          </Hit>
          {PLACEMENTS.map((p) => {
            const got = discovered.includes(p.id);
            return (
              <Hit key={p.id} x={p.x} z={p.z} label={`${content.exhibits[p.id].title}`} run={go(() => approachExhibit(p.id))}>
                <circle cx={p.x} cy={p.z} r={1.7} fill={got ? '#f3cf7a' : '#0a0c14'} stroke={WING_COLORS[p.wing]} strokeWidth={0.5} />
              </Hit>
            );
          })}
          <g transform={`translate(${player.x} ${player.z}) rotate(${(-player.yaw * 180) / Math.PI})`} aria-label={t.mapHere}>
            <path d="M0 -3 L2 2.2 L0 1 L-2 2.2Z" fill="#fff" stroke="#3fb8ff" strokeWidth={0.3} />
          </g>
        </svg></div>
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button className="btn-ghost flex items-center gap-2" onClick={go(goLobby)} data-testid="map-lobby">
              <Icon name="home" /> {t.lobby}
            </button>
            <button className="btn-ghost flex items-center gap-2" onClick={go(goPortalView)}>
              <Icon name="eye" /> {t.mapPortal}
            </button>
          </div>
          <section>
            <h3 className="mb-1">
              <button className="font-display text-base text-[#8ff0dc] underline-offset-4 hover:underline" onClick={go(goLobby)}>
                {t.collection.ephemeral} · 2022–2026
              </button>
            </h3>
            <ul className="grid gap-1 sm:grid-cols-1">
              {EPHEMERAL.map((e) => (
                <li key={e.id}>
                  <button className="flex min-h-[40px] w-full items-center justify-between gap-2 border border-white/10 px-3 py-1.5 text-start text-sm hover:border-gold/50" onClick={go(() => approachExhibit(e.id))} data-testid={`map-exhibit-${e.id}`}>
                    <span>
                      <span className="me-2 font-mono text-xs text-gold/80">{e.year}</span>
                      {content.exhibits[e.id].title}
                    </span>
                    <span className={discovered.includes(e.id) ? 'text-gold-light' : 'text-white/55'} aria-label={discovered.includes(e.id) ? t.recovered : t.notRecovered}>
                      {discovered.includes(e.id) ? '◆' : '◇'}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
          {WINGS.map((w) => (
            <section key={w}>
              <h3 className="mb-1 flex items-center justify-between">
                <button className="font-display text-base underline-offset-4 hover:underline" style={{ color: WING_COLORS[w] }} onClick={go(() => goWing(w))} data-testid={`map-wing-${w}`}>
                  {content.wings[w].name}
                </button>
              </h3>
              <ul className="grid gap-1 sm:grid-cols-1">
                {inWing(w)
                  .sort((a, b) => a.year - b.year)
                  .map((e) => (
                    <li key={e.id}>
                      <button className="flex min-h-[40px] w-full items-center justify-between gap-2 border border-white/10 px-3 py-1.5 text-start text-sm hover:border-gold/50" onClick={go(() => approachExhibit(e.id))} data-testid={`map-exhibit-${e.id}`}>
                        <span>
                          <span className="me-2 font-mono text-xs text-gold/80">{e.year}</span>
                          {content.exhibits[e.id].title}
                          {e.collection === 'curious' && <span className="ms-2 text-[#8ff0dc]" aria-label={t.collection.curious}>✦</span>}
                        </span>
                        <span className={discovered.includes(e.id) ? 'text-gold-light' : 'text-white/55'} aria-label={discovered.includes(e.id) ? t.recovered : t.notRecovered}>
                          {discovered.includes(e.id) ? '◆' : '◇'}
                        </span>
                      </button>
                    </li>
                  ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </Modal>
  );
}
