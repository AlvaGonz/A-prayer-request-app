import React from 'react';
import { Link } from 'react-router-dom';
import './SiteFooter.css';

const SiteFooter = () => (
  <footer className="site-footer">
    <div className="site-footer-inner">
      <nav className="site-footer-links" aria-label="Enlaces del sitio">
        <Link to="/about">Acerca de</Link>
        <Link to="/privacy">Privacidad</Link>
        <Link to="/terms">Términos</Link>
        <Link to="/moderation">Moderación</Link>
        <Link to="/contact">Contacto</Link>
      </nav>
      <p className="site-footer-note">Prayer Board · Adrian Alexander Alvarez Gonzalez</p>
    </div>
  </footer>
);

export default SiteFooter;
