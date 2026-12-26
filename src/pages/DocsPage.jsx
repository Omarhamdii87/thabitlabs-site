import { enquiryUrl } from '../components/DataAccess.jsx';
import { useCopy, ManualCopy } from '../components/useCopy.jsx';
import React, { useEffect, useState } from 'react';
import { Check, Copy, ExternalLink, Play } from 'lucide-react';
import {
  AstryxBreadcrumbs,
  AstryxButton,
} from '../components/AstryxPrimitives.jsx';
import { EdgeRippleFigure } from '../components/hairline/index.js';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';

const ENDPOINTS = [
  {
    key: 'health',
    method: 'GET',
    path: '/api/v1/health',
    query: '',
    descEn: 'Edge runtime status, API version, and live compiled record counts.',
    descAr: 'حالة الخادم الطرفي وإصدار الواجهة وعدد السجلات المحدثة.',
  },
  {
    key: 'cbam',
    method: 'GET',
    path: '/api/v1/cbam',
    query: '?q=7214&year=2030&tonnes=10000&ets_eur=75',
    descEn: 'Query 260 EU CBAM CN codes and calculate EUR liability live.',
    descAr: 'الاستعلام عن 260 كود CBAM وحساب الالتزام المالي باليورو مباشرة.',
  },
  {
    key: 'cbam_calc',
    method: 'GET',
    path: '/api/v1/cbam-calc',
    query: '?cn=72142000&tonnes=10000&ets_eur=75&actual_intensity=2.10',
    descEn: 'Compute full 9-year (2026 to 2034) EU CBAM EUR schedule, Low/Base/High EU ETS scenarios, and intensity comparison at fixed default allocation. For operator data add actual_sefa_2026 with actual_intensity in the REST query for 2026.',
    descAr: 'حساب جدول التزام CBAM لسنوات 2026 حتى 2034 وسيناريوهات سعر الكربون ومقارنة الكثافة مع ثبات خصم التخصيص المجاني. لبيانات المشغل أضف actual_sefa_2026 مع actual_intensity في طلب 2026.',
  },
  {
    key: 'grid',
    method: 'GET',
    path: '/api/v1/grid-factor',
    query: '?source=eehc',
    descEn: 'Retrieve 17 reconciled Egypt electricity grid emission factor series.',
    descAr: 'استرجاع 17 سلسلة موحدة لمعاملات انبعاثات شبكة الكهرباء المصرية.',
  },
  {
    key: 'regs',
    method: 'GET',
    path: '/api/v1/regulations',
    query: '?q=net_metering&limit=5',
    descEn: 'Search 149 indexed EgyptERA circulars, model contracts, and PDFs.',
    descAr: 'البحث في 149 كتاباً دورياً ولائحة صادرة عن جهاز تنظيم الكهرباء.',
  },
];

const MCP_TOOLS = [
  {
    name: 'thabit_health',
    params: '',
    descEn: 'Edge runtime status, API version, active tier, and compiled record counts.',
    descAr: 'حالة الخادم الطرفي وإصدار الواجهة والفئة الفعالة وعدد السجلات المحدثة.',
  },
  {
    name: 'thabit_cbam_search',
    params: 'q, sector, egypt_only, year, tonnes, ets_eur, limit',
    descEn: 'Search 260 EU CBAM CN codes (61 Egypt defaults) and calculate single-year EUR liability.',
    descAr: 'البحث في 260 كود CBAM (منها 61 لمصر) وحساب الالتزام المالي السنوي باليورو.',
  },
  {
    name: 'thabit_cbam_calc',
    params: 'cn, tonnes, ets_eur, actual_intensity',
    descEn: 'Compute the 9-year (2026 to 2034) EU CBAM EUR schedule, EU ETS scenarios, and intensity comparison at fixed default allocation.',
    descAr: 'حساب جدول التزام CBAM لسنوات 2026 حتى 2034 وسيناريوهات سعر الكربون ومقارنة الكثافة مع ثبات خصم التخصيص المجاني.',
  },
  {
    name: 'thabit_grid_factor',
    params: 'series_id, source, period, boundary',
    descEn: 'Query 17 reconciled Egypt electricity grid emission factor series across EEHC, IFI, and Ember.',
    descAr: 'الاستعلام عن 17 سلسلة موحدة لمعامل انبعاثات شبكة الكهرباء المصرية.',
  },
  {
    name: 'thabit_egypt_regulations',
    params: 'q, year, limit',
    descEn: 'Search 149 indexed EgyptERA circulars, model contracts, and net metering PDFs.',
    descAr: 'البحث في 149 كتاباً دورياً وعقوداً نموذجية صادرة عن جهاز تنظيم مرفق الكهرباء.',
  },
];

