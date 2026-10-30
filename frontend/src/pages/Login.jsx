import { useState } from 'react';
import './Login.css';
import hero from '../assets/Login Images/loginimagetest.avif';

export default function Login() {
  const [email, setEmail] = useState('');
  const [passwort, setPasswort] = useState('');
  const [zeigePasswort, setZeigePasswort] = useState(false);
  const [dunkel, setDunkel] = useState(false);

  function handleSubmit(e) {
    e.preventDefault();
    // später: hier kommt der fetch() ans Backend
    console.log('Login mit:', email, passwort);
  }

  return (
    <div className={`login-page ${dunkel ? 'login-dark' : ''}`}>
      {/* Linke Seite: Foto + Zitat */}
      <div className="login-hero">
        <img className="login-hero-img" src={hero} alt="Menschen essen gemeinsam am Tisch" />
        <div className="login-hero-overlay" />
        <div className="login-quote">
          <p className="login-quote-text">„Die besten Rezepte sind die, die wir weitergeben.“</p>
          <p className="login-quote-author">Mara Bell · Hobbyköchin in Portland</p>
        </div>
      </div>

      {/* Rechte Seite */}
      <div className="login-panel">
        <header className="login-header">
          <div className="login-brand">
            <span className="login-logo">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
                <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z" />
                <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
              </svg>
            </span>
            <span className="login-brand-name">mise</span>
          </div>

          <button
            type="button"
            className="login-toggle"
            onClick={() => setDunkel(!dunkel)}
            aria-label={dunkel ? 'Helles Design aktivieren' : 'Dunkles Design aktivieren'}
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
            <h1 className="login-title">Willkommen zurück</h1>
            <p className="login-subtitle">
              Speichere die Gerichte, die du liebst, tausche Küchentipps und finde dein nächstes
              Lieblingsrezept für heute Abend.
            </p>

            <div className="login-field">
              <label className="login-label" htmlFor="email">
                E-Mail-Adresse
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
                  placeholder="du@beispiel.de"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            </div>

            <div className="login-field">
              <div className="login-label-row">
                <label className="login-label" htmlFor="password">
                  Passwort
                </label>
                <a className="login-link" href="#">
                  Passwort vergessen?
                </a>
              </div>
              <div className="login-input-wrap">
                <input
                  className="login-input login-input-with-action"
                  id="password"
                  type={zeigePasswort ? 'text' : 'password'}
                  placeholder="Passwort eingeben"
                  value={passwort}
                  onChange={(e) => setPasswort(e.target.value)}
                />
                <button
                  className="login-show"
                  type="button"
                  onClick={() => setZeigePasswort(!zeigePasswort)}
                >
                  {zeigePasswort ? 'Verbergen' : 'Anzeigen'}
                </button>
              </div>
            </div>

            <button className="login-button" type="submit">
              Anmelden
            </button>

            <p className="login-signup">
              Neu bei mise?{' '}
              <a className="login-link" href="#">
                Konto erstellen
              </a>
            </p>
          </form>
        </main>

        <footer className="login-footer">
          Mit dem Fortfahren stimmst du unserer{' '}
          <a className="login-link login-link-small" href="/privacy">
            Datenschutzerklärung
          </a>{' '}
          zu.
        </footer>
      </div>
    </div>
  );
}
