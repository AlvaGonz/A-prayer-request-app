import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { Theme } from '../components/ui/theme';

const i18n = vi.hoisted(() => ({ changeLanguage: vi.fn() }));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ i18n: { language: 'es', changeLanguage: i18n.changeLanguage } }),
}));

describe('language menu', () => {
  it('returns focus to its trigger after a language is chosen', () => {
    render(<Theme languages={['en', 'es']} />);

    const trigger = screen.getByRole('button', { name: 'ES' });
    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole('menuitem', { name: 'English' }));

    expect(i18n.changeLanguage).toHaveBeenCalledWith('en');
    expect(trigger).toHaveFocus();
  });
});
