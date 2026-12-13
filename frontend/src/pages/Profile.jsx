import { useEffect, useRef, useState } from 'react';
import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { getErrorMessage } from '../services/api';
import Navbar from '../components/Navbar';
import RecipeCard from '../components/RecipeCard';
import ConfirmDialog from '../components/ConfirmDialog';
import UserListDialog from '../components/UserListDialog';
import { deleteRecipe } from '../services/recipes';
import { useAuth } from '../context/AuthContext';
import {
  followUser,
  getAllLikedRecipes,
  getAllUserDrafts,
  getAllUserRecipes,
  getUserProfile,
  unfollowUser,
  uploadProfileImage,
} from '../services/users';
import { likeRecipe, unlikeRecipe } from '../services/likes';
import { formatDate } from '../utils/recipeFormat';
import './Profile.css';

const SKELETON_COUNT = 3;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const COVER_MAX_MB = 5; // backend limit for the cover (users.routes.js)

// /profile: your own profile (login required, see App.jsx).
// /users/:id: anyone's public profile (B-11), open to guests. Your own id redirects to /profile.
export default function Profile() {
  const { id: routeId } = useParams();
  const { user, status } = useAuth();

  if (routeId && status === 'authenticated' && routeId === user.id) {
    return <Navigate to="/profile" replace />;
  }

  const profileId = routeId ?? user.id; // without :id, RequireAuth guarantees a user
  return <ProfilePage key={profileId} profileId={profileId} isOwn={!routeId} />;
}

