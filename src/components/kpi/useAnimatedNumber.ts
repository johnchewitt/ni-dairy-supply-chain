import { useEffect, useRef, useState } from 'react';

const DURATION_MS = 180;

import { reducedMotion } from '../../app/reducedMotion';

/** Counts from the old figure to the new one, or jumps straight there if motion is reduced. */
export function useAnimatedNumber(target: number) {
  const [value, setValue] = useState(target);
  const shown = useRef(target);
  useEffect(() => {
    const from = shown.current;
    const duration = reducedMotion() ? 0 : DURATION_MS;
    let start: number | null = null;
    let frame = requestAnimationFrame(function step(now) {
      start ??= now;
      const t = duration ? Math.min((now - start) / duration, 1) : 1;
      shown.current = t === 1 ? target : from + (target - from) * t;
      setValue(shown.current);
      if (t < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [target]);
  return value;
}
