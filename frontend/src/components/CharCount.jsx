// Shows "1,650 / 2,000" under a field once the text is near its limit (from 80 %), so a field
// with maxLength doesn't just stop taking input without saying why. Styles: RecipeForm.css.
export default function CharCount({ value, max, label }) {
  const length = value.length;
  if (length < max * 0.8) return null;

  const full = length >= max;
  return (
    <p className={`recipe-form-count ${full ? 'is-full' : ''}`} aria-live="polite">
      {label && `${label}: `}
      {length.toLocaleString('en')} / {max.toLocaleString('en')}
      {full && ' · limit reached'}
    </p>
  );
}
