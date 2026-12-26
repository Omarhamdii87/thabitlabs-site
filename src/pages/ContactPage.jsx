import { subjectLabel } from '../components/DataAccess.jsx';
import { useCopy, ManualCopy } from '../components/useCopy.jsx';
import React, { useEffect, useState } from 'react';
import { ArrowDown, Check, Copy, Mail } from 'lucide-react';
import { AstryxBreadcrumbs } from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';

const TOPICS = [
  {
    id: 'open',
    short: ['Open Core', 'البيانات المفتوحة'],
    to: 'contact@thabitlabs.com',
    labelEn: 'Open Core (USD 0) Attribution & Datasets',
    labelAr: 'النواة المفتوحة (0 دولار) ومجموعات البيانات',
    subject: 'Open Core Datasets & Attribution Enquiry',
  },
  {
    id: 'sandbox',
    short: ['API sandbox', 'تجربة الواجهة البرمجية'],
    to: 'contact@thabitlabs.com',
    labelEn: 'Gated Sandbox X-API-Key Evaluation',
    labelAr: 'طلب مفتاح تجربة مخصص للواجهة البرمجية (Sandbox)',
    subject: 'Sandbox X-API-Key Evaluation Request',
  },
  {
    id: 'pro',
    short: ['Pro Data & API', 'ترخيص Pro'],
    to: 'contact@thabitlabs.com',
    labelEn: 'Pro Data & API Commercial Licence (USD 1,900/yr)',
    labelAr: 'ترخيص Pro التجاري للبيانات والواجهة (1,900 دولار/سنوياً)',
    subject: 'Pro Data & API Commercial Licence Enquiry',
  },
  {
    id: 'enterprise',
    short: ['Enterprise redistribution', 'إعادة التوزيع المؤسسي'],
    to: 'contact@thabitlabs.com',
    labelEn: 'Enterprise Redistribution Licence (From USD 12,000/yr)',
    labelAr: 'ترخيص إعادة التوزيع المؤسسي (بدءاً من 12,000 دولار/سنوياً)',
    subject: 'Enterprise Redistribution Licence Enquiry',
  },
  {
    id: 'custom',
    short: ['Custom analysis', 'تحليل مخصص'],
    to: 'contact@thabitlabs.com',
    labelEn: 'Custom CBAM / Grid Analytical Package',
    labelAr: 'حزمة تحليلية مخصصة لآلية CBAM أو الشبكة',
    subject: 'Custom Analytical Package Enquiry',
  },
  {
    id: 'billing',
    short: ['Billing and renewals', 'الفواتير والتجديد'],
    to: 'billing@thabitlabs.com',
    labelEn: 'Billing, Invoice, or Renewal Request',
    labelAr: 'طلب فاتورة أو تجديد اشتراك أو فوترة',
    subject: 'Billing & Invoice Request',
  },
  {
    id: 'legal',
    short: ['Legal and data sources', 'الشؤون القانونية ومصادر البيانات'],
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
        badge: 'الترخيص التجاري',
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
            نستهدف الرد خلال يوم عمل واحد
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
        'Response target: 1 business day',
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
        'Third-party SaaS embedding, MCP server, and commercial redistribution',
        'Egypt live today (v1.2.0); add Turkey, Morocco, GCC, or India (+USD 10k/corridor; All-5 bundle USD 55k to 75k/yr)',
        'Zero-cost 30-day live sandbox key; non-exclusive Remote Cloud Data Access (T.D. 10022)',
        'Dedicated engineering support and USD wire invoicing',
      ],
    },
  ];
}

// Only public product choices may be carried in deep links. Keep draft text in memory.
const LINK_TOPICS = new Set(['open', 'pro', 'enterprise', 'sandbox']);

function setLinkedTopic(id, area) {
  const query = LINK_TOPICS.has(id)
    ? '?topic=' + id + (subjectLabel(area, false) ? '&area=' + area : '')
    : '';
  const anchor = location.hash === '#enquiry-builder' ? location.hash : '';
  history.replaceState(history.state, '', location.pathname + query + anchor);
}

