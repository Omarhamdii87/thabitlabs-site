import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

export const STORAGE_KEYS = {
  theme: 'thabit_v9_theme',
  legacyTheme: 'thabit_v5_scheme',
  lang: 'thabit_v9_lang',
  consent: 'thabit_consent',
};

export const ROUTES = {
  home: '/',
  datasets: '/datasets.html',
  docs: '/docs.html',
  about: '/about.html',
  contact: '/contact.html',
  privacy: '/privacy.html',
  terms: '/terms.html',
  refund: '/refund.html',
  sectorSteel: '/cbam-egypt-steel/',
  sectorCement: '/cbam-egypt-cement/',
  sectorAluminium: '/cbam-egypt-aluminium/',
  sectorFertilisers: '/cbam-egypt-fertilisers/',
  sectorGrid: '/egypt-grid-emission-factor/',
};

export const DEFAULT_CONSENT = {
  essential: true,
  analytics: false,
  saved: false,
  updatedAt: null,
};

const AppContext = createContext(null);

function isBrowser() {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

function readStoredTheme(initialTheme) {
  if (!isBrowser()) return initialTheme;
  try {
    const saved =
      window.localStorage.getItem(STORAGE_KEYS.theme) ||
      window.localStorage.getItem(STORAGE_KEYS.legacyTheme);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts
  }
  return initialTheme;
}

function readStoredLang(initialLang) {
  if (!isBrowser()) return initialLang;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS.lang);
    if (saved === 'en' || saved === 'ar') return saved;
  } catch {
    // Ignore storage access errors
  }
  return initialLang;
}

function readStoredConsent() {
  if (!isBrowser()) return DEFAULT_CONSENT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.consent);
    if (!raw) return DEFAULT_CONSENT;
    const parsed = JSON.parse(raw);
    return {
      essential: true,
      analytics: Boolean(parsed.analytics),
      saved: true,
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

export function AppProvider({
  children,
  initialLang = 'en',
  initialTheme = 'dark',
}) {
  const [lang, setLangState] = useState(initialLang);
  const [theme, setThemeState] = useState(initialTheme);
  const [consent, setConsentState] = useState(DEFAULT_CONSENT);
  const [cookiesOpen, setCookiesOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted client preferences safely after mount
  useEffect(() => {
    setLangState(readStoredLang(initialLang));
    setThemeState(readStoredTheme(initialTheme));
    setConsentState(readStoredConsent());
    setHydrated(true);
  }, [initialLang, initialTheme]);

  // Sync HTML attributes for theme
  useEffect(() => {
    if (!isBrowser()) return;
    document.documentElement.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute('content', theme);
    }
    if (hydrated) {
      try {
        window.localStorage.setItem(STORAGE_KEYS.theme, theme);
        window.localStorage.setItem(STORAGE_KEYS.legacyTheme, theme);
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [theme, hydrated]);

  // Sync HTML attributes for language and direction
  useEffect(() => {
    if (!isBrowser()) return;
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.setAttribute('lang', lang);
    document.documentElement.setAttribute('dir', dir);
    if (hydrated) {
      try {
        window.localStorage.setItem(STORAGE_KEYS.lang, lang);
      } catch {
        // Ignore storage quota errors
      }
    }
  }, [lang, hydrated]);

  // Global keyboard shortcuts (Ctrl+K / Cmd+K and Escape)
  useEffect(() => {
    if (!isBrowser()) return;
    function onKeyDown(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmdkOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setCmdkOpen(false);
        setCookiesOpen(false);
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const setLang = useCallback((next) => {
    if (next === 'en' || next === 'ar') {
      setLangState(next);
    }
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'ar' ? 'en' : 'ar'));
  }, []);

  const setTheme = useCallback((next) => {
    if (next === 'light' || next === 'dark') {
      setThemeState(next);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const saveConsent = useCallback((nextPrefs) => {
    const record = {
      essential: true,
      analytics: Boolean(nextPrefs && nextPrefs.analytics),
      saved: true,
      updatedAt: new Date().toISOString(),
    };
    setConsentState(record);
    setCookiesOpen(false);
    if (isBrowser()) {
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.consent,
          JSON.stringify({
            essential: record.essential,
            analytics: record.analytics,
            updatedAt: record.updatedAt,
          })
        );
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const openCookies = useCallback(() => setCookiesOpen(true), []);
  const closeCookies = useCallback(() => setCookiesOpen(false), []);
  const openCmdk = useCallback(() => setCmdkOpen(true), []);
  const closeCmdk = useCallback(() => setCmdkOpen(false), []);

  const value = useMemo(
    () => ({
      lang,
      isRtl: lang === 'ar',
      setLang,
      toggleLang,
      theme,
      setTheme,
      toggleTheme,
      consent,
      saveConsent,
      hydrated,
      cookiesOpen,
      openCookies,
      closeCookies,
      cmdkOpen,
      openCmdk,
      closeCmdk,
    }),
    [
      lang,
      setLang,
      toggleLang,
      theme,
      setTheme,
      toggleTheme,
      consent,
      saveConsent,
      hydrated,
      cookiesOpen,
      openCookies,
      closeCookies,
      cmdkOpen,
      openCmdk,
      closeCmdk,
    ]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
