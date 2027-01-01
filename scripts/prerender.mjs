import { createHash } from 'node:crypto';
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

// The current language changes the image in place. Each pair has one bilingual
// alternative so both versions stay accurate after the switch.
const previewCards = new Map([
  ["/", ["home", "CBAM cost calculator · Start with a code and shipment size · Compare the default with your own emissions data. · حاسبة تكلفة الكربون · ابدأ بالبند الجمركي ووزن الشحنة · قارن المعامل الافتراضي ببيانات انبعاثاتك."]],
  ["/about", ["about", "Which figure fits your report? · For Egyptian exporters and lenders · Check the source and scope of an emissions figure. · أي رقم للانبعاثات يناسب تقريرك؟ · للمصدّرين في مصر والجهات التي تموّلهم · راجع المصدر وما يشمله الرقم."]],
  ["/brand", ["brand", "Thabit Labs logos · Choose a light or dark background · Download logo files and check colours and typefaces. · شعارات ثابت لابز · اختر خلفية فاتحة أو داكنة · حمّل ملفات الشعار وراجع الألوان والخطوط."]],
  ["/cbam-egypt-aluminium/", ["aluminium", "Unwrought aluminium / الألمنيوم الخام | Egypt to the EU, CBAM cost estimate / تقدير تكلفة CBAM لصادرات مصر إلى الاتحاد الأوروبي | CN 7601 | Compare import years 2026 to 2034 / قارن سنوات الاستيراد من 2026 إلى 2034"]],
  ["/cbam-egypt-cement/", ["cement", "Grey cement / الأسمنت الرمادي | Egypt to the EU, CBAM cost estimate / تقدير تكلفة CBAM لصادرات مصر إلى الاتحاد الأوروبي | CN 2523 29 00 | Compare import years 2026 to 2034 / قارن سنوات الاستيراد من 2026 إلى 2034"]],
  ["/cbam-egypt-fertilisers/", ["fertilisers", "Urea fertiliser / سماد اليوريا | Egypt to the EU, CBAM cost estimate / تقدير تكلفة CBAM لصادرات مصر إلى الاتحاد الأوروبي | CN 3102 10 19 | Compare import years 2026 to 2034 / قارن سنوات الاستيراد من 2026 إلى 2034"]],
  ["/cbam-egypt-steel/", ["steel", "Steel rebar / حديد التسليح | Egypt to the EU, CBAM cost estimate / تقدير تكلفة CBAM لصادرات مصر إلى الاتحاد الأوروبي | CN 7214 20 00 | Compare import years 2026 to 2034 / قارن سنوات الاستيراد من 2026 إلى 2034"]],
  ["/contact", ["contact", "Data and API licensing · Compare licences · Ask about a specific dataset or API request. · تراخيص البيانات والواجهة البرمجية · قارن بين التراخيص · اسأل عن بيانات محددة أو طلب عبر الواجهة البرمجية."]],
  ["/datasets", ["data", "Egypt’s open datasets · Three JSON downloads · Customs codes, grid factors and electricity regulations. · بيانات مصر المفتوحة · ثلاثة ملفات بصيغة JSON · البنود الجمركية ومعاملات الشبكة ولوائح الكهرباء."]],
  ["/docs", ["api", "Thabit Labs API · Look up a customs code · Estimate CBAM costs or look up electricity data. · الواجهة البرمجية · جرّب البحث ببند جمركي · قدّر تكلفة الكربون أو ابحث في بيانات الكهرباء."]],
  ["/methodology", ["method", "How we estimate CBAM costs · 10,000 tonnes of Egyptian rebar · Follow the calculation from emissions to cost. · كيف نقدّر تكلفة الكربون؟ · 10,000 طن من حديد التسليح المصري · تتبّع خطوات الحساب من الانبعاثات إلى التكلفة."]],
  ["/notes/cbam-egypt-2026", ["exports", "Compare four CBAM estimates · Rebar, cement, aluminium and urea · Choose a carbon price and compare import years. · قارن تكلفة الكربون لأربعة منتجات · حديد التسليح والأسمنت والألمنيوم واليوريا · اختر سعر الكربون وقارن بين سنوات الاستيراد."]],
  ["/privacy", ["privacy", "Privacy policy · Your data and your choices · Read about browser storage and optional analytics. · سياسة الخصوصية · بياناتك واختياراتك · تعرّف على التخزين في المتصفح والتحليلات الاختيارية."]],
  ["/refund", ["refund", "Refunds and cancellations · Subscriptions and billing · Read the refund and cancellation policy. · سياسة الاسترداد والإلغاء · الاشتراكات والفواتير · راجع شروط استرداد المدفوعات وإلغاء الاشتراك."]],
  ["/terms", ["terms", "Terms of service · Using the website and data · Terms for calculators, licences and API access. · شروط الخدمة · استخدام الموقع والبيانات · شروط الحاسبات والتراخيص والواجهة البرمجية."]],
  [GRID_PATH, ['grid', GRID_ALT]],
]);

const largeImagePaths = new Set([
  GRID_PATH, '/methodology', '/notes/cbam-egypt-2026',
  '/cbam-egypt-steel/', '/cbam-egypt-cement/',
  '/cbam-egypt-aluminium/', '/cbam-egypt-fertilisers/',
]);

function previewCard(route) {
  return previewCards.get(route.enPath) || previewCards.get('/');
}

const imageVersions = new Map();
function pickOgImage(route) {
  const [stem] = previewCard(route);
  const suffix = route.lang === 'ar' ? '-ar' : stem === 'home' ? '-en' : '';
  const file = stem + suffix + '.png';
  if (!imageVersions.has(file)) {
    const png = readFileSync(resolve(publicDir, 'og', file));
    const version = createHash('sha256').update(png).digest('hex').slice(0, 12);
    imageVersions.set(file, version);
  }
  return SITE_URL + '/og/' + file + '?v=' + imageVersions.get(file);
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
  const [, imageAlt] = previewCard(route);
  const previewHint = largeImagePaths.has(route.enPath)
    ? '\n  <meta name="robots" content="max-image-preview:large">'
    : '';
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
  <meta name="description" content="${escapeAttr(route.description)}">${previewHint}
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
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${escapeAttr(imageAlt)}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${escapeAttr(route.title)}">
  <meta name="twitter:description" content="${escapeAttr(route.description)}">
  <meta name="twitter:image" content="${ogImg}">
  <meta name="twitter:image:alt" content="${escapeAttr(imageAlt)}">
  <link rel="icon" type="image/svg+xml" href="/favicon.svg?v=16">
  <link rel="apple-touch-icon" href="/apple-touch-icon.png?v=16">
  ${cssTags}
  ${CRITICAL_CSS}
  <script type="application/ld+json">${ldJson}</script>
  <script defer src="/measurement.js?v=4"></script></head>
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
