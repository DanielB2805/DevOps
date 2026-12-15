import { useState } from 'react';
import './Login.css';
import hero from '../assets/Login Images/loginimagetest.avif';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { toggleTheme, useTheme } from '../utils/theme';

export default function Login() {
  const [email, setEmail] = useState('');
  const [passwort, setPassword] = useState('');
  const [zeigePassword, setZeigePassword] = useState(false);
  const dunkel = useTheme() === 'dark'; // the same mode as every other page (utils/theme.js)
  const [fehler, setFehler] = useState('');
  const [sendet, setSendet] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  // Page the user wanted to open before logging in (B-09), otherwise the home page
  const from = useLocation().state?.from;

  async function handleSubmit(e) {
    e.preventDefault();
    setFehler('');
    setSendet(true);
    try {
      await login(email, passwort);
      const ziel = from ? { pathname: from.pathname, search: from.search, hash: from.hash } : '/';
      navigate(ziel, { replace: true });
    } catch (error) {
      // 401 (same message for wrong email and wrong password) and 429 come from the backend.
      // A 400 only says "Validation failed", so a clearer text is shown instead.
      setFehler(
        error.response?.status === 400
          ? 'Please enter a valid email address and password.'
          : getErrorMessage(error),
      );
      setSendet(false);
    }
  }

  return (
    <div className={`login-page ${dunkel ? 'login-dark' : ''}`}>
      {/* Linke Seite: Foto + Zitat */}
      <div className="login-hero">
        <img className="login-hero-img" src={hero} alt="People sharing a meal around a table" />
        <div className="login-hero-overlay" />
      </div>

      {/* Rechte Seite */}
      <div className="login-panel">
        <header className="login-header">
          <Link to="/" className="login-brand">
            <span className="login-logo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
                <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z" />
                <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
              </svg>
            </span>
            <span className="login-brand-name">Mahlzeit</span>
          </Link>

          <button
            type="button"
            className="login-toggle"
            onClick={toggleTheme}
            aria-label={dunkel ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span className="login-toggle-knob">
              {dunkel ? (
                /* Mond */
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
                </svg>
              ) : (
                /* Sonne */
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
                </svg>
              )}
            </span>
          </button>
        </header>

        <main className="login-main">
          <form className="login-form" onSubmit={handleSubmit}>
            <h1 className="login-title">Welcome back</h1>
            <p className="login-subtitle">
              Save the dishes you love, swap kitchen notes, and find tonight’s next favourite.
            </p>

            <div className="login-field">
              <label className="login-label" htmlFor="email">
                Email address
              </label>
              <div className="login-input-wrap">
                <svg
                  className="login-input-icon"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="M3 7l9 6 9-6" />
                </svg>
                <input
                  className="login-input login-input-with-icon"
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="login-field">
              {/* No "Forgot password?": there is no mail provider to send the reset link */}
              <label className="login-label" htmlFor="password">
                Password
              </label>
              <div className="login-input-wrap">
                <input
                  className="login-input login-input-with-action"
                  id="password"
                  type={zeigePassword ? 'text' : 'password'}
                  placeholder="Enter your password"
                  autoComplete="current-password"
                  required
                  value={passwort}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  className="login-show"
                  type="button"
                  onClick={() => setZeigePassword(!zeigePassword)}
                >
                  {zeigePassword ? 'Hide' : 'Show'}
                </button>
              </div>
            </div>

            {fehler && (
              <p className="login-error" role="alert">
                {fehler}
              </p>
            )}

            <button className="login-button" type="submit" disabled={sendet}>
              {sendet ? 'Signing in…' : 'Sign in'}
            </button>

            <p className="login-signup">
              New to mise?{' '}
              {/* Keep the page the guest came from, so signing up also leads back there */}
              <Link className="login-link" to="/create" state={from ? { from } : undefined}>
                Create an account
              </Link>
            </p>
          </form>
        </main>

        <footer className="login-footer">
          By continuing, you agree to our{' '}
          <a className="login-link login-link-small" href="/privacy">
            Privacy Policy
          </a>
          .
        </footer>
      </div>
    </div>
  );
}
