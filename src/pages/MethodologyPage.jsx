import AllocationNote from '../components/AllocationNote.jsx';
import { comparisonCost } from '../../lib/cbam-allocation.js';
import React, { useMemo } from 'react';
import {
  CheckCircle2,
  Download,
  FileCheck2,
  Globe2,
  ShieldCheck,
} from 'lucide-react';
import {
  AstryxBadge,
  AstryxBreadcrumbs,
  AstryxButton,
} from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import {
  CBAM_PHASE_IN,
  DATASETS,
  computeCbamLiability,
} from '../data/seoRoutes.js';

const CBAM_YEARS = Object.keys(CBAM_PHASE_IN).map(Number);

const ETS_SCENARIOS = [
  { key: 'low', labelEn: 'Low EU ETS', labelAr: 'سيناريو منخفض', etsEur: 55 },
  { key: 'base', labelEn: 'Base EU ETS', labelAr: 'السيناريو الأساسي', etsEur: 75 },
  { key: 'high', labelEn: 'High EU ETS', labelAr: 'سيناريو مرتفع', etsEur: 100 },
];

const WORKED_CN = '72142000';
const WORKED_TONNES = 10000;
const WORKED_ACTUAL_INTENSITY = 2.1;

const CORRIDOR_ROADMAP = [
  {
    countryEn: 'Egypt',
    countryAr: 'مصر',
    statusEn: 'Live (426 records)',
    statusAr: 'مباشر (426 سجلاً)',
    tone: 'emerald',
    scopeEn: '260 EU CBAM CN codes (61 Egypt defaults), 17 EEHC/IFI/Ember grid series, 149 EgyptERA decrees.',
    scopeAr: '260 كوداً لآلية CBAM (61 لمصر)، و17 سلسلة للشبكة الكهربائية، و149 وثيقة تنظيمية.',
  },
  {
    countryEn: 'Morocco',
    countryAr: 'المغرب',
    statusEn: 'Buyer-pulled Q1/Q2 2027',
    statusAr: 'حسب طلب المشترين 2027',
    tone: 'amber',
    scopeEn: 'ONEE official grid intensity reconciliation, phosphate/fertiliser and steel EU CBAM corridor.',
    scopeAr: 'مطابقة معامل شبكة ONEE الرسمية ومعاملات CBAM للأسمدة والفوسفات والصلب.',
  },
  {
    countryEn: 'Saudi Arabia & UAE',
    countryAr: 'السعودية والإمارات',
    statusEn: 'Buyer-pulled Q1/Q2 2027',
    statusAr: 'حسب طلب المشترين 2027',
    tone: 'amber',
    scopeEn: 'SEC / EWEC / DEWA official grid baselines plus aluminium, steel, and ammonia CBAM defaults.',
    scopeAr: 'خطوط الأساس الرسمية للشبكات مع معاملات الألمنيوم والصلب والأمونيا.',
  },
  {
    countryEn: 'Jordan',
    countryAr: 'الأردن',
    statusEn: 'Buyer-pulled Q2 2027',
    statusAr: 'حسب طلب المشترين 2027',
    tone: 'amber',
    scopeEn: 'NEPCO annual generation intensity series, wheeling regulations, and industrial CBAM defaults.',
    scopeAr: 'سلاسل توليد NEPCO السنوية ولوائح نقل الطاقة ومعاملات CBAM الصناعية.',
  },
];

