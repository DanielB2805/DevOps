import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import AccessibilitySettings from '../components/AccessibilitySettings';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';
import { getCategories } from '../services/categories';
import {
  deleteProfileImage,
  setDietPreferences,
  updateMe,
  uploadProfileImage,
} from '../services/users';
import './ProfileSettings.css';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const BIO_MAX = 500;
const NAME_MAX = 100;

// Limits from the backend (users.routes.js): avatar 2 MB, cover 5 MB
const IMAGES = {
  avatar: { field: 'avatarUrl', maxMB: 2, label: 'Profile photo' },
  cover: { field: 'coverUrl', maxMB: 5, label: 'Cover photo' },
};

// Edit profile page (/settings/profile, B-12). Changes go straight into the auth context,
// so the navbar shows them at once.
export default function ProfileSettings() {
  const { user } = useAuth(); // RequireAuth (App.jsx) guarantees a user

  return (
    <div className="settings-layout">
      <Navbar />

      <main className="settings-page">
        <header className="settings-header">
          <div>
            <p className="settings-eyebrow">YOUR ACCOUNT</p>
            <h1 className="settings-title">Edit profile</h1>
          </div>
          <Link className="settings-back" to="/profile">
            ← Back to your profile
          </Link>
        </header>

        <section className="settings-card" aria-labelledby="settings-photos">
          <h2 className="settings-card-title" id="settings-photos">
            Photos
          </h2>
          <ImageField kind="avatar" url={user.avatarUrl} name={user} />
          <ImageField kind="cover" url={user.coverUrl} />
        </section>

        {/* key: start over with the saved values after a new login */}
        <DetailsForm key={user.id} user={user} />

        <AccessibilitySettings />
      </main>
    </div>
  );
}

