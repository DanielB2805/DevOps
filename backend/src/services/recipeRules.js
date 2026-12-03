// What a recipe needs before it may be published (docs/API.md, POST /recipes).
// Used by the validation of POST and by PUT, where it also depends on the saved recipe.
// Returns [{ field, message }], empty if the recipe is complete.
export function missingToPublish(recipe) {
  const missing = [];
  const add = (field, message) => missing.push({ field, message });

  if (!recipe.coverUrl) add('coverUrl', 'A cover image is required to publish');
  if (!recipe.ingredientSections.some((s) => s.ingredients.length > 0)) {
    add('ingredientSections', 'Add at least one ingredient to publish');
  }
  if (recipe.steps.length === 0) add('steps', 'Add at least one step to publish');
  for (const field of ['prepMinutes', 'cookMinutes', 'servings', 'difficulty']) {
    if (recipe[field] == null) add(field, 'Required to publish');
  }
  return missing;
}
