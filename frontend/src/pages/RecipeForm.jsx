import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import CoverPhoto from '../components/CoverPhoto';
import IngredientsEditor from '../components/IngredientsEditor';
import StepsEditor from '../components/StepsEditor';
import {
  emptySection,
  sectionsFromRecipe,
  toIngredientSections,
  validateIngredients,
} from '../utils/ingredientsForm';
import { emptyStep, stepsFromRecipe, toSteps, validateSteps } from '../utils/stepsForm';
import { useCoverPhoto } from '../utils/coverPhoto';
import { getCategories } from '../services/categories';
import { createRecipe, updateRecipe } from '../services/recipes';
import { getErrorMessage } from '../services/api';
import checkIcon from '../assets/icons/check.svg';
import './RecipeForm.css';

const CATEGORY_GROUPS = [
  { type: 'meal', label: 'Meal' },
  { type: 'diet', label: 'Dietary' },
  { type: 'dish', label: 'Dish' },
];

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

// Form fields from a saved recipe (RecipeDetail) for the edit page (C-18)
const formFromRecipe = (recipe) => ({
  title: recipe.title,
  description: recipe.description ?? '',
  prepMinutes: recipe.prepMinutes == null ? '' : String(recipe.prepMinutes),
  cookMinutes: recipe.cookMinutes == null ? '' : String(recipe.cookMinutes),
  servings: recipe.servings == null ? '' : String(recipe.servings),
  difficulty: recipe.difficulty ?? '',
  cookNote: recipe.cookNote ?? '',
  visibility: recipe.visibility,
  allowComments: recipe.allowComments,
  categoryIds: recipe.categories.map((c) => c.id),
});

// Same rules as the backend (docs/API.md, POST /recipes), so most mistakes show up before sending.
// `categories`: all categories, to know which of the chosen ones are meals.
function validate(form, publish, categories) {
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

  // A published recipe needs a meal. Without loaded categories the backend checks it alone.
  const meals = categories.filter((c) => c.type === 'meal').map((c) => c.id);
  if (publish && meals.length > 0 && !form.categoryIds.some((id) => meals.includes(id))) {
    errors.categoryIds = 'Choose a meal to publish';
  }
  return errors;
}

// Server errors for ingredients look like "ingredientSections.0.ingredients.2.name".
// The indexes refer to the sent (non-empty) rows, so `positions` maps them back to form rows.
function splitIngredientErrors(details, positions) {
  const rowErrors = {};
  const sectionErrors = {};
  let cardError;
  for (const { field = '', message } of details) {
    const parts = field.split('.');
    if (parts[0] !== 'ingredientSections') continue;
    const section = positions[Number(parts[1])];
    const rowKey = section?.rowKeys[Number(parts[3])];
    if (parts[2] === 'ingredients' && rowKey && parts[4]) {
      rowErrors[rowKey] = { ...rowErrors[rowKey], [parts[4]]: message };
    } else if (section && parts[2] === 'title') {
      sectionErrors[section.sectionKey] = message;
    } else {
      cardError ??= message;
    }
  }
  return { rowErrors, sectionErrors, cardError };
}

// Same for steps: "steps.1.description" belongs to the form step with the key keys[1]
function splitStepErrors(details, keys) {
  const stepErrors = {};
  let cardError;
  for (const { field = '', message } of details) {
    const [name, index, stepField] = field.split('.');
    if (name !== 'steps') continue;
    const key = keys[Number(index)];
    if (key && stepField) stepErrors[key] = { ...stepErrors[key], [stepField]: message };
    else cardError ??= message;
  }
  return { stepErrors, cardError };
}