function ProfilePage({ profileId, isOwn }) {
  const { user, status } = useAuth();
  const viewerId = user?.id;
  // isFollowing, isLiked and private recipes depend on the token, so wait for the session restore
  const ready = status !== 'loading';
  const navigate = useNavigate();
  const location = useLocation();

  const tabs = isOwn
    ? [
        { id: 'recipes', label: 'My recipes', eyebrow: 'FROM YOUR KITCHEN', title: 'My recipes' },
        { id: 'liked', label: 'My likes', eyebrow: 'YOUR FAVOURITES', title: 'Liked recipes' },
      ]
    : [{ id: 'recipes', label: 'Recipes', eyebrow: 'FROM THEIR KITCHEN', title: 'Recipes' }];
  // The open tab lives in the URL (B-13: /profile?tab=liked), so "My favorites" can link to it
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = tabs.find((t) => t.id === searchParams.get('tab')) ?? tabs[0];
  const activeTab = tab.id;
  const setActiveTab = (id) =>
    setSearchParams(id === 'recipes' ? {} : { tab: id }, { replace: true });

  // Header, counters, badges and isFollowing: GET /users/:id.
  // `profileRefresh` reloads it quietly (no loading state), so the counters stay current.
  const [profileResult, setProfileResult] = useState(null); // null while loading, then { profile } or { error }
  const [profileAttempt, setProfileAttempt] = useState(0);
  const [profileRefresh, setProfileRefresh] = useState(0);
  const refreshProfile = () => setProfileRefresh((n) => n + 1);

  useEffect(() => {
    if (!ready) return undefined;
    let ignore = false;
    getUserProfile(profileId).then(
      (profile) => !ignore && setProfileResult({ profile }),
      // a failed quiet refresh keeps the numbers that are already shown
      (error) => !ignore && setProfileResult((current) => (current?.profile ? current : { error })),
    );
    return () => {
      ignore = true;
    };
  }, [profileId, profileAttempt, profileRefresh, ready, viewerId]);

  // Likes and follows by other people: reload the counters when you come back to the tab
  useEffect(() => {
    const onVisible = () => document.visibilityState === 'visible' && refreshProfile();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  // Recipes tab: GET /users/:id/recipes (your own private recipes are included)
  const [ownResult, setOwnResult] = useState(null); // null while loading, then { recipes } or { error }
  const [ownAttempt, setOwnAttempt] = useState(0);

  useEffect(() => {
    if (!ready) return undefined;
    let ignore = false;
    getAllUserRecipes(profileId).then(
      (recipes) => !ignore && setOwnResult({ recipes }),
      (error) => !ignore && setOwnResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [profileId, ownAttempt, ready, viewerId]);

  // Your drafts (only on your own profile): GET /users/:id/recipes?status=draft
  const [draftsResult, setDraftsResult] = useState(null); // null while loading, then { recipes } or { error }
  const [draftsAttempt, setDraftsAttempt] = useState(0);

  useEffect(() => {
    if (!isOwn) return undefined;
    let ignore = false;
    getAllUserDrafts(profileId).then(
      (recipes) => !ignore && setDraftsResult({ recipes }),
      (error) => !ignore && setDraftsResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [isOwn, profileId, draftsAttempt]);

  // Followers / following list in a dialog: 'followers' | 'following' | null (closed)
  const [followList, setFollowList] = useState(null);

  // Delete (B-14): the recipe waiting for confirmation, plus the dialog's state
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  // "My likes" tab, only on your own profile: GET /users/me/liked
  const [likedResult, setLikedResult] = useState(null); // null while loading, then { recipes } or { error }
  const [likedAttempt, setLikedAttempt] = useState(0);
  const pendingLikes = useRef(new Set()); // recipe ids with a like request in flight
  const pendingFollow = useRef(false);

  useEffect(() => {
    if (!isOwn) return undefined;
    let ignore = false;
    getAllLikedRecipes().then(
      (recipes) => !ignore && setLikedResult({ recipes }),
      (error) => !ignore && setLikedResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [isOwn, likedAttempt]);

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

  const retryDrafts = () => {
    setDraftsResult(null);
    setDraftsAttempt((n) => n + 1);
  };

  // Takes a deleted recipe out of every list on the page, without a reload
  function removeEverywhere(id) {
    const without = (current) =>
      current?.recipes ? { recipes: current.recipes.filter((r) => r.id !== id) } : current;
    setOwnResult(without);
    setDraftsResult(without);
    setLikedResult(without);
  }

  function askDelete(recipe) {
    setDeleteError(null);
    setToDelete(recipe);
  }

  async function confirmDelete() {
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteRecipe(toDelete.id);
      removeEverywhere(toDelete.id);
      setToDelete(null);
      refreshProfile(); // the recipe count and "Likes received" go down
    } catch (err) {
      // 404: it is gone already (e.g. deleted in another tab), so the goal is reached
      if (err.status === 404) {
        removeEverywhere(toDelete.id);
        setToDelete(null);
      } else {
        setDeleteError(`The recipe could not be deleted: ${getErrorMessage(err)}`);
      }
    } finally {
      setDeleting(false);
    }
  }

  const goToLogin = () => navigate('/login', { state: { from: location } });

  // Keeps both tabs in sync: the heart in the recipes tab changes, and the recipe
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

  // Heart on a card: shown right away, undone if the request fails.
  // Afterwards the counters are reloaded ("Likes received" changes when the recipe is from this profile).
  async function handleLike(recipe) {
    if (status !== 'authenticated') return goToLogin();
    if (pendingLikes.current.has(recipe.id)) return; // ignore double clicks
    pendingLikes.current.add(recipe.id);

    const wasLiked = Boolean(recipe.isLiked);
    applyLike(recipe, !wasLiked);
    try {
      await (wasLiked ? unlikeRecipe(recipe.id) : likeRecipe(recipe.id));
      refreshProfile();
    } catch {
      applyLike(recipe, wasLiked);
    } finally {
      pendingLikes.current.delete(recipe.id);
    }
  }

  // Follow button (other people's profiles): the button and the follower count change right away
  function setFollowing(isFollowing) {
    setProfileResult((current) => {
      if (!current?.profile || current.profile.isFollowing === isFollowing) return current;
      const { stats } = current.profile;
      const followers = stats.followers + (isFollowing ? 1 : -1);
      return { profile: { ...current.profile, isFollowing, stats: { ...stats, followers } } };
    });
  }

  async function handleFollow() {
    if (status !== 'authenticated') return goToLogin();
    if (pendingFollow.current) return;
    pendingFollow.current = true;

    const wasFollowing = Boolean(profileResult.profile.isFollowing);
    setFollowing(!wasFollowing);
    try {
      await (wasFollowing ? unfollowUser(profileId) : followUser(profileId));
      refreshProfile();
    } catch {
      setFollowing(wasFollowing);
    } finally {
      pendingFollow.current = false;
    }
  }

  // B-11: a user that doesn't exist
  if (profileResult?.error?.status === 404) {
    return (
      <div className="profile-layout">
        <Navbar />
        <main className="profile-page">
          <div className="profile-state profile-state-top">
            <h2>User not found</h2>
            <p>This profile doesn’t exist or is no longer available.</p>
            <Link className="profile-state-button" to="/">
              Back to all recipes
            </Link>
          </div>
        </main>
      </div>
    );
  }

  const profile = profileResult?.profile;
  const counts = profile?.stats;
  const tabCounts = { recipes: ownResult?.recipes?.length, liked: likedResult?.recipes?.length };
  // "Likes received" = likes other people gave this user's recipes; "Liked" = recipes you
  // liked yourself (private, so only on your own profile)
  const stats = [
    { label: 'Recipes', value: counts?.recipes },
    { label: 'Followers', value: counts?.followers, list: 'followers' },
    { label: 'Following', value: counts?.following, list: 'following' },
    { label: 'Likes received', value: counts?.likesReceived },
    ...(isOwn ? [{ label: 'Liked', value: likedResult?.recipes?.length }] : []),
  ];
  const recipesTitle = !isOwn && profile ? `${profile.firstName}’s recipes` : tab.title;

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
                {isOwn && (
                  <Link
                    to="/settings/profile"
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
                  </Link>
                )}
              </div>

              <div className="profile-name-block">
                <h1 className="profile-name">
                  {profile ? `${profile.firstName} ${profile.lastName}` : ''}
                </h1>
                {profile?.bio && <p className="profile-bio">{profile.bio}</p>}
                {profile?.createdAt && (
                  <p className="profile-joined">Member since {formatDate(profile.createdAt)}</p>
                )}
              </div>
            </div>

            <div className="profile-cover-actions">
              {isOwn ? (
                <>
                  <CoverUploadButton onUploaded={refreshProfile} />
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
                </>
              ) : (
                profile && (
                  <button
                    type="button"
                    className={`profile-button ${
                      profile.isFollowing ? 'profile-button-light' : 'profile-button-accent'
                    }`}
                    onClick={handleFollow}
                    aria-pressed={Boolean(profile.isFollowing)}
                  >
                    {profile.isFollowing ? 'Following' : 'Follow'}
                  </button>
                )
              )}
            </div>
          </div>
        </section>

        <div className="profile-content">
          {/* ---------- Statistik ---------- */}
          <div className="profile-stats-row">
            <dl className="profile-stats">
              {stats.map((s) => (
                <div className="profile-stat" key={s.label}>
                  <dd className="profile-stat-value">
                    {/* Followers and following open the list of people */}
                    {s.list && s.value != null ? (
                      <button
                        type="button"
                        className="profile-stat-button"
                        onClick={() => setFollowList(s.list)}
                        aria-label={`Show ${s.label.toLowerCase()} (${s.value})`}
                      >
                        {s.value}
                      </button>
                    ) : (
                      (s.value ?? '')
                    )}
                  </dd>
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
            {tabs.map((t) => (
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
                  {activeTab === 'recipes' ? recipesTitle : tab.title}
                </h2>
              </div>
              {isOwn && (
                <Link to="/recipes/new" className="profile-create-link">
                  Create new recipe →
                </Link>
              )}
            </div>

            {activeTab === 'recipes' && (
              <RecipeGrid
                result={ownResult}
                onRetry={retryOwn}
                onLike={handleLike}
                onDelete={isOwn ? askDelete : undefined}
                label={isOwn ? 'your recipes' : 'recipes'}
                empty={
                  isOwn ? (
                    <>
                      <h3>No recipes yet</h3>
                      <p>Share your first recipe with the community.</p>
                      <Link className="profile-state-button" to="/recipes/new">
                        Create a recipe
                      </Link>
                    </>
                  ) : (
                    <>
                      <h3>No recipes yet</h3>
                      <p>
                        {profile
                          ? `${profile.firstName} hasn’t shared a recipe yet.`
                          : 'No recipes shared yet.'}
                      </p>
                    </>
                  )
                }
              />
            )}

            {/* Drafts are only visible to you; they appear once you have one */}
            {activeTab === 'recipes' && isOwn && draftsResult?.recipes?.length > 0 && (
              <div className="profile-drafts">
                <h3 className="profile-drafts-title">
                  Drafts <span className="profile-tab-count">{draftsResult.recipes.length}</span>
                </h3>
                <p className="profile-drafts-text">
                  Only you can see these until you publish them.
                </p>
                <RecipeGrid
                  result={draftsResult}
                  onRetry={retryDrafts}
                  onDelete={askDelete}
                  label="drafts"
                  empty={null}
                />
              </div>
            )}
            {activeTab === 'recipes' && isOwn && draftsResult?.error && (
              <div className="profile-state" role="alert">
                <p>Your drafts could not be loaded.</p>
                <button className="profile-state-button" type="button" onClick={retryDrafts}>
                  Try again
                </button>
              </div>
            )}

            {activeTab === 'liked' && (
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

        <UserListDialog
          userId={profileId}
          direction={followList}
          title={followList === 'following' ? 'Following' : 'Followers'}
          onClose={() => {
            setFollowList(null);
            refreshProfile(); // you may have followed someone in the meantime
          }}
        />

        <ConfirmDialog
          open={Boolean(toDelete)}
          title="Delete this recipe?"
          confirmLabel="Delete recipe"
          busyLabel="Deleting…"
          danger
          busy={deleting}
          error={deleteError}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        >
          <p>
            “{toDelete?.title}” will be deleted for good, together with its likes and comments. This
            can’t be undone.
          </p>
        </ConfirmDialog>
      </main>
    </div>
  );
}

// Recipe cards of one tab, with loading, error and empty states.
// With `onDelete` (your own recipes) every card gets Edit and Delete buttons underneath.
function RecipeGrid({ result, onRetry, onLike, onDelete, label, empty }) {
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
      {result.recipes.map((recipe) =>
        onDelete ? (
          <div key={recipe.id} className="profile-card">
            <RecipeCard recipe={recipe} onLike={onLike} />
            <div className="profile-card-actions">
              {!recipe.publishedAt && <span className="profile-card-badge">Draft</span>}
              {recipe.publishedAt && recipe.visibility === 'private' && (
                <span className="profile-card-badge">Private</span>
              )}
              <Link className="profile-card-action" to={`/recipes/${recipe.id}/edit`}>
                Edit
              </Link>
              <button
                type="button"
                className="profile-card-action profile-card-action-danger"
                onClick={() => onDelete(recipe)}
              >
                Delete
              </button>
            </div>
          </div>
        ) : (
          <RecipeCard key={recipe.id} recipe={recipe} onLike={onLike} />
        ),
      )}
    </div>
  );
}

// "Change cover": picks an image and uploads it straight away (POST /users/me/cover).
// Everything else about the profile is changed on the settings page ("Edit profile").
function CoverUploadButton({ onUploaded }) {
  const { updateUser } = useAuth();
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(event) {
    const file = event.target.files[0];
    event.target.value = ''; // picking the same file again still triggers a change
    if (!file) return;
    // Same checks as the backend, so a wrong file fails without waiting for the upload
    if (!IMAGE_TYPES.includes(file.type))
      return setError('Please choose a JPG, PNG or WebP image.');
    if (file.size > COVER_MAX_MB * 1024 * 1024) {
      return setError(`The image is too large. The maximum is ${COVER_MAX_MB} MB.`);
    }

    setError('');
    setBusy(true);
    try {
      updateUser(await uploadProfileImage('cover', file)); // { coverUrl }
      onUploaded();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="profile-cover-upload">
      <input
        ref={input}
        className="profile-file-input"
        type="file"
        accept={IMAGE_TYPES.join(',')}
        onChange={handleFile}
        tabIndex={-1}
        aria-hidden="true"
      />
      <button
        type="button"
        className="profile-button profile-button-light"
        onClick={() => input.current.click()}
        disabled={busy}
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
          <path d="M12 16V4M7 9l5-5 5 5M5 20h14" />
        </svg>
        {busy ? 'Uploading…' : 'Change cover'}
      </button>
      {error && (
        <p className="profile-cover-error" role="alert">
          {error}
        </p>
      )}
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
