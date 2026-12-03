import { useState } from 'react';
import { useLang, useT } from '../i18n';

const EFFICIENCY = 0.8;
const KWH_PER_M3 = 1.5;
const LITRES_PER_PERSON = 20;

export function SahelSim() {
  const t = useT();
  const lang = useLang();
  const [kw, setKw] = useState(10);
  const [sun, setSun] = useState(6);
  const kwh = kw * sun * EFFICIENCY;
  const litres = Math.round((kwh / KWH_PER_M3) * 1000);
  const people = Math.floor(litres / LITRES_PER_PERSON);
  const nf = new Intl.NumberFormat(lang === 'ar' ? 'en-US' : lang);
  const max = 6000;
  return (
    <section className="border border-holo/40 bg-holo/5 p-4" aria-labelledby="sim-h" data-testid="sahel-sim">
      <h4 id="sim-h" className="font-display text-lg text-holo-light">
        {t.simTitle}
      </h4>
      <p className="mt-1 text-sm text-white/70">{t.simIntro}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm">
          <span className="flex justify-between text-white/80">
            {t.simPower}
            <output dir="ltr" className="font-mono text-holo-light">{kw} kW</output>
          </span>
          <input type="range" min={2} max={30} step={1} value={kw} onChange={(e) => setKw(Number(e.target.value))} className="mt-1 w-full accent-[#3fb8ff]" data-testid="sim-kw" />
        </label>
        <label className="block text-sm">
          <span className="flex justify-between text-white/80">
            {t.simSun}
            <output dir="ltr" className="font-mono text-holo-light">{sun} h</output>
          </span>
          <input type="range" min={3} max={8} step={0.5} value={sun} onChange={(e) => setSun(Number(e.target.value))} className="mt-1 w-full accent-[#3fb8ff]" />
        </label>
      </div>
      <div className="mt-3 grid gap-3 sm:grid-cols-2" role="status" aria-live="polite">
        <div>
          <p className="hud-label">{t.simWater}</p>
          <p className="font-display text-2xl text-white" data-testid="sim-litres" dir="ltr" style={{ textAlign: 'start' }}>
            {nf.format(litres)} <span className="text-sm text-white/60">L</span>
          </p>
          <div className="mt-1 h-1 bg-white/10" aria-hidden="true">
            <div className="h-full bg-holo transition-all" style={{ width: `${Math.min(100, (litres / (max * 8)) * 100)}%` }} />
          </div>
        </div>
        <div>
          <p className="hud-label">{t.simPeople}</p>
          <p className="font-display text-2xl text-gold-light" data-testid="sim-people">
            {nf.format(people)}
          </p>
        </div>
      </div>
      <p className="mt-3 text-xs leading-snug text-white/60">{t.simAssume}</p>
    </section>
  );
}
