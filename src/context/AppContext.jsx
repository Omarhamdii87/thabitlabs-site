import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const CF_BEACON_TOKEN = 'e5db7c72eaef4139bfdd4458a391ea91';

export const STORAGE_KEYS = {
  theme: 'thabit_v9_theme',
  legacyTheme: 'thabit_v5_scheme',
  lang: 'thabit_v9_lang',
  consent: 'thabit_consent',
};

export const ROUTES = {
  home: '/',
  datasets: '/datasets',
  methodology: '/methodology',
  dataNote01: '/notes/cbam-egypt-2026',
  docs: '/docs',
  about: '/about',
  brand: '/brand',
  contact: '/contact',
  privacy: '/privacy',
  terms: '/terms',
  refund: '/refund',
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

function splitUrlSuffix(rawPath) {
  const input = typeof rawPath === 'string' && rawPath.length > 0 ? rawPath : '/';
  const hashIdx = input.indexOf('#');
  const beforeHash = hashIdx >= 0 ? input.slice(0, hashIdx) : input;
  const hash = hashIdx >= 0 ? input.slice(hashIdx) : '';
  const queryIdx = beforeHash.indexOf('?');
  const pathname = queryIdx >= 0 ? beforeHash.slice(0, queryIdx) : beforeHash;
  const search = queryIdx >= 0 ? beforeHash.slice(queryIdx) : '';
  return { pathname: pathname || '/', search, hash };
}

function cleanPathname(pathname) {
  let p = pathname || '/';
  if (!p.startsWith('/')) p = `/${p}`;
  if (p === '/index.html') return '/';
  if (p === '/ar' || p === '/ar/index.html') return '/ar/';
  if (p.endsWith('/index.html')) {
    return p.slice(0, -'index.html'.length);
  }
  return p;
}

export function detectLangFromPath(pathname) {
  const clean = cleanPathname(splitUrlSuffix(pathname).pathname);
  return clean === '/ar/' || clean.startsWith('/ar/') ? 'ar' : 'en';
}

export function toEnglishPath(path) {
  const { pathname, search, hash } = splitUrlSuffix(path);
  const clean = cleanPathname(pathname);
  let enPath = clean;
  if (clean === '/ar/' || clean === '/ar') {
    enPath = '/';
  } else if (clean.startsWith('/ar/')) {
    enPath = clean.slice(3);
  }
  return `${enPath}${search}${hash}`;
}

export function toArabicPath(path) {
  const { pathname, search, hash } = splitUrlSuffix(path);
  const clean = cleanPathname(pathname);
  let arPath = clean;
  if (clean === '/' || clean === '') {
    arPath = '/ar/';
  } else if (clean === '/ar/' || clean.startsWith('/ar/')) {
    arPath = clean;
  } else {
    arPath = `/ar${clean}`;
  }
  return `${arPath}${search}${hash}`;
}

export function localizeRoute(path, lang) {
  if (typeof path !== 'string' || !path) {
    return lang === 'ar' ? '/ar/' : '/';
  }
  if (/^(https?:|mailto:|tel:|#)/i.test(path)) {
    return path;
  }
  return lang === 'ar' ? toArabicPath(path) : toEnglishPath(path);
}

// Interactive pages switch language in memory to retain calculations and drafts.
// Keep its metadata in sync with the canonical, server-rendered page.
function switchWorkbenchLanguage(lang, target) {
  const source = document.getElementById('workbench-locales');
  if (!source) return false;
  const meta = JSON.parse(source.textContent)[lang];
  if (!meta) return false;
  window.history.replaceState(window.history.state, '', target);
  document.title = meta.title;
  document.querySelector('link[rel="canonical"]').href = meta.url;
  document.querySelector('meta[name="description"]').content = meta.description;
  document.querySelector('script[type="application/ld+json"]').textContent = JSON.stringify(meta.schema);
  for (const field of ['title', 'description', 'image']) {
    document.querySelector(`meta[property="og:${field}"]`).content = meta[field];
    document.querySelector(`meta[name="twitter:${field}"]`).content = meta[field];
  }
  document.querySelector('meta[property="og:url"]').content = meta.url;
  document.querySelector('meta[property="og:locale"]').content = lang === 'ar' ? 'ar_EG' : 'en_GB';
  document.querySelector('meta[property="og:locale:alternate"]').content = lang === 'ar' ? 'en_GB' : 'ar_EG';
  return true;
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

function readStoredConsent() {
  if (!isBrowser()) return DEFAULT_CONSENT;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.consent);
    if (!raw) return DEFAULT_CONSENT;
    const parsed = JSON.parse(raw);
    return {
      essential: true,
      analytics: parsed.version === 2 && parsed.analytics === true,
      saved: parsed.analytics === false || (parsed.version === 2 && parsed.analytics === true),
      updatedAt: parsed.updatedAt || null,
    };
  } catch {
    return DEFAULT_CONSENT;
  }
}

export function AppProvider({
  children,
  initialLang,
  initialTheme = 'dark',
}) {
  const resolvedInitialLang =
    initialLang === 'ar' || initialLang === 'en'
      ? initialLang
      : isBrowser()
      ? detectLangFromPath(window.location.pathname)
      : 'en';

  const [lang, setLangState] = useState(resolvedInitialLang);
  const [theme, setThemeState] = useState(initialTheme);
  const [consent, setConsentState] = useState(DEFAULT_CONSENT);
  const [cookiesOpen, setCookiesOpen] = useState(false);
  const [cmdkOpen, setCmdkOpen] = useState(false);
  const [hydrated, setHydrated] = useState(false);

  // Hydrate persisted client preferences safely after mount.
  // URL path language (/ar/ vs /) stays authoritative to avoid SSR hydration drift.
  useEffect(() => {
    setLangState(resolvedInitialLang);
    setThemeState(readStoredTheme(initialTheme));
    setConsentState(readStoredConsent());
    setHydrated(true);
  }, [resolvedInitialLang, initialTheme]);

  // Another tab may have already recorded or withdrawn the decision.
  useEffect(() => {
    function onStorage(e) {
      if (e.key === STORAGE_KEYS.consent || e.key === null) {
        setConsentState(readStoredConsent());
        setCookiesOpen(false);
      }
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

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

  const navigateForLang = useCallback((nextLang) => {
    if (!isBrowser()) return;
    try {
      window.localStorage.setItem(STORAGE_KEYS.lang, nextLang);
    } catch {
      // Ignore storage errors
    }
    const currentFull = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const targetPath = localizeRoute(currentFull, nextLang);
    const currentCanonical = `${cleanPathname(window.location.pathname)}${window.location.search}${window.location.hash}`;
    if (targetPath && targetPath !== currentCanonical) {
      if (switchWorkbenchLanguage(nextLang, targetPath)) return;
      window.location.href = targetPath;
    }
  }, []);

  const setLang = useCallback(
    (next) => {
      if (next !== 'en' && next !== 'ar') return;
      setLangState(next);
      navigateForLang(next);
    },
    [navigateForLang]
  );

  const toggleLang = useCallback(() => {
    const next = lang === 'ar' ? 'en' : 'ar';
    setLangState(next);
    navigateForLang(next);
  }, [lang, navigateForLang]);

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
      let localOnly = null;
      try {
        window.localStorage.setItem(
          STORAGE_KEYS.consent,
          JSON.stringify({
            essential: record.essential,
            version: 2,
            analytics: record.analytics,
            updatedAt: record.updatedAt,
          })
        );
      } catch {
        // Honour this choice here even if the browser refuses persistent storage.
        localOnly = record.analytics;
        if (!localOnly) {
          try { window.localStorage.removeItem(STORAGE_KEYS.consent); } catch {}
        }
      }
      window.dispatchEvent(new CustomEvent("thabit:consent", { detail: { localOnly } }));
    }
  }, []);

  // Cloudflare Web Analytics loads only after the visitor opts in to analytics.
  useEffect(() => {
    if (!isBrowser() || !consent.analytics || navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
    if (document.querySelector('script[data-tl-beacon]')) return;
    const script = document.createElement('script');
    script.defer = true;
    script.src = 'https://static.cloudflareinsights.com/beacon.min.js';
    script.setAttribute('data-cf-beacon', JSON.stringify({ token: CF_BEACON_TOKEN }));
    script.setAttribute('data-tl-beacon', '');
    document.body.appendChild(script);
  }, [consent.analytics]);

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
      toArabicPath,
      toEnglishPath,
      localizeRoute,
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
