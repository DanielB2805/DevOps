import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import { getCategories } from '../services/categories';
import { createRecipe } from '../services/recipes';
import { getErrorMessage } from '../services/api';
import checkIcon from '../assets/icons/check.svg';
import './RecipeForm.css';

const CATEGORY_GROUPS = [
  { type: 'meal', label: 'Meal' },
  { type: 'diet', label: 'Dietary' },
  { type: 'dish', label: 'Dish' },
];

// Human-readable names for fields the server can complain about but that have no input yet
const FIELD_NAMES = {
  coverUrl: 'Cover photo',
  ingredientSections: 'Ingredients',
  steps: 'Steps',
};

const EMPTY_FORM = {
  title: '',
  description: '',
  prepMinutes: '',
  cookMinutes: '',
  servings: '',
  difficulty: '',
  cookNote: '',
  visibility: 'public',
  allowComments: true,
  categoryIds: [],
};

const toNumber = (value) => (value === '' ? null : Number(value));

// Same rules as the backend (docs/API.md, POST /recipes), so most mistakes show up before sending
function validate(form, publish) {
  const errors = {};
  if (!form.title.trim()) errors.title = 'Title is required';
  else if (form.title.trim().length > 150) errors.title = 'At most 150 characters';

  const numbers = [
    ['prepMinutes', 0],
    ['cookMinutes', 0],
    ['servings', 1],
  ];
  for (const [field, min] of numbers) {
    const value = form[field];
    if (value === '') {
      if (publish) errors[field] = 'Required to publish';
    } else if (!Number.isInteger(Number(value)) || Number(value) < min) {
      errors[field] =
        min === 0 ? 'Enter whole minutes (0 or more)' : 'Enter a whole number (1 or more)';
    }
  }
  if (publish && !form.difficulty) errors.difficulty = 'Required to publish';
  return errors;
}

