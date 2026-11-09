import { useEffect, useState } from 'react';
import RecipeCard from '../components/RecipeCard';
import { getRecipes } from '../services/recipes';
import './RecipeList.css';

const PAGE_SIZE = 12;
const SKELETON_COUNT = 6;

// Home page (/): all published recipes, open to everyone without a login (C-08).
export default function RecipeList() {
  const [result, setResult] = useState(null); // null while loading, then { recipes } or { error }
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false; // drop responses that arrive after a newer request
    getRecipes({ page: 1, limit: PAGE_SIZE }).then(
      ({ items }) => !ignore && setResult({ recipes: items }),
      (error) => !ignore && setResult({ error }),
    );
    return () => {
      ignore = true;
    };
  }, [attempt]);

  const retry = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };

  return (
    <main className="recipe-list-page">
      <section className="recipe-list-section" aria-labelledby="recipe-list-title">
        <header className="recipe-list-heading">
          <p className="recipe-list-eyebrow">Loved right now</p>
          <h1 className="recipe-list-title" id="recipe-list-title">
            Trending in home kitchens
          </h1>
        </header>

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
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
