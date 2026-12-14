import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import RecipeCard from '../components/RecipeCard';
import FilterMenu from '../components/FilterMenu';
import { useAuth } from '../context/AuthContext';
import { getRecipes } from '../services/recipes';
import { getCategories } from '../services/categories';
import { likeRecipe, unlikeRecipe } from '../services/likes';
import { capitalize } from '../utils/recipeFormat';
import {
  COOK_TIMES,
  DIFFICULTIES,
  hasFilters,
  readFilters,
  toApiParams,
  withFilters,
} from '../utils/recipeFilters';
import './RecipeList.css';

const PAGE_SIZE = 12;
const SKELETON_COUNT = 6;
// Chips on the left: only meals, one at a time. Diets are in the Dietary menu; dishes (e.g.
// Noodles) get no chip, so meal and dish can't be combined there.
const BROWSE_TYPES = ['meal'];

const leafIcon = (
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
    <path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14" />
    <path d="M5 19c2-4 5-7 9-9" />
  </svg>
);
const clockIcon = (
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
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </svg>
);
const slidersIcon = (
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
    <path d="M4 7h10M18 7h2M4 17h2M10 17h10" />
    <circle cx="16" cy="7" r="2" />
    <circle cx="8" cy="17" r="2" />
  </svg>
);

// Home page (/): the newest recipes, open to everyone without a login (C-08).
// With `showAll` (/recipes) it lists every published recipe, PAGE_SIZE at a time: "Load more"
// adds the next page under the grid (C-22).
// Search and filters (C-21) come from the URL, so they survive a reload and can be shared.
export default function RecipeList({ showAll = false }) {
  // { key, recipes, total, page } or { key, error }; page = the last page loaded so far
  const [loaded, setLoaded] = useState(null);
  const [more, setMore] = useState(null); // { key, error } while or after loading the next page
  const [attempt, setAttempt] = useState(0);
  const [categories, setCategories] = useState([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const { user, status } = useAuth();
  const userId = user?.id;
  const navigate = useNavigate();
  const location = useLocation();
  const pendingLikes = useRef(new Set()); // recipe ids with a like request in flight

  const filters = readFilters(searchParams);
  const filtered = hasFilters(filters);
  const apiKey = JSON.stringify(toApiParams(filters)); // changes only when the filters change
  // Results of other filters are never shown: until the new ones arrive, the page is loading
  const result = loaded?.key === apiKey ? loaded : null;

  useEffect(() => {
    let ignore = false;
    getCategories().then(
      (items) => !ignore && setCategories(items),
      () => {}, // without categories the chips are just missing; the list still works
    );
    return () => {
      ignore = true;
    };
  }, []);

  // isLiked only comes back when a token is sent, so wait for the session restore
  // and load again when someone logs in or out, or the filters change
  useEffect(() => {
    if (status === 'loading') return undefined;
    let ignore = false; // drop responses that arrive after a newer request
    // Always starts again at page 1, so new filters never mix with pages of the old ones
    getRecipes({ page: 1, limit: PAGE_SIZE, ...JSON.parse(apiKey) }).then(
      ({ items, total }) => {
        if (ignore) return;
        setLoaded({ key: apiKey, recipes: items, total, page: 1 });
        setMore(null);
      },
      (error) => !ignore && setLoaded({ key: apiKey, error }),
    );
    return () => {
      ignore = true;
    };
  }, [attempt, showAll, status, userId, apiKey]);

  const retry = () => {
    setLoaded(null);
    setAttempt((n) => n + 1);
  };

  const hasMore = showAll && result?.recipes && result.page * PAGE_SIZE < result.total;
  const moreNow = more?.key === apiKey ? more : null;
  const loadingMore = Boolean(moreNow && !moreNow.error);

  // Next page under the grid (C-22). Dropped when the filters change in the meantime, or when
  // the list was loaded again from page 1 (e.g. after logging in), so no page is skipped.
  async function loadMore() {
    if (!hasMore || loadingMore) return;
    const key = apiKey;
    const page = result.page + 1;
    setMore({ key, error: null });
    try {
      const { items, total } = await getRecipes({ page, limit: PAGE_SIZE, ...JSON.parse(key) });
      setLoaded((current) => {
        if (current?.key !== key || current.page !== page - 1) return current;
        // With sort by likes a recipe can move to the next page between two requests
        const known = new Set(current.recipes.map((r) => r.id));
        const recipes = [...current.recipes, ...items.filter((r) => !known.has(r.id))];
        return { ...current, recipes, total, page };
      });
      setMore((current) => (current?.key === key ? null : current));
    } catch (error) {
      setMore((current) => (current?.key === key ? { key, error } : current));
    }
  }

  // Filter clicks are new history entries, so the back button undoes them
  const changeFilters = (changes) => setSearchParams(withFilters(searchParams, changes));
  const clearFilters = () =>
    setSearchParams(
      withFilters(searchParams, { search: '', category: '', difficulty: '', maxTime: '' }),
    );

  const typeOf = (slug) => categories.find((c) => c.slug === slug)?.type;
  const isSelected = (slug) => filters.category.includes(slug);
  // Only diets add up. Choosing a meal (or All) keeps just the diets, so it replaces the other
  // meal and also drops categories without a chip (e.g. a dish from an old link): no filter
  // stays active that can't be seen.
  const dietsOnly = filters.category.filter((slug) => typeOf(slug) === 'diet');
  const toggleCategory = (category) => {
    const others =
      category.type === 'diet'
        ? filters.category.filter((slug) => slug !== category.slug)
        : dietsOnly;
    changeFilters({ category: isSelected(category.slug) ? others : [...others, category.slug] });
  };
  const browse = categories.filter((c) => BROWSE_TYPES.includes(c.type));
  const diets = categories.filter((c) => c.type === 'diet');
  const selectedDiets = diets.filter((c) => isSelected(c.slug));
  const allActive = !filters.category.some((slug) => typeOf(slug) !== 'diet');

  // Several difficulties add up (recipes with any of them). Always in the order easy, medium,
  // hard, so the same choice gives the same URL. All three are the same as none.
  const toggleDifficulty = (level) => {
    const chosen = filters.difficulty.includes(level)
      ? filters.difficulty.filter((d) => d !== level)
      : [...filters.difficulty, level];
    const next = DIFFICULTIES.filter((d) => chosen.includes(d));
    changeFilters({ difficulty: next.length === DIFFICULTIES.length ? [] : next });
  };

  const setLiked = (id, isLiked) =>
    setLoaded((current) =>
      current?.recipes
        ? { ...current, recipes: current.recipes.map((r) => (r.id === id ? { ...r, isLiked } : r)) }
        : current,
    );

  // Like button (B-15): guests log in first, logged-in users see the change right away
  async function handleLike(recipe) {
    if (status !== 'authenticated') {
      navigate('/login', { state: { from: location } });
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

  let eyebrow = showAll ? 'Browse everything' : 'Loved right now';
  let title = showAll ? 'All recipes' : 'Trending in home kitchens';
  if (filtered) {
    if (!result) eyebrow = 'Searching…';
    else if (result.error) eyebrow = 'Search';
    else eyebrow = `${result.total} ${result.total === 1 ? 'recipe' : 'recipes'} found`;
    title = filters.search ? `Results for “${filters.search}”` : 'Filtered recipes';
  }

  const popular = [
    categories.some((c) => c.slug === 'vegetarian') && {
      label: 'Vegetarian',
      active: isSelected('vegetarian'),
      apply: () => toggleCategory(categories.find((c) => c.slug === 'vegetarian')),
    },
    {
      label: 'Under 30 min',
      active: filters.maxTime === '30',
      apply: () => changeFilters({ maxTime: filters.maxTime === '30' ? '' : 30 }),
    },
    {
      label: 'Beginner-friendly',
      active: filters.difficulty.includes('easy'),
      apply: () => toggleDifficulty('easy'),
    },
  ].filter(Boolean);

  return (
    <>
      <Navbar />

      <main className="recipe-list-page">
        <div className="recipe-list-filters">
          <div className="recipe-list-browse">
            <span className="recipe-list-browse-label">BROWSE</span>
            <div className="recipe-list-chips">
              <button
                type="button"
                className={`recipe-list-chip ${allActive ? 'is-active' : ''}`}
                aria-pressed={allActive}
                onClick={() => changeFilters({ category: dietsOnly })}
              >
                All
              </button>
              {browse.map((category) => (
                <button
                  key={category.id}
                  type="button"
                  className={`recipe-list-chip ${isSelected(category.slug) ? 'is-active' : ''}`}
                  aria-pressed={isSelected(category.slug)}
                  onClick={() => toggleCategory(category)}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>

          <div className="recipe-list-dropdowns">
            <FilterMenu
              icon={leafIcon}
              label={selectedDiets.length ? `Dietary · ${selectedDiets.length}` : 'Dietary'}
              active={selectedDiets.length > 0}
            >
              {() =>
                diets.map((diet) => (
                  <button
                    key={diet.id}
                    type="button"
                    className="recipe-list-menu-option"
                    aria-pressed={isSelected(diet.slug)}
                    onClick={() => toggleCategory(diet)}
                  >
                    {diet.name}
                  </button>
                ))
              }
            </FilterMenu>
            <FilterMenu
              icon={clockIcon}
              label={filters.maxTime ? `≤ ${filters.maxTime} min` : 'Cook time'}
              active={Boolean(filters.maxTime)}
            >
              {(close) =>
                [['', 'Any time'], ...COOK_TIMES.map((m) => [String(m), `Up to ${m} min`])].map(
                  ([value, text]) => (
                    <button
                      key={text}
                      type="button"
                      className="recipe-list-menu-option"
                      aria-pressed={filters.maxTime === value}
                      onClick={() => {
                        changeFilters({ maxTime: value });
                        close();
                      }}
                    >
                      {text}
                    </button>
                  ),
                )
              }
            </FilterMenu>
            <FilterMenu
              icon={slidersIcon}
              label={
                filters.difficulty.length
                  ? DIFFICULTIES.filter((d) => filters.difficulty.includes(d))
                      .map(capitalize)
                      .join(' + ')
                  : 'Difficulty'
              }
              active={filters.difficulty.length > 0}
            >
              {/* Several can be chosen, so the menu stays open; "Any" clears and closes */}
              {(close) => (
                <>
                  <button
                    type="button"
                    className="recipe-list-menu-option"
                    aria-pressed={filters.difficulty.length === 0}
                    onClick={() => {
                      changeFilters({ difficulty: [] });
                      close();
                    }}
                  >
                    Any difficulty
                  </button>
                  {DIFFICULTIES.map((level) => (
                    <button
                      key={level}
                      type="button"
                      className="recipe-list-menu-option"
                      aria-pressed={filters.difficulty.includes(level)}
                      onClick={() => toggleDifficulty(level)}
                    >
                      {capitalize(level)}
                    </button>
                  ))}
                </>
              )}
            </FilterMenu>
          </div>
        </div>

        <p className="recipe-list-popular">
          <span className="recipe-list-popular-label">Popular:</span>
          {popular.map((tag, i) => (
            <span key={tag.label}>
              <button
                type="button"
                className={`recipe-list-tag ${tag.active ? 'is-active' : ''}`}
                aria-pressed={tag.active}
                onClick={tag.apply}
              >
                {tag.label}
              </button>
              {i < popular.length - 1 && ' · '}
            </span>
          ))}
        </p>

        <section className="recipe-list-section" aria-labelledby="recipe-list-title">
          <div className="recipe-list-section-head">
            <header className="recipe-list-heading">
              <p className="recipe-list-eyebrow" aria-live="polite">
                {eyebrow}
              </p>
              <h1 className="recipe-list-title" id="recipe-list-title">
                {title}
              </h1>
            </header>
            <div className="recipe-list-head-links">
              {filtered && (
                <button type="button" className="recipe-list-see-all" onClick={clearFilters}>
                  Clear filters
                </button>
              )}
              {/* The filters go along, so "see all" shows all results of the same search */}
              {showAll ? (
                <Link to={`/${location.search}`} className="recipe-list-see-all">
                  ← Back to trending
                </Link>
              ) : (
                <Link to={`/recipes${location.search}`} className="recipe-list-see-all">
                  See all recipes →
                </Link>
              )}
            </div>
          </div>

          {!result && (
            <div className="recipe-list-grid" aria-busy="true" aria-label="Loading recipes">
              {Array.from({ length: SKELETON_COUNT }, (_, i) => (
                <div key={i} className="recipe-list-skeleton" />
              ))}
            </div>
          )}

          {/* e.g. an old link with a category that no longer exists */}
          {result?.error?.response?.status === 400 && (
            <div className="recipe-list-state" role="alert">
              <h2>These filters don’t work</h2>
              <p>
                {result.error.response.data?.error?.details?.[0]?.message ??
                  'Some filters in this link are not valid.'}
              </p>
              <button className="recipe-list-button" type="button" onClick={clearFilters}>
                Clear filters
              </button>
            </div>
          )}

          {result?.error && result.error.response?.status !== 400 && (
            <div className="recipe-list-state" role="alert">
              <h2>Recipes could not be loaded</h2>
              <p>Please check your connection and try again.</p>
              <button className="recipe-list-button" type="button" onClick={retry}>
                Try again
              </button>
            </div>
          )}

          {result?.recipes?.length === 0 &&
            (filtered ? (
              <div className="recipe-list-state">
                <h2>No recipes found</h2>
                <p>Try a different search or fewer filters.</p>
                <button className="recipe-list-button" type="button" onClick={clearFilters}>
                  Clear filters
                </button>
              </div>
            ) : (
              <div className="recipe-list-state">
                <h2>No recipes yet</h2>
                <p>Be the first to share one.</p>
              </div>
            ))}

          {result?.recipes?.length > 0 && (
            <div className="recipe-list-grid">
              {result.recipes.map((recipe) => (
                <RecipeCard key={recipe.id} recipe={recipe} onLike={handleLike} />
              ))}
            </div>
          )}

          {showAll && result?.recipes?.length > 0 && (
            <div className="recipe-list-more">
              <p className="recipe-list-more-count" aria-live="polite">
                Showing {result.recipes.length} of {result.total}{' '}
                {result.total === 1 ? 'recipe' : 'recipes'}
              </p>
              {moreNow?.error && (
                <p className="recipe-list-more-error" role="alert">
                  More recipes could not be loaded. Please try again.
                </p>
              )}
              {hasMore && (
                <button
                  className="recipe-list-more-button"
                  type="button"
                  onClick={loadMore}
                  disabled={loadingMore}
                  aria-busy={loadingMore}
                >
                  {loadingMore ? 'Loading…' : moreNow?.error ? 'Try again' : 'Load more'}
                </button>
              )}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
