import React, { useState } from 'react';
import { ArrowDown, Check, Copy, Mail } from 'lucide-react';
import { AstryxBreadcrumbs } from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';

const TOPICS = [
  {
    id: 'open',
    to: 'contact@thabitlabs.com',
    labelEn: 'Open Core (USD 0) Attribution & Datasets',
    labelAr: 'النواة المفتوحة (0 دولار) ومجموعات البيانات',
    subject: 'Open Core Datasets & Attribution Enquiry',
  },
  {
    id: 'sandbox',
    to: 'contact@thabitlabs.com',
    labelEn: 'Gated Sandbox X-API-Key Evaluation',
    labelAr: 'طلب مفتاح تجربة مخصص للواجهة البرمجية (Sandbox)',
    subject: 'Sandbox X-API-Key Evaluation Request',
  },
  {
    id: 'pro',
    to: 'contact@thabitlabs.com',
    labelEn: 'Pro Data & API Commercial Licence (USD 1,900/yr)',
    labelAr: 'ترخيص Pro التجاري للبيانات والواجهة (1,900 دولار/سنوياً)',
    subject: 'Pro Data & API Commercial Licence Enquiry',
  },
  {
    id: 'enterprise',
    to: 'contact@thabitlabs.com',
    labelEn: 'Enterprise Redistribution Licence (From USD 12,000/yr)',
    labelAr: 'ترخيص إعادة التوزيع المؤسسي (بدءاً من 12,000 دولار/سنوياً)',
    subject: 'Enterprise Redistribution Licence Enquiry',
  },
  {
    id: 'custom',
    to: 'contact@thabitlabs.com',
    labelEn: 'Custom CBAM / Grid Analytical Package',
    labelAr: 'حزمة تحليلية مخصصة لآلية CBAM أو الشبكة',
    subject: 'Custom Analytical Package Enquiry',
  },
  {
    id: 'billing',
    to: 'billing@thabitlabs.com',
    labelEn: 'Billing, Invoice, or Renewal Request',
    labelAr: 'طلب فاتورة أو تجديد اشتراك أو فوترة',
    subject: 'Billing & Invoice Request',
  },
  {
    id: 'legal',
    to: 'legal@thabitlabs.com',
    labelEn: 'Legal & Data Provenance Notice',
    labelAr: 'إشعار قانوني أو توثيق مصادر البيانات',
    subject: 'Legal & Compliance Notice',
  },
];

function getLicensingTiers(isAr) {
  if (isAr) {
    return [
      {
        id: 'open',
        topicId: 'open',
        featured: false,
        badge: <bdi dir="ltr">CC BY 4.0</bdi>,
        name: 'النواة المفتوحة',
        price: <bdi dir="ltr">USD 0</bdi>,
        priceSub: 'وصول مفتوح للجمهور والباحثين',
        quota: (
          <>
            <bdi dir="ltr">25</bdi> صفاً / طلب
          </>
        ),
        features: [
          <>
            حد <bdi dir="ltr">25</bdi> صفاً لكل طلب عبر الواجهة البرمجية العامة
          </>,
          <>
            ملفات <bdi dir="ltr">JSON</bdi> مفتوحة تحت رخصة <bdi dir="ltr">CC BY 4.0</bdi>
          </>,
          'منصة التحليل الكمي الكاملة في المتصفح',
          <>
            لا يتطلب مفتاح <bdi dir="ltr">API</bdi> (مع الإشارة للمصدر)
          </>,
        ],
      },
      {
        id: 'pro',
        topicId: 'pro',
        featured: true,
        badge: 'الأكثر طلباً',
        name: (
          <>
            ترخيص <bdi dir="ltr">Pro</bdi> للبيانات والواجهة
          </>
        ),
        price: <bdi dir="ltr">USD 1,900 / yr</bdi>,
        priceSub: 'اشتراك تجاري سنوي + مفتاح تجربة عند الطلب',
        quota: (
          <>
            <bdi dir="ltr">500</bdi> صف / طلب
          </>
        ),
        features: [
          <>
            حد <bdi dir="ltr">500</bdi> صف لكل طلب عبر ترويسة <bdi dir="ltr">X-API-Key</bdi>
          </>,
          'إشعارات خلال 5 أيام عمل عند تحديث اللوائح + مراجعة ربع سنوية',
          'استخدام تجاري داخلي للبنوك والمصدرين والمستشارين',
          <>
            استجابة ضمن اتفاقية <bdi dir="ltr">SLA</bdi> خلال يوم عمل واحد
          </>,
        ],
      },
      {
        id: 'enterprise',
        topicId: 'enterprise',
        featured: false,
        badge: 'إعادة التوزيع',
        name: 'إعادة التوزيع المؤسسي',
        price: <bdi dir="ltr">From USD 12,000 / yr</bdi>,
        priceSub: 'نطاق عمل مخصص (SOW) واتفاقية إعادة توزيع',
        quota: 'حصص مخصصة',
        features: [
          <>
            الدمج داخل منصات <bdi dir="ltr">SaaS</bdi> الخارجية
          </>,
          'حقوق العلامة البيضاء وإعادة التوزيع التجاري',
          <>
            مصر متاحة اليوم (<bdi dir="ltr">v1.2.0</bdi>) + ممرين إضافيين من اختيار المشتري خلال 60 يوماً
          </>,
          'دعم هندسي مخصص وفوترة مؤسسية مباشرة',
        ],
      },
    ];
  }

  return [
    {
      id: 'open',
      topicId: 'open',
      featured: false,
      badge: 'CC BY 4.0',
      name: 'Open Core',
      price: 'USD 0',
      priceSub: 'Public open-core access',
      quota: '25 rows/req',
      features: [
        '25 rows/req public read-only Edge API tier',
        'CC BY 4.0 JSON snapshots with SHA-256 verification',
        'Public browser Quant Workbench and CSV/JSON export',
        'No API key required (attribution required)',
      ],
    },
    {
      id: 'pro',
      topicId: 'pro',
      featured: true,
      badge: 'Commercial Tier',
      name: 'Pro Data & API',
      price: 'USD 1,900 / yr',
      priceSub: 'Annual internal licence (sandbox key on request)',
      quota: '500 rows/req',
      features: [
        '500 rows/req via authenticated X-API-Key header',
        'Event-driven alerts within 5 business days of statutory updates + quarterly verification',
        'Internal bank, exporter, and advisory team use',
        'Commercial SLA response within 1 business day',
      ],
    },
    {
      id: 'enterprise',
      topicId: 'enterprise',
      featured: false,
      badge: 'Redistribution',
      name: 'Enterprise Redistribution',
      price: 'From USD 12,000 / yr',
      priceSub: 'Custom SOW and SaaS redistribution rights',
      quota: 'Custom Quotas',
      features: [
        'Third-party SaaS embedding and API syndication',
        'White-label rights and commercial redistribution',
        'Egypt live today (v1.2.0) + up to 2 buyer-selected MENA corridors scoped within 60 days',
        'Dedicated engineering support and wire invoicing',
      ],
    },
  ];
}

