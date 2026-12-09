import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { RippleButton } from '../components/ui/RippleButton';

const RECT = { width: 100, height: 40, left: 0, top: 0, right: 100, bottom: 40, x: 0, y: 0 };

describe('RippleButton', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(RECT);
  });

  it('starts the ripple on press, at the pointer position', () => {
    render(<RippleButton>Ora</RippleButton>);
    const button = screen.getByRole('button', { name: 'Ora' });

    fireEvent.pointerDown(button, { button: 0, clientX: 10, clientY: 10 });

    const ripple = button.querySelector('.ripple-button-ripple');
    expect(ripple).toBeInTheDocument();
    // size = max(100, 40) = 100; x = 10 - 50, y = 10 - 50
    expect(ripple.style.left).toBe('-40px');
    expect(ripple.style.top).toBe('-40px');
  });

  it('centres the ripple for keyboard activation', () => {
    render(<RippleButton>Ora</RippleButton>);
    const button = screen.getByRole('button', { name: 'Ora' });

    fireEvent.click(button, { detail: 0 });

    const ripple = button.querySelector('.ripple-button-ripple');
    expect(ripple).toBeInTheDocument();
    // centre = (50, 20); x = 50 - 50, y = 20 - 50
    expect(ripple.style.left).toBe('0px');
    expect(ripple.style.top).toBe('-30px');
  });
});
