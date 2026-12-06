import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import RecipeForm from './RecipeForm';
import { useAuth } from '../context/AuthContext';
import { getRecipe } from '../services/recipes';
import './RecipeForm.css';

// Edit recipe page (/recipes/:id/edit, C-18): loads the recipe and fills the form of C-11 to C-15.
// RequireAuth (App.jsx) makes sure someone is logged in before this page loads anything.
export default function RecipeEdit() {
  const { id } = useParams();
  const { user } = useAuth();
  const [result, setResult] = useState(null); // { id, recipe } or { id, error }
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let ignore = false;
    getRecipe(id).then(
      (recipe) => !ignore && setResult({ id, recipe }),
      (error) => !ignore && setResult({ id, error }),
    );
    return () => {
      ignore = true;
    };
  }, [id, attempt]);

  if (result?.id === id && result.recipe && result.recipe.author.id === user.id) {
    return <RecipeForm key={id} recipe={result.recipe} />;
  }

  let message;
  if (!result || result.id !== id) {
    message = <p aria-busy="true">Loading recipe…</p>;
  } else if (result.recipe || result.error?.status === 404) {
    // Someone else's recipe: the backend would answer 403 (public) or 404 (draft, private)
    message = (
      <>
        <h1>{result.recipe ? 'This is not your recipe' : 'Recipe not found'}</h1>
        <p>
          {result.recipe
            ? 'You can only edit recipes you wrote yourself.'
            : 'This recipe doesn’t exist or is no longer available.'}
        </p>
        <Link className="recipe-form-state-link" to={result.recipe ? `/recipes/${id}` : '/'}>
          {result.recipe ? 'Back to the recipe' : 'Back to all recipes'}
        </Link>
      </>
    );
  } else {
    message = (
      <>
        <h1>Recipe could not be loaded</h1>
        <p>Please check your connection and try again.</p>
        <button
          className="recipe-form-button recipe-form-button-primary"
          type="button"
          onClick={() => {
            setResult(null);
            setAttempt((n) => n + 1);
          }}
        >
          Try again
        </button>
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main className="recipe-form-page">
        <div className="recipe-form-state" role={result?.error ? 'alert' : undefined}>
          {message}
        </div>
      </main>
    </>
  );
}
