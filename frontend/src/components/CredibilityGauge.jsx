import { useEffect, useState } from 'react';

const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export default function CredibilityGauge({ score = 0, strokeClass = 'text-verdict-real' }) {
  const clamped = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const [animatedScore, setAnimatedScore] = useState(0);
  const [arcOffset, setArcOffset] = useState(CIRCUMFERENCE);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const targetOffset = CIRCUMFERENCE * (1 - clamped / 100);

    if (prefersReduced) {
      setAnimatedScore(clamped);
      setArcOffset(targetOffset);
      return undefined;
    }

    setAnimatedScore(0);
    setArcOffset(CIRCUMFERENCE);

    const frameId = requestAnimationFrame(() => {
      setArcOffset(targetOffset);
    });

    const duration = 700;
    const startTime = performance.now();
    let countFrame = null;

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setAnimatedScore(Math.round(clamped * eased));
      if (progress < 1) {
        countFrame = requestAnimationFrame(step);
      }
    }

    countFrame = requestAnimationFrame(step);

    return () => {
      cancelAnimationFrame(frameId);
      if (countFrame) cancelAnimationFrame(countFrame);
    };
  }, [clamped]);

  return (
    <div className="relative w-36 h-36 flex items-center justify-center">
      <svg className="w-36 h-36 -rotate-90" viewBox="0 0 120 120" aria-hidden="true">
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          className="text-light-surface-container-high"
        />
        <circle
          cx="60"
          cy="60"
          r={RADIUS}
          fill="none"
          stroke="currentColor"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE.toFixed(2)}
          strokeDashoffset={arcOffset.toFixed(2)}
          className={`${strokeClass} transition-all duration-gauge-sweep ease-gauge-sweep`}
          style={{ transformBox: 'fill-box', transformOrigin: 'center' }}
        />
      </svg>
      <div
        className="absolute inset-0 flex flex-col items-center justify-center"
        aria-label={`Credibility score ${clamped} out of 100`}
      >
        <span className="font-mono text-mono-lg text-light-on-surface tabular-nums">
          {animatedScore}
        </span>
        <span className="font-mono text-mono-sm text-light-on-surface-variant">/ 100</span>
      </div>
    </div>
  );
}
