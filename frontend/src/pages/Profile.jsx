import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import RecipeCard from '../components/RecipeCard';
import { useAuth } from '../context/AuthContext';
import { getAllLikedRecipes, getAllUserRecipes, getUserProfile } from '../services/users';
import { likeRecipe, unlikeRecipe } from '../services/likes';
import './Profile.css';

const SKELETON_COUNT = 3;

const TABS = [
  { id: 'recipes', label: 'My recipes', eyebrow: 'FROM YOUR KITCHEN', title: 'My recipes' },
  { id: 'likes', label: 'My likes', eyebrow: 'YOUR FAVOURITES', title: 'Liked recipes' },
];

// Own profile page (/profile, login required). All data comes from the database.
export default function Profile() {
  const { user } = useAuth();
  const userId = user.id; // RequireAuth only renders this page for logged-in users
  const [activeTab, setActiveTab] = useState('recipes');
  const tab = TABS.find((t) => t.id === activeTab);

  // Header, counters and badges: GET /users/:id
  const [profileResult, setProfileResult] = useState(null); // null while loading, then { profile } or { error }
  const [profileAttempt, setProfileAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    getUserProfile(userId).then(
      (profile) => !ignore && setProfileResult({ profile }),
      (error) => !ignore && setProfileResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [userId, profileAttempt]);

  // "My recipes" tab: GET /users/:id/recipes (published, including your private ones)
  const [ownResult, setOwnResult] = useState(null); // null while loading, then { recipes } or { error }
  const [ownAttempt, setOwnAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    getAllUserRecipes(userId).then(
      (recipes) => !ignore && setOwnResult({ recipes }),
      (error) => !ignore && setOwnResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [userId, ownAttempt]);

  // "My likes" tab: GET /users/me/liked. Both tabs load right away, so they can show their counts.
  const [likedResult, setLikedResult] = useState(null); // null while loading, then { recipes } or { error }
  const [likedAttempt, setLikedAttempt] = useState(0);
  const pendingLikes = useRef(new Set()); // recipe ids with a like request in flight

  useEffect(() => {
    let ignore = false;
    getAllLikedRecipes().then(
      (recipes) => !ignore && setLikedResult({ recipes }),
      (error) => !ignore && setLikedResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [userId, likedAttempt]);

  const retryProfile = () => {
    setProfileResult(null);
    setProfileAttempt((n) => n + 1);
  };

  const retryOwn = () => {
    setOwnResult(null);
    setOwnAttempt((n) => n + 1);
  };

  const retryLiked = () => {
    setLikedResult(null);
    setLikedAttempt((n) => n + 1);
  };

  // Keeps both tabs in sync: the heart in "My recipes" changes, and the recipe
  // is added to or removed from "My likes" (newly liked recipes go to the top)
  function applyLike(recipe, isLiked) {
    setOwnResult((current) =>
      current?.recipes
        ? { recipes: current.recipes.map((r) => (r.id === recipe.id ? { ...r, isLiked } : r)) }
        : current,
    );
    setLikedResult((current) => {
      if (!current?.recipes) return current;
      const others = current.recipes.filter((r) => r.id !== recipe.id);
      return { recipes: isLiked ? [{ ...recipe, isLiked: true }, ...others] : others };
    });
  }

  // Heart on a card in either tab: shown right away, undone if the request fails
  async function handleLike(recipe) {
    if (pendingLikes.current.has(recipe.id)) return; // ignore double clicks
    pendingLikes.current.add(recipe.id);

    const wasLiked = Boolean(recipe.isLiked);
    applyLike(recipe, !wasLiked);
    try {
      await (wasLiked ? unlikeRecipe(recipe.id) : likeRecipe(recipe.id));
    } catch {
      applyLike(recipe, wasLiked);
    } finally {
      pendingLikes.current.delete(recipe.id);
    }
  }

  const profile = profileResult?.profile;
  const counts = profile?.stats;
  const tabCounts = { recipes: ownResult?.recipes?.length, likes: likedResult?.recipes?.length };
  const stats = [
    { label: 'Recipes', value: counts?.recipes },
    { label: 'Followers', value: counts?.followers },
    { label: 'Following', value: counts?.following },
    { label: 'Recipe likes', value: counts?.likesReceived },
  ];

  return (
    <div className="profile-layout">
      <Navbar />

      <main className="profile-page">
        {profileResult?.error && (
          <div className="profile-state profile-state-top" role="alert">
            <h2>Profile could not be loaded</h2>
            <p>Please check your connection and try again.</p>
            <button className="profile-state-button" type="button" onClick={retryProfile}>
              Try again
            </button>
          </div>
        )}

        {/* ---------- Titelbild + Name ---------- */}
        <section className="profile-cover" aria-label="Profile header" aria-busy={!profileResult}>
          {profile?.coverUrl && <CoverImage key={profile.coverUrl} url={profile.coverUrl} />}
          <div className="profile-cover-shade" />

          <div className="profile-cover-inner">
            <div className="profile-identity">
              <div className="profile-avatar-wrap">
                <Avatar key={profile?.avatarUrl} profile={profile} />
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
                <h1 className="profile-name">
                  {profile ? `${profile.firstName} ${profile.lastName}` : ''}
                </h1>
                {profile?.bio && <p className="profile-bio">{profile.bio}</p>}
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
              {stats.map((s) => (
                <div className="profile-stat" key={s.label}>
                  <dd className="profile-stat-value">{s.value ?? ''}</dd>
                  <dt className="profile-stat-label">{s.label}</dt>
                </div>
              ))}
            </dl>

            {profile?.badges?.length > 0 && (
              <ul className="profile-badges" aria-label="Badges">
                {profile.badges.map((badge) => (
                  <li key={badge.id} className="profile-badge" title={badge.description ?? ''}>
                    {badge.name}
                  </li>
                ))}
              </ul>
            )}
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
                {tabCounts[t.id] != null && (
                  <span className="profile-tab-count">{tabCounts[t.id]}</span>
                )}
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

            {activeTab === 'recipes' && (
              <RecipeGrid
                result={ownResult}
                onRetry={retryOwn}
                onLike={handleLike}
                label="your recipes"
                empty={
                  <>
                    <h3>No recipes yet</h3>
                    <p>Share your first recipe with the community.</p>
                    <Link className="profile-state-button" to="/recipes/new">
                      Create a recipe
                    </Link>
                  </>
                }
              />
            )}

            {activeTab === 'likes' && (
              <RecipeGrid
                result={likedResult}
                onRetry={retryLiked}
                onLike={handleLike}
                label="liked recipes"
                empty={
                  <>
                    <h3>No liked recipes yet</h3>
                    <p>Tap the heart on a recipe to save it here.</p>
                    <Link className="profile-state-button" to="/">
                      Discover recipes
                    </Link>
                  </>
                }
              />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}

// Recipe cards of one tab, with loading, error and empty states
function RecipeGrid({ result, onRetry, onLike, label, empty }) {
  if (!result) {
    return (
      <div className="profile-grid" aria-busy="true" aria-label={`Loading ${label}`}>
        {Array.from({ length: SKELETON_COUNT }, (_, i) => (
          <div key={i} className="profile-skeleton" />
        ))}
      </div>
    );
  }

  if (result.error) {
    return (
      <div className="profile-state" role="alert">
        <h3>{`${label[0].toUpperCase()}${label.slice(1)} could not be loaded`}</h3>
        <p>Please check your connection and try again.</p>
        <button className="profile-state-button" type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    );
  }

  if (result.recipes.length === 0) {
    return <div className="profile-state">{empty}</div>;
  }

  return (
    <div className="profile-grid">
      {result.recipes.map((recipe) => (
        <RecipeCard key={recipe.id} recipe={recipe} onLike={onLike} />
      ))}
    </div>
  );
}

function CoverImage({ url }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null; // keep the plain cover color
  return <img className="profile-cover-img" src={url} alt="" onError={() => setFailed(true)} />;
}

// Profile picture, or the initials when there is none
function Avatar({ profile }) {
  const [failed, setFailed] = useState(false);
  const initials = profile ? `${profile.firstName[0] ?? ''}${profile.lastName[0] ?? ''}` : '';

  return (
    <div className="profile-avatar">
      {profile?.avatarUrl && !failed ? (
        <img src={profile.avatarUrl} alt="" onError={() => setFailed(true)} />
      ) : (
        initials
      )}
    </div>
  );
}
