import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import NewPrayerRequestForm from '../components/NewPrayerRequestForm';
import { AuthProvider } from '../context/AuthContext';

vi.mock('../api/index.js', () => ({
  requestsAPI: { create: vi.fn() },
  authAPI: { me: vi.fn(), logout: vi.fn() },
  APIError: class APIError extends Error {},
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key) => key }),
  Trans: () => <span />,
}));

const renderForm = () => render(
  <AuthProvider>
    <NewPrayerRequestForm isOpen onClose={() => {}} onSuccess={() => {}} />
  </AuthProvider>
);

describe('NewPrayerRequestForm', () => {
  it('moves focus to the heading of the step it shows', async () => {
    renderForm();

    fireEvent.change(screen.getByLabelText('newRequest.prayerBodyLabel'), {
      target: { value: 'Una oración de prueba para avanzar' },
    });
    fireEvent.click(screen.getByRole('button', { name: /newRequest\.wizard\.next/ }));

    const heading = await screen.findByText('newRequest.wizard.visibilityTitle');
    await waitFor(() => expect(heading).toHaveFocus());
    expect(heading).toHaveAttribute('tabindex', '-1');
  });
});