export default function ContactPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).contact;
  const tiers = getLicensingTiers(isAr);

  const [topicId, setTopicId] = useState('pro');
  const [org, setOrg] = useState('');
  const [scope, setScope] = useState('');
  const [area, setArea] = useState('');
  const areaName = subjectLabel(area, isAr);
  const guide = {
    open: ['Which file or figure are you citing, and where will the credit appear?', 'ما الملف أو الرقم الذي ستقتبس منه؟ وأين ستذكر المصدر؟'],
    sandbox: ['Which endpoint will you test, in what application, and how many rows do you expect per request?', 'ما نقطة الاتصال التي تريد تجربتها؟ في أي تطبيق؟ وكم صفاً تحتاج لكل طلب؟'],
    enterprise: ['Where will the figures appear, who will see them and how often will they refresh?', 'أين ستعرض الأرقام؟ من سيطّلع عليها؟ وكم مرة ستحدّثها؟'],
    custom: ['What decision are you making? Include the period, output format and deadline.', 'ما القرار الذي تدرسه؟ حدّد الفترة وشكل النتائج والموعد المطلوب.'],
    billing: ['Include the invoice reference. Leave out payment or bank details.', 'اذكر مرجع الفاتورة دون بيانات الدفع أو الحساب البنكي.'],
    legal: ['Name the file and the provision you want to clarify.', 'اذكر اسم الملف والبند الذي تريد توضيحه.'],
    pro: area === 'grid'
      ? ['Which factor and reporting year do you use? Mention the number of sites, reporting cycle and whether you need a file or API access.', 'ما المعامل وسنة التقرير؟ اذكر عدد المواقع ودورية التقارير وهل تحتاج ملفاً أم واجهة برمجية.']
      : area === 'regs'
        ? ['List the regulatory topics and how often you need to check for updates.', 'حدّد موضوعات اللوائح ودورية مراجعة التحديثات.']
        : ['What data do you use, how many records do you need and how often? A rough range is fine.', 'ما البيانات التي تستخدمها؟ ما العدد التقريبي للسجلات المطلوبة وكم مرة تحتاجها؟'],
  }[topicId];
  const clipboard = useCopy();

  useEffect(() => {
    function readTopic() {
      const ids = new URLSearchParams(location.search).getAll('topic');
      if (!ids.length) {
        setArea('');
        return;
      }
      const id = ids.length === 1 && LINK_TOPICS.has(ids[0]) ? ids[0] : null;
      const areas = new URLSearchParams(location.search).getAll('area');
      const resource = id && areas.length === 1 && subjectLabel(areas[0], false) ? areas[0] : '';
      setArea(resource);
      setLinkedTopic(id, resource);
      setTopicId(id || 'pro');
    }
    readTopic();
    window.addEventListener('popstate', readTopic);
    return () => window.removeEventListener('popstate', readTopic);
  }, []);

  function chooseTopic(id) {
    setTopicId(id);
    if (!LINK_TOPICS.has(id)) setArea('');
    if (new URLSearchParams(location.search).has('topic')) setLinkedTopic(id, area);
  }

  const topic =
    TOPICS.find((item) => item.id === topicId) ||
    TOPICS.find((item) => item.id === 'pro') ||
    TOPICS[0];
  const subject = isAr ? topic.labelAr : topic.subject;
  const reference = topic.to === 'contact@thabitlabs.com'
    ? ` [TLweb ${isAr ? 'AR' : 'EN'} ${topic.id}]` : '';
  const fullSubject = (org.trim() ? `${subject}: ${org.trim()}` : subject) + reference;
  const bodyLines = [
    isAr ? 'مرحبًا بفريق ثابت لابز،' : 'Hello Thabit Labs,',
    '',
    isAr ? `أود الاستفسار عن: ${topic.labelAr}` : `My enquiry concerns ${topic.labelEn}.`,
    ...(areaName ? [isAr ? `البيانات المطلوبة: ${areaName}` : `Data of interest: ${areaName}`] : []),
    ...(org.trim() ? [isAr ? `الجهة: ${org.trim()}` : `Organisation: ${org.trim()}`] : []),
    '',
    scope.trim(),
  ].join('\n').trim();
  const brief = isAr
    ? `إلى: ${topic.to}\nالموضوع: ${fullSubject}\n\n${bodyLines}`
    : `To: ${topic.to}\nSubject: ${fullSubject}\n\n${bodyLines}`;
  const copied = clipboard.copied(brief);
  const mailtoHref = `mailto:${topic.to}?subject=${encodeURIComponent(
    fullSubject
  )}&body=${encodeURIComponent(bodyLines)}`;

  const handleSelectTier = (nextTopicId) => {
    chooseTopic(nextTopicId);
    const select = document.getElementById('inq-topic');
    select?.focus({ preventScroll: true });
    select?.scrollIntoView({ block: 'center', behavior: 'instant' });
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
          <div className="tl-actions" style={{marginBlockStart: 18}}>
            <a className="tl-btn tl-btn-primary" href="#enquiry-builder">{isAr ? 'اكتب استفسارك' : 'Write an enquiry'}</a>
            <a className="tl-btn tl-btn-secondary" href="#contact-desks">{isAr ? 'عناوين البريد' : 'Email addresses'}</a>
          </div>
        </div>
      </section>

      <section className="tl-section-tight" aria-labelledby="licensing-tiers-heading">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2 id="licensing-tiers-heading">
                {isAr ? 'قارن التراخيص' : 'Compare licences'}
              </h2>
              <p>
                {isAr
                  ? 'اختر الترخيص لبدء مسودة يمكنك تعديلها قبل الإرسال.'
                  : 'Choose a licence to start a draft. You can change it before sending.'}
              </p>
            </div>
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
                    <span>{isAr ? 'استفسر عن ' : 'Ask about '}{tier.name}</span>
                  </button>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-grid-2">
            <div className="tl-card" id="enquiry-builder" style={{scrollMarginTop: 92, minWidth: 0}}>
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
                    onChange={(e) => chooseTopic(e.target.value)}
                  >
                    {TOPICS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.short[isAr ? 1 : 0]}
                      </option>
                    ))}
                  </select>
                </div>

                {areaName && <div className="tl-draft-area">
                  <span>{areaName}</span>
                  <button type="button" onClick={() => { setArea(''); setLinkedTopic(topicId, ''); }}>
                    {isAr ? 'إزالة' : 'Remove'}
                  </button>
                </div>}
                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-org">
                    {t.orgLabel}
                  </label>
                  <input
                    id="inq-org" dir="auto"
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
                  <p className="tl-scope-help" id="scope-help">{guide[isAr ? 1 : 0]}</p>
                  <textarea aria-describedby="scope-help"
                    id="inq-scope" dir="auto"
                    className="tl-textarea"
                    placeholder={isAr ? 'اكتب وصفاً موجزاً دون بيانات سرّية.' : 'Describe the use case without confidential details.'}
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                  />
                </div>

                <details className="tl-brief-preview">
                  <summary>{isAr ? 'معاينة مسودة الرسالة' : 'Preview email draft'}</summary>
                  <div dir={isAr ? 'rtl' : 'ltr'}>{brief}</div>
                </details>
                <p className="tl-body-muted" aria-live="polite">
                  {isAr ? 'تُفتح المسودة في تطبيق البريد. راجعها قبل إرسالها إلى ' : 'Review the draft in your email app before sending to '}
                  <bdi dir="ltr">{topic.to}</bdi>
                </p>
                <div className="tl-actions">
                  <a className="tl-btn tl-btn-primary" href={mailtoHref} data-enquiry={topic.id}>
                    <Mail size={16} aria-hidden="true" />
                    <span>{t.openMail}</span>
                  </a>
                  <button type="button" className="tl-btn tl-btn-secondary" aria-live="polite" onClick={() => clipboard.copy(brief)}>
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    <span>{copied ? t.copiedBrief : t.copyBrief}</span>
                  </button>
                </div>
                {clipboard.blocked(brief) && <ManualCopy text={brief} ar={isAr} />}
              </div>
            </div>
            <div className="tl-card" id="contact-desks" style={{scrollMarginTop: 92, minWidth: 0}}>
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
              </dl>
            </div>

          </div>
        </div>
      </section>
    </>
  );
}
