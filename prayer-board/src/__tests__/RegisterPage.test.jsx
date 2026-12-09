import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import RegisterPage from '../pages/RegisterPage';
import { AuthProvider } from '../context/AuthContext';
import { authAPI } from '../api/index.js';

vi.mock('../api/index.js', () => ({
  authAPI: { me: vi.fn(), logout: vi.fn(), register: vi.fn() },
  APIError: class APIError extends Error {},
}));

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key) => key, i18n: { language: 'es' } }),
}));

vi.mock('../components/LanguageSelector', () => ({ default: () => null }));
vi.mock('../components/ThemeToggle', () => ({ default: () => null }));
vi.mock('../components/AnimatedCandle', () => ({ default: () => null }));

const renderPage = () => render(
  <MemoryRouter>
    <AuthProvider>
      <RegisterPage />
    </AuthProvider>
  </MemoryRouter>
);

describe('RegisterPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('marks every invalid field, describes it and focuses the first one', async () => {
    renderPage();

    fireEvent.change(screen.getByLabelText('auth.displayName'), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText('auth.email'), { target: { value: 'not-an-email' } });
    fireEvent.change(screen.getByLabelText('auth.password'), { target: { value: 'short' } });
    fireEvent.change(screen.getByLabelText('auth.confirmPassword'), { target: { value: 'other' } });

    const submit = screen.getByRole('button', { name: 'auth.createAccountBtn' });
    expect(submit).not.toBeDisabled();
    fireEvent.click(submit);

    const name = screen.getByLabelText('auth.displayName');
    expect(await screen.findByText('auth.errors.displayNameMin')).toBeInTheDocument();
    expect(screen.getByText('auth.errors.invalidEmail')).toBeInTheDocument();
    expect(screen.getByText('auth.errors.passwordMinLength')).toBeInTheDocument();
    expect(screen.getByText('auth.errors.passwordsDoNotMatch')).toBeInTheDocument();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(name).toHaveAttribute('aria-describedby', 'displayName-error');
    expect(name).toHaveFocus();
    expect(authAPI.register).not.toHaveBeenCalled();
  });

  it('shows a locale key, not the server message, when registration fails', async () => {
    authAPI.register.mockRejectedValue(
      Object.assign(new Error('Email already registered'), { statusCode: 409 })
    );
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    renderPage();

    fireEvent.change(screen.getByLabelText('auth.displayName'), { target: { value: 'Ana' } });
    fireEvent.change(screen.getByLabelText('auth.email'), { target: { value: 'ana@example.com' } });
    fireEvent.change(screen.getByLabelText('auth.password'), { target: { value: 'Secret123' } });
    fireEvent.change(screen.getByLabelText('auth.confirmPassword'), { target: { value: 'Secret123' } });
    fireEvent.click(screen.getByRole('button', { name: 'auth.createAccountBtn' }));

    expect(await screen.findByText('auth.errors.emailExists')).toBeInTheDocument();
    expect(screen.queryByText('Email already registered')).not.toBeInTheDocument();
    await waitFor(() => expect(consoleError).toHaveBeenCalled());
    consoleError.mockRestore();
  });
});
