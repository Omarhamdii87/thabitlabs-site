import React from 'react';
import { renderToString } from 'react-dom/server';
import App from './App.jsx';
import { SEO_ROUTES, SITE_URL } from './data/seoRoutes.js';

export { SEO_ROUTES, SITE_URL };

export function render(pathname) {
  return renderToString(<App pathname={pathname} />);
}
