import { Link } from 'react-router-dom';
import { toggleTheme, useTheme } from '../utils/theme';
import './Privacy.css';

export default function Privacy() {
  const dunkel = useTheme() === 'dark'; // the same mode as every other page (utils/theme.js)

  return (
    <div className={`privacy-page ${dunkel ? 'privacy-dark' : ''}`}>
      <header className="privacy-header">
        <Link to="/" className="privacy-brand">
          <span className="privacy-logo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
              <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z" />
              <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
            </svg>
          </span>
          <span className="privacy-brand-name">Mahlzeit</span>
        </Link>

        <button
          type="button"
          className="privacy-toggle"
          onClick={toggleTheme}
          aria-label={dunkel ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <span className="privacy-toggle-knob">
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

      <main className="privacy-main">
        <article className="privacy-content">
          <Link to="/create" className="privacy-back">
            ← Back
          </Link>

          <p className="privacy-eyebrow">LEGAL</p>
          <h1 className="privacy-title">Privacy Policy</h1>
          <p className="privacy-updated">Last updated: [insert date]</p>

          <p className="privacy-intro">
            Protecting your data matters to us. Here you can find out which personal data we
            process, what we need it for, and what rights you have.
          </p>

          <section className="privacy-section">
            <h2>1. Controller</h2>
            <p>The party responsible for data processing on this website is:</p>
            <address>
              [Name or team name]
              <br />
              [Street and house number]
              <br />
              [Postcode and city]
              <br />
              Email: [contact@example.com]
            </address>
          </section>

          <section className="privacy-section">
            <h2>2. What data we process</h2>
            <p>We only process data that is needed to run mise:</p>
            <ul>
              <li>
                <strong>Account data:</strong> first name, last name, email address and password
                when you sign up.
              </li>
              <li>
                <strong>Optional information:</strong> Your cooking interests (e.g. vegetarian or
                baking).
              </li>
              <li>
                <strong>Content:</strong> recipes, text and images that you upload or publish.
              </li>
              <li>
                <strong>Technical data:</strong> IP address, date and time of access, browser type
                and pages visited. These are recorded automatically in server log files when you
                visit the site.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>3. Purposes and legal bases</h2>
            <ul>
              <li>
                <strong>Account and use of the platform</strong> (Art. 6(1)(b) GDPR): We need your
                data to create your account, sign you in and display your recipes.
              </li>
              <li>
                <strong>Security and operation</strong> (Art. 6(1)(f) GDPR): Server log files help
                us find errors and detect misuse.
              </li>
              <li>
                <strong>Optional information</strong> (Art. 6(1)(a) GDPR): We only process your
                interests because you provide them. You can change or delete them at any time.
              </li>
            </ul>
          </section>

          <section className="privacy-section">
            <h2>4. Passwords</h2>
            <p>Your password is not stored in plain text, only in hashed form. We cannot see it.</p>
          </section>

          <section className="privacy-section">
            <h2>5. Published content</h2>
            <p>
              Recipes and images that you mark as public can be seen by other users. Please only
              upload content that you hold the rights to, and no images in which other people are
              identifiable without their consent.
            </p>
          </section>

          <section className="privacy-section">
            <h2>6. Cookies and local storage</h2>
            <p>
              We only use storage functions that are technically necessary, for example to keep you
              signed in or to remember your choice between light and dark mode. We do not use
              tracking or advertising cookies.
            </p>
          </section>

          <section className="privacy-section">
            <h2>7. Fonts</h2>
            <p>
              This site loads the fonts “Fraunces” and “Inter” from Google Fonts. Your IP address is
              transmitted to Google in the process. [Note: if you host the fonts locally, delete
              this section.]
            </p>
          </section>

          <section className="privacy-section">
            <h2>8. Hosting and sharing</h2>
            <p>
              The application is run by [hosting provider, e.g. Render, Azure or AWS]. We have a
              data processing agreement with the provider. Beyond that, we do not pass your data on
              to third parties unless we are legally required to.
            </p>
          </section>

          <section className="privacy-section">
            <h2>9. Retention period</h2>
            <p>
              We store your data for as long as your account exists. If you delete your account, we
              remove your data unless legal retention obligations apply. Server log files are
              deleted after [e.g. 14 days].
            </p>
          </section>

          <section className="privacy-section">
            <h2>10. Your rights</h2>
            <p>You have the right at any time to:</p>
            <ul>
              <li>access the data we store about you (Art. 15 GDPR)</li>
              <li>have incorrect data corrected (Art. 16 GDPR)</li>
              <li>have your data deleted (Art. 17 GDPR)</li>
              <li>restrict processing (Art. 18 GDPR)</li>
              <li>data portability (Art. 20 GDPR)</li>
              <li>object to processing (Art. 21 GDPR)</li>
              <li>withdraw consent you have given (Art. 7(3) GDPR)</li>
            </ul>
            <p>
              Simply write to us at the email address above. You can also lodge a complaint with a
              data protection supervisory authority.
            </p>
          </section>

          <section className="privacy-section">
            <h2>11. Changes</h2>
            <p>
              We update this policy when our application or the legal situation changes. The version
              published here applies.
            </p>
          </section>
        </article>
      </main>
    </div>
  );
}
