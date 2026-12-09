/* eslint-disable react-refresh/only-export-components */
import React, { createContext, useContext, useState, useEffect } from 'react';

import { safeStorage } from '../utils/storage';

const ThemeContext = createContext(null);

export const ThemeProvider = ({ children }) => {
  // The sanctuary is dark by default; a returning reader keeps their chosen theme.
  const getInitialTheme = () => {
    if (typeof window === 'undefined') return 'dark';

    return safeStorage.getItem('prayerBoard_themeManual') || 'dark';
  };

  const [theme, setTheme] = useState(getInitialTheme);

  // Apply theme to document. The switching class suppresses every color
  // transition for one frame so the page swaps palettes instead of smearing.
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('theme-switching');
    // Force the class to be committed before the attribute changes.
    void root.offsetHeight;
    root.setAttribute('data-theme', theme);
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'light' ? '#f8f4ec' : '#0c0d17');

    const removeClass = () => root.classList.remove('theme-switching');
    const frame = typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame(removeClass)
      : window.setTimeout(removeClass, 0);

    return () => {
      if (typeof window.cancelAnimationFrame === 'function') window.cancelAnimationFrame(frame);
      else window.clearTimeout(frame);
    };
  }, [theme]);

  // Listen for system preference changes
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleChange = (e) => {
      // Only auto-switch if user hasn't manually set a preference
      const manualPref = safeStorage.getItem('prayerBoard_themeManual');
      if (!manualPref) {
        setTheme(e.matches ? 'dark' : 'light');
      }
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, []);

  const toggleTheme = () => {
    setTheme(prev => {
      const next = prev === 'light' ? 'dark' : 'light';
      safeStorage.setItem('prayerBoard_themeManual', next);
      return next;
    });
  };

  const setLightTheme = () => setTheme('light');
  const setDarkTheme = () => setTheme('dark');

  const value = {
    theme,
    isDark: theme === 'dark',
    isLight: theme === 'light',
    toggleTheme,
    setLightTheme,
    setDarkTheme
  };

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};

export default ThemeContext;
