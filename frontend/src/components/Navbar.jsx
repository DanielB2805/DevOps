import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import './Navbar.css';

const BRAND_NAME = 'Mahlzeit';

export default function Navbar() {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, status, logout } = useAuth();

  const discoverActive = location.pathname === '/';

  // My favorites has no function yet. Guests are sent to log in and come back here afterwards.
  function handleFavorites() {
    if (status === 'guest') {
      navigate('/login', { state: { from: location } });
    }
  }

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
        <button type="button" className="navbar-link navbar-favorites" onClick={handleFavorites}>
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M6 3h12v18l-6-4-6 4z" />
          </svg>
          My favorites
        </button>
      </nav>

      <div className="navbar-actions">
        {/* Always visible, no function yet */}
        <form className="navbar-search" role="search" onSubmit={(e) => e.preventDefault()}>
          <svg
            className="navbar-search-icon"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="M20 20l-3.5-3.5" />
          </svg>
          <input
            className="navbar-search-input"
            type="search"
            placeholder="Search recipes"
            aria-label="Search recipes"
          />
        </form>

        {/* While the session is restored, show neither, so nothing flickers */}
        {status === 'guest' && (
          <>
            <Link to="/login" state={{ from: location }} className="navbar-signin">
              Sign in
            </Link>
            <Link to="/create" className="navbar-signup">
              Sign up
            </Link>
          </>
        )}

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

        {status === 'authenticated' && (
          <>
            <Link to="/profile" className="navbar-avatar" aria-label="Your profile">
              {/* key: a new upload gets a fresh image (and a fresh error state) */}
              <NavbarAvatar key={user?.avatarUrl} url={user?.avatarUrl} />
            </Link>
            <button type="button" className="navbar-signout" onClick={logout}>
              Sign out
            </button>
          </>
        )}
      </div>
    </header>
  );
}

// Profile picture of the logged-in user, or the person icon when there is none
function NavbarAvatar({ url }) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) {
    return <img className="navbar-avatar-img" src={url} alt="" onError={() => setFailed(true)} />;
  }
  return (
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
  );
}
