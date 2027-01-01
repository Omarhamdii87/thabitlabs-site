import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Factory,
  Database,
  ExternalLink,
  FileText,
  Globe,
  Menu,
  Moon,
  Search,
  ShieldCheck,
  Sun,
  X,
  Zap,
} from 'lucide-react';
import {
  ROUTES,
  localizeRoute,
  toEnglishPath,
  useApp,
} from '../context/AppContext.jsx';
import { AstryxButton, AstryxThemeProvider } from './AstryxPrimitives.jsx';

export { ROUTES };

const COPY = {
  en: {
    skip: 'Skip to main content',
    brand: 'Thabit Labs',
    navLabel: 'Primary navigation',
    nav: [
      { key: 'home', label: 'Platform', href: ROUTES.home },
      { key: 'datasets', label: 'Datasets', href: ROUTES.datasets },
      { key: 'methodology', label: 'Methodology', href: ROUTES.methodology },
      { key: 'docs', label: 'API Docs', href: ROUTES.docs },
      { key: 'pricing', label: 'Pricing', href: '/#pricing' },
      { key: 'about', label: 'About', href: ROUTES.about },
      { key: 'contact', label: 'Contact', href: ROUTES.contact },
    ],
    searchBtn: 'Search',
    searchAria: 'Open command palette (Ctrl+K)',
    closeAria: 'Close',
    themeToLight: 'Switch to light theme',
    themeToDark: 'Switch to dark theme',
    langToggle: 'العربية',
    langAria: 'Switch language to Arabic',
    menuAria: 'Open menu',
    cmdkPlaceholder: 'Search 426 records: CN codes, grid factors, EgyptERA circulars...',
    cmdkLoading: 'Loading 426 primary-source records...',
    cmdkEmpty: 'No matching records found.',
    cmdkError: 'Unable to load search index. Try again shortly.',
    cmdkCount: (shown, total) => `${shown} shown of ${total} indexed records`,
    cmdkHint: 'Enter to open, Esc to close',
    cmdkGroups: {
      cbam: 'CBAM CN Code',
      grid: 'Grid Factor',
      reg: 'EgyptERA',
    },
    cookieTitle: 'Cookie Preferences',
    cookieDesc:
      'Thabit Labs defaults to essential storage only. No third-party advertising trackers run on this platform.',
    cookieEssentialTitle: 'Essential storage',
    cookieEssentialDesc:
      'Stores your theme, language, and consent choice locally in your browser. Always active.',
    cookieAnalyticsTitle: 'Optional analytics',
    cookieAnalyticsDesc:
      'Google Analytics uses cookies to measure visits, data downloads and enquiry clicks. Cloudflare measures page performance without cookies.',
    cookieEssentialOnly: 'Essential Only',
    cookieSave: 'Save Preferences',
    choiceTitle: 'Allow analytics?',
    choiceText: 'Google Analytics cookies measure visits, downloads and enquiry clicks. Cloudflare measures page performance. You can use every tool without analytics and change your choice in Cookie Settings.',
    decline: 'No thanks',
    allow: 'Allow analytics',
    footerCookieManage: 'Cookie Settings',
    footerTagline:
      'Check a product’s CBAM cost or compare Egypt’s electricity emission factors against the source data.',
    footerOfficeHeading: 'Registered Office',
    footerPlatformHeading: 'Explore',
    footerLegalHeading: 'Legal and Trust',
    footerConnectHeading: 'Resources',
    footerBrand: 'Brand System',
    footerDataNote: 'Egypt CBAM report',
    footerMasthead: 'THABIT LABS',
    footerPrivacy: 'Privacy Policy',
    footerTerms: 'Terms of Service',
    footerRefund: 'Refund Policy',
    footerLlms: 'llms.txt',
    footerLlmsFull: 'llms-full.txt',
    footerRss: 'RSS Feed',
    footerApi: 'API Manifest',
    footerNote:
      'Thabit Labs LLC, a New Mexico limited liability company (Entity ID 0008148065). Open datasets published under CC BY 4.0.',
  },
  ar: {
    skip: 'الانتقال إلى المحتوى الرئيسي',
    brand: 'ثابت لابز',
    navLabel: 'التنقل الرئيسي',
    nav: [
      { key: 'home', label: 'المنصة', href: ROUTES.home },
      { key: 'datasets', label: 'البيانات', href: ROUTES.datasets },
      { key: 'methodology', label: 'المنهجية', href: ROUTES.methodology },
      { key: 'docs', label: 'توثيق الواجهة', href: ROUTES.docs },
      { key: 'pricing', label: 'الأسعار', href: '/#pricing' },
      { key: 'about', label: 'عن الشركة', href: ROUTES.about },
      { key: 'contact', label: 'تواصل معنا', href: ROUTES.contact },
    ],
    searchBtn: 'بحث',
    searchAria: 'فتح لوحة البحث السريع',
    closeAria: 'إغلاق',
    themeToLight: 'التبديل إلى الوضع الفاتح',
    themeToDark: 'التبديل إلى الوضع الداكن',
    langToggle: 'English',
    langAria: 'التبديل إلى اللغة الإنجليزية',
    menuAria: 'فتح قائمة التنقل',
    cmdkPlaceholder: 'ابحث في 426 سجلاً: أكواد CBAM، معاملات الشبكة، الكتب الدورية...',
    cmdkLoading: 'جارٍ تحميل 426 سجلاً من المصادر الأولية...',
    cmdkEmpty: 'لا توجد نتائج مطابقة.',
    cmdkError: 'تعذر تحميل فهرس البحث حالياً.',
    cmdkCount: (shown, total) => `عرض ${shown} من أصل ${total} سجلاً مفهرساً`,
    cmdkHint: 'Enter للفتح، Esc للإغلاق',
    cmdkGroups: {
      cbam: 'كود CBAM',
      grid: 'معامل الشبكة',
      reg: 'جهاز تنظيم الكهرباء',
    },
    cookieTitle: 'تفضيلات ملفات الارتباط',
    cookieDesc:
      'تعتمد منصة ثابت لابز التخزين الأساسي فقط بشكل افتراضي، دون أي أدوات تتبع إعلانية.',
    cookieEssentialTitle: 'التخزين الأساسي',
    cookieEssentialDesc:
      'يحفظ اختيار المظهر واللغة وتفضيل الموافقة محلياً في المتصفح. مفعّل دائماً.',
    cookieAnalyticsTitle: 'التحليلات الاختيارية',
    cookieAnalyticsDesc:
      'تستخدم «إحصاءات Google» ملفات ارتباط لقياس الزيارات وتنزيل البيانات ونقرات الاستفسار. تقيس Cloudflare أداء الصفحة دون ملفات ارتباط.',
    cookieEssentialOnly: 'الأساسي فقط',
    cookieSave: 'حفظ التفضيلات',
    choiceTitle: 'هل تسمح بالتحليلات؟',
    choiceText: 'نستخدم ملفات ارتباط «إحصاءات Google» لقياس الزيارات والتنزيلات ونقرات الاستفسار. وتقيس Cloudflare أداء الصفحة. يمكنك استخدام جميع الأدوات دون التحليلات وتغيير اختيارك من إعدادات ملفات الارتباط.',
    decline: 'لا، شكرًا',
    allow: 'السماح بالتحليلات',
    footerCookieManage: 'إعدادات ملفات الارتباط',
    footerTagline:
      'احسب تكلفة CBAM لمنتجك أو قارن معاملات انبعاثات الكهرباء في مصر وراجع مصادرها.',
    footerOfficeHeading: 'المقر المسجل',
    footerPlatformHeading: 'تصفّح المنصة',
    footerLegalHeading: 'السياسات والثقة',
    footerConnectHeading: 'الموارد',
    footerBrand: 'الهوية البصرية',
    footerDataNote: 'تقرير مصر عن CBAM',
    footerMasthead: 'ثابت لابز',
    footerPrivacy: 'سياسة الخصوصية',
    footerTerms: 'شروط الاستخدام',
    footerRefund: 'سياسة الاسترداد',
    footerLlms: 'llms.txt',
    footerLlmsFull: 'llms-full.txt',
    footerRss: 'خلاصة RSS',
    footerApi: 'بيان البيانات',
    footerNote:
      'شركة Thabit Labs LLC، شركة ذات مسؤولية محدودة مسجلة في ولاية نيو مكسيكو، الولايات المتحدة (رقم الكيان 0008148065). البيانات المفتوحة برخصة CC BY 4.0.',
  },
};

