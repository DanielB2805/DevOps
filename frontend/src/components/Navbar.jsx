import { Link, useLocation } from 'react-router-dom';
import './Navbar.css';

const BRAND_NAME = 'Mahlzeit';

export default function Navbar() {
  const { pathname } = useLocation();

  // Wie im Figma: auf der Profilseite ist "Community" hervorgehoben
  const discoverActive = pathname === '/';
  const communityActive = pathname.startsWith('/community') || pathname.startsWith('/profile');

  return (
    <header className="navbar">
      <Link to="/" className="navbar-brand">
        <span className="navbar-logo">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
            <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z" />
            <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
          </svg>
        </span>
        <span className="navbar-brand-name">{BRAND_NAME}</span>
      </Link>

      <nav className="navbar-nav" aria-label="Main navigation">
        <Link to="/" className={`navbar-link ${discoverActive ? 'is-active' : ''}`}>
          Discover
        </Link>
        <a href="#" className="navbar-link">
          Collections
        </a>
        <Link to="/community" className={`navbar-link ${communityActive ? 'is-active' : ''}`}>
          Community
        </Link>
      </nav>

      <div className="navbar-actions">
        <button type="button" className="navbar-icon-button" aria-label="Search">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
        </button>

        {/* Gast: später nur sichtbar, wenn niemand eingeloggt ist */}
        <Link to="/login" className="navbar-signin">
          Sign in
        </Link>
        <Link to="/create" className="navbar-signup">
          Sign up
        </Link>

        <Link to="/recipes/new" className="navbar-share">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          >
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="navbar-share-text">Share a recipe</span>
        </Link>

        {/* Profil-Icon: führt vorerst direkt zur Profilseite */}
        <Link to="/profile" className="navbar-avatar" aria-label="Your profile">
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="8" r="4" />
            <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
          </svg>
        </Link>
      </div>
    </header>
  );
}
