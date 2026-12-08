import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import SiteFooter from '../components/SiteFooter';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key) => key }),
}));

describe('SiteFooter', () => {
  it('takes its nav name and link labels from i18n', () => {
    render(
      <MemoryRouter>
        <SiteFooter />
      </MemoryRouter>
    );

    expect(screen.getByRole('navigation', { name: 'footer.navAria' })).toBeInTheDocument();
    for (const key of [
      'footer.about',
      'footer.privacy',
      'footer.terms',
      'footer.moderation',
      'footer.contact',
    ]) {
      expect(screen.getByRole('link', { name: key })).toBeInTheDocument();
    }
  });
});
