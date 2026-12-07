import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Navbar from '../components/Navbar';
import ConfirmDialog from '../components/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { deleteRecipe, getRecipe } from '../services/recipes';
import { getErrorMessage } from '../services/api';
import { likeRecipe, unlikeRecipe } from '../services/likes';
import { capitalize, formatDate, formatIngredient, formatMinutes } from '../utils/recipeFormat';
import clockIcon from '../assets/icons/clock.svg';
import flameIcon from '../assets/icons/flame.svg';
import usersIcon from '../assets/icons/users.svg';
import heartIcon from '../assets/icons/heart-small.svg';
import heartFilledIcon from '../assets/icons/heart-filled-black.svg';
import shareIcon from '../assets/icons/share.svg';
import pencilIcon from '../assets/icons/pencil.svg';
import trashIcon from '../assets/icons/trash-dark.svg';
import checkboxIcon from '../assets/icons/checkbox.svg';
import checkboxCheckedIcon from '../assets/icons/checkbox-checked.svg';
import './RecipeDetail.css';

// Recipe detail page (/recipes/:id), open to everyone without a login (C-09).
export default function RecipeDetail() {
  const { id } = useParams();
  const [result, setResult] = useState(null); // { id, recipe } or { id, error }
  const [attempt, setAttempt] = useState(0);
  const { user, status } = useAuth();
  const userId = user?.id;

  // Drafts and private recipes are only sent with the author's token, so wait for the session
  // restore, and load again when someone logs in or out
  useEffect(() => {
    if (status === 'loading') return undefined;
    let ignore = false; // drop responses for an old id
    getRecipe(id).then(
      (recipe) => !ignore && setResult({ id, recipe }),
      (error) => !ignore && setResult({ id, error }),
    );
    return () => {
      ignore = true;
    };
  }, [id, attempt, status, userId]);

  const retry = () => {
    setResult(null);
    setAttempt((n) => n + 1);
  };

  let content;
  if (!result || result.id !== id) {
    content = (
      <div className="recipe-detail-state" aria-busy="true">
        Loading recipe…
      </div>
    );
  } else if (result.error?.status === 404) {
    content = (
      <div className="recipe-detail-state">
        <h1>Recipe not found</h1>
        <p>This recipe doesn’t exist or is no longer available.</p>
        <Link className="recipe-detail-link" to="/">
          Back to all recipes
        </Link>
      </div>
    );
  } else if (result.error) {
    content = (
      <div className="recipe-detail-state" role="alert">
        <h1>Recipe could not be loaded</h1>
        <p>Please check your connection and try again.</p>
        <button className="recipe-detail-button" type="button" onClick={retry}>
          Try again
        </button>
      </div>
    );
  } else {
    content = (
      <RecipeContent recipe={result.recipe} isAuthor={result.recipe.author.id === userId} />
    );
  }

  return (
    <>
      <Navbar />
      <main className="recipe-detail-page">{content}</main>
    </>
  );
}

