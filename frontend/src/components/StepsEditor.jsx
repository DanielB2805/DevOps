import { useState } from 'react';
import { emptyStep, MAX_STEP_DESCRIPTION, MAX_STEP_TITLE, MAX_STEPS } from '../utils/stepsForm';
import CharCount from './CharCount';
import plusIcon from '../assets/icons/plus.svg';
import trashIcon from '../assets/icons/trash.svg';

// Method card of the recipe form (C-13). Styles live in pages/RecipeForm.css.
// `setSteps` is the state setter of the form, so every change works on the latest state.
export default function StepsEditor({ steps, setSteps, onStepChange, stepErrors, cardError }) {
  const [focusKey, setFocusKey] = useState(null); // focus the title of a newly added step

  const updateStep = (key, field, value) => {
    onStepChange(key);
    setSteps((current) => current.map((s) => (s.key === key ? { ...s, [field]: value } : s)));
  };

  const full = steps.length >= MAX_STEPS; // the backend takes at most 100 steps

  const addStep = () => {
    if (full) return;
    const step = emptyStep();
    setFocusKey(step.key);
    setSteps((current) => [...current, step]);
  };

  // The last step is emptied instead of removed, so there is always somewhere to type
  const removeStep = (key) =>
    setSteps((current) =>
      current.length > 1 ? current.filter((s) => s.key !== key) : [emptyStep()],
    );

  // Looks the step up by key, so quick clicks in a row keep moving the same step
  const moveStep = (key, offset) =>
    setSteps((current) => {
      const from = current.findIndex((s) => s.key === key);
      const to = from + offset;
      if (from < 0 || to < 0 || to >= current.length) return current;
      const next = [...current];
      [next[from], next[to]] = [next[to], next[from]];
      return next;
    });

  return (
    <section className="recipe-form-card recipe-form-method" aria-labelledby="method-title">
      <div className="recipe-form-card-header">
        <div>
          <h2 id="method-title">Method</h2>
          <p className="recipe-form-card-hint">
            {full
              ? `That’s the maximum of ${MAX_STEPS} steps.`
              : 'Keep each step clear, useful and easy to scan.'}
          </p>
        </div>
        <button
          type="button"
          className="recipe-form-button"
          onClick={addStep}
          disabled={full}
          title={full ? `A recipe can have at most ${MAX_STEPS} steps` : undefined}
        >
          <img src={plusIcon} width="17" height="17" alt="" />
          Add step
        </button>
      </div>

      <ol className="recipe-form-steps">
        {steps.map((step, index) => {
          const errors = stepErrors[step.key] ?? {};
          const label = `step ${index + 1}`;
          return (
            <li key={step.key} className="recipe-form-step">
              <span className="recipe-form-step-number" aria-hidden="true">
                {index + 1}
              </span>
              <div className="recipe-form-step-fields">
                <input
                  className={`recipe-form-step-title ${errors.title ? 'has-error' : ''}`}
                  type="text"
                  value={step.title}
                  onChange={(e) => updateStep(step.key, 'title', e.target.value)}
                  placeholder="Step title (optional)"
                  maxLength={MAX_STEP_TITLE}
                  aria-label={`Title of ${label}`}
                  autoFocus={focusKey === step.key}
                />
                <CharCount value={step.title} max={MAX_STEP_TITLE} label="Title" />
                <textarea
                  className={errors.description ? 'has-error' : ''}
                  rows={2}
                  value={step.description}
                  onChange={(e) => updateStep(step.key, 'description', e.target.value)}
                  placeholder="What happens in this step?"
                  maxLength={MAX_STEP_DESCRIPTION}
                  aria-label={`Description of ${label}`}
                />
                <CharCount value={step.description} max={MAX_STEP_DESCRIPTION} />
                {(errors.title || errors.description) && (
                  <p className="recipe-form-error">
                    {[errors.title, errors.description].filter(Boolean).join(' · ')}
                  </p>
                )}
              </div>
              <div className="recipe-form-step-controls">
                <button
                  type="button"
                  className="recipe-form-icon-button"
                  onClick={() => moveStep(step.key, -1)}
                  disabled={index === 0}
                  aria-label={`Move ${label} up`}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="recipe-form-icon-button"
                  onClick={() => moveStep(step.key, 1)}
                  disabled={index === steps.length - 1}
                  aria-label={`Move ${label} down`}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className="recipe-form-icon-button"
                  onClick={() => removeStep(step.key)}
                  aria-label={`Remove ${label}`}
                >
                  <img src={trashIcon} width="17" height="17" alt="" />
                </button>
              </div>
            </li>
          );
        })}
      </ol>

      {cardError && <p className="recipe-form-error">{cardError}</p>}
    </section>
  );
}
