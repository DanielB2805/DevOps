import { useState } from 'react';
import { emptyIngredient, emptySection } from '../utils/ingredientsForm';
import plusIcon from '../assets/icons/plus.svg';
import xIcon from '../assets/icons/x.svg';

const UNIT_SUGGESTIONS = ['g', 'kg', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'pinch', 'piece', 'clove'];

// Ingredients card of the recipe form (C-12). Styles live in pages/RecipeForm.css.
// `setSections` is the state setter of the form, so every change works on the latest state.
export default function IngredientsEditor({
  sections,
  setSections,
  onRowChange,
  rowErrors,
  sectionErrors,
  cardError,
}) {
  const [focusKey, setFocusKey] = useState(null); // focus the quantity of a newly added row

  const updateSection = (sectionKey, change) =>
    setSections((current) => current.map((s) => (s.key === sectionKey ? change(s) : s)));

  const updateRow = (sectionKey, rowKey, field, value) => {
    onRowChange(rowKey);
    updateSection(sectionKey, (s) => ({
      ...s,
      ingredients: s.ingredients.map((row) =>
        row.key === rowKey ? { ...row, [field]: value } : row,
      ),
    }));
  };

  const addRow = (sectionKey) => {
    const row = emptyIngredient();
    setFocusKey(row.key);
    updateSection(sectionKey, (s) => ({ ...s, ingredients: [...s.ingredients, row] }));
  };

  // The last row of a section is emptied instead of removed, so there is always somewhere to type
  const removeRow = (sectionKey, rowKey) =>
    updateSection(sectionKey, (s) => ({
      ...s,
      ingredients:
        s.ingredients.length > 1
          ? s.ingredients.filter((row) => row.key !== rowKey)
          : [emptyIngredient()],
    }));

  const addSection = () => {
    const section = emptySection();
    setFocusKey(section.key);
    setSections((current) => [...current, section]);
  };

  const removeSection = (sectionKey) =>
    setSections((current) => current.filter((s) => s.key !== sectionKey));

  return (
    <section className="recipe-form-card" aria-labelledby="ingredients-title">
      <div className="recipe-form-card-header">
        <div>
          <h2 id="ingredients-title">Ingredients</h2>
          <p className="recipe-form-card-hint">List ingredients in the order they’re used.</p>
        </div>
        <button
          type="button"
          className="recipe-form-button recipe-form-button-ghost"
          onClick={addSection}
        >
          <img src={plusIcon} width="17" height="17" alt="" />
          Add section
        </button>
      </div>

      <datalist id="unit-suggestions">
        {UNIT_SUGGESTIONS.map((unit) => (
          <option key={unit} value={unit} />
        ))}
      </datalist>

      {sections.map((section, sectionIndex) => (
        <div key={section.key} className="recipe-form-ingredient-section">
          {/* The first section holds ingredients without a section, so it has no title */}
          {sectionIndex > 0 && (
            <div className="recipe-form-section-title">
              <input
                type="text"
                value={section.title}
                onChange={(e) =>
                  updateSection(section.key, (s) => ({ ...s, title: e.target.value }))
                }
                placeholder="Section title, e.g. For the sauce"
                maxLength={100}
                aria-label={`Title of section ${sectionIndex + 1}`}
                autoFocus={focusKey === section.key}
              />
              <button
                type="button"
                className="recipe-form-icon-button"
                onClick={() => removeSection(section.key)}
                aria-label={`Remove section ${section.title || sectionIndex + 1}`}
              >
                <img src={xIcon} width="17" height="17" alt="" />
              </button>
            </div>
          )}
          {sectionErrors[section.key] && (
            <p className="recipe-form-error">{sectionErrors[section.key]}</p>
          )}

          {section.ingredients.map((row, rowIndex) => {
            const errors = rowErrors[row.key] ?? {};
            const label = `ingredient ${rowIndex + 1}${section.title ? ` (${section.title})` : ''}`;
            return (
              <div key={row.key} className="recipe-form-ingredient">
                <div className="recipe-form-ingredient-fields">
                  <input
                    className={`recipe-form-ingredient-quantity ${errors.quantity ? 'has-error' : ''}`}
                    type="number"
                    inputMode="decimal"
                    min="0"
                    step="any"
                    value={row.quantity}
                    onChange={(e) => updateRow(section.key, row.key, 'quantity', e.target.value)}
                    placeholder="Qty"
                    aria-label={`Quantity of ${label}`}
                    autoFocus={focusKey === row.key}
                  />
                  <input
                    className={`recipe-form-ingredient-unit ${errors.unit ? 'has-error' : ''}`}
                    type="text"
                    list="unit-suggestions"
                    value={row.unit}
                    onChange={(e) => updateRow(section.key, row.key, 'unit', e.target.value)}
                    placeholder="Unit"
                    maxLength={20}
                    aria-label={`Unit of ${label}`}
                  />
                  <input
                    className={`recipe-form-ingredient-name ${errors.name ? 'has-error' : ''}`}
                    type="text"
                    value={row.name}
                    onChange={(e) => updateRow(section.key, row.key, 'name', e.target.value)}
                    placeholder="Ingredient, e.g. thick udon noodles"
                    maxLength={200}
                    aria-label={`Name of ${label}`}
                  />
                  <input
                    className={`recipe-form-ingredient-note ${errors.note ? 'has-error' : ''}`}
                    type="text"
                    value={row.note}
                    onChange={(e) => updateRow(section.key, row.key, 'note', e.target.value)}
                    placeholder="Note, e.g. finely sliced"
                    maxLength={200}
                    aria-label={`Note for ${label}`}
                  />
                  <button
                    type="button"
                    className="recipe-form-icon-button"
                    onClick={() => removeRow(section.key, row.key)}
                    aria-label={`Remove ${label}`}
                  >
                    <img src={xIcon} width="17" height="17" alt="" />
                  </button>
                </div>
                {Object.keys(errors).length > 0 && (
                  <p className="recipe-form-error">{Object.values(errors).join(' · ')}</p>
                )}
              </div>
            );
          })}

          <button
            type="button"
            className="recipe-form-button recipe-form-add-row"
            onClick={() => addRow(section.key)}
          >
            <img src={plusIcon} width="17" height="17" alt="" />
            Add ingredient
          </button>
        </div>
      ))}

      {cardError && <p className="recipe-form-error">{cardError}</p>}
    </section>
  );
}
