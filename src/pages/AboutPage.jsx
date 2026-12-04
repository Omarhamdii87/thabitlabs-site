import React, { useState } from 'react';
import { ArrowUpRight, CheckCircle2, ShieldCheck } from 'lucide-react';
import {
  AstryxBadge,
  AstryxBreadcrumbs,
  AstryxButton,
} from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';

const BUYER_WALKS = [
  {
    id: 'exporter',
    tabEn: 'Industrial Exporter',
    tabAr: 'مصدر صناعي',
    roleEn: 'Steel, Cement, Aluminium & Fertiliser Exporters',
    roleAr: 'مصانع الحديد والأسمنت والألمنيوم والأسمدة',
    problemEn:
      'EU importers face escalating 10% to 30% CBAM default mark-ups starting in 2026 unless suppliers provide verified plant actuals.',
    problemAr:
      'يواجه المستورد الأوروبي علاوات افتراضية تصاعدية بين 10% و30% بدءاً من 2026 ما لم يقدم المصنع بيانات انبعاثات فعلية موثقة.',
    proofMetric: 'EUR 436,064',
    proofLabelEn: 'Avoidable 2030 default mark-up on 10,000 t CN 7214 rebar at EUR 75/tCO2e',
    proofLabelAr: 'وفورات 2030 عند استبدال المعامل الافتراضي ببيانات موثقة لـ 10,000 طن حديد تسليح',
    stepsEn: [
      'Select your 8-digit CN code and export tonnage in the live Quant Workbench.',
      'Compare Commission default costs against verified plant actuals from 2026 to 2034.',
      'Export a UTF-8 CSV schedule or printable audit brief for your EU buyer and board.',
    ],
    stepsAr: [
      'اختر الكود الجمركي المكون من 8 أرقام وحجم الصادرات في منصة التحليل الكمي.',
      'قارن تكلفة المعاملات الافتراضية مع الانبعاثات الفعلية الموثقة من 2026 حتى 2034.',
      'صدّر جدول CSV أو ورقة تدقيق جاهزة للطباعة للمشتري الأوروبي ومجلس الإدارة.',
    ],
    ctaEn: 'Launch Steel Rebar Model',
    ctaAr: 'افتح نموذج حديد التسليح',
    ctaHref: '/cbam-egypt-steel/',
    secondaryEn: 'Open Full Workbench',
    secondaryAr: 'افتح منصة الحساب الكاملة',
    secondaryHref: '/#workbench',
  },
  {
    id: 'bank',
    tabEn: 'Bank or DFI Risk Team',
    tabAr: 'بنك أو مؤسسة تمويل تنموي',
    roleEn: 'Commercial Banks, DFIs & Green-Finance Credit Desks',
    roleAr: 'البنوك التجارية ومؤسسات التمويل الدولية ومكاتب المخاطر المناخية',
    problemEn:
      'Generic global grid proxies overstate Egypt Scope 2 emissions by up to +47.9%, distorting PCAF financed-emissions baselines and solar payback models.',
    problemAr:
      'تبالغ البدائل العالمية الجاهزة في تقدير انبعاثات الشبكة المصرية بنسبة تصل إلى +47.9%، مما يشوه حسابات PCAF وجدوى الطاقة الشمسية.',
    proofMetric: '380.86 gCO2/kWh',
    proofLabelEn: 'Reconciled EEHC 2024/25 official baseline vs 563.23 gCO2e/kWh global proxy',
    proofLabelAr: 'خط الأساس الرسمي للشركة القابضة 2024/25 مقابل 563.23 في البدائل العالمية',
    stepsEn: [
      'Inspect all 17 reconciled Egypt grid series across generation and lifecycle boundaries.',
      'Document exact primary citations (EEHC printed report, UNFCCC IFI, Ember) in credit memos.',
      'Cross-check 149 EgyptERA circulars and net-metering rules before approving solar capex.',
    ],
    stepsAr: [
      'راجع جميع السلاسل الـ 17 الموحدة لشبكة الكهرباء المصرية مع حدود التوليد ودورة الحياة.',
      'وثّق المراجع الأولية الرسمية (الشركة القابضة، IFI، Ember) مباشرة في مذكرات الائتمان.',
      'تحقق من 149 لائحة وكتاباً دورياً لجهاز تنظيم الكهرباء قبل تمويل مشروعات الطاقة الشمسية.',
    ],
    ctaEn: 'Inspect Egypt Grid Spread',
    ctaAr: 'افحص فجوة الشبكة المصرية',
    ctaHref: '/egypt-grid-emission-factor/',
    secondaryEn: 'Verify SHA-256 Datasets',
    secondaryAr: 'تحقق من بصمات SHA-256',
    secondaryHref: ROUTES.datasets,
  },
  {
    id: 'platform',
    tabEn: 'ESG Software & API Team',
    tabAr: 'منصة ESG وفريق برمجي',
    roleEn: 'Carbon Accounting Platforms, ERPs & Sustainability Engineers',
    roleAr: 'منصات محاسبة الكربون وأنظمة ERP ومهندسو الاستدامة',
    problemEn:
      'Maintaining emerging-market CBAM defaults, Arabic regulatory PDFs, and national utility baselines in-house breaks quarterly engineering sprints.',
    problemAr:
      'صيانة معاملات CBAM واللوائح العربية وبيانات الشبكات الوطنية داخلياً تستهلك وقت الفرق الهندسية كل ربع سنة.',
    proofMetric: '5 Edge APIs',
    proofLabelEn: 'Read-only Cloudflare Edge JSON endpoints with OpenAPI 3.1 and HSTS security',
    proofLabelAr: '5 نقاط نهاية سريعة على حافة كلاودفلير مع مواصفات OpenAPI 3.1 وبصمات SHA-256',
    stepsEn: [
      'Call Open-Core endpoints immediately with zero API key (up to 25 records per request).',
      'Query /api/v1/cbam-calc for deterministic 9-year EUR schedules and avoided penalties.',
      'Upgrade to a Pro X-API-Key licence for 500-row pagination and redistribution rights.',
    ],
    stepsAr: [
      'استدعِ نقاط النهاية المفتوحة فوراً دون مفتاح برمجي (حتى 25 سجلاً في الطلب).',
      'استخدم /api/v1/cbam-calc للحصول على جدول 9 سنوات باليورو ووفورات التوثيق الفعلي.',
      'قم بالترقية إلى ترخيص Pro لرفع الحد إلى 500 سجل وحقوق إعادة التوزيع التجاري.',
    ],
    ctaEn: 'Test Live Edge API',
    ctaAr: 'اختبر الواجهة البرمجية مباشرة',
    ctaHref: ROUTES.docs,
    secondaryEn: 'Request Pro Licence',
    secondaryAr: 'اطلب ترخيص Pro التجاري',
    secondaryHref: ROUTES.contact,
  },
];

