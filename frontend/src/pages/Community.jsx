import { Link } from 'react-router-dom';
import { toggleTheme, useTheme } from '../utils/theme';
import './Community.css';

export default function Community() {
  const dunkel = useTheme() === 'dark'; // the same mode as every other page (utils/theme.js)

  return (
    <div className={`community-page ${dunkel ? 'community-dark' : ''}`}>
      <header className="community-header">
        <Link to="/" className="community-brand">
          <span className="community-logo">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="#fff">
              <path d="M12 2l1.8 5.2L19 9l-5.2 1.8L12 16l-1.8-5.2L5 9l5.2-1.8L12 2z" />
              <path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9L19 15z" />
            </svg>
          </span>
          <span className="community-brand-name">Mahlzeit</span>
        </Link>

        <button
          type="button"
          className="community-toggle"
          onClick={toggleTheme}
          aria-label={dunkel ? 'Switch to light mode' : 'Switch to dark mode'}
        >
          <span className="community-toggle-knob">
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

      <main className="community-main">
        <article className="community-content">
          <Link to="/create" className="community-back">
            ← Back
          </Link>

          <p className="community-eyebrow">HOW WE TREAT EACH OTHER</p>
          <h1 className="community-title">Community Guidelines</h1>
          <p className="community-updated">Last updated: [insert date]</p>

          <p className="community-intro">
            mise thrives on us sharing recipes, tips and stories. To make sure everyone feels
            welcome, a few simple rules apply.
          </p>

          <div className="community-summary">
            <p className="community-summary-title">In short</p>
            <ul>
              <li>Be kind and respectful.</li>
              <li>Only share what you made yourself or are allowed to share.</li>
              <li>Be honest about ingredients and allergens.</li>
              <li>No ads, no spam, no insults.</li>
            </ul>
          </div>

          <section className="community-section">
            <h2>1. Respectful behaviour</h2>
            <p>
              We treat each other the way we would talk at the kitchen table. Feedback on a recipe
              is welcome as long as it stays factual and friendly.
            </p>
            <ul>
              <li>No insults, threats or harassment.</li>
              <li>
                No content that demeans people because of origin, religion, gender, sexual
                orientation, age, disability or similar.
              </li>
              <li>No publishing of other people’s private information.</li>
            </ul>
          </section>

          <section className="community-section">
            <h2>2. Your own recipes and copyright</h2>
            <p>
              Share recipes that you developed yourself or that you are allowed to pass on. If a
              recipe comes from someone else or is adapted, credit the source.
            </p>
            <ul>
              <li>
                Do not copy text, recipes or images from cookbooks, magazines or other websites.
              </li>
              <li>Only upload photos that you took yourself or that you hold the rights to.</li>
            </ul>
          </section>

          <section className="community-section">
            <h2>3. Honest and safe recipes</h2>
            <p>
              Others cook by your instructions, so quantities, preparation times and ingredients
              should be accurate.
            </p>
            <ul>
              <li>
                Point out common allergens, for example nuts, gluten, milk, eggs, soy or fish.
              </li>
              <li>
                Include important food safety notes, such as cooking times for meat, poultry and
                eggs.
              </li>
              <li>
                Only tag categories such as “vegetarian” or “gluten-free” if they truly apply.
              </li>
            </ul>
          </section>

          <section className="community-section">
            <h2>4. Images</h2>
            <ul>
              <li>Ideally show the finished dish, as it really looks.</li>
              <li>No images with nudity, violence or disturbing content.</li>
              <li>People may only appear if they have agreed to it.</li>
            </ul>
          </section>

          <section className="community-section">
            <h2>5. No spam and no advertising</h2>
            <ul>
              <li>No advertising for products, shops or other websites.</li>
              <li>No mass messages and no duplicate posts.</li>
              <li>No fake reviews or accounts.</li>
            </ul>
          </section>

          <section className="community-section">
            <h2>6. Your account</h2>
            <p>
              You are responsible for your account. Do not share your password and do not create
              accounts that impersonate someone else.
            </p>
          </section>

          <section className="community-section">
            <h2>7. Reporting violations</h2>
            <p>
              If you notice content that breaks these guidelines, write to us at
              [contact@example.com]. We review every report and treat it confidentially.
            </p>
          </section>

          <section className="community-section">
            <h2>8. What happens when rules are broken</h2>
            <p>Depending on how serious the violation is, we may:</p>
            <ul>
              <li>remove or hide content,</li>
              <li>issue a warning,</li>
              <li>suspend an account temporarily or delete it permanently.</li>
            </ul>
            <p>
              We try to make our decisions transparent. If you think we got it wrong, feel free to
              get in touch.
            </p>
          </section>

          <section className="community-section">
            <h2>9. Changes</h2>
            <p>
              We may update these guidelines as the platform evolves. The version published here
              applies.
            </p>
          </section>

          <p className="community-more">
            You can find information on how we handle your data in our{' '}
            <Link className="community-link" to="/privacy">
              Privacy Policy
            </Link>
            .
          </p>
        </article>
      </main>

      <footer className="community-footer">© mise · All rights reserved</footer>
    </div>
  );
}
