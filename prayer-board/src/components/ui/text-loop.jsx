import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { useState, useEffect, Children } from 'react';
import './text-loop.css';

export function TextLoop({
    children,
    className = '',
    interval = 2.5,
    transition,
    variants,
    onIndexChange,
    paused = false,
    advance = 0,
}) {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [isFocused, setIsFocused] = useState(false);
    const reduceMotion = useReducedMotion();
    const items = Children.toArray(children);
    const isPaused = paused || isHovered || isFocused || reduceMotion;
    // A manual "next" is an offset, so it never fights the autoplay timer.
    const visibleIndex = items.length ? (currentIndex + advance) % items.length : 0;

    useEffect(() => {
        if (isPaused) return undefined;

        const intervalMs = interval * 1000;
        const timer = setInterval(() => {
            setCurrentIndex((current) => {
                const next = (current + 1) % items.length;
                if (onIndexChange) onIndexChange(next);
                return next;
            });
        }, intervalMs);
        return () => clearInterval(timer);
    }, [items.length, interval, onIndexChange, isPaused]);

    const motionVariants = reduceMotion
        ? {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            exit: { opacity: 0 },
        }
        : {
            initial: { opacity: 0 },
            // Crossfade in place: the leaving word never holds an empty line.
            animate: { opacity: 1, transition: transition || { duration: 0.2, ease: 'easeOut' } },
            exit: { opacity: 0, transition: { duration: 0.15, ease: 'easeOut' } },
        };

    return (
        <div
            className={`text-loop-wrapper ${className}`}
            onPointerEnter={() => setIsHovered(true)}
            onPointerLeave={() => setIsHovered(false)}
            onFocusCapture={() => setIsFocused(true)}
            onBlurCapture={() => setIsFocused(false)}
        >
            <AnimatePresence initial={false} mode="popLayout">
                <motion.span
                    key={visibleIndex}
                    initial={reduceMotion ? false : 'initial'}
                    animate="animate"
                    exit="exit"
                    variants={variants || motionVariants}
                    className="text-loop-item"
                >
                    {items[visibleIndex]}
                </motion.span>
            </AnimatePresence>
        </div>
    );
}
