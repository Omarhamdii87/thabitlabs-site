import React from 'react';
import './styles/fonts.css';
import './styles/tokens.css';
import './pages/pages.css';
import {
  AppProvider,
  detectLangFromPath,
  toEnglishPath,
} from './context/AppContext.jsx';
import { Layout } from './components/Layout.jsx';
import { SECTOR_CONFIGS, normalizePath } from './data/seoRoutes.js';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import BrandPage from './pages/BrandPage.jsx';
import DocsPage from './pages/DocsPage.jsx';
import DatasetsPage from './pages/DatasetsPage.jsx';
import MethodologyPage from './pages/MethodologyPage.jsx';
import DataNotePage from './pages/DataNotePage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import LegalPage from './pages/LegalPage.jsx';
import SectorSeoPage from './pages/SectorSeoPage.jsx';

function resolvePage(basePath) {
  if (basePath === '/about' || basePath === '/about.html') return <AboutPage />;
  if (basePath === '/brand' || basePath === '/brand.html') return <BrandPage />;
  if (basePath === '/docs' || basePath === '/docs.html') return <DocsPage />;
  if (basePath === '/datasets' || basePath === '/datasets.html') return <DatasetsPage />;
  if (basePath === '/methodology' || basePath === '/methodology.html') return <MethodologyPage />;
  if (basePath === '/notes/cbam-egypt-2026' || basePath === '/notes/cbam-egypt-2026.html') return <DataNotePage />;
  if (basePath === '/contact' || basePath === '/contact.html') return <ContactPage />;
  if (basePath === '/terms' || basePath === '/terms.html') return <LegalPage doc="terms" />;
  if (basePath === '/privacy' || basePath === '/privacy.html') return <LegalPage doc="privacy" />;
  if (basePath === '/refund' || basePath === '/refund.html') return <LegalPage doc="refund" />;
  if (SECTOR_CONFIGS[basePath]) return <SectorSeoPage path={basePath} />;
  return <HomePage />;
}

export default function App({ pathname = '/' }) {
  const currentPath = normalizePath(pathname);
  const initialLang = detectLangFromPath(currentPath);
  const basePath = normalizePath(toEnglishPath(currentPath));

  return (
    <AppProvider initialLang={initialLang}>
      <Layout currentPath={currentPath}>{resolvePage(basePath)}</Layout>
    </AppProvider>
  );
}
