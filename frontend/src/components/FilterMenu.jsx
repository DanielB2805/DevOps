import { useEffect, useRef, useState } from 'react';

const MENU_WIDTH = 190; // min-width of .recipe-list-menu-panel

// A filter chip that opens a small menu (Dietary, Cook time, Difficulty on the recipe list, C-21).
// Closes on Escape, on a click outside and (for single choice menus) after choosing.
// Styles live in pages/RecipeList.css.
export default function FilterMenu({ label, icon, active, children }) {
  const [open, setOpen] = useState(false);
  const [alignRight, setAlignRight] = useState(false);
  const root = useRef(null);
  const button = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (!root.current.contains(event.target)) setOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current.focus();
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  return (
    <div className="recipe-list-menu" ref={root}>
      <button
        ref={button}
        type="button"
        className={`recipe-list-chip ${active ? 'is-active' : ''}`}
        aria-expanded={open}
        onClick={() => {
          // Open towards the side with room, so the menu stays on screen (e.g. on phones)
          const { left } = button.current.getBoundingClientRect();
          setAlignRight(left + MENU_WIDTH > window.innerWidth - 16);
          setOpen((value) => !value);
        }}
      >
        {icon}
        {label}
      </button>
      {open && (
        <div className={`recipe-list-menu-panel ${alignRight ? 'is-right' : ''}`}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}
