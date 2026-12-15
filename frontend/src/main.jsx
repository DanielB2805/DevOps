import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './context/AuthContext.jsx';
import { initAccessibility } from './utils/accessibility.js';
import { initTheme } from './utils/theme.js';
import './theme.css';
import './accessibility.css';

// Light / dark mode and Edit profile → Accessibility, before anything is drawn
initTheme();
initAccessibility();

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