// Upload or remove the avatar or cover. The upload starts as soon as a file is picked.
function ImageField({ kind, url, name }) {
  const { updateUser } = useAuth();
  const { field, maxMB, label } = IMAGES[kind];
  const inputRef = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleFile(event) {
    const file = event.target.files[0];
    event.target.value = ''; // picking the same file again still triggers a change
    if (!file) return;

    // Same checks as the backend, so a wrong file fails without waiting for the upload
    if (!IMAGE_TYPES.includes(file.type)) {
      setError('Please choose a JPG, PNG or WebP image.');
      return;
    }
    if (file.size > maxMB * 1024 * 1024) {
      setError(`The image is too large. The maximum is ${maxMB} MB.`);
      return;
    }

    setError('');
    setBusy(true);
    try {
      updateUser(await uploadProfileImage(kind, file)); // { avatarUrl } or { coverUrl }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleRemove() {
    setError('');
    setBusy(true);
    try {
      await deleteProfileImage(kind);
      updateUser({ [field]: null });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  const inputId = `settings-${kind}`;

  return (
    <div className={`settings-image settings-image-${kind}`}>
      <div className="settings-image-preview">
        {/* key: a new upload gets a fresh image (and a fresh error state) */}
        <Preview key={url} url={url} kind={kind} name={name} />
      </div>

      <div className="settings-image-body">
        <p className="settings-label">{label}</p>
        <p className="settings-hint">JPG, PNG or WebP, up to {maxMB} MB.</p>
        <div className="settings-image-actions">
          <input
            ref={inputRef}
            id={inputId}
            className="settings-file-input"
            type="file"
            accept={IMAGE_TYPES.join(',')}
            onChange={handleFile}
            disabled={busy}
          />
          <button
            type="button"
            className="settings-button settings-button-light"
            onClick={() => inputRef.current.click()}
            disabled={busy}
          >
            {busy ? 'Saving…' : url ? 'Change' : 'Upload'}
          </button>
          {url && (
            <button
              type="button"
              className="settings-button settings-button-text"
              onClick={handleRemove}
              disabled={busy}
            >
              Remove
            </button>
          )}
        </div>
        {error && (
          <p className="settings-error" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}

function Preview({ url, kind, name }) {
  const [failed, setFailed] = useState(false);
  if (url && !failed) return <img src={url} alt="" onError={() => setFailed(true)} />;
  if (kind === 'avatar' && name) return `${name.firstName[0] ?? ''}${name.lastName[0] ?? ''}`;
  return null;
}

// First name, last name, bio and diet preferences, saved together
function DetailsForm({ user }) {
  const { updateUser } = useAuth();
  const [firstName, setFirstName] = useState(user.firstName);
  const [lastName, setLastName] = useState(user.lastName);
  const [bio, setBio] = useState(user.bio ?? '');
  const savedDietIds = (user.dietPreferences ?? []).map((c) => c.id);
  const [dietIds, setDietIds] = useState(savedDietIds);

  const [diets, setDiets] = useState(null); // null while loading, then { items } or { error }
  const [errors, setErrors] = useState({}); // field -> message
  const [formError, setFormError] = useState('');
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  // The chips are the diet categories from the database
  useEffect(() => {
    let ignore = false;
    getCategories().then(
      (items) => !ignore && setDiets({ items: items.filter((c) => c.type === 'diet') }),
      (error) => !ignore && setDiets({ error }),
    );
    return () => {
      ignore = true;
    };
  }, []);

  function toggleDiet(id) {
    setSaved(false);
    setDietIds((current) =>
      current.includes(id) ? current.filter((d) => d !== id) : [...current, id],
    );
  }

  function validate() {
    const next = {};
    if (!firstName.trim()) next.firstName = 'Please enter your first name.';
    else if (firstName.trim().length > NAME_MAX) next.firstName = `At most ${NAME_MAX} characters.`;
    if (!lastName.trim()) next.lastName = 'Please enter your last name.';
    else if (lastName.trim().length > NAME_MAX) next.lastName = `At most ${NAME_MAX} characters.`;
    if (bio.trim().length > BIO_MAX) next.bio = `At most ${BIO_MAX} characters.`;
    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSaved(false);
    setFormError('');
    const clientErrors = validate();
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(true);
    try {
      // PUT /users/me returns the whole CurrentUser, so the navbar and profile get the new names
      const updated = await updateMe({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        bio: bio.trim(),
      });
      updateUser(updated);
      const dietChanged =
        dietIds.length !== savedDietIds.length || dietIds.some((id) => !savedDietIds.includes(id));
      if (dietChanged) updateUser({ dietPreferences: await setDietPreferences(dietIds) });
      setSaved(true);
    } catch (err) {
      // Validation errors from the backend: { field, message } under the matching input
      const details = err.response?.data?.error?.details ?? [];
      const fieldErrors = Object.fromEntries(
        details.filter((d) => d.field).map((d) => [d.field, d.message]),
      );
      setErrors(fieldErrors);
      if (Object.keys(fieldErrors).length === 0) setFormError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  const change = (setter) => (event) => {
    setSaved(false);
    setter(event.target.value);
  };

  return (
    <form className="settings-card" onSubmit={handleSubmit} noValidate>
      <h2 className="settings-card-title">Details</h2>

      <div className="settings-row">
        <Field id="firstName" label="First name" error={errors.firstName}>
          <input
            id="firstName"
            className="settings-input"
            value={firstName}
            onChange={change(setFirstName)}
            maxLength={NAME_MAX}
            autoComplete="given-name"
            aria-invalid={Boolean(errors.firstName)}
          />
        </Field>
        <Field id="lastName" label="Last name" error={errors.lastName}>
          <input
            id="lastName"
            className="settings-input"
            value={lastName}
            onChange={change(setLastName)}
            maxLength={NAME_MAX}
            autoComplete="family-name"
            aria-invalid={Boolean(errors.lastName)}
          />
        </Field>
      </div>

      <Field id="bio" label="Bio" error={errors.bio} hint={`${bio.length} / ${BIO_MAX}`}>
        <textarea
          id="bio"
          className="settings-input settings-textarea"
          value={bio}
          onChange={change(setBio)}
          maxLength={BIO_MAX}
          rows={4}
          placeholder="A few words about you and your cooking"
          aria-invalid={Boolean(errors.bio)}
        />
      </Field>

      <div className="settings-field">
        <p className="settings-label">What do you like to cook?</p>
        {!diets && <p className="settings-hint">Loading…</p>}
        {diets?.error && (
          <p className="settings-hint">The diet preferences could not be loaded right now.</p>
        )}
        {diets?.items && (
          <div className="settings-chips">
            {diets.items.map((diet) => (
              <button
                key={diet.id}
                type="button"
                className={`settings-chip ${dietIds.includes(diet.id) ? 'is-active' : ''}`}
                onClick={() => toggleDiet(diet.id)}
                aria-pressed={dietIds.includes(diet.id)}
              >
                {diet.name}
              </button>
            ))}
          </div>
        )}
        {errors.categoryIds && <p className="settings-error">{errors.categoryIds}</p>}
      </div>

      {formError && (
        <p className="settings-error" role="alert">
          {formError}
        </p>
      )}

      <div className="settings-footer">
        <p className="settings-saved" role="status">
          {saved ? 'Saved' : ''}
        </p>
        <button type="submit" className="settings-button settings-button-accent" disabled={saving}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </form>
  );
}

function Field({ id, label, error, hint, children }) {
  return (
    <div className="settings-field">
      <div className="settings-label-row">
        <label className="settings-label" htmlFor={id}>
          {label}
        </label>
        {hint && <span className="settings-hint">{hint}</span>}
      </div>
      {children}
      {error && <p className="settings-error">{error}</p>}
    </div>
  );
}
