// Accessibility settings (Edit profile → Accessibility). They apply to the whole app and are
// stored in this browser only: there is no backend field for them, and they often depend on
// the device anyway (phone vs. big screen). Styles: src/accessibility.css.

const STORAGE_KEY = 'mahlzeit-accessibility';

// Sliders: value range and the names shown for each step
export const SLIDERS = {
  textSize: {
    min: 100,
    max: 150,
    step: 10,
    format: (v) => `${v} %`,
  },
  contrast: {
    min: 100,
    max: 150,
    step: 25,
    format: (v) => ({ 100: 'Normal', 125: 'Higher', 150: 'Highest' })[v] ?? `${v} %`,
  },
  textWeight: {
    min: 0,
    max: 3,
    step: 1,
    format: (v) => ['Normal', 'Medium', 'Bold', 'Extra bold'][v] ?? String(v),
  },
};

// Text weight steps as the width of an outline around every letter (px). Works for every font
// and weight on the page without changing the layout, unlike font-weight.
const STROKE_WIDTHS = [0, 0.25, 0.5, 0.8];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// Without saved settings, "Fewer animations" follows the operating system
export const defaultSettings = () => ({
  textSize: 100,
  contrast: 100,
  textWeight: 0,
  reduceMotion: Boolean(prefersReducedMotion()),
});

// Saved values are checked, so an old or edited entry can't break the page
function clean(saved) {
  const settings = defaultSettings();
  for (const [name, { min, max, step }] of Object.entries(SLIDERS)) {
    const value = Number(saved?.[name]);
    if (Number.isFinite(value) && value >= min && value <= max && (value - min) % step === 0) {
      settings[name] = value;
    }
  }
  if (typeof saved?.reduceMotion === 'boolean') settings.reduceMotion = saved.reduceMotion;
  return settings;
}

export function loadSettings() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? clean(JSON.parse(raw)) : defaultSettings();
  } catch {
    return defaultSettings(); // storage blocked (private mode) or broken JSON
  }
}

export function saveSettings(settings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // storage blocked: the settings still apply until the page is reloaded
  }
}

export function resetSettings() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // nothing saved, nothing to remove
  }
  const settings = defaultSettings();
  applySettings(settings);
  return settings;
}

// Puts the settings on <html>, so every page follows them
export function applySettings(settings) {
  const root = document.documentElement;
  // zoom scales text, spacing and images together, like the browser zoom (all CSS uses px)
  root.style.zoom = settings.textSize === 100 ? '' : String(settings.textSize / 100);
  root.style.setProperty('--a11y-contrast', String(settings.contrast / 100));
  root.style.setProperty('--a11y-stroke', `${STROKE_WIDTHS[settings.textWeight] ?? 0}px`);
  root.classList.toggle('a11y-contrast', settings.contrast !== 100);
  root.classList.toggle('a11y-bold', settings.textWeight > 0);
  root.classList.toggle('a11y-reduce-motion', settings.reduceMotion);
}

// Called once in main.jsx, before the first render, so nothing jumps after loading.
// Other open tabs follow a change straight away.
export function initAccessibility() {
  applySettings(loadSettings());
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) applySettings(loadSettings());
  });
}