export function ThabitMark({ className = 'tl-mark' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      width="28"
      height="28"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect
        width="64"
        height="64"
        rx="14"
        fill="var(--specimen-obsidian)"
      />
      <rect x="13" y="13" width="38" height="8" rx="1.5" fill="var(--amber)" />
      <path
        d="M13 25 H26 V51 H15 C13.9 51 13 50.1 13 49 Z"
        fill="var(--monolith-flank)"
      />
      <path
        d="M38 25 H51 V49 C51 50.1 50.1 51 49 51 H38 Z"
        fill="var(--monolith-flank)"
      />
      <rect x="29.5" y="21" width="5" height="30" rx="1.2" fill="var(--amber)" />
    </svg>
  );
}

let cachedIndexPromise = null;

function loadSearchIndex() {
  if (cachedIndexPromise) return cachedIndexPromise;
  cachedIndexPromise = Promise.all([
    fetch('/data/cbam_egypt_2026.json').then((r) => r.json()),
    fetch('/data/egypt_grid_factors.json').then((r) => r.json()),
    fetch('/data/egypt_electricity_regulations.json').then((r) => r.json()),
  ])
    .then(([cbam, grid, regs]) => {
      const items = [];

      if (cbam && Array.isArray(cbam.codes)) {
        for (const row of cbam.codes) {
          items.push({
            id: `cbam-${row.code_digits || row.cn_code}`,
            kind: 'cbam',
            title: `${row.cn_code}: ${row.category || row.sector}`,
            subtitle: `${row.sector} | 2026 · ${row.total} tCO2e/t (${row.table_used})`,
            searchText: `${row.cn_code} ${row.code_digits} ${row.sector} ${row.category} ${row.description} ${row.table_used}`.toLowerCase(),
            href: `${ROUTES.home}?cn=${encodeURIComponent(row.code_digits)}#workbench`,
            external: false,
          });
        }
      }

      if (grid && Array.isArray(grid.series)) {
        for (const s of grid.series) {
          items.push({
            id: `grid-${s.series_id}`,
            kind: 'grid',
            title: `${s.series_id} (${s.period})`,
            subtitle: `${s.g_per_kwh} ${s.gases === "CO2_only" ? "gCO₂" : "gCO₂e"}/kWh | ${s.source}`,
            searchText: `${s.series_id} ${s.source} ${s.period} ${s.metric_type} ${s.notes} ${s.g_per_kwh}`.toLowerCase(),
            href: `${ROUTES.sectorGrid}#factor-${encodeURIComponent(s.series_id)}`,
            external: false,
          });
        }
      }

      if (regs && Array.isArray(regs.documents)) {
        for (const doc of regs.documents) {
          const title = doc.title_en || doc.title_ar || doc.id;
          const subtitle = [
            doc.year || '',
            doc.doc_type || 'EgyptERA',
            doc.topic_tags ? doc.topic_tags.split(';').slice(0, 3).join(', ') : '',
          ]
            .filter(Boolean)
            .join(' | ');
          items.push({
            id: `reg-${doc.id}`,
            kind: 'reg',
            title,
            subtitle: subtitle || doc.title_ar || '',
            searchText: `${doc.id} ${doc.title_en || ''} ${doc.title_ar || ''} ${doc.year || ''} ${doc.number || ''} ${doc.topic_tags || ''}`.toLowerCase(),
            href: doc.source_url || `${ROUTES.datasets}?tab=regulations&q=${encodeURIComponent(doc.id)}`,
            external: Boolean(doc.source_url),
          });
        }
      }

      return items;
    })
    .catch((err) => {
      cachedIndexPromise = null;
      throw err;
    });

  return cachedIndexPromise;
}

