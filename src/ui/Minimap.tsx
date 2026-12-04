import { useEffect, useRef } from 'react';
import { WINGS } from '../data/exhibits';
import { useLang, useT } from '../i18n';
import { player } from '../player/playerState';
import { tourOf } from '../data/tour';
import { openPanelFromGame } from '../player/actions';
import { isPortalUnlocked } from '../store/progress';
import { useGame } from '../store/useGame';
import { PLACEMENTS, PORTAL, QUIZ_POINTS, ROOMS, WORLD_BOUNDS } from '../world/layout';
import { WING_COLORS } from './Panels';

export function Minimap({ size = 170 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const t = useT();
  useLang();
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    const span = WORLD_BOUNDS.maxX - WORLD_BOUNDS.minX;
    const k = (size - 12) / span;
    const sx = (x: number) => 6 + (x - WORLD_BOUNDS.minX) * k;
    const sz = (z: number) => 6 + (z - WORLD_BOUNDS.minZ) * k;
    let raf = 0;
    const draw = (time: number) => {
      const s = useGame.getState();
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, size, size);
      for (const r of ROOMS) {
        const color = r.wing ? WING_COLORS[r.wing] : '#d9a441';
        ctx.fillStyle = r.wing === s.currentWing && r.wing ? `${color}22` : 'rgba(255,255,255,0.04)';
        ctx.strokeStyle = `${color}88`;
        ctx.lineWidth = 1;
        ctx.fillRect(sx(r.minX), sz(r.minZ), (r.maxX - r.minX) * k, (r.maxZ - r.minZ) * k);
        ctx.strokeRect(sx(r.minX), sz(r.minZ), (r.maxX - r.minX) * k, (r.maxZ - r.minZ) * k);
      }
      const unlocked = isPortalUnlocked(s.progress);
      ctx.beginPath();
      ctx.arc(sx(PORTAL.x), sz(PORTAL.z), 3.5 + (unlocked ? Math.sin(time / 200) : 0), 0, Math.PI * 2);
      ctx.fillStyle = unlocked ? '#f3cf7a' : '#3fb8ff';
      ctx.fill();
      for (const p of PLACEMENTS) {
        const got = s.progress.discovered.includes(p.id);
        ctx.beginPath();
        ctx.arc(sx(p.x), sz(p.z), 2.2, 0, Math.PI * 2);
        ctx.fillStyle = got ? '#f3cf7a' : 'rgba(255,255,255,0.35)';
        ctx.fill();
      }
      for (const w of WINGS) {
        const q = QUIZ_POINTS[w];
        ctx.save();
        ctx.translate(sx(q.x), sz(q.z));
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = s.progress.solved.includes(w) ? '#f3cf7a' : WING_COLORS[w];
        ctx.fillRect(-2, -2, 4, 4);
        ctx.restore();
      }
      if (s.tour) {
        const def = tourOf(s.tourId)[s.tourStep];
        const target = def.kind === 'exhibit' ? PLACEMENTS.find((p) => p.id === def.id) : def.kind === 'finale' ? { x: 0, z: 0 } : null;
        if (target) {
          ctx.beginPath();
          ctx.arc(sx(target.x), sz(target.z), 5 + ((time / 150) % 4), 0, Math.PI * 2);
          ctx.strokeStyle = '#f3cf7a';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.setLineDash([3, 3]);
          ctx.beginPath();
          ctx.moveTo(sx(player.x), sz(player.z));
          ctx.lineTo(sx(target.x), sz(target.z));
          ctx.strokeStyle = 'rgba(243,207,122,0.5)';
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.save();
      ctx.translate(sx(player.x), sz(player.z));
      ctx.rotate(-player.yaw);
      ctx.beginPath();
      ctx.moveTo(0, -7);
      ctx.lineTo(4.5, 5);
      ctx.lineTo(0, 2.5);
      ctx.lineTo(-4.5, 5);
      ctx.closePath();
      ctx.fillStyle = '#ffffff';
      ctx.shadowColor = '#3fb8ff';
      ctx.shadowBlur = 8;
      ctx.fill();
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [size]);
  return (
    <button className="hud-panel pointer-events-auto block p-1.5 transition-colors hover:border-gold/60" onClick={() => openPanelFromGame('map')} aria-label={`${t.mapTitle}`} title={t.mapTitle} data-testid="minimap-btn">
      <canvas ref={ref} style={{ width: size, height: size }} data-testid="minimap" aria-hidden="true" />
    </button>
  );
}
