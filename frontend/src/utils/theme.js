import { useSyncExternalStore } from 'react';

// Light / dark mode for the whole app. The mode sits on <html data-theme="dark|light">, and the
// dark colors live in src/theme.css. Stored in this browser only (like the accessibility
// settings); without a stored choice the app follows the operating system.

const STORAGE_KEY = 'mahlzeit-theme';
const SYSTEM_DARK = '(prefers-color-scheme: dark)';
const listeners = new Set();

function storedTheme() {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return value === 'dark' || value === 'light' ? value : null;
  } catch {
    return null; // storage blocked (private mode)
  }
}

const systemTheme = () => (window.matchMedia?.(SYSTEM_DARK).matches ? 'dark' : 'light');

export const currentTheme = () => storedTheme() ?? systemTheme();

function apply(theme = currentTheme()) {
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.style.colorScheme = theme; // native parts too: scrollbars, selects, date fields
  listeners.forEach((listener) => listener());
}

export function setTheme(theme) {
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    // storage blocked: the mode still changes until the page is reloaded
  }
  apply(theme);
}

export const toggleTheme = () => setTheme(currentTheme() === 'dark' ? 'light' : 'dark');

// Called once in main.jsx, before the first render, so the page doesn't flash light first.
// Follows other open tabs and, while nothing is stored, the operating system.
export function initTheme() {
  apply();
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) apply();
  });
  window.matchMedia?.(SYSTEM_DARK).addEventListener?.('change', () => {
    if (!storedTheme()) apply();
  });
}

function subscribe(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

const readTheme = () => document.documentElement.dataset.theme ?? 'light';

// For components: const dark = useTheme() === 'dark'
export function useTheme() {
  return useSyncExternalStore(subscribe, readTheme, () => 'light');
}
