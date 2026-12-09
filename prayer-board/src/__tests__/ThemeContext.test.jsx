import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { ThemeProvider, useTheme } from '../context/ThemeContext';

const Probe = () => {
  const { theme, toggleTheme } = useTheme();
  return <button onClick={toggleTheme}>{theme}</button>;
};

describe('ThemeProvider', () => {
  const originalFrame = window.requestAnimationFrame;
  const originalCancel = window.cancelAnimationFrame;
  let frameCallback;

  beforeEach(() => {
    frameCallback = null;
    window.requestAnimationFrame = vi.fn((cb) => {
      frameCallback = cb;
      return 7;
    });
    window.cancelAnimationFrame = vi.fn();
  });

  afterEach(() => {
    window.requestAnimationFrame = originalFrame;
    window.cancelAnimationFrame = originalCancel;
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.classList.remove('theme-switching');
  });

  it('suppresses transitions for the frame that swaps the theme', () => {
    render(<ThemeProvider><Probe /></ThemeProvider>);
    expect(document.documentElement).toHaveAttribute('data-theme', 'dark');
    act(() => frameCallback());
    expect(document.documentElement).not.toHaveClass('theme-switching');

    fireEvent.click(screen.getByRole('button'));

    expect(document.documentElement).toHaveAttribute('data-theme', 'light');
    expect(document.documentElement).toHaveClass('theme-switching');

    act(() => frameCallback());
    expect(document.documentElement).not.toHaveClass('theme-switching');
  });
});
