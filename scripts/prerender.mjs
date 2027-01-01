import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const publicDir = resolve(rootDir, 'public');
const ssrEntryUrl = pathToFileURL(resolve(rootDir, '.ssr-dist/entry-server.js')).href;

const manifestPath = resolve(publicDir, '.vite/manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const entryChunk = manifest['index.html'] || Object.values(manifest).find((m) => m.isEntry);

if (!entryChunk) {
  throw new Error('Could not locate Vite client entry in public/.vite/manifest.json');
}

const HALLMARK_STAMP =
  '/* Hallmark v2.0.0 | theme: obsidian-solar (custom) | genre: modern-minimal | signature: architectural twilight editorial + inline hairline terrain */\n';

for (const cssRel of entryChunk.css || []) {
  const cssAbs = resolve(publicDir, cssRel);
  const rawCss = readFileSync(cssAbs, 'utf8');
  if (!rawCss.startsWith('/* Hallmark ')) {
    writeFileSync(cssAbs, HALLMARK_STAMP + rawCss, 'utf8');
  }
}

const jsTag = `<script type="module" src="/${entryChunk.file}"></script>`;
const cssTags = (entryChunk.css || [])
  .map((href) => `<link rel="stylesheet" href="/${href}">`)
  .join('\n  ');
const CRITICAL_CSS =
  '<style>/* Hallmark v2.0.0 | theme: obsidian-solar | genre: modern-minimal */\nhtml,body{overflow-x:clip}:focus-visible{outline:2px solid var(--amber);outline-offset:2px}button:active,a:active{transform:translateY(1px)}button:disabled,input:disabled{background-color:var(--surface);border-color:var(--line);color:var(--subtle);cursor:not-allowed}</style>';

const { render, SEO_ROUTES, SITE_URL } = await import(ssrEntryUrl);

function escapeAttr(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

// Theme FOUC guard only: URL path (/ar/ vs /) stays authoritative for lang/dir to prevent hydration mismatch
const FOUC_SCRIPT = `<script>(function(){try{var t=localStorage.getItem('thabit_v9_theme')||localStorage.getItem('thabit_v5_scheme');if(t==='light'||t==='dark'){document.documentElement.setAttribute('data-theme',t);var m=document.querySelector('meta[name="color-scheme"]');if(m)m.setAttribute('content',t);}}catch(e){}})();</script>`;

const GRID_PATH = '/egypt-grid-emission-factor/';
// The language switch replaces the image URL in place. Both cards have the
// same data, so their bilingual alternative stays accurate in either direction.
const GRID_ALT = 'Egypt’s electricity emission factors / معاملات انبعاثات الكهرباء في مصر | EEHC 2024/25 · Fiscal year / عام مالي · Generation / التوليد · 380.86 g CO₂/kWh | Ember 2025 · Calendar year / سنة ميلادية · Lifecycle / دورة الحياة · 558.91 g CO₂e/kWh';

function pickOgImage(route) {
  const p = route.enPath;
  if (p === '/brand') return `${SITE_URL}/og/brand.png?v=16`;
  if (p === '/cbam-egypt-steel/') return `${SITE_URL}/og/steel.png?v=16`;
  if (p === '/cbam-egypt-cement/') return `${SITE_URL}/og/cement.png?v=16`;
  if (p === '/cbam-egypt-aluminium/') return `${SITE_URL}/og/aluminium.png?v=16`;
  if (p === '/cbam-egypt-fertilisers/') return `${SITE_URL}/og/fertilisers.png?v=16`;
  if (p === GRID_PATH) {
    return route.lang === 'ar'
      ? `${SITE_URL}/og/grid-ar.png?v=5e0dac41a0b7`
      : `${SITE_URL}/og/grid.png?v=c4771397d035`;
  }
  if (route.lang === 'ar') return `${SITE_URL}/og/home-ar.png?v=16`;
  return `${SITE_URL}/og/home-en.png?v=16`;
}

const localePair = path => Object.fromEntries(SEO_ROUTES.filter(r => r.enPath === path).map(r => [r.lang, {
  title: r.title, description: r.description, url: SITE_URL + r.path,
  image: pickOgImage(r), schema: r.jsonLd(),
}]));
const localeData = path => JSON.stringify(localePair(path)).replace(/</g, '\\u003c');

for (const route of SEO_ROUTES) {
  const appHtml = render(route.path);
  const canonical = `${SITE_URL}${route.path}`;
  const enHref = `${SITE_URL}${route.enPath}`;
  const arHref = `${SITE_URL}${route.arPath}`;
  const ogLocale = route.lang === 'ar' ? 'ar_EG' : 'en_GB';
  const ogAltLocale = route.lang === 'ar' ? 'en_GB' : 'ar_EG';
  const ogImg = pickOgImage(route);
  const ldJson = JSON.stringify(route.jsonLd()).replace(/</g, '\\u003c');

  const html = `<!DOCTYPE html>
<html lang="${route.lang}" dir="${route.dir}" data-theme="dark">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="dark light">
  <meta name="theme-color" content="#05070A">
  ${FOUC_SCRIPT}
  <title>${escapeHtml(route.title)}</title>
  <meta name="description" content="${escapeAttr(route.description)}">
  <link rel="manifest" href="/manifest.webmanifest">
  <link rel="canonical" href="${escapeAttr(canonical)}">
  <link rel="alternate" hreflang="en" href="${escapeAttr(enHref)}">
  <link rel="alternate" hreflang="ar" href="${escapeAttr(arHref)}">
  <link rel="alternate" hreflang="x-default" href="${escapeAttr(enHref)}">
  <link rel="alternate" type="application/rss+xml" title="Thabit Labs RSS" href="${SITE_URL}/rss.xml">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Thabit Labs">
  <meta property="og:locale" content="${ogLocale}">
  <meta property="og:locale:alternate" content="${ogAltLocale}">
  <meta property="og:title" content="${escapeAttr(route.title)}">
  <meta property="og:description" content="${escapeAttr(route.description)}">
  <meta property="og:url" content="${escapeAttr(canonical)}">
  <meta property="og:image" content="${ogImg}">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">${route.enPath === GRID_PATH ? `
  <meta property="og:image:alt" content="${escapeAttr(GRID_ALT)}">` : ''}
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeAttr(route.title)}">
  <meta name="twitter:description" content="${escapeAttr(route.description)}">
  <meta name="twitter:image" content="${ogImg}">${route.enPath === GRID_PATH ? `
  <meta name="twitter:image:alt" content="${escapeAttr(GRID_ALT)}">` : ''}
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=16">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=16">
  ${cssTags}
  ${CRITICAL_CSS}
  <script type="application/ld+json">${ldJson}</script>
  <script defer src="/measurement.js?v=3"></script></head>
<body>
  <div id="root">${appHtml}</div>
  ${['/', '/contact', '/docs', '/notes/cbam-egypt-2026'].includes(route.enPath) || /^\/(?:cbam-egypt-[a-z]+|egypt-grid-emission-factor)\/$/.test(route.enPath) ? `<script id="workbench-locales" type="application/json">${localeData(route.enPath)}</script>` : ''}
  ${jsTag}
</body>
</html>
`;

  const outPath = resolve(publicDir, route.outFile);
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, html, 'utf8');
  console.log(`[prerender] [${route.lang}/${route.dir}] ${route.path} -> public/${route.outFile} (${html.length} B)`);
}

console.log(`[prerender] Successfully generated ${SEO_ROUTES.length} static HTML routes.`);