export default function ContactPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).contact;
  const tiers = getLicensingTiers(isAr);

  const [topicId, setTopicId] = useState('pro');
  const [org, setOrg] = useState('');
  const [scope, setScope] = useState('');
  const [copied, setCopied] = useState(false);

  const topic =
    TOPICS.find((item) => item.id === topicId) ||
    TOPICS.find((item) => item.id === 'pro') ||
    TOPICS[0];
  const fullSubject = org.trim() ? `${topic.subject}: ${org.trim()}` : topic.subject;
  const bodyLines = [
    `Organisation: ${org.trim() || '(not specified)'}`,
    `Enquiry Type: ${topic.labelEn}`,
    '',
    'Scope / Notes:',
    scope.trim() || '(please outline target CN sectors, seat count, or API call volume)',
  ].join('\n');

  const mailtoHref = `mailto:${topic.to}?subject=${encodeURIComponent(
    fullSubject
  )}&body=${encodeURIComponent(bodyLines)}`;

  const handleSelectTier = (nextTopicId) => {
    setTopicId(nextTopicId);
    if (typeof document !== 'undefined') {
      const builderEl = document.getElementById('enquiry-builder');
      if (builderEl && typeof builderEl.scrollIntoView === 'function') {
        builderEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      const selectEl = document.getElementById('inq-topic');
      if (selectEl && typeof selectEl.focus === 'function') {
        selectEl.focus({ preventScroll: true });
      }
    }
  };

  const copyBrief = () => {
    const text = `To: ${topic.to}\nSubject: ${fullSubject}\n\n${bodyLines}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <div style={{ marginBlockEnd: 'var(--space-4)' }}>
            <AstryxBreadcrumbs
              label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
              items={[
                { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
                { label: isAr ? 'التواصل' : 'Contact', current: true },
              ]}
            />
          </div>
          <h1>{t.h1}</h1>
          <p className="tl-editorial-lead">{t.lead}</p>
        </div>
      </section>

      <section className="tl-section-tight" aria-labelledby="licensing-tiers-heading">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2 id="licensing-tiers-heading">
                {isAr ? 'مصفوفة التراخيص التجارية' : 'Commercial Licensing Tiers'}
              </h2>
              <p>
                {isAr
                  ? 'قارن بين النواة المفتوحة والتراخيص التجارية، ثم اختر الباقة لتجهيز مسودة الاستفسار أدناه.'
                  : 'Compare Open Core, Pro Data & API, and Enterprise Redistribution, then select a tier to pre-fill the enquiry builder below.'}
              </p>
            </div>
            <span className="tl-pill tl-pill-amber">
              {isAr ? 'تراخيص مفتوحة وتجارية' : 'Open Core & Commercial'}
            </span>
          </div>

          <div className="tier-matrix-grid">
            {tiers.map((tier) => {
              const isSelected = topicId === tier.topicId;
              return (
                <article
                  key={tier.id}
                  className={`tier-card${tier.featured ? ' tier-card--featured' : ''}${
                    isSelected ? ' is-selected' : ''
                  }`}
                  data-tier={tier.id}
                >
                  <div className="tier-card-top">
                    <div className="tier-card-head">
                      <span
                        className={`tl-pill ${
                          tier.featured ? 'tl-pill-amber' : 'tl-pill-emerald'
                        }`}
                      >
                        {tier.badge}
                      </span>
                      <span className="tier-card-quota mono">{tier.quota}</span>
                    </div>

                    <h3>{tier.name}</h3>

                    <div className="tier-card-pricing">
                      <div className="tier-card-price">{tier.price}</div>
                      <div className="tier-card-price-sub">{tier.priceSub}</div>
                    </div>

                    <ul className="tl-check-list tier-card-features">
                      {tier.features.map((feat, idx) => (
                        <li key={idx}>
                          <Check size={16} aria-hidden="true" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <button
                    type="button"
                    className={`tl-btn tier-card-cta ${
                      tier.featured ? 'tl-btn-primary' : 'tl-btn-secondary'
                    }`}
                    aria-pressed={isSelected}
                    data-select-tier={tier.id}
                    onClick={() => handleSelectTier(tier.topicId)}
                  >
                    {isSelected ? (
                      <Check size={16} aria-hidden="true" />
                    ) : (
                      <ArrowDown size={16} aria-hidden="true" />
                    )}
                    <span>{isAr ? 'اختر الباقة' : 'Select Tier'}</span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="tl-section" id="enquiry-builder">
        <div className="tl-container">
          <div className="tl-grid-2">
            <div className="tl-card">
              <h2>{t.desksTitle}</h2>
              <p style={{ marginBlockStart: 'var(--space-2)' }}>{t.desksLead}</p>

              <dl style={{ margin: 0, display: 'grid', gap: 'var(--space-4)' }}>
                <div>
                  <dt className="tl-stat-label">{t.deskGeneral}</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:contact@thabitlabs.com">
                      <bdi dir="ltr">contact@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskBilling}</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:billing@thabitlabs.com">
                      <bdi dir="ltr">billing@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskLegal}</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:legal@thabitlabs.com">
                      <bdi dir="ltr">legal@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskOffice}</dt>
                  <dd style={{ margin: 0 }}>
                    <bdi dir="ltr">
                      1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                    </bdi>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskFootprint}</dt>
                  <dd style={{ margin: 0, color: 'var(--muted)' }}>
                    {t.deskFootprintVal}
                  </dd>
                </div>
                <div style={{ paddingBlockStart: 'var(--space-4)', borderBlockStart: '1px solid var(--line)' }}>
                  <dt className="tl-stat-label">
                    {isAr ? 'المشتريات والامتثال (بدون بيانات شخصية)' : 'Procurement & Zero-PII Compliance'}
                  </dt>
                  <dd style={{ margin: 0, color: 'var(--muted)', fontSize: '0.875rem', lineHeight: 1.55 }}>
                    {isAr
                      ? 'بيانات تنظيمية وحكومية عامة بنسبة 100% دون أي بيانات شخصية (لا تتطلب اتفاقية معالجة بيانات GDPR DPA). تصدر الفواتير بالدولار الأمريكي للعملاء الدوليين مع جاهزية نموذج IRS Form W-8BEN للمشترين الأمريكيين.'
                      : '100% public statutory and utility filings with zero personal data (no GDPR DPA required). USD invoicing for international B2B entities, with signed IRS Form W-8BEN ready for US AP portals and reverse-charge invoicing for EU/UK buyers.'}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-4)' }}>
                <h2>{t.builderTitle}</h2>
                <span className="tl-pill tl-pill-emerald">{t.localDraftBadge}</span>
              </div>

              <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-topic">
                    {t.topicLabel}
                  </label>
                  <select
                    id="inq-topic"
                    className="tl-select"
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                  >
                    {TOPICS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {isAr ? item.labelAr : item.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-org">
                    {t.orgLabel}
                  </label>
                  <input
                    id="inq-org"
                    className="tl-input"
                    type="text"
                    placeholder={t.orgPlaceholder}
                    value={org}
                    onChange={(e) => setOrg(e.target.value)}
                  />
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-scope">
                    {t.scopeLabel}
                  </label>
                  <textarea
                    id="inq-scope"
                    className="tl-textarea"
                    placeholder={t.scopePlaceholder}
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                  />
                </div>

                <div className="tl-actions">
                  <a className="tl-btn tl-btn-primary" href={mailtoHref}>
                    <Mail size={16} aria-hidden="true" />
                    <span>{t.openMail}</span>
                  </a>
                  <button type="button" className="tl-btn tl-btn-secondary" onClick={copyBrief}>
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    <span>{copied ? t.copiedBrief : t.copyBrief}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
