import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import ProfilePage from '../pages/ProfilePage';

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key) => key, i18n: { language: 'es' } }),
}));

// The profile page reads one hook; drive its state per test instead of a storage-dependent provider.
const auth = vi.hoisted(() => ({ state: null, updateProfile: vi.fn() }));
vi.mock('../context/AuthContext', () => ({
  useAuth: () => auth.state,
}));

vi.mock('../components/LanguageSelector', () => ({ default: () => null }));
vi.mock('../components/ThemeToggle', () => ({ default: () => null }));
vi.mock('../components/AnimatedCandle', () => ({ default: () => null }));

const renderPage = () => render(
  <MemoryRouter>
    <ProfilePage />
  </MemoryRouter>
);

const member = { id: 'u1', displayName: 'Ana', email: 'ana@example.com', role: 'member' };

describe('ProfilePage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('offers a sign-in path instead of a blank page when signed out', () => {
    auth.state = { user: null, loading: false, updateProfile: auth.updateProfile };
    renderPage();

    expect(screen.getByText('auth.profileSignedOut')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'header.login' })).toHaveAttribute('href', '/login');
  });

  it('marks, describes and focuses the mismatched confirmation field', () => {
    auth.state = { user: member, loading: false, updateProfile: auth.updateProfile };
    renderPage();

    fireEvent.change(screen.getByLabelText('auth.newPasswordLabel'), {
      target: { value: 'Secret123' },
    });
    const confirm = screen.getByLabelText('auth.confirmNewPasswordLabel');
    fireEvent.change(confirm, { target: { value: 'Different1' } });

    const submit = screen.getByRole('button', { name: 'auth.updateProfileBtn' });
    expect(submit).not.toBeDisabled();
    fireEvent.click(submit);

    expect(screen.getByText('auth.errors.passwordsDoNotMatch')).toBeInTheDocument();
    expect(confirm).toHaveAttribute('aria-invalid', 'true');
    expect(confirm).toHaveAttribute('aria-describedby', 'confirm-password-error');
    expect(confirm).toHaveFocus();
    expect(auth.updateProfile).not.toHaveBeenCalled();
  });
});
