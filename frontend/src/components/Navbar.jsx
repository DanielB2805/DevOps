import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LIST_PATHS, withFilters } from '../utils/recipeFilters';
import { toggleTheme, useTheme } from '../utils/theme';
import './Navbar.css';

const BRAND_NAME = 'Mahlzeit';

export default function Navbar() {
  const location = useLocation();
  const { user, status, logout } = useAuth();

  const discoverActive = location.pathname === '/';
  // My favorites = the "My likes" tab of your profile (B-13). Guests are sent to the login by
  // RequireAuth and land on the tab afterwards.
  const favoritesActive =
    location.pathname === '/profile' && new URLSearchParams(location.search).get('tab') === 'liked';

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
        <Link
          to="/profile?tab=liked"
          className={`navbar-link navbar-favorites ${favoritesActive ? 'is-active' : ''}`}
        >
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
        </Link>
      </nav>

      <div className="navbar-actions">
        <NavbarSearch />
        <ThemeToggle />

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

// Light / dark mode for every page (utils/theme.js): a sun in light mode, a moon in dark mode
function ThemeToggle() {
  const dark = useTheme() === 'dark';
  return (
    <button
      type="button"
      className="navbar-theme"
      onClick={toggleTheme}
      aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={dark ? 'Light mode' : 'Dark mode'}
    >
      {dark ? (
        <svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
        </svg>
      ) : (
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </svg>
      )}
    </button>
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

const SEARCH_DELAY_MS = 350;

// Recipe search (C-21). On the recipe lists it filters while typing, after a short pause;
// on other pages Enter opens the home page with the results. The text lives in the URL (?search=).
function NavbarSearch() {
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const onList = LIST_PATHS.includes(location.pathname);
  const urlSearch = onList ? (searchParams.get('search') ?? '') : '';
  const [value, setValue] = useState(urlSearch);
  const [seenUrlSearch, setSeenUrlSearch] = useState(urlSearch);
  const [pushed, setPushed] = useState(null); // the text this field last put into the URL

  // The URL changed from outside (Clear filters, back button, another page): show its text.
  // Not when it only reflects what is being typed, so no typed letters get lost.
  if (urlSearch !== seenUrlSearch) {
    setSeenUrlSearch(urlSearch);
    if (urlSearch !== pushed) setValue(urlSearch);
    setPushed(null); // used up: a later change of the URL to the same text is from outside again
  }

  const apply = (text, replace) => {
    setPushed(text);
    setSearchParams((current) => withFilters(current, { search: text }), { replace });
  };

  // Search while typing, after a pause. replace: the typed letters don't fill the history.
  useEffect(() => {
    const text = value.trim();
    if (!onList || text === urlSearch) return undefined;
    const timer = setTimeout(() => apply(text, true), SEARCH_DELAY_MS);
    return () => clearTimeout(timer);
  });

  // Phones (Navbar.css, max-width 600px): only a search button; it opens the field over the
  // whole navbar. On wider screens the button and the close button are hidden, so `open` has
  // no effect there.
  const [open, setOpen] = useState(false);
  const form = useRef(null);
  const input = useRef(null);
  const toggle = useRef(null);

  const close = (returnFocus) => {
    setOpen(false);
    if (returnFocus) toggle.current.focus();
  };

  useEffect(() => {
    if (!open) return undefined;
    input.current.focus();
    const onPointerDown = (event) => {
      if (!form.current.contains(event.target)) setOpen(false);
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  const submit = (event) => {
    event.preventDefault();
    const text = value.trim();
    if (onList) apply(text, false);
    else navigate(text ? `/?search=${encodeURIComponent(text)}` : '/');
    // On phones: close the field, so the keyboard goes away and the results can be seen
    setOpen(false);
    input.current.blur();
  };

  return (
    <>
      <button
        ref={toggle}
        type="button"
        className={`navbar-search-toggle ${urlSearch ? 'is-active' : ''}`}
        aria-label={urlSearch ? `Search recipes (current: ${urlSearch})` : 'Search recipes'}
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        {searchIcon}
      </button>
      <form
        ref={form}
        className={`navbar-search ${open ? 'is-open' : ''}`}
        role="search"
        onSubmit={submit}
      >
        {searchIcon}
        <input
          ref={input}
          className="navbar-search-input"
          type="search"
          placeholder="Search recipes"
          aria-label="Search recipes"
          maxLength={100}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && open) close(true);
          }}
        />
        <button
          type="button"
          className="navbar-search-close"
          aria-label="Close search"
          onClick={() => close(true)}
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            aria-hidden="true"
          >
            <path d="M6 6l12 12M18 6L6 18" />
          </svg>
        </button>
      </form>
    </>
  );
}

const searchIcon = (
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
);
