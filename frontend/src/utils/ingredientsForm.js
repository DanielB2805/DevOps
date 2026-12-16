// State and helpers for the ingredients part of the recipe form (C-12).
// Form state: [{ key, title, ingredients: [{ key, quantity, unit, name, note }] }]
// The first section has no title: ingredients without a section (docs/API.md).

// Backend limit for ingredient.name and ingredient.note (docs/API.md, POST /recipes)
export const MAX_INGREDIENT_TEXT = 200;

let lastKey = 0;
const nextKey = () => `k${++lastKey}`;

export const emptyIngredient = () => ({
  key: nextKey(),
  quantity: '',
  unit: '',
  name: '',
  note: '',
});

export const emptySection = (title = '') => ({
  key: nextKey(),
  title,
  ingredients: [emptyIngredient()],
});

const isFilled = (row) =>
  [row.quantity, row.unit, row.name, row.note].some((v) => String(v).trim());

// Rows the user left completely empty are ignored; the rest must have a name and a valid quantity
export function validateIngredients(sections, publish) {
  const rowErrors = {};
  let filledRows = 0;
  for (const section of sections) {
    for (const row of section.ingredients.filter(isFilled)) {
      filledRows += 1;
      const errors = {};
      if (!row.name.trim()) errors.name = 'Name is required';
      if (row.quantity !== '') {
        const quantity = Number(row.quantity);
        if (!(quantity > 0)) errors.quantity = 'Quantity must be more than 0';
        else if (quantity > 99999999) errors.quantity = 'Quantity is too large'; // backend limit
      }
      if (Object.keys(errors).length > 0) rowErrors[row.key] = errors;
    }
  }
  const cardError =
    publish && filledRows === 0 ? 'Add at least one ingredient to publish' : undefined;
  return { rowErrors, cardError };
}

// Builds the ingredientSections body for POST /recipes. Empty rows and sections are left out.
// `positions` remembers which form row each sent ingredient came from, to show server errors there.
export function toIngredientSections(sections) {
  const body = [];
  const positions = [];
  for (const section of sections) {
    const rows = section.ingredients.filter(isFilled);
    if (rows.length === 0) continue;
    body.push({
      title: section.title.trim() || null,
      ingredients: rows.map((row) => ({
        quantity: row.quantity === '' ? null : Number(row.quantity),
        unit: row.unit.trim() || null,
        name: row.name.trim(),
        note: row.note.trim() || null,
      })),
    });
    positions.push({ sectionKey: section.key, rowKeys: rows.map((row) => row.key) });
  }
  return { body, positions };
}

// Form state from the ingredientSections of a RecipeDetail (C-18). The form always starts with
// a section without a title, and every section gets at least one row to type in.
export function sectionsFromRecipe(ingredientSections) {
  const sections = ingredientSections.map((section) => ({
    key: nextKey(),
    title: section.title ?? '',
    ingredients:
      section.ingredients.length > 0
        ? section.ingredients.map((i) => ({
            key: nextKey(),
            quantity: i.quantity == null ? '' : String(i.quantity),
            unit: i.unit ?? '',
            name: i.name,
            note: i.note ?? '',
          }))
        : [emptyIngredient()],
  }));
  if (sections.length === 0 || sections[0].title) sections.unshift(emptySection());
  return sections;
}
