import './Login.css';
import hero from '../assets/Login Images/loginimagetest.avif';

export default function Login() {
  return (
    <div className="login-page">
      <div className="login-hero">
        <img className="login-hero-img" src={hero} alt="Menschen essen gemeinsam am Tisch" />
        <div className="login-hero-overlay" />
        <div className="login-quote">
          <p className="login-quote-text">“The best recipes are the ones we pass around.”</p>
          <p className="login-quote-author">Mara Bell · home cook in Portland</p>
        </div>
      </div>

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

          <div className="login-toggle">
            <span className="login-toggle-knob">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="#dc5b37"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
              </svg>
            </span>
          </div>
        </header>

        <main className="login-main">
          <form className="login-form">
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
                  stroke="#6f6a60"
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
                />
              </div>
            </div>

            <div className="login-field">
              <div className="login-label-row">
                <label className="login-label" htmlFor="password">
                  Password
                </label>
                <a className="login-link" href="#">
                  Forgot password?
                </a>
              </div>
              <div className="login-input-wrap">
                <input
                  className="login-input"
                  id="password"
                  type="password"
                  defaultValue="••••••••••"
                />
                <button className="login-show" type="button">
                  Show
                </button>
              </div>
            </div>

            <button className="login-button" type="submit">
              Sign in
            </button>

            <p className="login-signup">
              New to mise?{' '}
              <a className="login-link" href="#">
                Create an account
              </a>
            </p>
          </form>
        </main>

        <footer className="login-footer">
          By continuing, you agree to our Terms and Privacy Policy.
        </footer>
      </div>
    </div>
  );
}