function RecipeContent({ recipe, isAuthor }) {
  const { title, description, coverUrl, categories, author } = recipe;
  const [imageFailed, setImageFailed] = useState(false);

  // Meal and dish categories form the breadcrumb, diet categories become tags
  const breadcrumb = categories.filter((c) => c.type !== 'diet');
  const tags = [
    ...categories.filter((c) => c.type === 'diet').map((c) => c.name),
    formatMinutes(recipe.totalMinutes),
    capitalize(recipe.difficulty),
  ].filter(Boolean);

  const facts = [
    { label: 'Prep', value: formatMinutes(recipe.prepMinutes), icon: clockIcon },
    { label: 'Cook', value: formatMinutes(recipe.cookMinutes), icon: flameIcon },
    { label: 'Serves', value: recipe.servings, icon: usersIcon },
  ].filter((fact) => fact.value != null);

  return (
    <article>
      <header className="recipe-detail-header">
        {breadcrumb.length > 0 && (
          <p className="recipe-detail-breadcrumb">
            {breadcrumb.map((c, i) => (
              <span key={c.id}>
                {i > 0 && <span className="recipe-detail-breadcrumb-separator">/</span>}
                {c.name}
              </span>
            ))}
          </p>
        )}

        <div className="recipe-detail-title-copy">
          <h1 className="recipe-detail-title">{title}</h1>
          {description && <p className="recipe-detail-description">{description}</p>}
        </div>

        <div className="recipe-detail-byline">
          <div className="recipe-detail-author">
            <Avatar user={author} />
            <div>
              <p className="recipe-detail-author-name">
                <Link className="recipe-detail-author-link" to={`/users/${author.id}`}>
                  {author.firstName} {author.lastName}
                </Link>
              </p>
              <p className="recipe-detail-dates">{publishedText(recipe)}</p>
            </div>
          </div>

          <div className="recipe-detail-actions">
            {isAuthor && (
              <>
                <Link className="recipe-detail-pill" to={`/recipes/${recipe.id}/edit`}>
                  <img src={pencilIcon} width="17" height="17" alt="" />
                  Edit recipe
                </Link>
                <DeleteButton recipe={recipe} />
              </>
            )}
            <LikeButton key={recipe.id} recipe={recipe} />
            <ShareButton title={title} />
          </div>
        </div>
      </header>

      {coverUrl && !imageFailed && (
        <div className="recipe-detail-hero">
          <img src={coverUrl} alt={title} onError={() => setImageFailed(true)} />
        </div>
      )}

      <div className="recipe-detail-body">
        <aside className="recipe-detail-sidebar">
          {facts.length > 0 && (
            <dl className="recipe-detail-facts">
              {facts.map((fact) => (
                <div key={fact.label} className="recipe-detail-fact">
                  <img src={fact.icon} width="17" height="17" alt="" />
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          )}

          {tags.length > 0 && (
            <ul className="recipe-detail-tags">
              {tags.map((tag) => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
          )}

          <Ingredients sections={recipe.ingredientSections} />
        </aside>

        <div className="recipe-detail-main">
          <Method steps={recipe.steps} />

          {recipe.cookNote && (
            <aside className="recipe-detail-note">
              <p className="recipe-detail-note-label">{author.firstName}’s note</p>
              <p className="recipe-detail-note-text">{recipe.cookNote}</p>
            </aside>
          )}
        </div>
      </div>
    </article>
  );
}

// Delete with confirmation (C-19): only after "Delete" in the dialog, then back to the home page
function DeleteButton({ recipe }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState(null);

  const remove = async () => {
    setDeleting(true);
    setError(null);
    try {
      await deleteRecipe(recipe.id);
      navigate('/', { replace: true });
    } catch (err) {
      // 404: it is gone already (e.g. deleted in another tab), so the goal is reached
      if (err.status === 404) {
        navigate('/', { replace: true });
        return;
      }
      setError(`The recipe could not be deleted: ${getErrorMessage(err)}`);
      setDeleting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="recipe-detail-pill"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        <img src={trashIcon} width="17" height="17" alt="" />
        Delete
      </button>
      <ConfirmDialog
        open={open}
        title="Delete this recipe?"
        confirmLabel="Delete recipe"
        busyLabel="Deleting…"
        danger
        busy={deleting}
        error={error}
        onConfirm={remove}
        onCancel={() => setOpen(false)}
      >
        <p>
          “{recipe.title}” will be deleted for good, together with its likes and comments. This
          can’t be undone.
        </p>
      </ConfirmDialog>
    </>
  );
}

function publishedText({ publishedAt, updatedAt }) {
  if (!publishedAt) return 'Draft';
  const published = `Published ${formatDate(publishedAt)}`;
  // Only mention an update when it happened on a later day
  const updatedLater = formatDate(updatedAt) !== formatDate(publishedAt) && updatedAt > publishedAt;
  return updatedLater ? `${published} · Updated ${formatDate(updatedAt)}` : published;
}

// Like button (B-15): shows the change right away and takes the real count from the server.
// Guests see the count, and a click sends them to the login and back here afterwards.
function LikeButton({ recipe }) {
  const { status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [liked, setLiked] = useState({
    isLiked: Boolean(recipe.isLiked),
    likes: recipe.stats.likes,
  });
  const pending = useRef(false);

  const toggle = async () => {
    if (status !== 'authenticated') {
      navigate('/login', { state: { from: location } });
      return;
    }
    if (pending.current) return; // ignore double clicks
    pending.current = true;

    const before = liked;
    setLiked({ isLiked: !before.isLiked, likes: before.likes + (before.isLiked ? -1 : 1) });
    try {
      const result = await (before.isLiked ? unlikeRecipe(recipe.id) : likeRecipe(recipe.id));
      setLiked({ isLiked: result.isLiked, likes: result.likes });
    } catch {
      setLiked(before); // undo the click
    } finally {
      pending.current = false;
    }
  };

  return (
    <button
      type="button"
      className={`recipe-detail-pill ${liked.isLiked ? 'is-liked' : ''}`}
      onClick={toggle}
      aria-pressed={liked.isLiked}
      aria-label={`${liked.isLiked ? 'Unlike' : 'Like'} recipe, ${liked.likes} ${
        liked.likes === 1 ? 'like' : 'likes'
      }`}
    >
      <img src={liked.isLiked ? heartFilledIcon : heartIcon} width="17" height="17" alt="" />
      {liked.likes} {liked.likes === 1 ? 'like' : 'likes'}
    </button>
  );
}

// Phones and tablets get the device's share sheet; desktops copy the link
function ShareButton({ title }) {
  const [copied, setCopied] = useState(false);

  const share = async () => {
    const url = window.location.href;
    const isTouchDevice = window.matchMedia('(pointer: coarse)').matches;
    if (navigator.share && isTouchDevice) {
      try {
        await navigator.share({ title, url });
      } catch {
        // closing the share sheet is not an error
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', url); // clipboard blocked, e.g. on plain http
    }
  };

  return (
    <button type="button" className="recipe-detail-pill" onClick={share}>
      <img src={shareIcon} width="17" height="17" alt="" />
      <span aria-live="polite">{copied ? 'Link copied' : 'Share'}</span>
    </button>
  );
}

function Avatar({ user }) {
  const [failed, setFailed] = useState(false);
  return (
    <span className="recipe-detail-avatar">
      {user.avatarUrl && !failed ? (
        <img src={user.avatarUrl} alt="" onError={() => setFailed(true)} />
      ) : (
        `${user.firstName[0] ?? ''}${user.lastName[0] ?? ''}`
      )}
    </span>
  );
}

// Ingredients can be ticked off while cooking (only kept on this page)
function Ingredients({ sections }) {
  const [checked, setChecked] = useState(() => new Set());
  const toggle = (id) =>
    setChecked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <section className="recipe-detail-ingredients" aria-labelledby="ingredients-title">
      <h2 id="ingredients-title">Ingredients</h2>
      {sections.length === 0 && <p className="recipe-detail-empty">No ingredients listed.</p>}
      {sections.map((section) => (
        <div key={section.id ?? 'unsectioned'} className="recipe-detail-ingredient-section">
          {section.title && <h3>{section.title}</h3>}
          <ul>
            {section.ingredients.map((ingredient) => {
              const isChecked = checked.has(ingredient.id);
              return (
                <li key={ingredient.id}>
                  <button
                    type="button"
                    className={`recipe-detail-ingredient ${isChecked ? 'is-checked' : ''}`}
                    onClick={() => toggle(ingredient.id)}
                    aria-pressed={isChecked}
                  >
                    <img
                      src={isChecked ? checkboxCheckedIcon : checkboxIcon}
                      width="18"
                      height="18"
                      alt=""
                    />
                    <span>{formatIngredient(ingredient)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </section>
  );
}

// Clicking a step marks it as the one you are on (highlighted like step 1 in the design)
function Method({ steps }) {
  const [current, setCurrent] = useState(0);

  return (
    <section className="recipe-detail-method" aria-labelledby="method-title">
      <h2 id="method-title">Method</h2>
      {steps.length === 0 && <p className="recipe-detail-empty">No steps listed.</p>}
      <ol>
        {steps.map((step, index) => (
          <li key={step.id} className={index === current ? 'is-current' : ''}>
            <button
              type="button"
              className="recipe-detail-step-number"
              onClick={() => setCurrent(index)}
              aria-label={`Step ${index + 1}${index === current ? ' (current)' : ''}`}
            >
              {index + 1}
            </button>
            <div>
              {step.title && <h3>{step.title}</h3>}
              <p>{step.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