// Create recipe page (/recipes/new, logged-in users only): basic fields (C-11).
// Ingredients (C-12), steps (C-13) and the cover photo (C-15) are added to this form next.
export default function RecipeForm() {
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY_FORM);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [formErrors, setFormErrors] = useState([]); // errors without an input on this page
  const [saving, setSaving] = useState(null); // null | 'draft' | 'publish'

  useEffect(() => {
    let ignore = false;
    getCategories().then(
      (items) => !ignore && setCategories(items),
      () => !ignore && setFormErrors(['Categories could not be loaded.']),
    );
    return () => {
      ignore = true;
    };
  }, []);

  const update = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  // Based on the current state, so quick clicks in a row don't overwrite each other
  const toggleCategory = (id) => {
    setForm((current) => ({
      ...current,
      categoryIds: current.categoryIds.includes(id)
        ? current.categoryIds.filter((c) => c !== id)
        : [...current.categoryIds, id],
    }));
    setErrors((current) => ({ ...current, categoryIds: undefined }));
  };

  const save = async (publish) => {
    const clientErrors = validate(form, publish);
    setErrors(clientErrors);
    setFormErrors([]);
    if (Object.keys(clientErrors).length > 0) return;

    setSaving(publish ? 'publish' : 'draft');
    try {
      const recipe = await createRecipe({
        ...form,
        prepMinutes: toNumber(form.prepMinutes),
        cookMinutes: toNumber(form.cookMinutes),
        servings: toNumber(form.servings),
        difficulty: form.difficulty || null,
        publish,
      });
      navigate(`/recipes/${recipe.id}`);
    } catch (error) {
      // 400 details look like { field: 'title', message } and are shown under that field
      const details = error.response?.data?.error?.details ?? [];
      const fieldErrors = {};
      const other = [];
      for (const { field: path = '', message } of details) {
        const field = path.replace(/^body\./, '').split('.')[0];
        if (field in EMPTY_FORM) fieldErrors[field] ??= message;
        else other.push(`${FIELD_NAMES[field] ?? field}: ${message}`);
      }
      setErrors(fieldErrors);
      setFormErrors(details.length > 0 ? other : [getErrorMessage(error)]);
      setSaving(null);
    }
  };

  const onSubmit = (event) => {
    event.preventDefault();
    save(true);
  };

  return (
    <>
      <Navbar />
      <main className="recipe-form-page">
        <form onSubmit={onSubmit} noValidate>
          <header className="recipe-form-header">
            <div>
              <p className="recipe-form-eyebrow">Your kitchen notebook</p>
              <h1 className="recipe-form-title">New recipe</h1>
              <p className="recipe-form-hint">Drafts are only visible to you.</p>
            </div>
            <div className="recipe-form-actions">
              <button
                type="button"
                className="recipe-form-button"
                onClick={() => save(false)}
                disabled={saving !== null}
              >
                {saving === 'draft' ? 'Saving…' : 'Save draft'}
              </button>
              <button
                type="submit"
                className="recipe-form-button recipe-form-button-primary"
                disabled={saving !== null}
              >
                <img src={checkIcon} width="17" height="17" alt="" />
                {saving === 'publish' ? 'Publishing…' : 'Publish'}
              </button>
            </div>
          </header>

          {formErrors.length > 0 && (
            <div className="recipe-form-alert" role="alert">
              <p>Your recipe could not be saved yet:</p>
              <ul>
                {formErrors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="recipe-form-layout">
            <section className="recipe-form-card" aria-labelledby="basics-title">
              <h2 id="basics-title">The basics</h2>

              <Field label="Recipe title" id="title" error={errors.title}>
                <input
                  id="title"
                  type="text"
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                  maxLength={150}
                  placeholder="e.g. Miso butter mushroom udon"
                />
              </Field>

              <Field label="Short description" id="description" error={errors.description}>
                <textarea
                  id="description"
                  rows={4}
                  value={form.description}
                  onChange={(e) => update('description', e.target.value)}
                  placeholder="What makes this dish worth cooking?"
                />
              </Field>

              <div className="recipe-form-details">
                <Field label="Prep time" id="prepMinutes" error={errors.prepMinutes}>
                  <NumberInput
                    id="prepMinutes"
                    value={form.prepMinutes}
                    onChange={(v) => update('prepMinutes', v)}
                    min={0}
                    suffix="min"
                  />
                </Field>
                <Field label="Cook time" id="cookMinutes" error={errors.cookMinutes}>
                  <NumberInput
                    id="cookMinutes"
                    value={form.cookMinutes}
                    onChange={(v) => update('cookMinutes', v)}
                    min={0}
                    suffix="min"
                  />
                </Field>
                <Field label="Servings" id="servings" error={errors.servings}>
                  <NumberInput
                    id="servings"
                    value={form.servings}
                    onChange={(v) => update('servings', v)}
                    min={1}
                  />
                </Field>
                <Field label="Difficulty" id="difficulty" error={errors.difficulty}>
                  <select
                    id="difficulty"
                    value={form.difficulty}
                    onChange={(e) => update('difficulty', e.target.value)}
                  >
                    <option value="">Choose…</option>
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </Field>
              </div>

              <Field label="Cook’s note (optional)" id="cookNote" error={errors.cookNote}>
                <textarea
                  id="cookNote"
                  rows={3}
                  value={form.cookNote}
                  onChange={(e) => update('cookNote', e.target.value)}
                  placeholder="A tip that makes the difference"
                />
              </Field>
            </section>

            <aside className="recipe-form-sidebar">
              <section
                className="recipe-form-card recipe-form-card-small"
                aria-labelledby="categories-title"
              >
                <h2 id="categories-title">Categories</h2>
                {CATEGORY_GROUPS.map(({ type, label }) => {
                  const options = categories.filter((c) => c.type === type);
                  if (options.length === 0) return null;
                  return (
                    <div key={type} className="recipe-form-chip-group">
                      <p className="recipe-form-group-label">{label}</p>
                      <div className="recipe-form-chips">
                        {options.map((category) => {
                          const selected = form.categoryIds.includes(category.id);
                          return (
                            <button
                              key={category.id}
                              type="button"
                              className={`recipe-form-chip ${selected ? 'is-selected' : ''}`}
                              aria-pressed={selected}
                              onClick={() => toggleCategory(category.id)}
                            >
                              {category.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {errors.categoryIds && <p className="recipe-form-error">{errors.categoryIds}</p>}
              </section>

              <section
                className="recipe-form-card recipe-form-card-small"
                aria-labelledby="publishing-title"
              >
                <h2 id="publishing-title">Publishing</h2>
                <div className="recipe-form-setting">
                  <label htmlFor="visibility">Visibility</label>
                  <select
                    id="visibility"
                    className="recipe-form-inline-select"
                    value={form.visibility}
                    onChange={(e) => update('visibility', e.target.value)}
                  >
                    <option value="public">Public</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <div className="recipe-form-setting">
                  <span id="comments-label">Allow comments</span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.allowComments}
                    aria-labelledby="comments-label"
                    className={`recipe-form-switch ${form.allowComments ? 'is-on' : ''}`}
                    onClick={() => update('allowComments', !form.allowComments)}
                  >
                    <span />
                  </button>
                </div>
              </section>
            </aside>
          </div>
        </form>
      </main>
    </>
  );
}

function Field({ label, id, error, children }) {
  return (
    <div className={`recipe-form-field ${error ? 'has-error' : ''}`}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && (
        <p className="recipe-form-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function NumberInput({ id, value, onChange, min, suffix }) {
  return (
    <div className="recipe-form-number">
      <input
        id={id}
        type="number"
        inputMode="numeric"
        min={min}
        step={1}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      {suffix && <span aria-hidden="true">{suffix}</span>}
    </div>
  );
}
