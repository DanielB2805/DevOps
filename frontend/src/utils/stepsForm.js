// State and helpers for the method part of the recipe form (C-13).
// Form state: [{ key, title, description }]; the array order is the step order.

// Backend limits (docs/API.md, POST /recipes)
export const MAX_STEPS = 100;
export const MAX_STEP_TITLE = 150;
export const MAX_STEP_DESCRIPTION = 2000;

let lastKey = 0;

export const emptyStep = () => ({ key: `s${++lastKey}`, title: '', description: '' });

const isFilled = (step) => Boolean(step.title.trim() || step.description.trim());

// Steps the user left completely empty are ignored; the rest must have a description
export function validateSteps(steps, publish) {
  const stepErrors = {};
  const filled = steps.filter(isFilled);
  for (const step of filled) {
    if (!step.description.trim()) stepErrors[step.key] = { description: 'Description is required' };
  }
  const cardError = publish && filled.length === 0 ? 'Add at least one step to publish' : undefined;
  return { stepErrors, cardError };
}

// Builds the steps body for POST /recipes. The backend numbers the steps by their order.
// `keys` remembers which form step each sent step came from, to show server errors there.
export function toSteps(steps) {
  const filled = steps.filter(isFilled);
  return {
    body: filled.map((step) => ({
      title: step.title.trim() || null,
      description: step.description.trim(),
    })),
    keys: filled.map((step) => step.key),
  };
}

// Form state from the steps of a RecipeDetail (C-18), already in the right order
export const stepsFromRecipe = (steps) =>
  steps.length > 0
    ? steps.map((step) => ({
        ...emptyStep(),
        title: step.title ?? '',
        description: step.description,
      }))
    : [emptyStep()];
