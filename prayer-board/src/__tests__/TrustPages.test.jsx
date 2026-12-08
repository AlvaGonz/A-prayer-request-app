import React from 'react';
import { MemoryRouter } from 'react-router-dom';
import { render, screen } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import TrustPages from '../pages/TrustPages';
import { ThemeProvider } from '../context/ThemeContext';
import { AuthProvider } from '../context/AuthContext';
import { LEGAL_NOTE, TRUST_ROUTES } from '../lib/trustRoutes';

// A saved English UI locale must not change the Spanish-only trust pages.
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key) => key,
    i18n: { language: 'en', changeLanguage: vi.fn() },
  }),
}));

const renderPage = (page) =>
  render(
    <AuthProvider>
      <ThemeProvider>
        <MemoryRouter>
          <TrustPages page={page} />
        </MemoryRouter>
      </ThemeProvider>
    </AuthProvider>
  );

describe('trust pages', () => {
  it('renders every route with its H1 and the shared legal note', () => {
    for (const [route, entry] of Object.entries(TRUST_ROUTES)) {
      const { unmount } = renderPage(route);

      expect(
        screen.getByRole('heading', { level: 1, name: entry.heading })
      ).toBeInTheDocument();
      expect(screen.getByText(LEGAL_NOTE)).toBeInTheDocument();
      expect(document.title).toBe(entry.title);
      expect(document.documentElement.lang).toBe('es');

      unmount();
    }
  });
});
