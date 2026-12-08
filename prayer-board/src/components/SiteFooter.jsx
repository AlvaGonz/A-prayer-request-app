import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import './SiteFooter.css';

const SiteFooter = () => {
  const { t } = useTranslation();

  return (
    <footer className="site-footer">
      <div className="site-footer-inner">
        <nav className="site-footer-links" aria-label={t('footer.navAria')}>
          <Link to="/about">{t('footer.about')}</Link>
          <Link to="/privacy">{t('footer.privacy')}</Link>
          <Link to="/terms">{t('footer.terms')}</Link>
          <Link to="/moderation">{t('footer.moderation')}</Link>
          <Link to="/contact">{t('footer.contact')}</Link>
        </nav>
        <p className="site-footer-note">Prayer Board · Adrian Alexander Alvarez Gonzalez</p>
      </div>
    </footer>
  );
};

export default SiteFooter;
