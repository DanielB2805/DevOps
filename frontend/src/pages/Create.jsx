import { useEffect, useState } from 'react';
import './Create.css';
import hero from '../assets/Create Images/chickenpizza.jpg';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { toggleTheme, useTheme } from '../utils/theme';
import { getCategories } from '../services/categories';

const NAME_MAX = 100;
const PASSWORD_MIN = 8;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Backend field names (POST /auth/register) -> our input ids, for errors under the right field
const FIELD_IDS = {
  firstName: 'vorname',
  lastName: 'nachname',
  email: 'email',
  password: 'passwort',
  dietPreferenceIds: 'diets',
};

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
function PasswortFeld({ id, label, placeholder, value, onChange, hinweis, fehler, children }) {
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
          autoComplete="new-password"
          aria-invalid={Boolean(fehler)}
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
      <FeldFehler text={fehler} />
    </div>
  );
}

// Error text under a field (client-side check or the backend's validation message)
function FeldFehler({ text }) {
  return text ? <p className="create-error">{text}</p> : null;
}

export default function Create() {
  const [vorname, setVorname] = useState('');
  const [nachname, setNachname] = useState('');
  const [email, setEmail] = useState('');
  const [passwort, setPasswort] = useState('');
  const [bestaetigung, setBestaetigung] = useState('');
  const [auswahl, setAuswahl] = useState([]); // ids of the chosen diet categories
  const dunkel = useTheme() === 'dark'; // the same mode as every other page (utils/theme.js)
  const [diaeten, setDiaeten] = useState(null); // diet categories from the database
  const [fehler, setFehler] = useState({}); // input id -> message
  const [formFehler, setFormFehler] = useState('');
  const [sendet, setSendet] = useState(false);
  // Page the guest wanted to open (B-09). Passed on to the login, which returns there.
  const from = useLocation().state?.from;
  const navigate = useNavigate();
  const { register } = useAuth();

  const level = staerke(passwort);
  const stimmtNicht = bestaetigung !== '' && passwort !== bestaetigung;

  // The chips are the diet categories from the database (sent as dietPreferenceIds)
  useEffect(() => {
    let ignore = false;
    getCategories().then(
      (items) => !ignore && setDiaeten(items.filter((c) => c.type === 'diet')),
      () => !ignore && setDiaeten([]), // without categories the chips are just missing
    );
    return () => {
      ignore = true;
    };
  }, []);

  function toggleInteresse(id) {
    setAuswahl((alt) => (alt.includes(id) ? alt.filter((n) => n !== id) : [...alt, id]));
  }

  // Same rules as the backend (POST /auth/register), so most mistakes show up without a request
  function pruefen() {
    const next = {};
    if (!vorname.trim()) next.vorname = 'Please enter your first name.';
    else if (vorname.trim().length > NAME_MAX) next.vorname = `At most ${NAME_MAX} characters.`;
    if (!nachname.trim()) next.nachname = 'Please enter your last name.';
    else if (nachname.trim().length > NAME_MAX) next.nachname = `At most ${NAME_MAX} characters.`;
    if (!email.trim()) next.email = 'Please enter your email address.';
    else if (!EMAIL_PATTERN.test(email.trim())) next.email = 'Please enter a valid email address.';
    if (passwort.length < PASSWORD_MIN) {
      next.passwort = `Use at least ${PASSWORD_MIN} characters.`;
    }
    if (!bestaetigung) next.bestaetigung = 'Please repeat your password.';
    else if (passwort !== bestaetigung) next.bestaetigung = 'Passwords don’t match.';
    return next;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormFehler('');
    const clientFehler = pruefen();
    setFehler(clientFehler);
    if (Object.keys(clientFehler).length > 0) return;

    setSendet(true);
    try {
      await register({
        firstName: vorname.trim(),
        lastName: nachname.trim(),
        email: email.trim(),
        password: passwort,
        dietPreferenceIds: auswahl,
      });
      // Logged in directly: back to the page the guest wanted to open, otherwise home
      const ziel = from ? { pathname: from.pathname, search: from.search, hash: from.hash } : '/';
      navigate(ziel, { replace: true });
    } catch (error) {
      const status = error.response?.status;
      const details = error.response?.data?.error?.details ?? [];
      if (status === 409) {
        setFehler({ email: 'This email is already registered.' });
      } else if (status === 400 && details.some((d) => FIELD_IDS[d.field])) {
        setFehler(
          Object.fromEntries(
            details.filter((d) => FIELD_IDS[d.field]).map((d) => [FIELD_IDS[d.field], d.message]),
          ),
        );
      } else {
        setFormFehler(getErrorMessage(error)); // e.g. 429 "Too many attempts"
      }
      setSendet(false);
    }
  }

  // Typing in a field removes its error
  const aendern = (setter, id) => (e) => {
    setter(e.target.value);
    if (fehler[id]) setFehler((alt) => ({ ...alt, [id]: undefined }));
  };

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
            onClick={toggleTheme}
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
          <form className="create-form" onSubmit={handleSubmit} noValidate>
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
                  onChange={aendern(setVorname, 'vorname')}
                  autoComplete="given-name"
                  maxLength={NAME_MAX}
                  aria-invalid={Boolean(fehler.vorname)}
                />
                <FeldFehler text={fehler.vorname} />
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
                  onChange={aendern(setNachname, 'nachname')}
                  autoComplete="family-name"
                  maxLength={NAME_MAX}
                  aria-invalid={Boolean(fehler.nachname)}
                />
                <FeldFehler text={fehler.nachname} />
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
                  onChange={aendern(setEmail, 'email')}
                  autoComplete="email"
                  aria-invalid={Boolean(fehler.email)}
                />
              </div>
              {fehler.email && (
                <p className="create-error">
                  {fehler.email}
                  {/* 409: the email exists, so offer the login instead */}
                  {fehler.email.includes('already registered') && (
                    <>
                      {' '}
                      <Link className="create-link" to="/login" state={from ? { from } : undefined}>
                        Sign in instead
                      </Link>
                    </>
                  )}
                </p>
              )}
            </div>

            <PasswortFeld
              id="passwort"
              label="Create password"
              placeholder="Enter your password"
              value={passwort}
              onChange={aendern(setPasswort, 'passwort')}
              fehler={fehler.passwort}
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
              onChange={aendern(setBestaetigung, 'bestaetigung')}
              hinweis={stimmtNicht && !fehler.bestaetigung ? 'Passwords don’t match' : ''}
              fehler={fehler.bestaetigung}
            />

            {/* Only shown when the database has diet categories */}
            {diaeten?.length > 0 && (
              <div className="create-field">
                <p className="create-label create-label-plain">
                  What do you like to cook? <span className="create-optional">Optional</span>
                </p>
                <div className="create-chips">
                  {diaeten.map((diaet) => (
                    <button
                      key={diaet.id}
                      type="button"
                      className={`create-chip ${auswahl.includes(diaet.id) ? 'is-active' : ''}`}
                      onClick={() => toggleInteresse(diaet.id)}
                      aria-pressed={auswahl.includes(diaet.id)}
                    >
                      {diaet.name}
                    </button>
                  ))}
                </div>
                <FeldFehler text={fehler.diets} />
              </div>
            )}

            {formFehler && (
              <p className="create-error create-error-form" role="alert">
                {formFehler}
              </p>
            )}

            <button className="create-button" type="submit" disabled={sendet}>
              {sendet ? 'Creating your account…' : 'Create my account'}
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
