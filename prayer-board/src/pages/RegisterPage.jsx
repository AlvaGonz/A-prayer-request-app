import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import AnimatedCandle from '../components/AnimatedCandle';
import LanguageSelector from '../components/LanguageSelector';
import ThemeToggle from '../components/ThemeToggle';
import './AuthPages.css';

const RegisterPage = () => {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { register } = useAuth();
  const { t, i18n } = useTranslation();

  usePageMeta({
    title: 'Crear una cuenta | Prayer Board',
    description: 'Crea tu cuenta de Prayer Board para compartir peticiones de oración y animar a otros. La contraseña debe tener 8 caracteres, 1 mayúscula y 1 número.',
    path: '/register',
    noindex: true,
    language: i18n.language,
  });

  const validatePassword = (pass) => {
    if (pass.length < 8) return t('auth.errors.passwordMinLength');
    if (!/[A-Z]/.test(pass)) return t('auth.errors.passwordUppercase');
    if (!/[0-9]/.test(pass)) return t('auth.errors.passwordNumber');
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    setError(null);

    const nextErrors = {};
    if (displayName.trim().length < 2) nextErrors.displayName = t('auth.errors.displayNameMin');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) nextErrors.email = t('auth.errors.invalidEmail');
    const passwordError = validatePassword(password);
    if (passwordError) nextErrors.password = passwordError;
    if (password !== confirmPassword) nextErrors.confirmPassword = t('auth.errors.passwordsDoNotMatch');

    setFieldErrors(nextErrors);
    const firstInvalid = ['displayName', 'email', 'password', 'confirmPassword'].find(
      (field) => nextErrors[field]
    );
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    setIsLoading(true);

    try {
      await register({ displayName, email, password });
      navigate('/');
    } catch (err) {
      console.error('Sign up failed:', err);
      if (err.statusCode === 429) {
        setError(t('auth.errors.rateLimit'));
      } else if (err.statusCode === 0) {
        setError(t('auth.errors.network'));
      } else if (err.statusCode === 409) {
        setError(t('auth.errors.emailExists'));
      } else {
        setError(t('auth.errors.createFailed'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-votive">
          <Link to="/" className="auth-logo">
            <img
              src="/icons/logo-76.png"
              alt=""
              className="logo-icon"
              width="36"
              height="36"
            />
            <span>{t('app.title')}</span>
          </Link>
          <AnimatedCandle size={112} className="auth-candle" />
        </aside>

        <main id="main" className="auth-container" tabIndex={-1}>
          <div className="auth-tools">
            <LanguageSelector />
            <ThemeToggle />
          </div>
          <div className="auth-card">
          <h1>{t('auth.registerTitle')}</h1>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form" noValidate>
            <div className="form-field">
              <label htmlFor="displayName">{t('auth.displayName')}</label>
              <input
                type="text"
                id="displayName"
                name="displayName"
                autoComplete="nickname"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder={t('auth.displayNamePlaceholder')}
                required
                disabled={isLoading}
                maxLength={50}
                aria-invalid={fieldErrors.displayName ? 'true' : 'false'}
                aria-describedby={fieldErrors.displayName ? 'displayName-error' : undefined}
              />
              {fieldErrors.displayName && (
                <p id="displayName-error" className="field-error" role="alert">{fieldErrors.displayName}</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="email">{t('auth.email')}</label>
              <input
                type="email"
                id="email"
                name="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.emailPlaceholder')}
                required
                disabled={isLoading}
                aria-invalid={fieldErrors.email ? 'true' : 'false'}
                aria-describedby={fieldErrors.email ? 'email-error' : undefined}
              />
              {fieldErrors.email && (
                <p id="email-error" className="field-error" role="alert">{fieldErrors.email}</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="password">{t('auth.password')}</label>
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.createPasswordPlaceholder')}
                  required
                  disabled={isLoading}
                  aria-invalid={fieldErrors.password ? 'true' : 'false'}
                  aria-describedby={fieldErrors.password ? 'password-hint password-error' : 'password-hint'}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                >
                  {showPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </div>
              <p className="field-hint" id="password-hint">
                {t('auth.passwordHint')}
              </p>
              {fieldErrors.password && (
                <p id="password-error" className="field-error" role="alert">{fieldErrors.password}</p>
              )}
            </div>

            <div className="form-field">
              <label htmlFor="confirmPassword">
                {t('auth.confirmPassword') || 'Confirm Password'}
              </label>
              <div className="password-input">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  id="confirmPassword"
                  name="confirmPassword"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder={t('auth.confirmPasswordPlaceholder') || 'Repeat your password'}
                  required
                  disabled={isLoading}
                  aria-invalid={fieldErrors.confirmPassword ? 'true' : 'false'}
                  aria-describedby={fieldErrors.confirmPassword ? 'confirmPassword-error' : undefined}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  aria-label={showConfirmPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                >
                  {showConfirmPassword ? <EyeOff size={20} aria-hidden="true" /> : <Eye size={20} aria-hidden="true" />}
                </button>
              </div>
              {fieldErrors.confirmPassword && (
                <p id="confirmPassword-error" className="field-error" role="alert">{fieldErrors.confirmPassword}</p>
              )}
            </div>

            <button
              type="submit"
              className="btn btn--primary auth-submit-btn"
              aria-disabled={isLoading}
              aria-busy={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="spinner" aria-hidden="true" />
                  {t('auth.creatingAccount')}
                </>
              ) : (
                t('auth.createAccountBtn')
              )}
            </button>
          </form>

          <div className="auth-divider">
            <span>{t('auth.or')}</span>
          </div>

          <Link to="/" className="guest-link">
            {t('auth.guest')}
          </Link>
        </div>

          <p className="auth-footer">
            {t('auth.hasAccount')} <Link to="/login">{t('header.login')}</Link>
          </p>
        </main>
      </div>
    </div>
  );
};

export default RegisterPage;