const PROVENANCE_ROWS = [
  {
    sourceEn: 'European Commission CBAM Default Tables',
    sourceAr: 'جداول المعاملات الافتراضية للمفوضية الأوروبية (CBAM)',
    scopeEn: '260 CN/TARIC codes (61 Egypt-specific defaults + 2026 to 2028+ mark-ups)',
    scopeAr: '260 كوداً جمركياً (61 معاملاً خاصاً بمصر + علاوات 2026 إلى 2028+)',
    statusEn: 'Verified Primary',
    statusAr: 'مصدر أولي موثق',
    tone: 'emerald',
  },
  {
    sourceEn: 'EEHC Annual Reports (2016/17 to 2024/25)',
    sourceAr: 'التقارير السنوية للشركة القابضة لكهرباء مصر (2016/17 حتى 2024/25)',
    scopeEn: 'Official printed 380.86 gCO2/kWh generation baseline reconciled against IFI & Ember',
    scopeAr: 'خط الأساس الرسمي المطبوع 380.86 جم/ك.و.س مطابق مع IFI وEmber',
    statusEn: 'Verified Primary',
    statusAr: 'مصدر أولي موثق',
    tone: 'emerald',
  },
  {
    sourceEn: 'UNFCCC IFI Harmonised & Ember Global Electricity',
    sourceAr: 'بيانات UNFCCC IFI الموحدة وتقارير Ember العالمية للكهرباء',
    scopeEn: 'Combined margin and lifecycle boundaries exposing the +47.9% proxy spread',
    scopeAr: 'حدود الهامش المركب ودورة الحياة لكشف فجوة +47.9% في البدائل الجاهزة',
    statusEn: 'Reconciled',
    statusAr: 'مطابق منهجياً',
    tone: 'emerald',
  },
  {
    sourceEn: 'EgyptERA Official Regulatory Circulars & Contracts',
    sourceAr: 'الكتب الدورية والعقود النموذجية لجهاز تنظيم مرفق الكهرباء (EgyptERA)',
    scopeEn: '149 Arabic/English PDFs: 46 page-audited/OCR verified, 103 catalogued with source URLs',
    scopeAr: '149 وثيقة عربية وإنجليزية: 46 موثقة بالكامل و103 مفهرسة بروابط رسمية',
    statusEn: '46 Verified / 103 Indexed',
    statusAr: '46 موثقة / 103 مفهرسة',
    tone: 'amber',
  },
];

