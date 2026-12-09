import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { LogOut, User as UserIcon, Menu, X } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import LanguageSelector from './LanguageSelector';
import './Header.css';

const Header = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/');
    setIsMenuOpen(false);
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  const closeMenu = () => {
    setIsMenuOpen(false);
  };

  return (
    <header className="app-header">
      <div className="header-container">
        <Link to="/" className="header-logo" onClick={closeMenu}>
          <img
            src="/icons/logo-76.png"
            alt=""
            className="logo-icon"
            width="30"
            height="30"
          />
          <span className="logo-text">{t('app.title')}</span>
        </Link>

        <button
          className="mobile-menu-btn"
          onClick={toggleMenu}
          aria-label={isMenuOpen ? t('header.closeMenu') : t('header.openMenu')}
          aria-expanded={isMenuOpen}
        >
          {isMenuOpen ? <X size={24} aria-hidden="true" /> : <Menu size={24} aria-hidden="true" />}
        </button>

        <div className={`header-actions ${isMenuOpen ? 'open' : ''}`}>
          <div className="mobile-only-group" onClick={(e) => e.stopPropagation()}>
            <LanguageSelector />
            <ThemeToggle />
          </div>

          {isAuthenticated ? (
            <DropdownMenu.Root>
              <DropdownMenu.Trigger asChild>
                <button className="user-menu-trigger dropdown-trigger">
                  <div className="user-info">
                    <div className="user-avatar">
                      {user.displayName.charAt(0).toUpperCase()}
                    </div>
                    <span className="user-name" title={user.displayName}>{user.displayName}</span>
                    {user.role === 'admin' && (
                      <span className="admin-badge">{t('header.admin')}</span>
                    )}
                  </div>
                </button>
              </DropdownMenu.Trigger>

              <DropdownMenu.Portal>
                <DropdownMenu.Content className="dropdown-menu-content" sideOffset={8} align="end">
                  <DropdownMenu.Item asChild>
                    <Link
                      to="/profile"
                      className="dropdown-item"
                      onClick={closeMenu}
                    >
                      <UserIcon size={18} />
                      <span>{t('auth.profileTitle')}</span>
                    </Link>
                  </DropdownMenu.Item>

                  <DropdownMenu.Item asChild>
                    <button
                      className="logout-btn dropdown-item"
                      onClick={handleLogout}
                      aria-label={t('header.logout')}
                    >
                      <LogOut size={18} />
                      <span>{t('header.logout')}</span>
                    </button>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          ) : (
            <div className="auth-buttons">
              <Link to="/login" className="btn btn--quiet" onClick={closeMenu}>
                {t('header.login')}
              </Link>
              <Link to="/register" className="btn btn--secondary" onClick={closeMenu}>
                {t('header.signup')}
              </Link>
            </div>
          )}
        </div>

        {/* Overlay to close menu when clicking outside */}
        {isMenuOpen && <div className="menu-overlay" onClick={closeMenu}></div>}
      </div>
    </header>
  );
};

export default Header;
