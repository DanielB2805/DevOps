import { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import './Profile.css';

/* Alle Werte kommen später aus der Datenbank. Jetzt bleiben sie leer. */
const profile = {
  name: '',
  bio: '',
  recipes: '',
  followers: '',
  following: '',
  likes: '',
  collections: '',
  notes: '',
};

const TABS = [
  {
    id: 'recipes',
    label: 'My recipes',
    count: profile.recipes,
    eyebrow: 'FROM YOUR KITCHEN',
    title: 'My recipes',
  },
  {
    id: 'likes',
    label: 'Likes',
    count: profile.likes,
    eyebrow: 'YOUR FAVOURITES',
    title: 'Liked recipes',
  },
  {
    id: 'collections',
    label: 'Collections',
    count: profile.collections,
    eyebrow: 'YOUR SHELVES',
    title: 'Collections',
  },
  {
    id: 'notes',
    label: 'Kitchen notes',
    count: profile.notes,
    eyebrow: 'YOUR NOTEBOOK',
    title: 'Kitchen notes',
  },
];

const STATS = [
  { label: 'Recipes', value: profile.recipes },
  { label: 'Followers', value: profile.followers },
  { label: 'Following', value: profile.following },
  { label: 'Recipe likes', value: profile.likes },
];

export default function Profile() {
  const [activeTab, setActiveTab] = useState('recipes');
  const tab = TABS.find((t) => t.id === activeTab);

  return (
    <div className="profile-layout">
      <Navbar />

      <main className="profile-page">
        {/* ---------- Titelbild + Name ---------- */}
        <section className="profile-cover" aria-label="Profile header">
          {/* Hier kommt später das Titelbild hin */}
          <div className="profile-cover-shade" />

          <div className="profile-cover-inner">
            <div className="profile-identity">
              <div className="profile-avatar-wrap">
                {/* Hier kommt später das Profilbild hin */}
                <div className="profile-avatar" />
                <button
                  type="button"
                  className="profile-avatar-camera"
                  aria-label="Change profile picture"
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
                  >
                    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                  </svg>
                </button>
              </div>

              <div className="profile-name-block">
                <h1 className="profile-name">{profile.name}</h1>
                <p className="profile-bio">{profile.bio}</p>
              </div>
            </div>

            <div className="profile-cover-actions">
              <button type="button" className="profile-button profile-button-light">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
                </svg>
                Upload new photo
              </button>
              <Link to="/settings/profile" className="profile-button profile-button-accent">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M4 20l4-1 11-11-3-3L5 16z" />
                </svg>
                Edit profile
              </Link>
              <button type="button" className="profile-button profile-button-light">
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="3" />
                  <path d="M19 12a7 7 0 00-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 00-2-1.2L14 3h-4l-.5 2.6a7 7 0 00-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 002 1.2L10 21h4l.5-2.6a7 7 0 002-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z" />
                </svg>
                Settings
              </button>
            </div>
          </div>
        </section>

        <div className="profile-content">
          {/* ---------- Statistik ---------- */}
          <div className="profile-stats-row">
            <dl className="profile-stats">
              {STATS.map((s) => (
                <div className="profile-stat" key={s.label}>
                  <dd className="profile-stat-value">{s.value}</dd>
                  <dt className="profile-stat-label">{s.label}</dt>
                </div>
              ))}
            </dl>

            {/* Hier kommen später die Abzeichen hin (z. B. "Early member") */}
            <div className="profile-badges" />
          </div>

          {/* ---------- Tabs ---------- */}
          <div className="profile-tabs" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={activeTab === t.id}
                className={`profile-tab ${activeTab === t.id ? 'is-active' : ''}`}
                onClick={() => setActiveTab(t.id)}
              >
                {t.label}
                {t.count !== '' && <span className="profile-tab-count">{t.count}</span>}
              </button>
            ))}
          </div>

          {/* ---------- Abschnitt ---------- */}
          <section className="profile-section" aria-labelledby="profile-section-title">
            <div className="profile-section-head">
              <div className="profile-heading">
                <p className="profile-eyebrow">{tab.eyebrow}</p>
                <h2 className="profile-section-title" id="profile-section-title">
                  {tab.title}
                </h2>
              </div>
              <Link to="/recipes/new" className="profile-create-link">
                Create new recipe →
              </Link>
            </div>

            {/* Hier kommen später die Rezeptkarten rein (Daten aus der Datenbank) */}
            <div className="profile-grid" />
          </section>

          {/* ---------- Hinweis-Box ---------- */}
          <aside className="profile-activity">
            <div>
              <p className="profile-activity-title">Your kitchen is growing</p>
              <p className="profile-activity-text">
                Three people cooked your recipes this week. Leave them a note?
              </p>
            </div>
            <button type="button" className="profile-button profile-button-outline">
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M6 16V11a6 6 0 0112 0v5l2 2H4zM10 20a2 2 0 004 0" />
              </svg>
              View activity
            </button>
          </aside>
        </div>
      </main>
    </div>
  );
}