export default function AboutPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const [activeWalk, setActiveWalk] = useState('exporter');
  const walk = BUYER_WALKS.find((w) => w.id === activeWalk) || BUYER_WALKS[0];

  const breadcrumbs = [
    { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
    { label: isAr ? 'عن ثابت لابز' : 'About', current: true },
  ];

  return (
    <div className="tl-page">
      <section className="tl-section">
        <div className="tl-container">
          <AstryxBreadcrumbs items={breadcrumbs} />
          <div className="tl-section-head">
            <h1 className="tl-h1">
              {isAr ? 'مسار المشتري وسجل الموثوقية' : 'Buyer Walk & Data Provenance'}
            </h1>
            <p className="tl-lead">
              {isAr
                ? 'اختر دورك المؤسسي لمعرفة المسار التنفيذي الدقيق، أو افحص سلسلة المراجع الأولية وبصمات SHA-256 التي تعتمد عليها ثابت لابز.'
                : 'Choose your institutional role to launch a pre-configured workflow, or audit the primary official filings behind every dataset.'}
            </p>
          </div>

          <div className="buyer-walk-shell">
            <div
              className="buyer-tabs"
              role="tablist"
              aria-label={isAr ? 'اختر دورك المؤسسي' : 'Select your institutional role'}
            >
              {BUYER_WALKS.map((item) => {
                const active = item.id === walk.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    className={`buyer-tab-btn${active ? ' is-active' : ''}`}
                    onClick={() => setActiveWalk(item.id)}
                  >
                    {isAr ? item.tabAr : item.tabEn}
                  </button>
                );
              })}
            </div>

            <div className="buyer-walk-grid" role="tabpanel">
              <div className="buyer-walk-main">
                <h2 className="tl-h2" style={{ marginBottom: '12px' }}>
                  {isAr ? walk.roleAr : walk.roleEn}
                </h2>
                <p className="tl-body-muted" style={{ marginBottom: '20px' }}>
                  {isAr ? walk.problemAr : walk.problemEn}
                </p>

                <ol className="buyer-steps">
                  {(isAr ? walk.stepsAr : walk.stepsEn).map((step, i) => (
                    <li key={i} className="buyer-step-item">
                      <span className="buyer-step-num mono">{`0${i + 1}`}</span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>

                <div className="buyer-actions">
                  <AstryxButton
                    variant="primary"
                    size="md"
                    href={localizeRoute(walk.ctaHref, lang)}
                    endContent={<ArrowUpRight size={16} aria-hidden="true" />}
                  >
                    {isAr ? walk.ctaAr : walk.ctaEn}
                  </AstryxButton>
                  <AstryxButton
                    variant="secondary"
                    size="md"
                    href={localizeRoute(walk.secondaryHref, lang)}
                  >
                    {isAr ? walk.secondaryAr : walk.secondaryEn}
                  </AstryxButton>
                </div>
              </div>

              <div className="buyer-proof-card">
                <div className="buyer-proof-icon">
                  <ShieldCheck size={20} aria-hidden="true" />
                  <span>{isAr ? 'أثر كمي موثق' : 'Verified Quantitative Proof'}</span>
                </div>
                <div className="buyer-proof-figure mono">
                  <bdi dir="ltr">{walk.proofMetric}</bdi>
                </div>
                <p className="tl-body-muted" style={{ margin: 0 }}>
                  {isAr ? walk.proofLabelAr : walk.proofLabelEn}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              {isAr ? 'سجل المراجع الأولية والتحقق' : 'Primary-Source Provenance Ledger'}
            </h2>
            <p className="tl-body-muted">
              {isAr
                ? 'كل سجل من الـ 426 سجلاً مرتبط بوثيقة حكومية أو تنظيمية رسمية ومنشور مع بصمة SHA-256.'
                : 'Every one of our 426 records traces back to an official authority publication with SHA-256 integrity.'}
            </p>
          </div>

          <div className="tl-table-wrap" tabIndex={0}>
            <table className="tl-table">
              <thead>
                <tr>
                  <th>{isAr ? 'الجهة الرسمية / المصدر' : 'Primary Authority'}</th>
                  <th>{isAr ? 'النطاق المجمّع' : 'Compiled Scope'}</th>
                  <th>{isAr ? 'مستوى التحقق' : 'Verification Status'}</th>
                </tr>
              </thead>
              <tbody>
                {PROVENANCE_ROWS.map((row, idx) => (
                  <tr key={idx}>
                    <td style={{ fontWeight: 600 }}>{isAr ? row.sourceAr : row.sourceEn}</td>
                    <td>{isAr ? row.scopeAr : row.scopeEn}</td>
                    <td>
                      <AstryxBadge tone={row.tone}>
                        {isAr ? row.statusAr : row.statusEn}
                      </AstryxBadge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-two-col">
            <div className="tl-card">
              <h2 className="tl-h3" style={{ marginBottom: '12px' }}>
                {isAr ? 'الهوية المؤسسية والمقر المسجل' : 'Corporate Identity & Registered Office'}
              </h2>
              <p className="tl-body-muted" style={{ marginBottom: '16px' }}>
                {isAr
                  ? 'ثابت لابز (Thabit Labs LLC) شركة برمجيات وبنية بيانات مناخية مستقلة مسجلة بموجب قوانين ولاية نيو مكسيكو في الولايات المتحدة الأمريكية.'
                  : 'Thabit Labs LLC is an independent software and climate-data publisher organised under the laws of the State of New Mexico, United States.'}
              </p>
              <dl className="tl-dl">
                <div className="tl-dl-row">
                  <dt>{isAr ? 'الكيان القانوني' : 'Legal Entity'}</dt>
                  <dd>
                    <bdi dir="ltr">Thabit Labs LLC (New Mexico LLC, USA)</bdi>
                  </dd>
                </div>
                <div className="tl-dl-row">
                  <dt>{isAr ? 'المقر المسجل' : 'Registered Office'}</dt>
                  <dd className="mono">
                    <bdi dir="ltr">1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA</bdi>
                  </dd>
                </div>
                <div className="tl-dl-row">
                  <dt>{isAr ? 'النطاق التشغيلي' : 'Operational Footprint'}</dt>
                  <dd>
                    {isAr
                      ? 'بنية بيانات التمويل المناخي لمنطقة الشرق الأوسط والعالم (تشغيل رقمي عن بُعد)'
                      : 'MENA & Global Climate-Finance Infrastructure (Remote / Digital-First)'}
                  </dd>
                </div>
                <div className="tl-dl-row">
                  <dt>{isAr ? 'مكاتب التواصل' : 'Commercial & Legal Desks'}</dt>
                  <dd className="mono">
                    <a href="mailto:contact@thabitlabs.com">
                      <bdi dir="ltr">contact@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="tl-card">
              <h2 className="tl-h3" style={{ marginBottom: '12px' }}>
                {isAr ? 'مبادئ الهندسة والحوكمة' : 'Engineering & Governance Guarantees'}
              </h2>
              <ul className="tl-check-list">
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'مصادر أولية رسمية فقط، مع كشف صريح بين السجلات الموثقة (46) والمفهرسة (103).'
                      : 'Primary official filings only, with transparent separation between audited (46) and indexed (103) circulars.'}
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'بصمات SHA-256 منشورة علناً في /data/manifest.json لكل إصدار بيانات.'
                      : 'Public SHA-256 checksums published in /data/manifest.json on every dataset release.'}
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'تنفيذ محلي بالكامل داخل المتصفح دون متتبعات إعلانية أو جمع مدخلات المصانع.'
                      : 'Zero advertising trackers and zero factory input telemetry; browser calculations run locally.'}
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'برمجيات دعم قرار مرجعية، وليست استشارة قانونية أو ضريبية أو تدقيقاً إلزامياً.'
                      : 'Decision-support analytical software; statutory CBAM filings require accredited verification.'}
                  </span>
                </li>
              </ul>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginTop: '20px' }}>
                <AstryxButton variant="primary" size="sm" href={localizeRoute(ROUTES.datasets, lang)}>
                  {isAr ? 'افحص ملفات SHA-256' : 'Inspect SHA-256 Datasets'}
                </AstryxButton>
                <AstryxButton variant="secondary" size="sm" href={localizeRoute(ROUTES.contact, lang)}>
                  {isAr ? 'تواصل مع مكتب التراخيص' : 'Contact Licensing Desk'}
                </AstryxButton>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