function CommandPalette() {
  const { cmdkOpen, closeCmdk, lang } = useApp();
  const t = COPY[lang] || COPY.en;
  const inputRef = useRef(null);
  const [query, setQuery] = useState('');
  const [records, setRecords] = useState([]);
  const [status, setStatus] = useState('idle');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!cmdkOpen) return;
    setQuery('');
    setActiveIndex(0);
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, [cmdkOpen]);

  useEffect(() => {
    if (cmdkOpen && status === 'idle') {
      setStatus('loading');
      loadSearchIndex()
        .then((items) => {
          setRecords(items);
          setStatus('ready');
        })
        .catch(() => {
          setStatus('error');
        });
    }
  }, [cmdkOpen, status]);

  const filtered = useMemo(() => {
    if (!records.length) return [];
    const q = query.trim().toLowerCase().replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632));
    if (!q) return records.slice(0, 24);
    const terms = q.split(/\s+/).filter(Boolean);
    const out = [];
    for (let i = 0; i < records.length; i += 1) {
      const hay = records[i].searchText;
      let match = true;
      for (let j = 0; j < terms.length; j += 1) {
        if (!hay.includes(terms[j])) {
          match = false;
          break;
        }
      }
      if (match) {
        out.push(records[i]);
        if (out.length >= 40) break;
      }
    }
    return out;
  }, [records, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (cmdkOpen) {
      inputRef.current?.closest('.tl-modal')?.querySelector('[aria-selected="true"]')
        ?.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex, cmdkOpen]);

  if (!cmdkOpen) return null;

  function resolveItemHref(item) {
    return item.external ? item.href : localizeRoute(item.href, lang);
  }

  function handleKeyDown(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === 'Enter' && e.target === inputRef.current && filtered[activeIndex]) {
      e.preventDefault();
      const item = filtered[activeIndex];
      const targetHref = resolveItemHref(item);
      closeCmdk();
      if (item.external) {
        window.open(targetHref, '_blank', 'noopener,noreferrer');
      } else {
        window.location.assign(targetHref);
      }
    }
  }

  return (
    <div
      className="tl-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={t.searchBtn}
      onClick={(e) => {
        if (e.target === e.currentTarget) closeCmdk();
      }}
    >
      <div className="tl-modal" onKeyDown={handleKeyDown}>
        <div className="tl-cmdk-search">
          <Search size={18} aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            className="tl-cmdk-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.cmdkPlaceholder}
            aria-label={t.cmdkPlaceholder}
          />
          <button
            type="button"
            className="tl-icon-btn"
            onClick={closeCmdk}
            aria-label={t.closeAria}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <ul className="tl-cmdk-list" role="listbox">
          {status === 'loading' && (
            <li className="tl-cmdk-item">
              <span className="tl-cmdk-sub">{t.cmdkLoading}</span>
            </li>
          )}
          {status === 'error' && (
            <li className="tl-cmdk-item">
              <span className="tl-cmdk-sub">{t.cmdkError}</span>
            </li>
          )}
          {status === 'ready' && filtered.length === 0 && (
            <li className="tl-cmdk-item">
              <span className="tl-cmdk-sub">{t.cmdkEmpty}</span>
            </li>
          )}
          {status === 'ready' &&
            filtered.map((item, idx) => {
              const Icon =
                item.kind === 'cbam'
                  ? Database
                  : item.kind === 'grid'
                  ? Zap
                  : FileText;
              const targetHref = resolveItemHref(item);
              return (
                <li key={item.id} role="option" aria-selected={idx === activeIndex}>
                  <a
                    href={targetHref}
                    target={item.external ? '_blank' : undefined}
                    rel={item.external ? 'noopener noreferrer' : undefined}
                    className="tl-cmdk-item"
                    data-active={idx === activeIndex ? 'true' : 'false'}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => closeCmdk()}
                  >
                    <div className="tl-min-w-0">
                      <div className="tl-cmdk-title">
                        <bdi>{item.title}</bdi>
                      </div>
                      <div className="tl-cmdk-sub">
                        <bdi>{item.subtitle}</bdi>
                      </div>
                    </div>
                    <span className="tl-pill tl-shrink-0">
                      <Icon size={13} aria-hidden="true" />
                      <span>{t.cmdkGroups[item.kind]}</span>
                      {item.external && <ExternalLink size={12} aria-hidden="true" />}
                    </span>
                  </a>
                </li>
              );
            })}
        </ul>

        <div className="tl-cmdk-meta tabular">
          <span>
            {status === 'ready'
              ? t.cmdkCount(filtered.length, records.length)
              : t.cmdkLoading}
          </span>
          <span>{t.cmdkHint}</span>
        </div>
      </div>
    </div>
  );
}

