import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import RecipeCard from '../components/RecipeCard';
import { useAuth } from '../context/AuthContext';
import { getAllRecipes, getRecipes } from '../services/recipes';
import { likeRecipe, unlikeRecipe } from '../services/likes';
import './RecipeList.css';

const PAGE_SIZE = 12;
const SKELETON_COUNT = 6;
const CATEGORIES = ['All', 'Breakfast', 'Lunch', 'Dinner', 'Snacks', 'Dessert'];
const POPULAR = ['Vegetarian', 'Under 30 min', 'Beginner-friendly'];

// Home page (/): the newest recipes, open to everyone without a login (C-08).
// With `showAll` (/recipes) it lists every published recipe instead.
export default function RecipeList({ showAll = false }) {
  const [result, setResult] = useState(null); // null while loading, then { recipes } or { error }
  const [attempt, setAttempt] = useState(0);
  const [category, setCategory] = useState('All');
  const { user, status } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();
  const location = useLocation();
  const pendingLikes = useRef(new Set()); // recipe ids with a like request in flight

  // isLiked only comes back when a token is sent, so wait for the session restore
  // and load again when someone logs in or out
  useEffect(() => {
    if (status === 'loading') return undefined;
    let ignore = false; // drop responses that arrive after a newer request
    const load = showAll
      ? getAllRecipes()
      : getRecipes({ page: 1, limit: PAGE_SIZE }).then(({ items }) => items);
    load.then(
      (recipes) => !ignore && setResult({ recipes }),
      (error) => !ignore && setResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [attempt, showAll, status, userId]);

  const retry = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };

  const setLiked = (id, isLiked) =>
    setResult((current) =>
      current?.recipes
        ? { recipes: current.recipes.map((r) => (r.id === id ? { ...r, isLiked } : r)) }
        : current,
    );

  // Like button (B-15): guests go to sign up first, logged-in users see the change right away
  async function handleLike(recipe) {
    if (status !== 'authenticated') {
      navigate('/create', { state: { from: location } });
      return;
    }
    if (pendingLikes.current.has(recipe.id)) return; // ignore double clicks
    pendingLikes.current.add(recipe.id);

    const wasLiked = Boolean(recipe.isLiked);
    setLiked(recipe.id, !wasLiked);
    try {
      const { isLiked } = await (wasLiked ? unlikeRecipe(recipe.id) : likeRecipe(recipe.id));
      setLiked(recipe.id, isLiked);
    } catch {
      setLiked(recipe.id, wasLiked); // undo the click
    } finally {
      pendingLikes.current.delete(recipe.id);
    }
  }

  return (
    <>
      <Navbar />

      <main className="recipe-list-page">
        {/* Filterleiste */}
        <div className="recipe-list-filters">
          <div className="recipe-list-browse">
            <span className="recipe-list-browse-label">BROWSE</span>
            <div className="recipe-list-chips">
              {CATEGORIES.map((name) => (
                <button
                  key={name}
                  type="button"
                  className={`recipe-list-chip ${category === name ? 'is-active' : ''}`}
                  onClick={() => setCategory(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          </div>

          <div className="recipe-list-dropdowns">
            <button type="button" className="recipe-list-chip">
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
                <path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14" />
                <path d="M5 19c2-4 5-7 9-9" />
              </svg>
              Dietary
            </button>
            <button type="button" className="recipe-list-chip">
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
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              Cook time
            </button>
            <button type="button" className="recipe-list-chip">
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
                <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
                <circle cx="16" cy="7" r="2" />
                <circle cx="8" cy="17" r="2" />
              </svg>
              Difficulty
            </button>
          </div>
        </div>

        <p className="recipe-list-popular">
          <span className="recipe-list-popular-label">Popular:</span>
          {POPULAR.map((tag, i) => (
            <span key={tag}>
              <a href="#" className="recipe-list-tag">
                {tag}
              </a>
              {i < POPULAR.length - 1 && ' · '}
            </span>
          ))}
        </p>

        <section className="recipe-list-section" aria-labelledby="recipe-list-title">
          <div className="recipe-list-section-head">
            <header className="recipe-list-heading">
              <p className="recipe-list-eyebrow">
                {showAll ? 'Browse everything' : 'Loved right now'}
              </p>
              <h1 className="recipe-list-title" id="recipe-list-title">
                {showAll ? 'All recipes' : 'Trending in home kitchens'}
              </h1>
            </header>
            {showAll ? (
              <Link to="/" className="recipe-list-see-all">
                ← Back to trending
              </Link>
            ) : (
              <Link to="/recipes" className="recipe-list-see-all">
                See all recipes →
              </Link>
            )}
          </div>

          {!result && (
            <div className="recipe-list-grid" aria-busy="true" aria-label="Loading recipes">
              {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <div key={i} className="recipe-list-skeleton" />
              ))}
            </div>
          )}

          {result?.error && (
            <div className="recipe-list-state" role="alert">
              <h2>Recipes could not be loaded</h2>
              <p>Please check your connection and try again.</p>
              <button className="recipe-list-button" type="button" onClick={retry}>
                Try again
              </button>
            </div>
          )}

          {result?.recipes?.length === 0 && (
            <div className="recipe-list-state">
              <h2>No recipes yet</h2>
              <p>Be the first to share one.</p>
            </div>
          )}

          {result?.recipes?.length > 0 && (
            <div className="recipe-list-grid">
              {result.recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} onLike={handleLike} />
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
