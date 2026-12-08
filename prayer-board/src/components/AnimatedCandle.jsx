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

        {/* The flame: a slow breath, still under reduced motion and off-screen */}
        <m.path
          initial={false}
          animate={
            live
              ? {
                  d: [
                    'M50 48 Q42 35 50 20 Q58 35 50 48 Z',
                    'M50 48 Q45 35 53 18 Q59 36 50 48 Z',
                    'M50 48 Q41 36 48 19 Q57 34 50 48 Z',
                    'M50 48 Q43 35 51 21 Q58 36 50 48 Z',
                  ],
                }
              : { d: FLAME }
          }
          transition={live ? { duration: 8, ease: 'easeInOut', repeat: Infinity, repeatType: 'mirror' } : undefined}
          fill={`url(#${gradientId})`}
        />

        {/* Brighter core */}
        <m.path
          initial={false}
          animate={
            live
              ? {
                  d: [
                    'M50 48 Q46 40 50 30 Q54 40 50 48 Z',
                    'M50 48 Q47 40 52 28 Q55 40 50 48 Z',
                    'M50 48 Q45 40 48 29 Q53 40 50 48 Z',
                  ],
                }
              : { d: INNER }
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
