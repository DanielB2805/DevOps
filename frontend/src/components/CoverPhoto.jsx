import { useRef } from 'react';
import { PHOTO_TYPES } from '../utils/coverPhoto';
import uploadIcon from '../assets/icons/upload.svg';
import trashIcon from '../assets/icons/trash-dark.svg';

// Cover photo card of the recipe form (C-15). Styles live in pages/RecipeForm.css.
// `previewUrl` is null while no photo is chosen; the form uploads the file when saving.
export default function CoverPhoto({
  previewUrl,
  error,
  disabled,
  onSelect,
  onRemove,
  onUnreadable,
}) {
  const input = useRef(null);
  const openPicker = () => input.current.click();

  const onChange = (event) => {
    const file = event.target.files[0];
    event.target.value = ''; // so the same file can be chosen again after removing it
    if (file) onSelect(file);
  };

  return (
    <section
      className="recipe-form-card recipe-form-card-small recipe-form-photo"
      aria-labelledby="photo-title"
    >
      <div className="recipe-form-photo-header">
        <h2 id="photo-title">Cover photo</h2>
        <p>Required</p>
      </div>

      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(',')}
        onChange={onChange}
        disabled={disabled}
        aria-label="Cover photo file"
        hidden
      />

      {previewUrl ? (
        <>
          <img
            className="recipe-form-photo-preview"
            src={previewUrl}
            alt="Preview of the cover"
            onError={onUnreadable}
          />
          <div className="recipe-form-photo-actions">
            <button
              type="button"
              className="recipe-form-button"
              onClick={openPicker}
              disabled={disabled}
            >
              <img src={uploadIcon} width="17" height="17" alt="" />
              Replace
            </button>
            <button
              type="button"
              className="recipe-form-button recipe-form-button-ghost"
              onClick={onRemove}
              disabled={disabled}
            >
              <img src={trashIcon} width="17" height="17" alt="" />
              Remove
            </button>
          </div>
        </>
      ) : (
        <button
          type="button"
          className={`recipe-form-photo-empty ${error ? 'has-error' : ''}`}
          onClick={openPicker}
          disabled={disabled}
        >
          <img src={uploadIcon} width="17" height="17" alt="" />
          <strong>Choose a photo</strong>
          <span>JPG, PNG or WebP, up to 5 MB</span>
        </button>
      )}

      {error && (
        <p className="recipe-form-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}
