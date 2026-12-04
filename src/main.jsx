import React from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import App from './App.jsx';

const rootEl = document.getElementById('root');
const pathname = typeof window !== 'undefined' ? window.location.pathname : '/';

if (rootEl) {
  if (rootEl.hasChildNodes()) {
    hydrateRoot(rootEl, <App pathname={pathname} />);
  } else {
    createRoot(rootEl).render(<App pathname={pathname} />);
  }
}
