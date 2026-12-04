import React, { useState } from 'react';
import { ExternalLink, Play } from 'lucide-react';
import { EdgeRippleFigure } from '../components/hairline/index.js';
import { useApp } from '../context/AppContext.jsx';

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

export default function DocsPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [activeKey, setActiveKey] = useState('health');
  const [customQuery, setCustomQuery] = useState('');
  const [pulseTick, setPulseTick] = useState(0);
  const [loading, setLoading] = useState(false);
  const [statusLine, setStatusLine] = useState('Ready');
  const [responseText, setResponseText] = useState(
    JSON.stringify(
      {
        status: 'ok',
        api_version: '1.0.0',
        records: { cbam: 260, grid_factors: 17, regulations: 149 },
        hint: 'Click Send Request to execute live against the Edge API.',
      },
      null,
      2
    )
  );
  const [snippetTab, setSnippetTab] = useState('curl');

  const selected = ENDPOINTS.find((e) => e.key === activeKey) || ENDPOINTS[0];
  const fullUrlPath = `${selected.path}${customQuery}`;

  const selectEndpoint = (ep) => {
    setActiveKey(ep.key);
    setCustomQuery(ep.query);
  };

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
  };

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>{isAr ? 'توثيق الواجهة البرمجية الطرفية' : 'Edge REST API Reference'}</h1>
              <p className="tl-hero-lead">
                {isAr
                  ? 'أربع نقاط نهاية سريعة على Cloudflare Pages Functions متوافقة مع OpenAPI 3.1.'
                  : 'Four read-only JSON endpoints deployed on Cloudflare Edge with OpenAPI 3.1 schema.'}
              </p>
              <div className="tl-actions">
                <a className="tl-btn tl-btn-primary" href="#builder">
                  {isAr ? 'تجربة الطلب المباشر' : 'Open Request Builder'}
                </a>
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
            </div>

            <div className="tl-hero-visual">
              <EdgeRippleFigure pulseTick={pulseTick} activeEndpoint={activeKey} />
              <div className="tl-hero-caption">
                <span>
                  {isAr
                    ? 'تتفاعل الموجة مع كل طلب يتم تنفيذه أدناه'
                    : 'Edge telemetry ripple triggers on every executed request'}
                </span>
                <span className="mono">{fullUrlPath}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="builder" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{isAr ? 'منشئ الطلبات المباشر' : 'Interactive Live Edge Request Builder'}</h2>
              <p>
                {isAr
                  ? 'اختر نقطة النهاية وعدّل المعاملات ثم أرسل الطلب لمعاينة الاستجابة الفورية.'
                  : 'Select an endpoint, adjust query parameters, and execute a live GET request.'}
              </p>
            </div>
            <span className="tl-pill tl-pill-emerald mono">{statusLine}</span>
          </div>

          <div className="tl-grid-2">
            <div className="tl-card">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
                {ENDPOINTS.map((ep) => (
                  <button
                    key={ep.key}
                    type="button"
                    className="tl-tab"
                    aria-selected={activeKey === ep.key}
                    onClick={() => selectEndpoint(ep)}
                    style={{ justifyContent: 'space-between', width: '100%' }}
                  >
                    <span className="mono">
                      {ep.method} {ep.path}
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
                  Query String
                </label>
                <input
                  id="api-query"
                  className="tl-input mono"
                  type="text"
                  value={customQuery}
                  onChange={(e) => setCustomQuery(e.target.value)}
                />
              </div>

              <button
                type="button"
                className="tl-btn tl-btn-primary"
                onClick={runRequest}
                disabled={loading}
              >
                <Play size={16} aria-hidden="true" />
                <span>{loading ? 'Sending...' : 'Send Request'}</span>
              </button>
            </div>

            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>JSON Response</h3>
                <span className="mono" style={{ fontSize: '0.8125rem', color: 'var(--muted)' }}>
                  {fullUrlPath}
                </span>
              </div>
              <pre className="tl-code-block" style={{ maxHeight: '360px' }}>
                {responseText}
              </pre>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-card">
            <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-4)' }}>
              <h2>{isAr ? 'أمثلة التكامل البرمجي' : 'Client Snippets'}</h2>
              <div className="tl-actions">
                {['curl', 'python', 'js'].map((k) => (
                  <button
                    key={k}
                    type="button"
                    className="tl-tab"
                    aria-selected={snippetTab === k}
                    onClick={() => setSnippetTab(k)}
                  >
                    {k === 'js' ? 'JavaScript' : k === 'python' ? 'Python' : 'cURL'}
                  </button>
                ))}
              </div>
            </div>
            <pre className="tl-code-block">{snippets[snippetTab]}</pre>
          </div>
        </div>
      </section>
    </>
  );
}