function CookieManager() {
  const {
    lang,
    consent,
    saveConsent,
    hydrated,
    cookiesOpen,
    closeCookies,
  } = useApp();
  const t = COPY[lang] || COPY.en;
  const [analytics, setAnalytics] = useState(Boolean(consent.analytics));

  useEffect(() => {
    setAnalytics(Boolean(consent.analytics));
  }, [consent.analytics, cookiesOpen]);

  const prompt = useRef(null);
  const quiet = hydrated && (navigator.globalPrivacyControl ||
    navigator.doNotTrack === '1' || window.doNotTrack === '1');
  const policy = hydrated && toEnglishPath(window.location.pathname).replace(/\/$/, '') === ROUTES.privacy;
  const firstVisit = hydrated && !quiet && !policy && !consent.saved && !cookiesOpen;

  useEffect(() => {
    const node = prompt.current;
    if (!firstVisit || !node) return;
    if (node.showModal) node.showModal();
    else node.open = true;
    node.querySelector('button')?.focus({ preventScroll: true });
    return () => { if (node.open) node.close?.(); };
  }, [firstVisit]);

  return (
    <>
      {firstVisit && (
        <dialog
          ref={prompt}
          className="tl-first-choice"
          aria-labelledby="tl-first-title"
          aria-describedby="tl-first-copy"
          onKeyDown={event => event.stopPropagation()}
          onCancel={event => {
            event.preventDefault();
            saveConsent({ analytics: false });
          }}
        >
          <h2 id="tl-first-title"><ShieldCheck size={21} aria-hidden="true" />{t.choiceTitle}</h2>
          <p id="tl-first-copy">{t.choiceText}</p>
          <a href={localizeRoute(ROUTES.privacy, lang)}>{t.footerPrivacy}</a>
          <div className="tl-first-actions">
            <button type="button" onClick={() => saveConsent({ analytics: false })}>{t.decline}</button>
            <button type="button" onClick={() => saveConsent({ analytics: true })}>{t.allow}</button>
          </div>
        </dialog>
      )}

      {cookiesOpen && (
        <div
          className="tl-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tl-cookie-heading"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeCookies();
          }}
        >
          <div className="tl-modal">
            <div className="tl-modal-header">
              <div className="tl-modal-title-row">
                <ShieldCheck size={18} aria-hidden="true" />
                <h3 id="tl-cookie-heading">{t.cookieTitle}</h3>
              </div>
              <button
                type="button"
                className="tl-icon-btn"
                onClick={closeCookies}
                aria-label={t.closeAria}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </div>

            <div className="tl-modal-body">
              <p className="tl-cookie-desc">{t.cookieDesc}</p>

              <div className="tl-cookie-row">
                <div>
                  <h3>{t.cookieEssentialTitle}</h3>
                  <p className="tl-cookie-row-desc">{t.cookieEssentialDesc}</p>
                </div>
                <input
                  type="checkbox"
                  checked
                  disabled
                  aria-label={t.cookieEssentialTitle}
                />
              </div>

              <div className="tl-cookie-row">
                <div>
                  <h3>{t.cookieAnalyticsTitle}</h3>
                  <p className="tl-cookie-row-desc">{t.cookieAnalyticsDesc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={!quiet && analytics}
                  disabled={Boolean(quiet)}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  aria-label={t.cookieAnalyticsTitle}
                />
              </div>
            </div>

            <div className="tl-modal-footer">
              <AstryxButton
                variant="secondary"
                label={t.cookieEssentialOnly}
                onClick={() => saveConsent({ analytics: false })}
              />
              <AstryxButton
                variant="primary"
                label={t.cookieSave}
                onClick={() => saveConsent({ analytics: !quiet && analytics })}
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}

const TOOL_LINKS = [
  ['cbam', Factory, 'Estimate CBAM costs', 'احسب تكلفة CBAM'],
  ['grid', Zap, 'Compare grid factors', 'قارن معاملات انبعاثات الشبكة'],
  ['regs', FileText, 'Find electricity regulations', 'ابحث في لوائح الكهرباء'],
];

function ToolLinks({ lang, onChoose }) {
  return (
    <nav className="tl-tool-links" aria-label={lang === 'ar' ? 'أدوات البيانات' : 'Data tools'}>
      {TOOL_LINKS.map(([key, Icon, en, ar]) => (
        <a key={key} href={localizeRoute(key === 'cbam' ? '/#workbench' : `/?tool=${key}#workbench`, lang)}
          onClick={event => {
            if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
            onChoose?.();
            // On the platform, reuse the open workbench so switching tools keeps all inputs.
            const tab = document.getElementById('wb-tab-' + key);
            const workbench = document.getElementById('workbench');
            if (!tab || !workbench) return;
            event.preventDefault();
            tab.click();
            workbench.focus({ preventScroll: true });
            workbench.scrollIntoView();
          }}>
          <Icon size={20} aria-hidden="true" />
          <span>{lang === 'ar' ? ar : en}</span>
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      ))}
    </nav>
  );
}

export function Layout({ children, currentPath = '/' }) {
  const { lang, theme, toggleTheme, toggleLang, openCmdk, openCookies } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = COPY[lang] || COPY.en;
  const canonicalCurrent = toEnglishPath(currentPath);

  const menuButton = useRef(null);
  const drawer = useRef(null);
  useEffect(() => {
    if (!mobileOpen) return;
    function dismissOutside(event) {
      if (!drawer.current?.contains(event.target) && !menuButton.current?.contains(event.target)) {
        setMobileOpen(false);
      }
    }
    function escape(event) {
      if (event.key !== 'Escape') return;
      setMobileOpen(false);
      menuButton.current?.focus({ preventScroll: true });
    }
    const desktop = window.matchMedia('(min-width: 1121px)');
    const close = () => setMobileOpen(false);
    desktop.addEventListener('change', close);
    document.addEventListener('pointerdown', dismissOutside);
    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('keydown', escape);
    return () => {
      desktop.removeEventListener('change', close);
      document.removeEventListener('pointerdown', dismissOutside);
      document.removeEventListener('focusin', dismissOutside);
      document.removeEventListener('keydown', escape);
    };
  }, [mobileOpen]);

  // When the page mounts without prerendered HTML the browser can miss its fragment.
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!['pricing', 'workbench', 'calculator', 'enquiry-builder', 'builder', 'planned-markets', 'licensing-tiers-heading'].includes(id)) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'instant' });
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function isCurrent(href) {
    if (href.includes("#")) return false;
    const normalizedHref = toEnglishPath(href);
    if (normalizedHref === '/') {
      return canonicalCurrent === '/' || canonicalCurrent === '/index.html';
    }
    return canonicalCurrent === normalizedHref || canonicalCurrent === `${normalizedHref}.html`;
  }

  return (
    <AstryxThemeProvider mode={theme}>
      <div className="tl-shell">
        <a href="#main-content" className="tl-skip-link">
          {t.skip}
        </a>

        <header className="tl-header">
          <div className="tl-container tl-header-inner">
            <a href={localizeRoute(ROUTES.home, lang)} className="tl-brand">
              <ThabitMark />
              <span>{t.brand}</span>
            </a>

            <nav className="tl-nav" aria-label={t.navLabel}>
              {t.nav.map((item) => (
                <a
                  key={item.key}
                  href={localizeRoute(item.href, lang)}
                  className="tl-nav-link"
                  aria-current={isCurrent(item.href) ? 'page' : undefined}
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="tl-header-actions">
              <button
                type="button"
                className="tl-icon-btn"
                onClick={openCmdk}
                title={t.searchAria}
                aria-keyshortcuts="Control+K"
              >
                <Search size={15} aria-hidden="true" />
                <span className="tl-cmdk-label">{t.searchBtn}</span>
                <kbd className="tl-kbd" aria-hidden="true">
                  <bdi dir="ltr">Ctrl K</bdi>
                </kbd>
              </button>

              <button
                type="button"
                className="tl-icon-btn"
                onClick={toggleTheme}
                aria-label={theme === 'dark' ? t.themeToLight : t.themeToDark}
              >
                {theme === 'dark' ? (
                  <Sun size={16} aria-hidden="true" />
                ) : (
                  <Moon size={16} aria-hidden="true" />
                )}
              </button>

              <a
                href={localizeRoute(canonicalCurrent, lang === 'ar' ? 'en' : 'ar')}
                hrefLang={lang === 'ar' ? 'en' : 'ar'}
                className="tl-icon-btn"
                onClick={event => {
                  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  toggleLang();
                }}
                title={t.langAria}
              >
                <Globe size={15} aria-hidden="true" />
                <span lang={lang === 'ar' ? 'en' : 'ar'}>{t.langToggle}</span>
              </a>

              <button
                type="button"
                ref={menuButton}
                className="tl-icon-btn tl-mobile-toggle"
                onClick={() => setMobileOpen((prev) => !prev)}
                aria-expanded={mobileOpen}
                aria-controls={mobileOpen ? "site-nav-mobile" : undefined}
                aria-label={mobileOpen ? t.closeAria : t.menuAria}
              >
                {mobileOpen ? (
                  <X size={18} aria-hidden="true" />
                ) : (
                  <Menu size={18} aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {mobileOpen && (
            <div ref={drawer} className="tl-mobile-drawer" id="site-nav-mobile">
              <div className="tl-container">
                <ToolLinks lang={lang} onChoose={() => setMobileOpen(false)} />
              </div>
              <nav className="tl-container tl-mobile-nav" aria-label={t.navLabel}>
                {t.nav.map((item) => (
                  <a
                    key={item.key}
                    href={localizeRoute(item.href, lang)}
                    className="tl-nav-link"
                    aria-current={isCurrent(item.href) ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                  >
                    {item.label}
                  </a>
                ))}
              </nav>
            </div>
          )}
        </header>

        <main id="main-content" className="tl-main">
          {children}
        </main>

        <footer className="tl-footer">
          <div className="tl-container">
            <ToolLinks lang={lang} />
            <div className="tl-footer-grid">
              <div>
                <a href={localizeRoute(ROUTES.home, lang)} className="tl-brand">
                  <ThabitMark />
                  <span>{t.brand}</span>
                </a>
                <p className="tl-footer-tagline">{t.footerTagline}</p>
                <h2 className="tl-footer-heading tl-footer-office-heading">
                  {t.footerOfficeHeading}
                </h2>
                <address className="tl-footer-address">
                  <bdi dir="ltr">
                    1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                  </bdi>
                </address>
                <a href="mailto:contact@thabitlabs.com" className="tl-footer-link">
                  <bdi dir="ltr">contact@thabitlabs.com</bdi>
                </a>
              </div>

              <div>
                <h2 className="tl-footer-heading">{t.footerPlatformHeading}</h2>
                <ul className="tl-footer-list">
                  {t.nav.map((item) => (
                    <li key={item.key}>
                      <a
                        href={localizeRoute(item.href, lang)}
                        className="tl-footer-link"
                        aria-current={isCurrent(item.href) ? 'page' : undefined}
                      >
                        {item.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <h2 className="tl-footer-heading">{t.footerLegalHeading}</h2>
                <ul className="tl-footer-list">
                  <li>
                    <a
                      href={localizeRoute(ROUTES.privacy, lang)}
                      className="tl-footer-link"
                    >
                      {t.footerPrivacy}
                    </a>
                  </li>
                  <li>
                    <a
                      href={localizeRoute(ROUTES.terms, lang)}
                      className="tl-footer-link"
                    >
                      {t.footerTerms}
                    </a>
                  </li>
                  <li>
                    <a
                      href={localizeRoute(ROUTES.refund, lang)}
                      className="tl-footer-link"
                    >
                      {t.footerRefund}
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      className="tl-footer-link"
                      onClick={openCookies}
                    >
                      {t.footerCookieManage}
                    </button>
                  </li>
                </ul>
              </div>

              <div>
                <h2 className="tl-footer-heading">{t.footerConnectHeading}</h2>
                <ul className="tl-footer-list">
                  <li>
                    <a
                      href={localizeRoute(ROUTES.dataNote01, lang)}
                      className="tl-footer-link"
                    >
                      {t.footerDataNote}
                    </a>
                  </li>
                  <li>
                    <a
                      href={localizeRoute(ROUTES.brand, lang)}
                      className="tl-footer-link"
                    >
                      {t.footerBrand}
                    </a>
                  </li>
                  <li>
                    <a href="/llms.txt" className="tl-footer-link">
                      <bdi dir="ltr">{t.footerLlms}</bdi>
                    </a>
                  </li>
                  <li>
                    <a href="/llms-full.txt" className="tl-footer-link">
                      <bdi dir="ltr">{t.footerLlmsFull}</bdi>
                    </a>
                  </li>
                  <li>
                    <a href="/rss.xml" className="tl-footer-link">
                      {t.footerRss}
                    </a>
                  </li>
                  <li>
                    <a href="/data/manifest.json" className="tl-footer-link">
                      {t.footerApi}
                    </a>
                  </li>
                </ul>
              </div>
            </div>

            <div
              className="tl-footer-masthead"
              aria-hidden="true"
              data-text={t.footerMasthead}
            />

            <div className="tl-footer-bottom">
              <span>{t.footerNote}</span>
              <span className="mono">
                <bdi dir="ltr">thabitlabs.com</bdi>
              </span>
            </div>
          </div>
        </footer>

        <CommandPalette />
        <CookieManager />
      </div>
    </AstryxThemeProvider>
  );
}