export default function DocsPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).docs;

  const [activeKey, setActiveKey] = useState('health');
  const [customQuery, setCustomQuery] = useState('');
  const [pulseTick, setPulseTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusLine, setStatusLine] = useState(null);
  const [responseText, setResponseText] = useState('');
  const [snippetTab, setSnippetTab] = useState('curl');
  const clipboard = useCopy();

  const selected = ENDPOINTS.find((e) => e.key === activeKey) || ENDPOINTS[0];
  const fullUrlPath = `${selected.path}${customQuery}`;

  const selectEndpoint = (ep) => {
    setActiveKey(ep.key);
    setCustomQuery(ep.query);
    setStatusLine(null);
    setResponseText('');
  };

  useEffect(() => {
    const path = new URLSearchParams(window.location.search).get('endpoint');
    const match = ENDPOINTS.find(ep => ep.path === path);
    if (match) selectEndpoint(match);
  }, []);

  const runRequest = async () => {
    setPulseTick((n) => n + 1);
    setLoading(true);
    const t0 = typeof performance !== 'undefined' ? performance.now() : 0;
    try {
      const res = await fetch(fullUrlPath, {
        headers: { Accept: 'application/json' },
      });
      const elapsed =
        typeof performance !== 'undefined' ? Math.round(performance.now() - t0) : 0;
      const text = await res.text();
      setStatusLine(`HTTP ${res.status} (${elapsed} ms)`);
      try {
        const parsed = JSON.parse(text);
        setResponseText(JSON.stringify(parsed, null, 2));
      } catch {
        setResponseText(text.slice(0, 2000));
      }
    } catch (err) {
      setStatusLine('Network unavailable in static preview');
      setResponseText(
        JSON.stringify(
          {
            endpoint: fullUrlPath,
            note: 'Run under Cloudflare Pages Functions or wrangler pages dev for live Edge execution.',
            error: String(err?.message || err),
          },
          null,
          2
        )
      );
    } finally {
      setLoading(false);
    }
  };

  const snippets = {
    curl: `curl -s "https://thabitlabs.com${fullUrlPath}" \\\n  -H "Accept: application/json"`,
    python: `import requests\n\nresp = requests.get("https://thabitlabs.com${fullUrlPath}", timeout=10)\nresp.raise_for_status()\nprint(resp.json())`,
    js: `const res = await fetch("https://thabitlabs.com${fullUrlPath}");\nconst data = await res.json();\nconsole.log(data);`,
    excel: `// Excel -> Data -> Get Data -> From Other Sources -> Blank Query -> Advanced Editor\nlet\n    Source = Json.Document(Web.Contents("https://thabitlabs.com/api/v1/cbam-calc?cn=72142000&tonnes=10000&ets_eur=75&actual_intensity=2.10")),\n    Schedule = Source[schedule],\n    ToTable = Table.FromList(Schedule, Splitter.SplitByNothing(), null, null, ExtraValues.Error),\n    Expanded = Table.ExpandRecordColumn(\n        ToTable, "Column1",\n        {"year", "phase_in_pct", "markup_pct", "default_cost_eur", "verified_actuals_cost_eur", "avoidable_markup_penalty_eur"}\n    )\nin\n    Expanded`,
    sheets: `// Google Sheets -> Extensions -> Apps Script -> paste & save, then call =THABIT_CBAM("72142000", 10000, 75, 2.10)\nfunction THABIT_CBAM(cn, tonnes, etsEur, actualIntensity) {\n  var url = "https://thabitlabs.com/api/v1/cbam-calc?cn=" + encodeURIComponent(cn || "72142000")\n    + "&tonnes=" + (tonnes || 10000)\n    + "&ets_eur=" + (etsEur || 75)\n    + (actualIntensity !== undefined && actualIntensity !== "" ? "&actual_intensity=" + actualIntensity : "");\n  var payload = JSON.parse(UrlFetchApp.fetch(url).getContentText());\n  var rows = [["Year", "Phase-In %", "Mark-Up %", "Default Cost (EUR)", "Comparison (EUR)", "Comparison Difference (EUR)"]];\n  payload.schedule.forEach(function (r) {\n    rows.push([r.year, r.phase_in_pct, r.markup_pct, r.default_cost_eur, r.verified_actuals_cost_eur, r.avoidable_markup_penalty_eur]);\n  });\n  return rows;\n}`,
  };

  const snippet = snippets[snippetTab];
  const copiedSnippet = clipboard.copied(snippet);
  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <div style={{ marginBlockEnd: 'var(--space-4)' }}>
            <AstryxBreadcrumbs
              label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
              items={[
                { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
                { label: isAr ? 'الواجهة البرمجية' : 'API Docs', current: true },
              ]}
            />
          </div>

          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>{t.h1}</h1>
              <p className="tl-editorial-lead">
                {isAr
                  ? 'ابحث عن بند جمركي أو احسب تكلفة الكربون أو استرجع بيانات الكهرباء. جرّب الطلب هنا ثم انسخ المثال إلى تطبيقك.'
                  : 'Look up a customs code, calculate CBAM costs or retrieve electricity data. Try a request here, then copy the example into your application.'}
              </p>
              <div className="tl-actions">
                <AstryxButton variant="primary" href="#builder" label={t.ctaBuilder} />
                <a
                  className="tl-btn tl-btn-secondary"
                  href="/api/v1/openapi.json"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>OpenAPI 3.1 JSON</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
              <nav className="tl-chapters" aria-label={isAr ? 'أقسام التوثيق' : 'Documentation sections'}>
                <a href="#sdks">Python &amp; JavaScript</a>
                <a href="#mcp">MCP</a>
                <a href="#examples">{isAr ? 'أمثلة برمجية' : 'Code examples'}</a>
              </nav>
            </div>

            <div className="tl-hero-visual">
              <EdgeRippleFigure lang={lang} pulseTick={pulseTick} activeEndpoint={activeKey} />
              <div className="tl-hero-caption">
                <span>{t.caption}</span>
                <span className="mono">
                  <bdi dir="ltr">{fullUrlPath}</bdi>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="builder" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{t.builderTitle}</h2>
              <p>{t.builderLead}</p>
            </div>
            <span className="tl-pill tl-pill-emerald mono">
              {statusLine || t.statusReady}
            </span>
          </div>

          <div className="tl-grid-2">
            <div className="tl-card">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {ENDPOINTS.map((ep) => (
                  <button
                    key={ep.key}
                    type="button"
                    className="tl-tab"
                    aria-pressed={activeKey === ep.key}
                    disabled={loading}
                    onClick={() => selectEndpoint(ep)}
                    style={{ justifyContent: 'space-between', width: '100%' }}
                  >
                    <span className="mono">
                      <bdi dir="ltr">
                        {ep.method} {ep.path}
                      </bdi>
                    </span>
                    <span style={{ fontSize: '0.75rem', opacity: 0.85 }}>{ep.key}</span>
                  </button>
                ))}
              </div>

              <p style={{ marginBlockStart: 'var(--space-4)' }}>
                {isAr ? selected.descAr : selected.descEn}
              </p>

              <div className="tl-field" style={{ marginBlockEnd: 'var(--space-4)' }}>
                <label className="tl-label" htmlFor="api-query">
                  {t.queryLabel}
                </label>
                <input
                  id="api-query"
                  className="tl-input mono"
                  dir="ltr"
                  type="text"
                  value={customQuery}
                  onChange={(e) => {
                    setCustomQuery(e.target.value);
                    setResponseText('');
                    setStatusLine(null);
                  }}
                  disabled={loading}
                />
              </div>

              <button
                type="button"
                className="tl-btn tl-btn-primary"
                onClick={runRequest}
                disabled={loading}
              >
                <Play size={16} aria-hidden="true" />
                <span>{loading ? t.sendingBtn : t.sendBtn}</span>
              </button>
            </div>

            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>{t.responseTitle}</h3>
                <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                  <bdi dir="ltr">{fullUrlPath}</bdi>
                </span>
              </div>
              <pre tabIndex={0} className="tl-code-block" dir="ltr" style={{ maxHeight: '360px' }}>
                {responseText || (isAr ? 'أرسل الطلب لعرض النتيجة هنا.' : 'Send the request to see the response here.')}
              </pre>
              <div className="tl-use-note">
                <strong>{isAr ? 'هل تحتاج أكثر من 25 صفاً في الطلب؟' : 'Need more than 25 rows per request?'}</strong>
                <p>{isAr ? 'اذكر التطبيق والعدد التقريبي للصفوف. لا تُدرج مفتاح الوصول أو بيانات العملاء.' : 'Tell us which application you use and the expected row count. Leave out keys and customer records.'}</p>
                <a href={enquiryUrl(lang, 'sandbox', activeKey === 'cbam_calc' ? 'cbam' : activeKey)}>
                  {isAr ? 'اطلب تجربة للواجهة' : 'Request a sandbox trial'}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="sdks" className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>
                {isAr
                  ? <>حزم تطوير بدون تبعيات خارجية (<bdi dir="ltr">Python</bdi> و<bdi dir="ltr">JavaScript</bdi>)</>
                  : 'Zero-dependency SDKs (Python and JavaScript)'}
              </h2>
              <p>
                {isAr
                  ? 'أضف ملفاً واحداً يعتمد على المكتبات القياسية في Python 3.9+ أو Node.js 18+ أو Cloudflare Workers أو المتصفح للاستعلام عن جميع نقاط النهاية الخمس مع دعم مفتاح X-API-Key الاختياري.'
                  : 'Drop a single standard-library file into Python 3.9+, Node.js 18+, Cloudflare Workers, or browsers to query all five Edge API endpoints with optional X-API-Key authentication.'}
                {' '}
                <a href={localizeRoute(ROUTES.contact, lang) + '?topic=sandbox#enquiry-builder'}>
                  {isAr ? 'اطلب مفتاحاً للبيئة التجريبية' : 'Request a sandbox API key'}
                </a>
              </p>
            </div>
            <span className="tl-pill tl-pill-emerald mono">
              {isAr ? 'بدون تبعيات خارجية' : 'Zero Dependencies'}
            </span>
          </div>

          <div className="tl-grid-2">
            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>{isAr ? 'حزمة Python 3.9+' : 'Python 3.9+ SDK'}</h3>
                <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                  <bdi dir="ltr">sdks/python/thabitlabs.py</bdi>
                </span>
              </div>
              <p style={{ marginBlockStart: 0, marginBlockEnd: 'var(--space-4)' }}>
                {isAr
                  ? 'تعتمد على المكتبة القياسية فقط (urllib.request وjson). توفر الفئة ThabitClient لجميع نقاط النهاية الخمس.'
                  : 'Uses urllib.request and json from the Python standard library only. Exposes ThabitClient with health, cbam, cbam_calc, grid_factor, and regulations.'}
              </p>
              <pre tabIndex={0} className="tl-code-block" dir="ltr" style={{ marginBlockEnd: 'var(--space-4)' }}>
{`from thabitlabs import ThabitClient
client = ThabitClient()
res = client.cbam_calc(cn="72142000", tonnes=10000, ets_eur=75, actual_intensity=2.10)
print("9-year default EUR:", res["meta"]["cumulative_2026_2034_default_eur"])
print("9-year comparison difference EUR:", res["meta"]["cumulative_avoidable_markup_eur"])`}
              </pre>
              <div className="tl-actions">
                <a
                  className="tl-btn tl-btn-secondary"
                  href="https://github.com/Omarhamdii87/thabitlabs-site/blob/main/sdks/python/thabitlabs.py"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{isAr ? 'عرض حزمة Python على GitHub' : 'View Python SDK on GitHub'}</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>{isAr ? 'حزمة JavaScript ESM' : 'JavaScript ESM SDK'}</h3>
                <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                  <bdi dir="ltr">sdks/js/thabitlabs.mjs</bdi>
                </span>
              </div>
              <p style={{ marginBlockStart: 0, marginBlockEnd: 'var(--space-4)' }}>
                {isAr
                  ? 'تعتمد على fetch الأصلية في Node.js 18+ وCloudflare Workers والمتصفح. تصدر الدالة createThabitClient لجميع نقاط النهاية الخمس.'
                  : 'Uses native fetch in Node.js 18+, Cloudflare Workers, and browsers. Exports createThabitClient with health, cbam, cbamCalc, gridFactor, and regulations.'}
              </p>
              <pre tabIndex={0} className="tl-code-block" dir="ltr" style={{ marginBlockEnd: 'var(--space-4)' }}>
{`import { createThabitClient } from "./sdks/js/thabitlabs.mjs";
const client = createThabitClient();
const res = await client.cbamCalc({ cn: "72142000", tonnes: 10000, etsEur: 75, actualIntensity: 2.10 });
console.log("9-year default EUR:", res.meta.cumulative_2026_2034_default_eur);
console.log("9-year comparison difference EUR:", res.meta.cumulative_avoidable_markup_eur);`}
              </pre>
              <div className="tl-actions">
                <a
                  className="tl-btn tl-btn-secondary"
                  href="https://github.com/Omarhamdii87/thabitlabs-site/blob/main/sdks/js/thabitlabs.mjs"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{isAr ? 'عرض حزمة JavaScript على GitHub' : 'View JavaScript SDK on GitHub'}</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="mcp" className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>
                {isAr
                  ? 'خادم بروتوكول سياق النماذج (MCP) لوكلاء الذكاء الاصطناعي'
                  : 'Model Context Protocol (MCP) Server for AI Agents'}
              </h2>
              <p>
                {isAr
                  ? 'خادم Node.js 18+ مفتوح المصدر وبدون تبعيات خارجية يعمل عبر stdio JSON-RPC 2.0 لربط Claude Desktop وCursor وAntigravity مباشرة ببيانات CBAM ومعاملات شبكة الكهرباء المصرية ولوائح جهاز تنظيم مرفق الكهرباء.'
                  : 'Zero-dependency Node.js 18+ stdio JSON-RPC 2.0 server connecting Claude Desktop, Cursor, and Antigravity directly to live read-only EU CBAM schedules, Egypt grid emission factors, and EgyptERA regulations.'}
              </p>
            </div>
            <span className="tl-pill tl-pill-emerald mono">
              <bdi dir="ltr">MCP 2024-11-05</bdi>
            </span>
          </div>

          <div className="tl-grid-2">
            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>
                  {isAr
                    ? 'إعداد Claude Desktop وCursor وAntigravity'
                    : 'Claude Desktop, Cursor & Antigravity Config'}
                </h3>
                <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                  <bdi dir="ltr">claude_desktop_config.json</bdi>
                </span>
              </div>
              <p style={{ marginBlockStart: 0, marginBlockEnd: 'var(--space-4)' }}>
                {isAr
                  ? 'أضف المقطع التالي إلى ملف إعداد خوادم MCP. يقرأ الخادم اختيارياً متغيري البيئة THABIT_API_KEY وTHABIT_BASE_URL ويعمل على الفئة المفتوحة بدون مفتاح.'
                  : 'Add the block below to your MCP client configuration. Optional THABIT_API_KEY and THABIT_BASE_URL environment variables are supported; public read-only queries work with no key.'}
              </p>
              <pre tabIndex={0} className="tl-code-block" dir="ltr" style={{ marginBlockEnd: 'var(--space-4)' }}>
{`{
  "mcpServers": {
    "thabit-labs": {
      "command": "node",
      "args": ["sdks/mcp/thabit-mcp-server.mjs"],
      "env": {
        "THABIT_API_KEY": ""
      }
    }
  }
}`}
              </pre>
              <div className="tl-actions">
                <a
                  className="tl-btn tl-btn-secondary"
                  href="https://github.com/Omarhamdii87/thabitlabs-site/blob/main/sdks/mcp/thabit-mcp-server.mjs"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{isAr ? 'عرض خادم MCP على GitHub' : 'View MCP Server on GitHub'}</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>
                  {isAr ? 'أدوات MCP الخمس للقراءة المباشرة' : 'Five Live Read-Only MCP Tools'}
                </h3>
                <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--muted)', overflowWrap: 'anywhere' }}>
                  <bdi dir="ltr">sdks/mcp/thabit-mcp-server.mjs</bdi>
                </span>
              </div>
              <ul
                style={{
                  listStyle: 'none',
                  padding: 0,
                  margin: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--space-3)',
                  marginBlockEnd: 'var(--space-4)',
                }}
              >
                {MCP_TOOLS.map((tool) => (
                  <li
                    key={tool.name}
                    style={{
                      paddingBlockEnd: 'var(--space-3)',
                      borderBlockEnd: '1px solid var(--line)',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        flexWrap: 'wrap',
                        alignItems: 'baseline',
                        justifyContent: 'space-between',
                        gap: 'var(--space-2)',
                        marginBlockEnd: 'var(--space-1)',
                      }}
                    >
                      <strong className="mono" style={{ fontSize: '0.875rem' }}>
                        <bdi dir="ltr">{tool.name}</bdi>
                      </strong>
                      {tool.params ? (
                        <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                          <bdi dir="ltr">({tool.params})</bdi>
                        </span>
                      ) : null}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.875rem', color: 'var(--muted)' }}>
                      {isAr ? tool.descAr : tool.descEn}
                    </p>
                  </li>
                ))}
              </ul>
              <div className="tl-actions">
                <a
                  className="tl-btn tl-btn-secondary"
                  href="https://github.com/Omarhamdii87/thabitlabs-site/blob/main/CITATION.cff"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span>{isAr ? 'بيانات الاقتباس الأكاديمي (CITATION.cff)' : 'Academic Citation (CITATION.cff)'}</span>
                  <ExternalLink size={16} aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-card">
            <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-4)' }}>
              <h2 id="examples">{t.snippetsTitle}</h2>
              <div className="tl-actions">
                {[
                  { id: 'curl', label: 'cURL' },
                  { id: 'python', label: 'Python' },
                  { id: 'js', label: 'JavaScript' },
                  { id: 'excel', label: 'Excel Power Query' },
                  { id: 'sheets', label: 'Google Sheets' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    className="tl-tab"
                    aria-pressed={snippetTab === tab.id}
                    onClick={() => setSnippetTab(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
                <button
                  type="button"
                  className="tl-btn tl-btn-sm tl-btn-secondary"
                  aria-live="polite" onClick={() => clipboard.copy(snippet)}
                >
                  {copiedSnippet ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  <span>{copiedSnippet ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
                </button>
              </div>
            </div>
            {clipboard.blocked(snippet) && <ManualCopy text={snippet} ar={isAr} />}
              <pre tabIndex={0} className="tl-code-block" dir="ltr">
              {snippets[snippetTab]}
            </pre>
          </div>
        </div>
      </section>
    </>
  );
}
