// Display helpers shared by the recipe card and the recipe detail page.

export function formatMinutes(minutes) {
  if (minutes == null) return null;
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

export const capitalize = (text) => (text ? text[0].toUpperCase() + text.slice(1) : null);

const quantityFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

// "400 g thick udon noodles, to serve" from { quantity, unit, name, note }
export function formatIngredient({ quantity, unit, name, note }) {
  const amount = [quantity == null ? null : quantityFormat.format(quantity), unit]
    .filter(Boolean)
    .join(' ');
  const text = amount ? `${amount} ${name}` : capitalize(name);
  return note ? `${text}, ${note}` : text;
}

const dateFormat = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });

export const formatDate = (iso) => dateFormat.format(new Date(iso));
