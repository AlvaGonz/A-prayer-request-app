import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import {
  User, Mail, Loader2, ShieldCheck, CheckCircle2,
  Eye, EyeOff, AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usePageMeta } from '../hooks/usePageMeta';
import { m, AnimatePresence } from 'framer-motion';
import AnimatedCandle from '../components/AnimatedCandle';
import './AuthPages.css';

const ProfilePage = () => {
  const { user, updateProfile } = useAuth();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();

  usePageMeta({
    title: 'Your Profile | Prayer Board',
    description: 'Manage your Prayer Board profile, display name, email, and password.',
    path: '/profile',
    noindex: true,
    language: i18n.language,
  });

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);

  if (!user) {
    navigate('/login');
    return null;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsUpdating(true);
    setMessage(null);
    setError(null);

    if (password && password !== confirmPassword) {
      setError(t('auth.errors.passwordsDoNotMatch'));
      setIsUpdating(false);
      return;
    }

    try {
      const updateData = { displayName, email };
      if (password) updateData.password = password;

      await updateProfile(updateData);
      setMessage(t('auth.profileUpdateSuccess'));
      setPassword('');
      setConfirmPassword('');

      // Clear message after 3 seconds
      setTimeout(() => setMessage(null), 3000);
    } catch (err) {
      setError(err.message || t('auth.profileUpdateError'));
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-shell">
        <aside className="auth-votive">
          <Link to="/" className="auth-logo">
            <img
              src="/icons/Prayer%20Board%20ico%20no%20background.svg"
              alt=""
              className="logo-icon"
              width="36"
              height="36"
            />
            <span>{t('app.title')}</span>
          </Link>
          <AnimatedCandle size={112} className="auth-candle" />
        </aside>

        <div className="auth-container">
          <div className="auth-card">
            <div className="profile-head">
              <div className="profile-avatar-large">
                {user.displayName.charAt(0).toUpperCase()}
              </div>
              <h1>{t('auth.profileTitle')}</h1>
              <div className="role-badge">
                <ShieldCheck size={14} aria-hidden="true" />
                {user.role}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {message && (
                <m.div
                  className="profile-success-msg"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <CheckCircle2 size={16} aria-hidden="true" />
                  {message}
                </m.div>
              )}
              {error && (
                <m.div
                  className="auth-error"
                  initial={{ opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  <AlertCircle size={16} aria-hidden="true" />
                  {error}
                </m.div>
              )}
            </AnimatePresence>

            <form onSubmit={handleSubmit} className="auth-form">
              <div className="form-field">
                <label htmlFor="displayName">
                  <User size={16} className="field-icon" aria-hidden="true" />
                  {t('auth.nameUpdateLabel')}
                </label>
                <input
                  type="text"
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder={t('auth.displayNamePlaceholder')}
                  required
                  disabled={isUpdating}
                />
              </div>

              <div className="form-field">
                <label htmlFor="email">
                  <Mail size={16} className="field-icon" aria-hidden="true" />
                  {t('auth.emailUpdateLabel')}
                </label>
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  required
                  disabled={isUpdating}
                />
              </div>

              <div className="form-field">
                <label htmlFor="password">
                  <ShieldCheck size={16} className="field-icon" aria-hidden="true" />
                  {t('auth.newPasswordLabel')}
                </label>
                <div className="password-input">
                  <input
                    type={showPassword ? "text" : "password"}
                    id="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={t('auth.newPasswordPlaceholder')}
                    disabled={isUpdating}
                  />
                  <button
                    type="button"
                    className="toggle-password"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
                  </button>
                </div>
              </div>

              {password && (
                <m.div
                  className="form-field"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                >
                  <label htmlFor="confirmPassword">
                    <CheckCircle2 size={16} className="field-icon" aria-hidden="true" />
                    {t('auth.confirmNewPasswordLabel')}
                  </label>
                  <input
                    type={showPassword ? "text" : "password"}
                    id="confirmPassword"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder={t('auth.confirmNewPasswordPlaceholder')}
                    required={!!password}
                    disabled={isUpdating}
                  />
                </m.div>
              )}

              <button
                type="submit"
                className="btn btn--primary auth-submit-btn"
                disabled={isUpdating || (displayName === user.displayName && email === user.email && !password)}
              >
                {isUpdating ? (
                  <>
                    <Loader2 size={18} className="spinner" aria-hidden="true" />
                    {t('auth.saving')}
                  </>
                ) : (
                  t('auth.updateProfileBtn')
                )}
              </button>

              <button
                type="button"
                className="guest-link guest-link--quiet profile-back"
                onClick={() => navigate('/')}
              >
                {t('newRequest.wizard.back')}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProfilePage;
