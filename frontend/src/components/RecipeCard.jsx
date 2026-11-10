import { useState } from 'react';
import { Link } from 'react-router-dom';
import heartIcon from '../assets/icons/heart.svg';
import heartFilledIcon from '../assets/icons/heart-filled.svg';
import './RecipeCard.css';

function formatMinutes(minutes) {
  if (minutes == null) return null;
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

const capitalize = (text) => (text ? text[0].toUpperCase() + text.slice(1) : null);

// Takes a RecipeCard object from docs/API.md.
// `dark` follows the page's dark mode toggle, like the other pages do.
// `onLike` is optional until the like button (B-15) exists; without it the heart is only shown.
export default function RecipeCard({ recipe, dark = false, onLike }) {
  const { id, title, coverUrl, totalMinutes, difficulty, author, isLiked } = recipe;
  const [imageFailed, setImageFailed] = useState(false);
  const meta = [formatMinutes(totalMinutes), capitalize(difficulty)].filter(Boolean).join(' · ');
  // Liked recipes show a filled heart (same shape as the Figma icon)
  const heart = <img src={isLiked ? heartFilledIcon : heartIcon} width="18" height="18" alt="" />;

  return (
    <article className={`recipe-card ${dark ? 'recipe-card-dark' : ''}`}>
      <Link className="recipe-card-link" to={`/recipes/${id}`}>
        <div className="recipe-card-image">
          {coverUrl && !imageFailed ? (
            <img src={coverUrl} alt={title} loading="lazy" onError={() => setImageFailed(true)} />
          ) : (
            <span className="recipe-card-placeholder">No photo yet</span>
          )}
        </div>

        <div className="recipe-card-info">
          <p className="recipe-card-author">
            {author.firstName} {author.lastName}
          </p>
          <h3 className="recipe-card-title" title={title}>
            {title}
          </h3>
          {meta && <p className="recipe-card-meta">{meta}</p>}
        </div>
      </Link>

      {onLike ? (
        <button
          type="button"
          className="recipe-card-favourite"
          onClick={() => onLike(recipe)}
          aria-pressed={Boolean(isLiked)}
          aria-label={isLiked ? 'Unlike recipe' : 'Like recipe'}
        >
          {heart}
        </button>
      ) : (
        <span className="recipe-card-favourite" aria-hidden="true">
          {heart}
        </span>
      )}
    </article>
  );
}
