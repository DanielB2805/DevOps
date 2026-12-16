import { useState } from 'react';
import {
  applySettings,
  defaultSettings,
  loadSettings,
  resetSettings,
  saveSettings,
  SLIDERS,
} from '../utils/accessibility';

const SLIDER_TEXT = {
  textSize: {
    label: 'Text size',
    hint: 'Makes text, buttons and pictures bigger on every page.',
  },
  contrast: {
    label: 'Contrast',
    hint: 'Dark colors get darker and light ones lighter, so text stands out more.',
  },
  textWeight: {
    label: 'Text thickness',
    hint: 'Draws every letter a bit thicker.',
  },
};

// "Accessibility" card on the Edit profile page. Every change shows on the whole page right
// away and is saved in this browser (utils/accessibility.js). Styles: ProfileSettings.css.
export default function AccessibilitySettings() {
  const [settings, setSettings] = useState(loadSettings);
  // Text size while the slider is dragged: applied only when it is let go, because a bigger
  // page would move the slider away from under the mouse
  const [textSizeDraft, setTextSizeDraft] = useState(null);

  function change(name, value) {
    const next = { ...settings, [name]: value };
    setSettings(next);
    applySettings(next);
    saveSettings(next);
  }

  function commitTextSize() {
    if (textSizeDraft === null) return;
    change('textSize', textSizeDraft);
    setTextSizeDraft(null);
  }

  const defaults = defaultSettings();
  const isDefault = Object.keys(defaults).every((name) => settings[name] === defaults[name]);

  return (
    <section className="settings-card" aria-labelledby="settings-accessibility">
      <div>
        <h2 className="settings-card-title" id="settings-accessibility">
          Accessibility
        </h2>
        <p className="settings-hint settings-card-hint">
          Changes apply to every page straight away and are saved on this device only.
        </p>
      </div>

      {Object.entries(SLIDERS).map(([name, { min, max, step, format }]) => {
        const isTextSize = name === 'textSize';
        const value = isTextSize && textSizeDraft !== null ? textSizeDraft : settings[name];
        const id = `a11y-${name}`;
        return (
          <div className="settings-field" key={name}>
            <div className="settings-label-row">
              <label className="settings-label" htmlFor={id}>
                {SLIDER_TEXT[name].label}
              </label>
              <output className="settings-slider-value" htmlFor={id}>
                {format(value)}
              </output>
            </div>
            <input
              className="settings-slider"
              id={id}
              type="range"
              min={min}
              max={max}
              step={step}
              value={value}
              aria-valuetext={format(value)}
              aria-describedby={`${id}-hint`}
              onChange={(e) =>
                isTextSize
                  ? setTextSizeDraft(Number(e.target.value))
                  : change(name, Number(e.target.value))
              }
              {...(isTextSize && {
                onPointerUp: commitTextSize,
                onKeyUp: commitTextSize,
                onBlur: commitTextSize,
              })}
            />
            <div className="settings-slider-scale" aria-hidden="true">
              <span>{format(min)}</span>
              <span>{format(max)}</span>
            </div>
            <p className="settings-hint" id={`${id}-hint`}>
              {SLIDER_TEXT[name].hint}
            </p>
          </div>
        );
      })}

      <label className="settings-switch">
        <input
          type="checkbox"
          checked={settings.reduceMotion}
          onChange={(e) => change('reduceMotion', e.target.checked)}
        />
        <span className="settings-switch-track" aria-hidden="true" />
        <span>
          <span className="settings-label">Fewer animations</span>
          <span className="settings-hint settings-switch-hint">
            Cards, menus and dialogs appear without moving or fading.
          </span>
        </span>
      </label>

      <div className="settings-footer">
        <button
          type="button"
          className="settings-button settings-button-light"
          onClick={() => {
            setTextSizeDraft(null);
            setSettings(resetSettings());
          }}
          disabled={isDefault && textSizeDraft === null}
        >
          Reset to default
        </button>
      </div>
    </section>
  );
}
