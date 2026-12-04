import React from 'react';
import './styles/tokens.css';
import './pages/pages.css';
import { AppProvider } from './context/AppContext.jsx';
import { Layout } from './components/Layout.jsx';
import { SECTOR_CONFIGS, normalizePath } from './data/seoRoutes.js';
import HomePage from './pages/HomePage.jsx';
import AboutPage from './pages/AboutPage.jsx';
import DocsPage from './pages/DocsPage.jsx';
import DatasetsPage from './pages/DatasetsPage.jsx';
import ContactPage from './pages/ContactPage.jsx';
import LegalPage from './pages/LegalPage.jsx';
import SectorSeoPage from './pages/SectorSeoPage.jsx';

function resolvePage(currentPath) {
  if (currentPath === '/about.html') return <AboutPage />;
  if (currentPath === '/docs.html') return <DocsPage />;
  if (currentPath === '/datasets.html') return <DatasetsPage />;
  if (currentPath === '/contact.html') return <ContactPage />;
  if (currentPath === '/terms.html') return <LegalPage doc="terms" />;
  if (currentPath === '/privacy.html') return <LegalPage doc="privacy" />;
  if (currentPath === '/refund.html') return <LegalPage doc="refund" />;
  if (SECTOR_CONFIGS[currentPath]) return <SectorSeoPage path={currentPath} />;
  return <HomePage />;
}

export default function App({ pathname = '/' }) {
  const currentPath = normalizePath(pathname);
  return (
    <AppProvider>
      <Layout currentPath={currentPath}>{resolvePage(currentPath)}</Layout>
    </AppProvider>
  );
}
