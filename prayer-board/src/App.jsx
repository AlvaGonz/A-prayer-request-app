import React, { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter as Router, Routes, Route, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastProvider';
import ErrorBoundary from './components/ErrorBoundary';
import SiteFooter from './components/SiteFooter';
import PrayerWallPage from './pages/PrayerWallPage';
import { useOnlineStatus } from './hooks/useOnlineStatus';
import './styles/themes.css';

const SharedPrayerPage = lazy(() => import('./pages/SharedPrayerPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const TrustPages = lazy(() => import('./pages/TrustPages'));

const PageLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: 'var(--color-bg-primary)' }}>
    <div style={{ width: '40px', height: '40px', border: '3px solid var(--color-border)', borderTopColor: 'var(--color-accent-gold)', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
  </div>
);

function AnimatedRoutes() {
  const location = useLocation();
  const previousPath = useRef(location.pathname);

  // A route change replaces the view; move focus to its main landmark so the
  // next Tab starts in the new page, not in the unmounted one.
  useEffect(() => {
    if (previousPath.current === location.pathname) return undefined;
    previousPath.current = location.pathname;
    let frame;
    const focusMain = () => {
      const main = document.getElementById('main');
      if (main) main.focus({ preventScroll: true });
      else frame = requestAnimationFrame(focusMain); // lazy route still loading
    };
    frame = requestAnimationFrame(focusMain);
    return () => cancelAnimationFrame(frame);
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait">
      <Suspense fallback={<PageLoader />}>
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<PrayerWallPage />} />
          <Route path="/shared/:token" element={<SharedPrayerPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/about" element={<TrustPages page="about" />} />
          <Route path="/privacy" element={<TrustPages page="privacy" />} />
          <Route path="/terms" element={<TrustPages page="terms" />} />
          <Route path="/contact" element={<TrustPages page="contact" />} />
          <Route path="/moderation" element={<TrustPages page="moderation" />} />
        </Routes>
      </Suspense>
    </AnimatePresence>
  );
}

function SkipLink() {
  const { t } = useTranslation();
  return (
    <a className="skip-link" href="#main">
      {t('common.skipToContent')}
    </a>
  );
}

function OfflineBanner() {
  const online = useOnlineStatus();
  const { t } = useTranslation();
  return (
    <>
      {/* The live region is always mounted so the change is announced. */}
      <p className="sr-only" role="status">{online ? '' : t('offline.message')}</p>
      {!online && (
        <div className="offline-banner" aria-hidden="true">
          {t('offline.message')}
        </div>
      )}
    </>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <Router>
              <SkipLink />
              <OfflineBanner />
              <AnimatedRoutes />
              <SiteFooter />
            </Router>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
