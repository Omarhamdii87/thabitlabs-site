import { subjectLabel } from '../components/DataAccess.jsx';
import { useCopy } from '../components/useCopy.jsx';
import React, { useEffect, useRef, useState } from 'react';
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
  const t = (en, ar) => isAr ? ar : en;
  return [
    {
      id: 'open',
      topicId: 'open',
      badge: <bdi dir="ltr">CC BY 4.0</bdi>,
      name: t('Open Core', 'البيانات المفتوحة'),
      cta: t('Ask about attribution', 'استفسر عن توثيق المصدر'),
      price: t('USD 0', 'مجانًا'),
      priceSub: t('For one-off lookups and reports', 'للبحث وإعداد التقارير الفردية'),
      quota: t('25 rows/request', '25 صفًا لكل طلب'),
      features: [
        t('Download all three JSON files and verify their checksums.', 'نزّل ملفات JSON الثلاثة وتحقق من سلامتها.'),
        t('Use the calculators and export CSV or JSON.', 'استخدم الحاسبات وصدّر النتائج بصيغة CSV أو JSON.'),
        t('Read the public API without a key. Credit the source.', 'استعلم عبر الواجهة العامة دون مفتاح مع ذكر المصدر.'),
      ],
    },
    {
      id: 'pro',
      topicId: 'pro',
      featured: true,
      badge: t('Internal use', 'للاستخدام الداخلي'),
      name: t('Pro Data & API', 'بيانات وواجهة Pro'),
      cta: t('Ask about Pro', 'استفسر عن ترخيص Pro'),
      price: t('USD 1,900 / year', '1,900 دولار سنويًا'),
      priceSub: t('For teams that run recurring reports', 'للفرق التي تُعدّ تقارير دورية'),
      quota: t('500 rows/request', '500 صف لكل طلب'),
      features: [
        t('Use the API internally with an access key. Request a sandbox key to test it.', 'استخدم الواجهة داخليًا بمفتاح وصول. يمكنك طلب مفتاح للتجربة.'),
        t('Get alerts within five business days of official changes, plus quarterly checks.', 'تلقّ تنبيهات خلال خمسة أيام عمل من التغييرات الرسمية، مع مراجعة ربع سنوية.'),
        t('We aim to respond within one business day.', 'نسعى للرد خلال يوم عمل واحد.'),
      ],
    },
    {
      id: 'enterprise',
      topicId: 'enterprise',
      badge: t('Redistribution', 'إعادة التوزيع'),
      name: t('Enterprise', 'الترخيص المؤسسي'),
      cta: t('Discuss redistribution', 'ناقش إعادة التوزيع'),
      price: t('From USD 12,000 / year', 'يبدأ من 12,000 دولار سنويًا'),
      priceSub: t('For products your customers use', 'للمنتجات التي يستخدمها عملاؤك'),
      quota: t('Custom limits', 'حدود مخصصة'),
      features: [
        t('Embed data in your software or redistribute it under your brand.', 'ادمج البيانات في تطبيقك أو أعِد توزيعها باسم علامتك التجارية.'),
        t('Egypt data is available now. We can scope up to two more MENA markets within 60 days.', 'بيانات مصر متاحة الآن. يمكن تحديد نطاق العمل لسوقين إضافيتين في الشرق الأوسط وشمال أفريقيا خلال 60 يومًا.'),
        t('Dedicated engineering support and USD invoicing.', 'دعم هندسي مخصص وفواتير بالدولار الأمريكي.'),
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
  const anchor = ['#enquiry-builder', '#licensing-tiers-heading'].includes(location.hash) ? location.hash : '';
  history.replaceState(history.state, '', location.pathname + query + anchor);
}

function SelectedText({ value, ar, onClose }) {
  const field = useRef(null);
  useEffect(() => {
    field.current.focus();
    field.current.select();
  }, [value]);
  return (
    <label className="tl-field tl-selected-text">
      <span role="status">{ar ? 'تعذّر النسخ التلقائي. انسخ النص المحدد يدويًا.' : 'Clipboard access is blocked. Copy the selected text manually.'}</span>
      <textarea ref={field} className="tl-textarea" value={value} readOnly dir="auto"
        onFocus={event => event.currentTarget.select()}
        onKeyDown={event => { if (event.key === 'Escape') onClose(); }} />
    </label>
  );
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
      : area === 'coverage'
        ? ['Which products do you track? Include the number of CN codes, how often you review them and whether you need files or API access.', 'ما المنتجات التي تتابعها؟ اذكر عدد البنود الجمركية ودورية المراجعة وهل تحتاج إلى ملفات أم واجهة برمجية.']
      : area === 'regs'
        ? ['List the regulatory topics and how often you need to check for updates.', 'حدّد موضوعات اللوائح ودورية مراجعة التحديثات.']
        : ['What data do you use, how many records do you need and how often? A rough range is fine.', 'ما البيانات التي تستخدمها؟ ما العدد التقريبي للسجلات المطلوبة وكم مرة تحتاجها؟'],
  }[topicId];
  const clipboard = useCopy();
  const [target, setTarget] = useState('');
  const lastTrigger = useRef(null);
  function copyPart(event, key, value) {
    lastTrigger.current = event.currentTarget;
    setTarget(key);
    clipboard.copy(value);
  }
  function dismissCopy() {
    setTarget('');
    lastTrigger.current?.focus();
  }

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
  const plan = tiers.find(tier => tier.topicId === topicId);
  const subject = isAr ? topic.labelAr : topic.subject;
  const reference = topic.to === 'contact@thabitlabs.com'
    ? ` [TLweb ${isAr ? 'AR' : 'EN'} ${topic.id}]` : '';
  // Keep the organisation in the message only, away from inbox subject previews.
  const fullSubject = subject + reference;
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
  // Editing and undoing a change must not reopen a stale clipboard prompt.
  useEffect(() => { setTarget(''); }, [brief]);
  const copied = target === 'all' && clipboard.copied(brief);
  const mailtoHref = `mailto:${topic.to}?subject=${encodeURIComponent(
    fullSubject
  )}&body=${encodeURIComponent(bodyLines)}`;

  // Some mail handlers truncate long URI payloads. Keep the full text available.
  const needsWebmail = mailtoHref.length > 1800;
  const parts = [
    ['to', isAr ? 'إلى' : 'To', topic.to],
    ['subject', isAr ? 'الموضوع' : 'Subject', fullSubject],
    ['body', isAr ? 'نص الرسالة' : 'Message', bodyLines],
  ];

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
              <h2 id="licensing-tiers-heading" style={{ scrollMarginTop: 92 }}>
                {isAr ? 'قارن التراخيص' : 'Compare licences'}
              </h2>
              {areaName && <div className="tl-access-label">{areaName}</div>}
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
                    <span>{tier.cta}</span>
                  </button>
                </article>
              );
            })}
          </div>
          <details className="tl-enterprise-options">
            <summary>{isAr ? 'تفاصيل تجربة الترخيص المؤسسي وأسعار الأسواق الإضافية' : 'Enterprise trial and optional market pricing'}</summary>
            <div>
              <div>
                <h3>{isAr ? 'تجربة لمدة 30 يومًا' : '30-day trial'}</h3>
                <p>{isAr
                  ? 'اطلب مفتاحًا مجانيًا لتجربة الخدمة لمدة 30 يومًا. يشمل نطاق العمل المخصص خادم MCP والوصول السحابي غير الحصري للبيانات عن بُعد (T.D. 10022).'
                  : 'Request a free 30-day sandbox key. The custom scope covers the MCP server and non-exclusive Remote Cloud Data Access (T.D. 10022).'}</p>
              </div>
              <div>
                <h3>{isAr ? 'أسواق اختيارية بتكلفة إضافية' : 'Optional coverage beyond Egypt'}</h3>
                <p>{isAr
                  ? 'تبلغ تكلفة إضافة تركيا أو المغرب أو دول الخليج أو الهند 10,000 دولار لكل سوق. يتراوح سعر حزمة الأسواق الخمس بين 55,000 و75,000 دولار سنويًا.'
                  : 'Add Turkey, Morocco, the GCC or India for USD 10,000 per market. The five-market bundle costs USD 55,000 to 75,000 per year.'}</p>
              </div>
            </div>
          </details>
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

                {plan && <div className="tl-plan-context">
                  <strong>{plan.price}</strong>
                  <span>{plan.quota}</span>
                  <a href="#licensing-tiers-heading">{isAr ? 'قارن التراخيص' : 'Compare licences'}</a>
                </div>}
                {areaName && <div className="tl-draft-area">
                  <span>{areaName}</span>
                  <button type="button" onClick={() => { setArea(''); setLinkedTopic(topicId, ''); }}>
                    {isAr ? 'إزالة' : 'Remove'}
                  </button>
                </div>}
                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-org">
                    {t.orgLabel} <span className="tl-draft-optional">{isAr ? '(اختياري)' : '(optional)'}</span>
                  </label>
                  <input
                    id="inq-org" dir={org.trim() ? 'auto' : undefined}
                    className="tl-input"
                    type="text"
                    placeholder={t.orgPlaceholder}
                    value={org}
                    onChange={(e) => setOrg(e.target.value)}
                  />
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-scope">
                    {isAr ? 'تفاصيل الاستفسار' : 'Enquiry details'}
                  </label>
                  <p className="tl-scope-help" id="scope-help">{guide[isAr ? 1 : 0]}</p>
                  <textarea aria-describedby="scope-help"
                    id="inq-scope" dir={scope.trim() ? 'auto' : undefined}
                    className="tl-textarea"
                    placeholder={isAr ? 'اكتب وصفاً موجزاً دون بيانات سرّية.' : 'Describe the use case without confidential details.'}
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                  />
                </div>

                <details className="tl-brief-preview">
                  <summary>{isAr ? 'معاينة ونسخ أجزاء الرسالة' : 'Preview and copy individual fields'}</summary>
                  {parts.map(([key, label, value]) => {
                    const done = target === key && clipboard.copied(value);
                    return (
                      <div className="tl-mail-field" key={key}>
                        <strong>{label}</strong>
                        <button type="button" onClick={e => copyPart(e, key, value)}
                          aria-label={(isAr ? 'نسخ ' : 'Copy ') + label}>
                          {done ? <Check size={15} aria-hidden="true" /> : <Copy size={15} aria-hidden="true" />}
                          <span role="status">{done ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
                        </button>
                        {target === key && clipboard.blocked(value)
                          ? <SelectedText value={value} ar={isAr} onClose={dismissCopy} />
                          : <p dir={key === 'to' ? 'ltr' : 'auto'}>{value}</p>}
                      </div>
                    );
                  })}
                </details>
                <div className="tl-mail-send">
                  <p className="tl-delivery-note" role="status">
                    {needsWebmail
                      ? (isAr ? 'قد يختصر تطبيق البريد هذه المسودة الطويلة. انسخها كاملة أو انسخ كل حقل من المعاينة، ثم أرسلها إلى ' : 'Your email app may cut off this long draft. Copy it all or copy each field from the preview, then send it to ')
                      : (isAr ? 'راجع المسودة في بريدك قبل إرسالها إلى ' : 'Review in your email app before sending to ')}
                    <bdi dir="ltr">{topic.to}</bdi>
                  </p>
                  <div className="tl-actions">
                    {!needsWebmail &&
                      <a className="tl-btn tl-btn-primary" href={mailtoHref} data-enquiry={topic.id}>
                        <Mail size={16} aria-hidden="true" />
                        <span>{t.openMail}</span>
                      </a>}
                    <button type="button" className={needsWebmail ? 'tl-btn tl-btn-primary' : 'tl-btn tl-btn-secondary'}
                      aria-live="polite" onClick={e => copyPart(e, 'all', brief)}>
                      {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                      <span>{copied ? t.copiedBrief : (isAr ? 'نسخ المسودة كاملة' : 'Copy full draft')}</span>
                    </button>
                  </div>
                  {target === 'all' && clipboard.blocked(brief) &&
                    <SelectedText value={brief} ar={isAr} onClose={dismissCopy} />}
                </div>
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