// Create recipe page (/recipes/new, logged-in users only): basic fields (C-11), ingredients (C-12),
// steps (C-13) and the cover photo (C-15). With `recipe` it edits that saved recipe (C-18).
export default function RecipeForm({ recipe: saved = null }) {
  const navigate = useNavigate();
  const isPublished = Boolean(saved?.publishedAt);
  const [form, setForm] = useState(() => (saved ? formFromRecipe(saved) : EMPTY_FORM));
  const [sections, setSections] = useState(() =>
    saved ? sectionsFromRecipe(saved.ingredientSections) : [emptySection()],
  );
  const [ingredientErrors, setIngredientErrors] = useState({ rowErrors: {}, sectionErrors: {} });
  const [steps, setSteps] = useState(() => (saved ? stepsFromRecipe(saved.steps) : [emptyStep()]));
  const [methodErrors, setMethodErrors] = useState({ stepErrors: {} });
  const cover = useCoverPhoto(saved?.coverUrl);
  const [categories, setCategories] = useState([]);
  const [errors, setErrors] = useState({});
  const [formErrors, setFormErrors] = useState([]); // errors without an input on this page
  const [saving, setSaving] = useState(null); // null | 'draft' | 'publish'
  const [errorScroll, setErrorScroll] = useState(0); // counts up: scroll to the first error
  const headerActions = useRef(null);
  const [showBar, setShowBar] = useState(false);

  // Once the buttons at the top are scrolled out of view, a bar with the same buttons stays at
  // the top of the window, so nobody has to scroll back up to save
  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) =>
      setShowBar(!entry.isIntersecting && entry.boundingClientRect.top < 0),
    );
    observer.observe(headerActions.current);
    return () => observer.disconnect();
  }, []);

  // The buttons can be clicked far below the fields, so the first error is brought into view
  const showFirstError = () => setErrorScroll((n) => n + 1);
  useEffect(() => {
    if (errorScroll === 0) return;
    const first = document.querySelector(
      '.recipe-form-page .recipe-form-alert, .recipe-form-page .has-error, .recipe-form-page .recipe-form-error',
    );
    if (!first) return;
    first.scrollIntoView({ behavior: 'smooth', block: 'center' });
    first.querySelector('input, textarea, select')?.focus({ preventScroll: true });
  }, [errorScroll]);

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

  // publish: true / false, or undefined when editing a published recipe (it stays published).
  // A recipe that is published afterwards must be complete (docs/API.md, PUT /recipes/:id).
  const save = async (publish) => {
    const complete = publish ?? isPublished;
    const clientErrors = validate(form, complete, categories);
    const { rowErrors, cardError } = validateIngredients(sections, complete);
    const stepCheck = validateSteps(steps, complete);
    setErrors(clientErrors);
    setMethodErrors(stepCheck);
    const coverError = complete && !cover.photo ? 'Add a cover photo to publish' : null;
    cover.setError(coverError);
    setIngredientErrors({ rowErrors, sectionErrors: {}, cardError });
    setFormErrors([]);
    const hasErrors =
      [clientErrors, rowErrors, stepCheck.stepErrors].some((e) => Object.keys(e).length > 0) ||
      cardError ||
      stepCheck.cardError ||
      coverError;
    if (hasErrors) {
      showFirstError();
      return;
    }

    const { body: ingredientSections, positions } = toIngredientSections(sections);
    const { body: stepsBody, keys: stepKeys } = toSteps(steps);
    setSaving(publish === false ? 'draft' : 'publish');

    let coverUrl;
    try {
      coverUrl = await cover.upload();
    } catch (error) {
      cover.setError(`The photo could not be uploaded: ${getErrorMessage(error)}`);
      setSaving(null);
      return;
    }

    try {
      // Every field is sent: PUT empties the fields it does not get
      const body = {
        ...form,
        coverUrl,
        prepMinutes: toNumber(form.prepMinutes),
        cookMinutes: toNumber(form.cookMinutes),
        servings: toNumber(form.servings),
        difficulty: form.difficulty || null,
        ingredientSections,
        steps: stepsBody,
        publish,
      };
      const recipe = saved ? await updateRecipe(saved.id, body) : await createRecipe(body);
      navigate(`/recipes/${recipe.id}`);
    } catch (error) {
      // 400 details look like { field: 'title', message } and are shown under that field
      const details = error.response?.data?.error?.details ?? [];
      const fieldErrors = {};
      const other = [];
      for (const { field: path = '', message } of details) {
        const field = path.replace(/^body\./, '').split('.')[0];
        if (field in EMPTY_FORM) fieldErrors[field] ??= message;
        else if (field === 'coverUrl') cover.setError(message);
        else if (field !== 'ingredientSections' && field !== 'steps')
          other.push(field ? `${field}: ${message}` : message);
      }
      setErrors(fieldErrors);
      setIngredientErrors(splitIngredientErrors(details, positions));
      setMethodErrors(splitStepErrors(details, stepKeys));
      setFormErrors(details.length > 0 ? other : [getErrorMessage(error)]);
      setSaving(null);
      showFirstError();
    }
  };

  // Editing the ingredients clears the card error, editing a row clears that row's error
  const setSectionsAndClearErrors = (change) => {
    setSections(change);
    setIngredientErrors((current) =>
      current.cardError ? { ...current, cardError: undefined } : current,
    );
  };

  const clearRowError = (rowKey) =>
    setIngredientErrors((current) => {
      if (!current.rowErrors[rowKey]) return current;
      const { [rowKey]: _removed, ...rowErrors } = current.rowErrors;
      return { ...current, rowErrors };
    });

  // Same for the steps
  const setStepsAndClearErrors = (change) => {
    setSteps(change);
    setMethodErrors((current) =>
      current.cardError ? { ...current, cardError: undefined } : current,
    );
  };

  const clearStepError = (key) =>
    setMethodErrors((current) => {
      if (!current.stepErrors[key]) return current;
      const { [key]: _removed, ...stepErrors } = current.stepErrors;
      return { ...current, stepErrors };
    });

  // Enter and the main button: publish, or keep a published recipe published
  const onSubmit = (event) => {
    event.preventDefault();
    save(isPublished ? undefined : true);
  };

  let hint = 'Drafts are only visible to you.';
  if (isPublished) hint = 'Changes are visible to everyone right after saving.';
  else if (saved) hint = 'This recipe is a draft, only you can see it.';

  return (
    <>
      <Navbar />
      <main className="recipe-form-page">
        <form onSubmit={onSubmit} noValidate>
          <header className="recipe-form-header">
            <div>
              <p className="recipe-form-eyebrow">Your kitchen notebook</p>
              <h1 className="recipe-form-title">{saved ? 'Edit recipe' : 'New recipe'}</h1>
              <p className="recipe-form-hint">{hint}</p>
            </div>
            <div className="recipe-form-actions" ref={headerActions}>
              <ActionButtons
                isPublished={isPublished}
                saving={saving}
                onDraft={() => save(false)}
              />
            </div>
          </header>

          {showBar && (
            <div className="recipe-form-stickybar">
              <p className="recipe-form-stickybar-title">{saved ? 'Edit recipe' : 'New recipe'}</p>
              <div className="recipe-form-actions">
                <ActionButtons
                  isPublished={isPublished}
                  saving={saving}
                  onDraft={() => save(false)}
                />
              </div>
            </div>
          )}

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
            <div className="recipe-form-main">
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

              <IngredientsEditor
                sections={sections}
                setSections={setSectionsAndClearErrors}
                onRowChange={clearRowError}
                rowErrors={ingredientErrors.rowErrors}
                sectionErrors={ingredientErrors.sectionErrors}
                cardError={ingredientErrors.cardError}
              />

              <StepsEditor
                steps={steps}
                setSteps={setStepsAndClearErrors}
                onStepChange={clearStepError}
                stepErrors={methodErrors.stepErrors}
                cardError={methodErrors.cardError}
              />
            </div>

            <aside className="recipe-form-sidebar">
              <CoverPhoto
                previewUrl={cover.photo?.previewUrl}
                error={cover.error}
                disabled={saving !== null}
                onSelect={cover.select}
                onRemove={() => cover.remove()}
                onUnreadable={cover.unreadable}
              />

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
                      <div className="recipe-form-group-header">
                        <p className="recipe-form-group-label">{label}</p>
                        {/* Needed to publish (backend: assertCategories) */}
                        {type === 'meal' && <p className="recipe-form-required">Required</p>}
                      </div>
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

// Save draft / Publish (or Unpublish / Update recipe), in the header and in the sticky bar.
// The main button submits the form, so Enter in a field does the same.
function ActionButtons({ isPublished, saving, onDraft }) {
  return (
    <>
      <button
        type="button"
        className="recipe-form-button"
        onClick={onDraft}
        disabled={saving !== null}
      >
        {isPublished && (saving === 'draft' ? 'Unpublishing…' : 'Unpublish')}
        {!isPublished && (saving === 'draft' ? 'Saving…' : 'Save draft')}
      </button>
      <button
        type="submit"
        className="recipe-form-button recipe-form-button-primary"
        disabled={saving !== null}
      >
        <img src={checkIcon} width="17" height="17" alt="" />
        {isPublished && (saving === 'publish' ? 'Updating…' : 'Update recipe')}
        {!isPublished && (saving === 'publish' ? 'Publishing…' : 'Publish')}
      </button>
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
