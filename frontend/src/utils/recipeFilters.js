// Filters of the recipe lists (C-21). The URL is the single source of truth, so filters survive
// a reload, the back button and shared links: ?search=pasta&category=dinner,vegan&difficulty=easy,medium

// Pages that show the recipe list; the navbar search filters them while typing
export const LIST_PATHS = ['/', '/recipes'];

export const COOK_TIMES = [15, 30, 60];
export const DIFFICULTIES = ['easy', 'medium', 'hard'];

export function readFilters(params) {
  return {
    search: params.get('search') ?? '',
    category: (params.get('category') ?? '').split(',').filter(Boolean),
    difficulty: (params.get('difficulty') ?? '').split(',').filter(Boolean),
    maxTime: params.get('maxTime') ?? '',
  };
}

export const hasFilters = (filters) =>
  Boolean(
    filters.search || filters.category.length || filters.difficulty.length || filters.maxTime,
  );

// Query parameters for GET /recipes, without the empty ones (docs/API.md)
export function toApiParams(filters) {
  const params = {};
  if (filters.search) params.search = filters.search;
  if (filters.category.length) params.category = filters.category.join(',');
  if (filters.difficulty.length) params.difficulty = filters.difficulty.join(',');
  if (filters.maxTime) params.maxTime = filters.maxTime;
  return params;
}

// New URL search params with `changes` applied; empty values are removed from the URL
export function withFilters(params, changes) {
  const next = new URLSearchParams(params);
  for (const [key, value] of Object.entries(changes)) {
    const text = Array.isArray(value) ? value.join(',') : String(value ?? '').trim();
    if (text) next.set(key, text);
    else next.delete(key);
  }
  return next;
}
