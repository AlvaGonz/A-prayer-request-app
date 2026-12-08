import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { EyeToggleIcon } from '../components/ui/animated-state-icons';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import AnimatedCandle from '../components/AnimatedCandle';
import LanguageSelector from '../components/LanguageSelector';
import ThemeToggle from '../components/ThemeToggle';
import './AuthPages.css';

const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const { login } = useAuth();
  const { t, i18n } = useTranslation();

  usePageMeta({
    title: 'Iniciar sesión | Prayer Board',
    description: 'Entra en Prayer Board para publicar una petición de oración o comentar. También puedes continuar como invitado.',
    path: '/login',
    noindex: true,
    language: i18n.language,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      if (err.statusCode === 429) {
        setError(t('auth.errors.rateLimit'));
      } else {
        setError(err.message || t('auth.errors.invalidCredentials'));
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
          <h1>{t('auth.loginTitle')}</h1>
          <p className="auth-subtitle">{t('auth.login')}</p>

          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="auth-form">
            <div className="form-field">
              <label htmlFor="email">{t('auth.email')}</label>
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.emailPlaceholder')}
                required
                disabled={isLoading}
              />
            </div>

            <div className="form-field">
              <label htmlFor="password">{t('auth.password')}</label>
              <div className="password-input">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  required
                  disabled={isLoading}
                />
                <button
                  type="button"
                  className="toggle-password"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                >
                  <EyeToggleIcon size={20} isHidden={!showPassword} />
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn btn--primary auth-submit-btn"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Loader2 size={18} className="spinner" aria-hidden="true" />
                  {t('auth.login')}…
                </>
              ) : (
                t('auth.login')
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
            {t('auth.noAccount')}{' '}
            <Link to="/register">{t('header.signup')}</Link>
          </p>
        </main>
      </div>
    </div>
  );
};

export default LoginPage;
