import { useEffect, useState } from 'react';

export function useCountdown(from: number, to: number, ms: number, instant: boolean) {
  const [year, setYear] = useState(instant ? to : from);
  useEffect(() => {
    if (instant) {
      setYear(to);
      return;
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const u = Math.min(1, (now - start) / ms);
      const e = 1 - Math.pow(1 - u, 3);
      setYear(Math.round(from + (to - from) * e));
      if (u < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, to, ms, instant]);
  return year;
}