const CHANGELOG_ROWS = [
  {
    version: 'v1.2.0',
    date: '2026-12-19',
    scopeEn: 'Active New Mexico LLC status (effective 4 Dec 2026), custom plant actual_intensity parameter and Low/Base/High EU ETS sensitivity on /api/v1/cbam-calc, Methodology & Trust ledger, published USD commercial tiers.',
    scopeAr: 'تحديث الوضع القانوني النشط لشركة نيو مكسيكو (سارية 4 ديسمبر 2026)، وإضافة معامل الانبعاثات الفعلية للمصنع وسيناريوهات سعر الكربون الأوروبي وصفحة المنهجية والثقة والتسعير التجاري المعلن.',
  },
  {
    version: 'v1.1.0',
    date: '2026-12-04',
    scopeEn: 'Five Cloudflare Edge REST API endpoints, OpenAPI 3.1 schema, zero-dependency Python and JS SDKs, Model Context Protocol (MCP) server, multi-CN factory portfolio brief.',
    scopeAr: 'خمس نقاط نهاية عبر Cloudflare Edge ومواصفة OpenAPI 3.1 وحزم Python وJavaScript وخادم MCP وملخص المحفظة متعددة الأكواد.',
  },
  {
    version: 'v1.0.0',
    date: '2026-12-04',
    scopeEn: 'Initial CC BY 4.0 open-core release: 260 EU CBAM CN codes (61 Egypt defaults), 17 reconciled Egypt grid series (EEHC 380.86 vs Ember 563.23), 149 EgyptERA PDFs (46 verified / 103 indexed).',
    scopeAr: 'الإصدار المفتوح الأول برخصة CC BY 4.0: 260 كوداً لآلية CBAM و17 سلسلة لشبكة الكهرباء المصرية و149 وثيقة من جهاز تنظيم مرفق الكهرباء.',
  },
];

