import { useRef, useState } from 'react';
import { input } from '../player/playerState';
import { interact, openPanelFromGame } from '../player/actions';
import { useT } from '../i18n';
import { useGame } from '../store/useGame';

function capture(e: React.PointerEvent<HTMLElement>) {
  try {
    e.currentTarget.setPointerCapture(e.pointerId);
  } catch {
    return;
  }
}

export function TouchControls() {
  const t = useT();
  const focus = useGame((s) => s.focus);
  const [stick, setStick] = useState<{ x: number; y: number } | null>(null);
  const origin = useRef<{ id: number; x: number; y: number } | null>(null);
  const look = useRef<{ id: number; x: number; y: number } | null>(null);
  const R = 52;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none" data-testid="touch-controls">
      <div
        className="pointer-events-auto absolute bottom-0 left-0 h-1/2 w-1/2 touch-none"
        onPointerDown={(e) => {
          capture(e);
          origin.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          setStick({ x: 0, y: 0 });
        }}
        onPointerMove={(e) => {
          const o = origin.current;
          if (!o || o.id !== e.pointerId) return;
          let dx = e.clientX - o.x;
          let dy = e.clientY - o.y;
          const len = Math.hypot(dx, dy);
          if (len > R) {
            dx = (dx / len) * R;
            dy = (dy / len) * R;
          }
          input.moveX = dx / R;
          input.moveY = -dy / R;
          setStick({ x: dx, y: dy });
        }}
        onPointerUp={() => {
          origin.current = null;
          input.moveX = input.moveY = 0;
          setStick(null);
        }}
        onPointerCancel={() => {
          origin.current = null;
          input.moveX = input.moveY = 0;
          setStick(null);
        }}
      >
        <div className="absolute bottom-10 left-10 h-28 w-28 rounded-full border border-gold/40 bg-obsidian/40">
          <div
            className="absolute left-1/2 top-1/2 h-12 w-12 rounded-full border border-gold/70 bg-gold/20"
            style={{ transform: `translate(calc(-50% + ${stick?.x ?? 0}px), calc(-50% + ${stick?.y ?? 0}px))` }}
          />
        </div>
      </div>
      <div
        className="pointer-events-auto absolute right-0 top-0 h-full w-1/2 touch-none"
        onPointerDown={(e) => {
          capture(e);
          look.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          const l = look.current;
          if (!l || l.id !== e.pointerId) return;
          input.lookX += e.clientX - l.x;
          input.lookY += e.clientY - l.y;
          l.x = e.clientX;
          l.y = e.clientY;
        }}
        onPointerUp={() => (look.current = null)}
        onPointerCancel={() => (look.current = null)}
      />
      <div className="pointer-events-auto absolute bottom-10 right-6 flex flex-col items-end gap-3">
        {focus && (
          <button className="btn-gold bg-obsidian/70" onClick={() => interact(focus)} data-testid="touch-inspect">
            {t.inspect}
          </button>
        )}
        <button className="btn-ghost bg-obsidian/60" onClick={() => openPanelFromGame('pause')} aria-label={t.pause}>
          II
        </button>
      </div>
    </div>
  );
}
