// ─────────────────────────────────────────────────────────────
//  hooks/useAnimatedCounter.ts
//  Hook de animación numérica fluida (count-up/down)
//  con curva easeOutExpo y respeto a prefers-reduced-motion.
// ─────────────────────────────────────────────────────────────
import { useState, useEffect, useRef } from 'react';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function useAnimatedCounter(targetValue: number, duration = 800): number {
  const [displayValue, setDisplayValue] = useState<number>(targetValue);
  const currentValueRef = useRef<number>(targetValue);
  const frameRef = useRef<number | null>(null);
  const reducedMotion = prefersReducedMotion();

  useEffect(() => {
    if (reducedMotion) {
      currentValueRef.current = targetValue;
      return;
    }

    const startValue = currentValueRef.current;
    if (startValue === targetValue) return;

    let startTime: number | null = null;

    function step(timestamp: number) {
      if (startTime === null) {
        startTime = timestamp;
      }
      const progress = duration > 0 ? Math.min((timestamp - startTime) / duration, 1) : 1;
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      const current = Math.round(startValue + (targetValue - startValue) * eased);

      currentValueRef.current = current;
      setDisplayValue(current);

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        currentValueRef.current = targetValue;
        setDisplayValue(targetValue);
      }
    }

    frameRef.current = requestAnimationFrame(step);

    return () => {
      if (frameRef.current !== null) {
        cancelAnimationFrame(frameRef.current);
        frameRef.current = null;
      }
    };
  }, [targetValue, duration, reducedMotion]);

  return reducedMotion ? targetValue : displayValue;
}