export default function MethodologyPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const workedCode = useMemo(
    () =>
      DATASETS.cbam.codes.find((c) => c.code_digits === WORKED_CN) ||
      DATASETS.cbam.codes[0],
    []
  );

  const workedYears = useMemo(() => {
    const baseIntensity = workedCode.total || 3.996;
    return [2026, 2027, 2030, 2034].map((yr) => {
      const def = computeCbamLiability({
        code: workedCode.code_digits, totalIntensity: baseIntensity,
        sector: workedCode.sector,
        year: yr,
        tonnes: WORKED_TONNES,
        etsEur: 75,
      });
      const noMarkupEur = def.noMarkupEur;
      const actualEur = comparisonCost(WORKED_ACTUAL_INTENSITY, def.sefa, WORKED_TONNES, 75);
      return {
        year: yr,
        phaseInPct: +(def.phaseIn * 100).toFixed(1),
        markupPct: Math.round(def.markup * 100),
        defaultEur: def.liabilityEur,
        noMarkupEur,
        actualEur,
        markupSavingEur: def.liabilityEur - noMarkupEur,
        totalSavingEur: def.liabilityEur - actualEur,
      };
    });
  }, [workedCode]);

  const scenarioSummary = useMemo(() => {
    const baseIntensity = workedCode.total || 3.996;
    return ETS_SCENARIOS.map((sc) => {
      let defaultTotal = 0;
      let noMarkupTotal = 0;
      let actualTotal = 0;
      for (const yr of CBAM_YEARS) {
        const def = computeCbamLiability({
          code: workedCode.code_digits, totalIntensity: baseIntensity,
          sector: workedCode.sector,
          year: yr,
          tonnes: WORKED_TONNES,
          etsEur: sc.etsEur,
        });
        defaultTotal += def.liabilityEur;
        noMarkupTotal += def.noMarkupEur;
        actualTotal += comparisonCost(WORKED_ACTUAL_INTENSITY, def.sefa, WORKED_TONNES, sc.etsEur);
      }
      return {
        ...sc,
        defaultTotal,
        noMarkupTotal,
        actualTotal,
        markupSaving: defaultTotal - noMarkupTotal,
        totalSaving: defaultTotal - actualTotal,
      };
    });
  }, [workedCode]);

  const baseScenario = scenarioSummary[1];
  const manifest = DATASETS.manifest;

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <div style={{ marginBlockEnd: 'var(--space-4)' }}>
            <AstryxBreadcrumbs
              label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
              items={[
                {
                  label: isAr ? 'المنصة' : 'Platform',
                  href: localizeRoute(ROUTES.home, lang),
                },
                {
                  label: isAr ? 'المنهجية والثقة' : 'Methodology & Trust',
                  current: true,
                },
              ]}
            />
          </div>
          <h1>
            {isAr
              ? 'المنهجية والحالة التطبيقية وسجل الإصدارات'
              : 'Methodology, Worked Case & Trust Ledger'}
          </h1>
          <p className="tl-editorial-lead">
            {isAr
              ? 'المعادلات الكاملة ومثال مصنع CN 7214 وسجل التجزئة SHA-256 وضمانات الخدمة.'
              : 'Formulas, CN 7214 worked case, SHA-256 changelog, and data-handling SLA.'}
          </p>
          <div className="tl-actions">
            <AstryxButton
              variant="primary"
              href={localizeRoute(ROUTES.home, lang) + '#workbench'}
              label={isAr ? 'اختبر أرقام مصنعك' : 'Model Your Plant Numbers'}
            />
            <a className="tl-btn tl-btn-secondary" href="/data/manifest.json" download>
              <Download size={16} aria-hidden="true" />
              <span>{isAr ? 'تحميل manifest.json' : 'Download manifest.json'}</span>
            </a>
          </div>
        </div>
      </section>

      <section id="datasets-method" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>
                {isAr
                  ? '1. منهجية وحدود القياس لكل مجموعة بيانات'
                  : '1. Per-Dataset Methodology & Boundary Notes'}
              </h2>
              <p>
                {isAr
                  ? 'كل رقم في المنصة يوثق مصدره الأولي وحدود قياسه صراحة دون خلط بين الجداول الرسمية والبدائل العالمية.'
                  : 'Every figure states its primary official filing and measurement boundary explicitly, separating national reports from global lifecycle proxies.'}
              </p>
            </div>
          </div>

          <div className="tl-grid-3">
            <article className="tl-card">
              <h3 style={{ marginBlockStart: 0 }}>
                {isAr ? 'سجل معاملات CBAM الأوروبية (260 كوداً)' : 'EU CBAM Default Register (260 CN Codes)'}
              </h3>
              <p className="tl-body-muted">
                {isAr
                  ? 'مجمّع من جداول المعاملات الافتراضية للمفوضية الأوروبية وبيانات التصدير Eurostat Comext 2025 (61 كوداً خاصاً بمصر، منها كود الهيدروجين الفردي CN 2804 10 00 بكثافة 10.82 طن/طن).'
                  : 'Compiled from European Commission CBAM default tables and Eurostat Comext 2025 trade flags (61 Egypt-specific defaults, including the single hydrogen line CN 2804 10 00 at 10.82 tCO2e/t).'}
              </p>
              <p className="mono" style={{ fontSize: '0.8125rem', marginBlockEnd: 0 }}>
                <bdi dir="ltr">
                  EUR = max(0, marked intensity - SEFA) × tonnes × price
                </bdi>
              </p>
              <p className="tl-body-muted">
                {isAr ? 'الخصم لكل طن هو معيار العمود ب حسب الرمز والمنشأ والمسار والسنة مضروباً في معامل الآلية ومعامل التصحيح.' : 'SEFA is the Column B benchmark for the code, origin, route and year multiplied by the CBAM factor and the cross-sectoral correction factor (CSCF).'}{' '}
                <a href="https://eur-lex.europa.eu/eli/reg_impl/2025/2620/oj/eng">EU 2025/2620</a>,{' '}
                <a href="https://eur-lex.europa.eu/eli/reg_impl/2026/1740/oj/eng">EU 2026/1740</a>,{' '}
                <a href="https://eur-lex.europa.eu/eli/dec_impl/2026/1862/oj/eng">CSCF 2026/1862</a>.
              </p>
            </article>

            <article className="tl-card">
              <h3 style={{ marginBlockStart: 0 }}>
                {isAr ? 'مطابقة شبكة الكهرباء المصرية (17 سلسلة)' : 'Egypt Grid Factor Reconciliation (17 Series)'}
              </h3>
              <p className="tl-body-muted">
                {isAr
                  ? 'يفصل السجل بين معامل التوليد المباشر الرسمي في تقرير الشركة القابضة لكهرباء مصر 2024/25 (380.86 جم/ك.و.س) ومجموع 56 محطة حرارية مقسوماً على إجمالي التوليد (389.38) وهوامش UNFCCC IFI (411 و483) ومؤشر Ember لدورة الحياة (563.23).'
                  : 'Separates the printed EEHC FY 2024/25 direct generation intensity (380.86 gCO2/kWh across 240,091.4 GWh), the 56-plant thermal sum over all-source generation (389.38; thermal-only 449.02), UNFCCC IFI combined margins (411/483), and Ember 2025 lifecycle proxy (563.23).'}
              </p>
              <p className="mono" style={{ fontSize: '0.8125rem', marginBlockEnd: 0 }}>
                <bdi dir="ltr">+47.9% = lifecycle vs direct generation boundary spread</bdi>
              </p>
            </article>

            <article className="tl-card">
              <h3 style={{ marginBlockStart: 0 }}>
                {isAr ? 'سجل لوائح جهاز الكهرباء (46 موثقة / 103 مفهرسة)' : 'EgyptERA Register (46 Verified / 103 Indexed)'}
              </h3>
              <p className="tl-body-muted">
                {isAr
                  ? '149 وثيقة رسمية منشورة على موقع egyptera.org. تفصل المنصة بشفافية بين 46 وثيقة موثقة بالقراءة المباشرة أو OCR و103 وثائق مفهرسة بعناوينها وروابطها الرسمية المباشرة.'
                  : '149 primary public PDFs hosted on egyptera.org. Records explicitly separate 46 verified documents (page-image read or OCR extraction) from 103 indexed official catalogue records.'}
              </p>
              <p className="mono" style={{ fontSize: '0.8125rem', marginBlockEnd: 0 }}>
                <bdi dir="ltr">Primary source URL retained on 149/149 records</bdi>
              </p>
            </article>
          </div>
        </div>
      </section>

      <section id="worked-case" className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>
                {isAr
                ? '2. مثال حديد التسليح عند ثبات الخصم'
                : '2. Rebar cost at two intensities with the same deduction'}
              </h2>
              <p>
                {isAr
                  ? 'سيناريو تحليلي توضيحي (وليس إفصاح عميل حقيقي): خط تصدير حديد تسليح مصري CN 7214 20 00 بحجم 10,000 طن سنوياً إلى الاتحاد الأوروبي.'
                  : 'Illustrative calculation (not a named client filing): an Egyptian ribbed steel bar line exporting 10,000 t/yr under CN 7214 20 00 to the EU.'}
              </p>
            </div>
            <AstryxBadge
              tone="amber"
              label={isAr ? 'سيناريو توضيحي قابل للتحقق' : 'Illustrative Scenario'}
            />
          </div>
          <h3>{isAr ? 'حساب الخصم في 2026' : '2026 deduction per tonne'}</h3>
          <AllocationNote isAr={isAr} result={computeCbamLiability({
            code: workedCode.code_digits, totalIntensity: workedCode.total,
            sector: workedCode.sector, year: 2026, tonnes: WORKED_TONNES,
          })} />
          <div className="tl-card" style={{ marginBlockEnd: 'var(--space-6)' }}>
            <div className="portfolio-kpi-grid" style={{ marginBlockEnd: 'var(--space-6)' }}>
              <div className="portfolio-kpi-cell">
                <span className="tl-stat-label">
                  {isAr ? 'الافتراضي + علاوة (2026 إلى 2034)' : 'Default + Mark-up (2026 to 2034)'}
                </span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">
                    EUR {Math.round(baseScenario.defaultTotal).toLocaleString('en-GB')}
                  </bdi>
                </span>
                <span className="tl-stat-sub">
                  <bdi dir="ltr">3.996 tCO2e/t + 10%/20%/30% @ EUR 75</bdi>
                </span>
              </div>

              <div className="portfolio-kpi-cell">
                <span className="tl-stat-label">
                  {isAr ? 'إلغاء العلاوة فقط (3.996 بدون زيادة)' : 'Mark-up Removed (3.996 Base)'}
                </span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">
                    EUR {Math.round(baseScenario.noMarkupTotal).toLocaleString('en-GB')}
                  </bdi>
                </span>
                <span className="tl-stat-sub">
                  {isAr ? 'وفر العلاوة وحده: ' : 'Mark-up avoided: '}
                  <bdi dir="ltr">
                    EUR {Math.round(baseScenario.markupSaving).toLocaleString('en-GB')}
                  </bdi>
                </span>
              </div>

              <div className="portfolio-kpi-cell portfolio-kpi-cell--emerald">
                <span className="tl-stat-label">
                {isAr ? 'كثافة المقارنة (2.10 طن/طن)' : 'Comparison at 2.10 tCO2e/t'}
                </span>
                <span className="tl-stat-num tl-stat-num--emerald">
                  <bdi dir="ltr">
                    EUR {Math.round(baseScenario.actualTotal).toLocaleString('en-GB')}
                  </bdi>
                </span>
                <span className="tl-stat-sub">
                {isAr ? 'فرق تسع سنوات ' : 'Nine-year difference '}
                  <bdi dir="ltr">
                    EUR {Math.round(baseScenario.totalSaving).toLocaleString('en-GB')}
                  </bdi>
                </span>
              </div>

              <div className="portfolio-kpi-cell portfolio-kpi-cell--amber">
                <span className="tl-stat-label">
                  {isAr ? 'حساسية سعر الكربون (55 إلى 100 يورو)' : 'EU ETS Range (EUR 55 to 100)'}
                </span>
                <span className="tl-stat-num tl-stat-num--amber">
                  <bdi dir="ltr">
                    EUR {Math.round(scenarioSummary[0].totalSaving / 1e6 * 10) / 10}M to{' '}
                    {Math.round(scenarioSummary[2].totalSaving / 1e6 * 10) / 10}M
                  </bdi>
                </span>
                <span className="tl-stat-sub">
                  {isAr ? 'نطاق الوفر التراكمي 2026 إلى 2034' : 'Cumulative 2026 to 2034 saving range'}
                </span>
              </div>
            </div>

            <div
              className="tl-table-wrap"
              tabIndex={0}
              role="region"
              aria-label={isAr ? 'جدول الحالة التطبيقية السنوية' : 'Worked factory case annual breakdown'}
            >
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>{isAr ? 'السنة' : 'Year'}</th>
                    <th>{isAr ? 'التطبيق التدريجي' : 'Phase-in'}</th>
                    <th>{isAr ? 'العلاوة القانونية' : 'Mark-up'}</th>
                    <th>{isAr ? 'تكلفة الافتراضي (EUR)' : 'Default + Mark-up (EUR)'}</th>
                    <th>{isAr ? 'مقارنة 2.10 (EUR)' : 'Comparison 2.10 (EUR)'}</th>
                    <th>{isAr ? 'الوفورات السنوية (EUR)' : 'Annual Saving (EUR)'}</th>
                  </tr>
                </thead>
                <tbody>
                  {workedYears.map((row) => (
                    <tr key={row.year}>
                      <td className="mono"><bdi dir="ltr">{row.year}</bdi></td>
                      <td className="mono"><bdi dir="ltr">{row.phaseInPct}%</bdi></td>
                      <td className="mono"><bdi dir="ltr">+{row.markupPct}%</bdi></td>
                      <td className="mono">
                        <bdi dir="ltr">EUR {Math.round(row.defaultEur).toLocaleString('en-GB')}</bdi>
                      </td>
                      <td className="mono">
                        <bdi dir="ltr">EUR {Math.round(row.actualEur).toLocaleString('en-GB')}</bdi>
                      </td>
                      <td className="mono" style={{ color: 'var(--emerald)', fontWeight: 600 }}>
                        <bdi dir="ltr">EUR {Math.round(row.totalSavingEur).toLocaleString('en-GB')}</bdi>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="tl-card">
            <h3 style={{ marginBlockEnd: 'var(--space-3)' }}>
              {isAr
                ? 'كيف ينتقل المصنع من المعاملات الافتراضية إلى الانبعاثات الفعلية الموثقة'
                : 'How an Exporter Moves From Statutory Defaults to Verified Actuals'}
            </h3>
            <div className="tl-grid-2">
              <ul className="tl-check-list">
                <li>
                  <FileCheck2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? '1. تحديد حدود المنشأة ومصادر الوقود والكهرباء لكل خط إنتاج وكود جمركي (CN).'
                      : '1. Map installation boundaries, fuel meters, precursors, and applicable electricity attribution per CN code.'}
                  </span>
                </li>
                <li>
                  <FileCheck2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? '2. توثيق خطة الرصد وفق منهجية المفوضية الأوروبية مع استخدام معاملات الشبكة الأولية الموثقة عند انطباق الانبعاثات غير المباشرة.'
                      : '2. Document the monitoring methodology under European Commission rules, separating direct process emissions from applicable indirect electricity.'}
                  </span>
                </li>
              </ul>
              <ul className="tl-check-list">
                <li>
                  <FileCheck2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? '3. تعيين مدقق CBAM معتمد لإصدار تقرير التحقق السنوي قبل موعد الإقرار النهائي في 30 سبتمبر 2027.'
                      : '3. Engage an accredited EU CBAM verifier to audit installation data ahead of certificate sales (1 Feb 2027) and the first annual declaration (30 Sep 2027).'}
                  </span>
                </li>
                <li>
                  <FileCheck2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? '4. مشاركة الكثافة الموثقة عبر بوابة مشغلي CBAM مع المستورد الأوروبي لتفادي علاوات +10% إلى +30%.'
                      : '4. Deliver verified specific embedded emissions to EU importers via the CBAM Operators Portal to replace +10% to +30% default mark-ups.'}
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="changelog" className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>
                {isAr
                  ? '3. سجل الإصدارات والتحقق التشفيري (Changelog)'
                  : '3. Public Release Changelog & Checksums'}
              </h2>
              <p>
                {isAr
                  ? 'تتبع كل إصدار بيانات وواجهة برمجية لتوثيق النسخة المعتمدة في ملفات الامتثال والائتمان.'
                  : 'Audit trail of dataset builds and API versions so compliance and credit teams can pin exact snapshot hashes.'}
              </p>
            </div>
            <span className="tl-pill tl-pill-emerald">
              <ShieldCheck size={14} aria-hidden="true" />
              <bdi dir="ltr">API {manifest.api_version} | {manifest.built_at}</bdi>
            </span>
          </div>

          <div
            className="tl-table-wrap"
            style={{ marginBlockEnd: 'var(--space-6)' }}
            tabIndex={0}
            role="region"
            aria-label={isAr ? 'سجل إصدارات ثابت لابز' : 'Thabit Labs release changelog'}
          >
              <table className="tl-table">
                <thead>
                  <tr>
                    <th>{isAr ? 'الإصدار' : 'Version'}</th>
                    <th>{isAr ? 'التاريخ' : 'Date'}</th>
                    <th>{isAr ? 'التغييرات الموثقة' : 'Verified Changes'}</th>
                  </tr>
                </thead>
                <tbody>
                  {CHANGELOG_ROWS.map((row) => (
                    <tr key={row.version}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        <bdi dir="ltr">{row.version}</bdi>
                      </td>
                      <td className="mono"><bdi dir="ltr">{row.date}</bdi></td>
                      <td>{isAr ? row.scopeAr : row.scopeEn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
          </div>

          <div className="tl-grid-3">
            {Object.entries(manifest.datasets).map(([key, entry]) => (
              <div key={key} className="tl-kpi-cell">
                <span className="tl-stat-label"><bdi dir="ltr">{key}</bdi></span>
                <span className="mono" style={{ fontSize: '0.75rem', wordBreak: 'break-all', color: 'var(--ink)' }}>
                  <bdi dir="ltr">{entry.sha256}</bdi>
                </span>
                <span className="tl-stat-sub">
                  <bdi dir="ltr">{entry.records} records | {(entry.bytes / 1024).toFixed(1)} KB</bdi>
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="trust" className="tl-section">
        <div className="tl-container">
          <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-8)' }}>
            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? '4. معالجة البيانات والأمان ومستوى الخدمة' : '4. Data Handling, Security & Service SLA'}
              </h2>
              <ul className="tl-check-list">
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'خصوصية محلية: تعمل جميع الحاسبات داخل متصفحك فقط ولا تُرسل أرقام الإنتاج أو الكميات إلى خوادمنا.'
                      : 'Browser-local arithmetic: workbench inputs never leave your browser; zero third-party ad trackers.'}
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'أمان الطرفية: استضافة عالمية على Cloudflare Pages مع ترويسات HSTS وnosniff وDENY ومراقبة أسبوعية آلية للنزاهة.'
                      : 'Edge security: served globally on Cloudflare Pages Functions with HSTS preload, nosniff, X-Frame-Options DENY, and automated weekly integrity checks.'}
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'اتفاقية الخدمة التجارية: استجابة خلال يوم عمل واحد لمشتركي باقة Pro وتنبيهات خلال 5 أيام عمل عند صدور تحديث رسمي بالإضافة إلى المراجعة الربع سنوية.'
                      : 'Commercial SLA: 1-business-day response target for Pro Data & API subscribers plus event-driven alerts within 5 business days of statutory updates and quarterly verification.'}
                  </span>
                </li>
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'إخلاء مسؤولية مهنية: جميع المخرجات أدوات دعم قرار تحليلية وليست استشارة قانونية أو ضريبية أو جمركية أو تحققاً قانونياً معتمداً.'
                      : 'Analytical boundary: decision-support software and primary-source compilations only, not legal, tax, customs, or accredited verification advice.'}
                  </span>
                </li>
              </ul>
            </div>

            <div className="tl-card">
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', marginBlockEnd: 'var(--space-3)' }}>
                <Globe2 size={18} aria-hidden="true" style={{ color: 'var(--amber)' }} />
                <h2 style={{ margin: 0 }}>
                  {isAr ? 'خارطة توسع ممرات الشرق الأوسط 2027' : '2027 Buyer-Pulled MENA Corridor Roadmap'}
                </h2>
              </div>
              <p className="tl-body-muted">
                {isAr
                  ? 'نوسع التغطية الإقليمية فقط استناداً إلى المصادر الوطنية الأولية والطلب المؤسسي المؤكد لضمان دقة كل جدول.'
                  : 'We expand to new jurisdictions strictly from primary national utility reports and validated institutional demand so provenance never dilutes.'}
              </p>
              <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
                {CORRIDOR_ROADMAP.map((c) => (
                  <div key={c.countryEn} className="portfolio-kpi-cell">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                      <strong>{isAr ? c.countryAr : c.countryEn}</strong>
                      <AstryxBadge tone={c.tone} label={isAr ? c.statusAr : c.statusEn} />
                    </div>
                    <span className="tl-stat-sub">{isAr ? c.scopeAr : c.scopeEn}</span>
                  </div>
                ))}
              </div>
              <div style={{ marginBlockStart: 'var(--space-5)' }}>
                <AstryxButton
                  variant="primary"
                  href={localizeRoute(ROUTES.contact, lang)}
                  label={isAr ? 'طلب ممر أو مفتاح تجربة' : 'Request Corridor or Sandbox'}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
