import { useState } from 'react';
import './Create.css';
import hero from '../assets/Create Images/chickenpizza.jpg';
import { Link, useLocation } from 'react-router-dom';

const INTERESSEN = ['Vegetarian', 'Quick meals', 'Baking', 'Gluten-free', 'High-protein'];

function staerke(pw) {
  if (!pw) return 0;
  let punkte = 0;
  if (pw.length >= 8) punkte++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) punkte++;
  if (/\d/.test(pw) || /[^A-Za-z0-9]/.test(pw)) punkte++;
  return Math.max(punkte, 1);
}

const STAERKE_TEXT = ['', 'Weak', 'Good', 'Strong'];

/* Passwortfeld mit Schloss links und Augensymbol rechts */
function PasswortFeld({ id, label, placeholder, value, onChange, hinweis, children }) {
  const [zeigen, setZeigen] = useState(false);

  return (
    <div className="create-field">
      <div className="create-label-row">
        <label className="create-label" htmlFor={id}>
          {label}
        </label>
        {hinweis && <span className="create-hint">{hinweis}</span>}
      </div>

      <div className="create-input-wrap">
        <svg
          className="create-input-icon"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="11" width="14" height="9" rx="2" />
          <path d="M8 11V8a4 4 0 018 0v3" />
        </svg>

        <input
          className="create-input create-input-with-icon create-input-with-action"
          id={id}
          type={zeigen ? 'text' : 'password'}
          placeholder={placeholder}
          value={value}
          onChange={onChange}
        />

        <button
          type="button"
          className="create-eye"
          onClick={() => setZeigen(!zeigen)}
          aria-label={zeigen ? 'Hide password' : 'Show password'}
        >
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
            <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
            <circle cx="12" cy="12" r="3" />
            {zeigen && <path d="M3 3l18 18" />}
          </svg>
        </button>
      </div>

      {children}
    </div>
  );
}

export default function Create() {
  const [vorname, setVorname] = useState('');
  const [nachname, setNachname] = useState('');
  const [email, setEmail] = useState('');
  const [passwort, setPasswort] = useState('');
  const [bestaetigung, setBestaetigung] = useState('');
  const [auswahl, setAuswahl] = useState([]);
  const [dunkel, setDunkel] = useState(false);
  // Page the guest wanted to open (B-09). Passed on to the login, which returns there.
  const from = useLocation().state?.from;

  const level = staerke(passwort);
  const stimmtNicht = bestaetigung !== '' && passwort !== bestaetigung;

  function toggleInteresse(name) {
    setAuswahl((alt) => (alt.includes(name) ? alt.filter((n) => n !== name) : [...alt, name]));
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (passwort !== bestaetigung) return;
    // later: the fetch() call to the backend goes here
    console.log({ vorname, nachname, email, passwort, auswahl });
  }

  return (
    <div className={`create-page ${dunkel ? 'create-dark' : ''}`}>
      {/* Linke Seite: Formular */}
      <div className="create-panel">
        <header className="create-header">
          <Link to="/" className="create-brand">
            <span className="create-logo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
                <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z" />
                <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
              </svg>
            </span>
            <span className="create-brand-name">Mahlzeit</span>
          </Link>

          <button
            type="button"
            className="create-toggle"
            onClick={() => setDunkel(!dunkel)}
            aria-label={dunkel ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            <span className="create-toggle-knob">
              {dunkel ? (
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z" />
                </svg>
              ) : (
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

        <main className="create-main">
          <form className="create-form" onSubmit={handleSubmit}>
            <p className="create-eyebrow">PULL UP A CHAIR</p>
            <h1 className="create-title">Cook, share, belong.</h1>
            <p className="create-subtitle">
              Create your free account and start building a recipe box worth sharing.
            </p>

            <div className="create-row">
              <div className="create-field">
                <div className="create-label-row">
                  <label className="create-label" htmlFor="vorname">
                    {' '}
                    First name{' '}
                  </label>
                </div>
                <input
                  className="create-input"
                  id="vorname"
                  type="text"
                  placeholder="Nora"
                  value={vorname}
                  onChange={(e) => setVorname(e.target.value)}
                />
              </div>
              <div className="create-field">
                <div className="create-label-row">
                  <label className="create-label" htmlFor="nachname">
                    {' '}
                    Last name{' '}
                  </label>
                </div>
                <input
                  className="create-input"
                  id="nachname"
                  type="text"
                  placeholder="Kline"
                  value={nachname}
                  onChange={(e) => setNachname(e.target.value)}
                />
              </div>
            </div>

            <div className="create-field">
              <div className="create-label-row">
                <label className="create-label" htmlFor="email">
                  Email address
                </label>
              </div>
              <div className="create-input-wrap">
                <svg
                  className="create-input-icon"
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
                  className="create-input create-input-with-icon"
                  id="email"
                  type="email"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <PasswortFeld
              id="passwort"
              label="Create password"
              placeholder="Enter your password"
              value={passwort}
              onChange={(e) => setPasswort(e.target.value)}
            >
              <div className="create-strength">
                <div className="create-strength-bars">
                  {[1, 2, 3].map((n) => (
                    <span
                      key={n}
                      className={`create-strength-bar ${level >= n ? `is-on level-${level}` : ''}`}
                    />
                  ))}
                </div>
                <span className="create-strength-text">{STAERKE_TEXT[level]}</span>
              </div>
            </PasswortFeld>

            <PasswortFeld
              id="bestaetigung"
              label="Confirm password"
              placeholder="Repeat your password"
              value={bestaetigung}
              onChange={(e) => setBestaetigung(e.target.value)}
              hinweis={stimmtNicht ? 'Passwords don’t match' : ''}
            />

            <div className="create-field">
              <p className="create-label create-label-plain">
                What do you like to cook? <span className="create-optional">Optional</span>
              </p>
              <div className="create-chips">
                {INTERESSEN.map((name) => (
                  <button
                    key={name}
                    type="button"
                    className={`create-chip ${auswahl.includes(name) ? 'is-active' : ''}`}
                    onClick={() => toggleInteresse(name)}
                  >
                    {name}
                  </button>
                ))}
              </div>
            </div>

            <button className="create-button" type="submit">
              Create my account
            </button>

            <p className="create-signin">
              Already a member?{' '}
              <Link className="create-link" to="/login" state={from ? { from } : undefined}>
                Sign in
              </Link>
            </p>
          </form>
        </main>

        <footer className="create-footer">
          By joining, you agree to our{' '}
          <a className="create-link create-link-small" href="/community">
            community guidelines
          </a>{' '}
          and{' '}
          <a className="create-link create-link-small" href="/privacy">
            privacy policy
          </a>
          .
        </footer>
      </div>

      {/* Rechte Seite: Foto + Karte */}
      <div className="create-hero">
        <img
          className="create-hero-img"
          src={hero}
          alt="A hand serving a slice of tomato galette"
        />
        <div className="create-card">
          <p className="create-card-title">Heirloom tomato &amp; ricotta galette</p>
          <p className="create-card-meta">by June Alvarez · 45 min · 4.9 ★</p>
        </div>
      </div>
    </div>
  );
}
