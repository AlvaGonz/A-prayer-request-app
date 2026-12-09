import React, { useEffect, useRef, useState } from 'react';
import { motion as m, useReducedMotion } from 'framer-motion';
import './AnimatedCandle.css';

const FLAME = 'M50 48 Q42 35 50 20 Q58 35 50 48 Z';
const INNER = 'M50 48 Q46 40 50 30 Q54 40 50 48 Z';

const FlameStops = () => (
  <>
    <stop offset="0%" stopColor="var(--color-flame-1)" />
    <stop offset="55%" stopColor="var(--color-flame-2)" />
    <stop offset="100%" stopColor="var(--color-flame-3)" />
  </>
);

const AnimatedCandle = ({ size = 64, className = '', gradientId = 'flameGradient' }) => {
  const ref = useRef(null);
  const [inView, setInView] = useState(true);
  const reduceMotion = useReducedMotion();
  const live = inView && !reduceMotion;

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry.isIntersecting),
      { rootMargin: '160px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={`animated-candle-container ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 100 100"
        xmlns="http://www.w3.org/2000/svg"
        className="animated-candle-svg"
        aria-hidden="true"
        focusable="false"
      >
        {/* Wax */}
        <rect x="42" y="55" width="16" height="40" rx="2" fill="var(--color-wax)" stroke="var(--color-rule)" strokeWidth="0.6" />
        <ellipse cx="50" cy="55" rx="8" ry="3" fill="var(--color-wax)" stroke="var(--color-rule)" strokeWidth="0.5" />
        <ellipse cx="50" cy="95" rx="8" ry="3" fill="var(--color-paper-3)" />

        {/* Wick */}
        <path d="M50 55 Q52 50 50 48" stroke="var(--color-ink-2)" strokeWidth="1.5" fill="none" />

        {/* The flame: a slow breath of scale and skew, still under reduced
            motion and off-screen. Transforms stay on the compositor; the old
            path morph repainted the SVG on the main thread every frame. */}
        <m.path
          d={FLAME}
          initial={false}
          style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
          animate={
            live
              ? {
                  scaleY: [1, 1.06, 0.96, 1.03],
                  scaleX: [1, 0.97, 1.04, 0.98],
                  skewX: [0, 1.5, -1.5, 0.8],
                }
              : { scaleY: 1, scaleX: 1, skewX: 0 }
          }
          transition={live ? { duration: 8, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' } : undefined}
          fill={`url(#${gradientId})`}
        />

        {/* Brighter core */}
        <m.path
          d={INNER}
          initial={false}
          style={{ transformBox: 'fill-box', transformOrigin: '50% 100%' }}
          animate={
            live
              ? {
                  scaleY: [1, 1.08, 0.94, 1.04],
                  scaleX: [1, 0.95, 1.05, 0.97],
                  skewX: [0, -1.2, 1.2, -0.6],
                }
              : { scaleY: 1, scaleX: 1, skewX: 0 }
          }
          transition={live ? { duration: 11, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' } : undefined}
          fill="var(--color-flame-3)"
        />

        <defs>
          {gradientId === 'flameGradient' ? (
            <linearGradient id="flameGradient" x1="0%" y1="100%" x2="0%" y2="0%">
              <FlameStops />
            </linearGradient>
          ) : (
            <linearGradient id={gradientId} x1="0%" y1="100%" x2="0%" y2="0%">
              <FlameStops />
            </linearGradient>
          )}
        </defs>
      </svg>
    </div>
  );
};

export default AnimatedCandle;
