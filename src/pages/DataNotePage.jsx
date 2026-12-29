import { enquiryUrl } from '../components/DataAccess.jsx';
import { useCopy, ManualCopy } from '../components/useCopy.jsx';
import DefaultCoverage from './DefaultCoverage.jsx';
import AllocationNote from '../components/AllocationNote.jsx';
import { comparisonCost } from '../../lib/cbam-allocation.js';
import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  FileText,
  ShieldCheck,
} from 'lucide-react';
import { AstryxButton } from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import {
  CBAM_PHASE_IN,
  DATASETS,
  computeCbamLiability,
} from '../data/seoRoutes.js';

const YEARS = Object.keys(CBAM_PHASE_IN).map(Number);

const SECTOR_BENCHMARKS = [
  {
    codeDigits: '72142000',
    labelEn: 'Steel Rebar',
    labelAr: 'حديد التسليح',
    tonnes: 10000,
    actualIntensity: 2.1,
    actualNoteEn: 'Illustrative EAF plant',
    actualNoteAr: 'مصنع قوس كهربائي (توضيحي)',
    href: ROUTES.sectorSteel,
  },
  {
    codeDigits: '25232900',
    labelEn: 'Grey Portland Cement',
    labelAr: 'الأسمنت البورتلاندي الرمادي',
    tonnes: 25000,
    actualIntensity: 0.78,
    actualNoteEn: 'Illustrative blended plant',
    actualNoteAr: 'مصنع أسمنت (توضيحي)',
    href: ROUTES.sectorCement,
  },
  {
    codeDigits: '7601',
    labelEn: 'Unwrought Aluminium',
    labelAr: 'الألمنيوم الخام',
    tonnes: 5000,
    actualIntensity: 1.55,
    actualNoteEn: 'Illustrative smelter',
    actualNoteAr: 'مصهر ألمنيوم (توضيحي)',
    href: ROUTES.sectorAluminium,
  },
  {
    codeDigits: '31021019',
    labelEn: 'Solid Urea',
    labelAr: 'اليوريا الصلبة',
    tonnes: 20000,
    actualIntensity: 1.15,
    actualNoteEn: 'Illustrative gas-fed plant',
    actualNoteAr: 'مصنع أسمدة (توضيحي)',
    href: ROUTES.sectorFertilisers,
  },
];

const GRID_BENCHMARKS = [
  {
    seriesEn: 'EEHC Official Printed',
    seriesAr: 'التقرير الرسمي للشركة القابضة (EEHC)',
    sourceEn: 'EEHC Annual Report FY 2024/25',
    sourceAr: 'التقرير السنوي للشركة القابضة 2024/25',
    boundaryEn: 'Direct generation (240,091.4 GWh all sources)',
    boundaryAr: 'توليد مباشر (240,091.4 جيجاوات ساعة لجميع المصادر)',
    factor: '380.86',
    spreadEn: 'Baseline',
    spreadAr: 'المرجع الأساسي',
    highlight: 'emerald',
  },
  {
    seriesEn: 'EEHC 56-Plant Thermal Sum',
    seriesAr: 'مجموع 56 محطة حرارية (EEHC)',
    sourceEn: 'EEHC FY 2024/25 plant-level sum',
    sourceAr: 'تجميع 56 محطة توليد 2024/25',
    boundaryEn: 'Thermal CO2 over all-source generation',
    boundaryAr: 'انبعاثات حرارية مقسومة على إجمالي التوليد',
    factor: '389.38',
    spreadEn: '+2.2%',
    spreadAr: '+2.2%',
    highlight: null,
  },
  {
    seriesEn: 'EEHC Thermal-Only Denominator',
    seriesAr: 'معامل التوليد الحراري فقط (EEHC)',
    sourceEn: 'EEHC FY 2024/25 (208,202.12 GWh)',
    sourceAr: 'الشركة القابضة 2024/25 (208,202.12 جيجاوات ساعة)',
    boundaryEn: 'Thermal CO2 over thermal generation only',
    boundaryAr: 'انبعاثات حرارية مقسومة على التوليد الحراري فقط',
    factor: '449.02',
    spreadEn: '+17.9%',
    spreadAr: '+17.9%',
    highlight: null,
  },
  {
    seriesEn: 'UNFCCC IFI Combined Margin',
    seriesAr: 'الهامش المركب UNFCCC IFI',
    sourceEn: 'UNFCCC IFI Grid Dataset',
    sourceAr: 'مجموعة بيانات شبكة UNFCCC IFI',
    boundaryEn: 'Operating / Build Margin (firm vs intermittent)',
    boundaryAr: 'هامش التشغيل والبناء (طاقة مستقرة مقابل متقطعة)',
    factor: '411.00 / 483.00',
    spreadEn: '+7.9% / +26.8%',
    spreadAr: '+7.9% / +26.8%',
    highlight: null,
  },
  {
    seriesEn: 'Ember Lifecycle Proxy',
    seriesAr: 'تقدير دورة الحياة Ember 2025',
    sourceEn: 'Ember yearly electricity data, 1 December 2026',
    sourceAr: 'بيانات الكهرباء السنوية من Ember، 1 ديسمبر 2026',
    boundaryEn: 'Full lifecycle (upstream fuel + infrastructure)',
    boundaryAr: 'دورة الحياة الكاملة (سلسلة الوقود والبنية التحتية)',
    factor: '558.91',
    spreadEn: '+46.7%',
    spreadAr: '+46.7%',
    highlight: 'amber',
  },
];

const ETS_PRESETS = [
  { key: 'low', eur: 55, labelEn: 'Low EUR 55', labelAr: 'منخفض 55 يورو' },
  { key: 'base', eur: 75, labelEn: 'Base EUR 75', labelAr: 'أساسي 75 يورو' },
  { key: 'high', eur: 100, labelEn: 'High EUR 100', labelAr: 'مرتفع 100 يورو' },
];

function fmtEur(n) {
  return `EUR ${Math.round(n).toLocaleString('en-US')}`;
}

export default function DataNotePage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const [etsEur, setEtsEur] = useState(75);
  const clipboard = useCopy();

  const codeMap = useMemo(
    () => new Map(DATASETS.cbam.codes.map((c) => [c.code_digits, c])),
    []
  );

  const rows = useMemo(() => {
    return SECTOR_BENCHMARKS.map((item) => {
      const code = codeMap.get(item.codeDigits);
      if (!code) return null;
      let cumDefault = 0;
      let cumBase = 0;
      let cumActual = 0;
      let y2030Penalty = 0;

      for (const y of YEARS) {
        const res = computeCbamLiability({
          code: code.code_digits, totalIntensity: code.total,
          sector: code.sector,
          year: y,
          tonnes: item.tonnes,
          etsEur,
        });
        const baseCost = res.noMarkupEur;
        const actualCost = comparisonCost(item.actualIntensity, res.sefa, item.tonnes, etsEur);
        cumDefault += res.liabilityEur;
        cumBase += baseCost;
        cumActual += actualCost;
        if (y === 2030) {
          y2030Penalty = res.liabilityEur - baseCost;
        }
      }

      return {
        ...item,
        code,
        cumDefault,
        cumBase,
        cumActual,
        markupCost: cumDefault - cumBase,
        cashPreserved: cumDefault - cumActual,
        y2030Penalty,
      };
    }).filter(Boolean);
  }, [codeMap, etsEur]);

  const rebarRow = rows[0];
  const manifest = DATASETS.manifest;
  const sampleApiUrl = `https://thabitlabs.com/api/v1/cbam-calc?cn=72142000&tonnes=10000&ets_eur=${etsEur}&actual_intensity=2.10`;

  const command = `curl -s "${sampleApiUrl}"`;
  const copiedApi = clipboard.copied(command);

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <div className="tl-actions" style={{ marginBlockEnd: 'var(--space-3)' }}>
            <span className="tl-pill tl-pill-amber">
              <FileText size={14} aria-hidden="true" />
              {isAr ? 'مذكرة البيانات 01' : 'Data Note #01'}
            </span>
            <span className="tl-pill tl-pill-emerald">
              <ShieldCheck size={14} aria-hidden="true" />
              <bdi dir="ltr">Dataset v{manifest.api_version} | CC BY 4.0</bdi>
            </span>
          </div>

          <h1>
            {isAr
              ? 'كيف تتغيّر تكلفة الكربون لأربعة منتجات مصرية؟'
              : 'How CBAM costs change for four Egyptian exports'}
          </h1>
          <p>
            {isAr
              ? 'قارن حديد التسليح والأسمنت والألمنيوم واليوريا من 2026 إلى 2034. غيّر سعر الكربون المفترض لترى أثره على إجمالي التكلفة خلال تسع سنوات.'
              : 'Compare rebar, cement, aluminium and urea from 2026 to 2034. Change the assumed carbon price to see how the nine-year totals move.'}
          </p>

          <nav className="tl-chapters" aria-label={isAr ? 'محتوى المذكرة' : 'Data note sections'}>
            <a href="#scenarios">{isAr ? 'غيّر سعر الكربون' : 'Change the carbon price'}</a>
            <a href="#coverage">{isAr ? 'قارن مصادر القيم' : 'Compare default coverage'}</a>
            <a href="#factors">{isAr ? 'قارن معاملات الكهرباء' : 'Compare electricity factors'}</a>
            <a href="#reproduce">{isAr ? 'راجع الحساب' : 'Reproduce the example'}</a>
          </nav>
          <div className="note-meta-strip">
            <span>{isAr ? 'الناشر: Thabit Labs LLC' : 'Publisher: Thabit Labs LLC'}</span>
            <span>{isAr ? 'تاريخ البيانات' : 'Snapshot'} <bdi dir="ltr">{manifest.built_at.slice(0, 10)}</bdi></span>
            <span>{isAr ? '260 بنداً جمركياً و17 سلسلة للكهرباء' : '260 customs codes and 17 grid series'}</span>
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <blockquote className="note-thesis-quote">
            {isAr
              ? 'يتغير الخصم بحسب المنتج والسنة. نثبت الخصم عند مقارنة كثافة الانبعاثات ونفصل بين أثر الإضافة وتغير الكثافة.'
              : 'The deduction depends on the product and year. Holding it fixed separates the effect of the default mark-up from the effect of changing intensity.'}
          </blockquote>

          <div className="tl-grid-2">
            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? '1. تصاعد نسب الإضافة الافتراضية (2026 إلى 2034)' : '1. How the mark-up varies by product'}
              </h2>
              <p className="note-prose" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'تضاف 10% في 2026 و20% في 2027 و30% من 2028 إلى القيم الافتراضية للصلب والألمنيوم والأسمنت. النسبة للأسمدة 1%. ثم نخصم التخصيص المجاني لكل طن.'
                  : 'Steel, aluminium and cement carry a 10% default mark-up in 2026, 20% in 2027 and 30% from 2028. Fertilisers carry 1%. The applicable free allocation is deducted after the mark-up.'}
              </p>
            </div>
            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? '2. لماذا يزيد تقدير Ember بنسبة 46.7%؟' : '2. Why the Ember estimate is 46.7% higher'}
              </h2>
              <p className="note-prose" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'تقدّر Ember انبعاثات دورة حياة الكهرباء في مصر عام 2025 بنحو 558.91 جم من مكافئ ثاني أكسيد الكربون لكل كيلووات ساعة. يزيد هذا التقدير بنسبة 46.7% على رقم الشركة القابضة لكهرباء مصر البالغ 380.86 جم. تحسب الشركة انبعاثات ثاني أكسيد الكربون المباشرة عند التوليد في السنة المالية 2024/25، فتختلف فترة القياس والغازات المشمولة.'
                  : 'Ember estimates 558.91 gCO2e/kWh for the electricity lifecycle in Egypt in 2025. That is 46.7% above the Egyptian Electricity Holding Company (EEHC) figure of 380.86 gCO2/kWh. EEHC counts direct CO2 from generation in fiscal year 2024/25. Both the period and the gases counted differ.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section id="scenarios" className="tl-section">
        <div className="tl-container">
          <div className="note-scenario-bar">
            <div>
              <h2>
                {isAr
                  ? 'مقارنة 4 قطاعات تصديرية مصرية (تراكمي 2026 إلى 2034)'
                  : 'Four-Sector Egypt CBAM Comparison (2026 to 2034 Cumulative)'}
              </h2>
              <p className="tl-body-muted" style={{ marginBlock: 'var(--space-2) 0 0' }}>
                {isAr
                  ? 'محسوبة مباشرة من جدول المفوضية الأوروبية المجمع (v1.2.0). اختر سيناريو سعر الكربون الأوروبي لتحديث الأرقام فوراً.'
                  : 'Computed directly from the compiled Commission default register (v1.2.0). Toggle the illustrative EU ETS price scenario to recalculate all four benchmark lines.'}
              </p>
            </div>

            <div className="tl-actions" role="group" aria-label={isAr ? 'سيناريو سعر الكربون الأوروبي' : 'EU ETS price scenario'}>
              {ETS_PRESETS.map((preset) => (
                <button
                  key={preset.key}
                  type="button"
                  className={`tl-tab ${etsEur === preset.eur ? 'is-active' : ''}`}
                  aria-pressed={etsEur === preset.eur}
                  onClick={() => setEtsEur(preset.eur)}
                >
                  {isAr ? preset.labelAr : preset.labelEn}
                </button>
              ))}
            </div>
          </div>
          <AllocationNote isAr={isAr} />
          {rebarRow && (
            <div className="tl-grid-3" style={{ marginBlockEnd: 'var(--space-6)' }}>
              <div className="tl-kpi-cell">
                <span className="tl-stat-label">
                  {isAr ? 'حديد التسليح CN 7214 (الافتراضي + الإضافة)' : 'Rebar CN 7214 Default + Mark-Up (9-Yr)'}
                </span>
                <span className="tl-stat-num tl-stat-num--amber">
                  <bdi dir="ltr">{fmtEur(rebarRow.cumDefault)}</bdi>
                </span>
                <span className="tl-stat-sub">
                  <bdi dir="ltr">10,000 t/yr | EUR {etsEur}/t | 2026 · 4.3956 | 2027 · 0.870 | 2028+ · 0.9425 tCO2e/t</bdi>
                </span>
              </div>
              <div className="tl-kpi-cell">
                <span className="tl-stat-label">
                  {isAr ? 'تكلفة المقارنة (2.10 طن/طن)' : 'Comparison (2.100 tCO2e/t)'}
                </span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">{fmtEur(rebarRow.cumActual)}</bdi>
                </span>
                <span className="tl-stat-sub">
                  {isAr ? 'نفس الخصم. ترتفع تكلفة المقارنة من 2027.' : 'Same deduction. The comparison costs more from 2027.'}
                </span>
              </div>
              <div className="tl-kpi-cell">
                <span className="tl-stat-label">
                  {isAr ? 'فرق التكلفة (2026 إلى 2034)' : '9-Year Difference (CN 7214)'}
                </span>
                <span className="tl-stat-num tl-stat-num--emerald">
                  <bdi dir="ltr">{fmtEur(rebarRow.cashPreserved)}</bdi>
                </span>
                <span className="tl-stat-sub">
                  <bdi dir="ltr">
                    {isAr
                      ? `منها ${fmtEur(rebarRow.markupCost)} تكلفة إضافة قانونية فقط`
                      : `Includes ${fmtEur(rebarRow.markupCost)} from the default mark-up`}
                  </bdi>
                </span>
              </div>
            </div>
          )}

          <p className="tl-table-tip">{isAr ? 'مرّر الجدول أفقيًا لمقارنة التكاليف وفروقها خلال تسع سنوات.' : 'Scroll sideways for nine-year costs and differences.'}</p>
          <div className="tl-table-wrap"
            tabIndex={0}
            role="region"
            aria-label={isAr ? 'جدول مقارنة أربعة قطاعات مصرية' : 'Four-sector Egypt CBAM comparison table'}
          >
            <table className="tl-table">
              <thead>
                <tr>
                  <th>{isAr ? 'القطاع / الكود الجمركي' : 'Sector & CN Code'}</th>
                  <th>{isAr ? 'الجدول' : 'Table'}</th>
                  <th>{isAr ? 'الحجم السنوي' : 'Annual Volume'}</th>
                  <th>{isAr ? 'الأساس / المقارنة' : 'Base / comparison (tCO2e/t)'}</th>
                  <th>{isAr ? 'تكلفة الافتراضي + الإضافة (9 سنوات)' : '9-Yr Default + Mark-Up'}</th>
                  <th>{isAr ? 'تكلفة المقارنة (9 سنوات)' : '9-Yr Comparison'}</th>
                  <th>{isAr ? 'فرق التكلفة' : 'Difference'}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.codeDigits}>
                    <td>
                      <a href={localizeRoute(row.href, lang)} style={{ fontWeight: 600 }}>
                        {isAr ? row.labelAr : row.labelEn}
                      </a>
                      <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--muted)' }}>
                        <bdi dir="ltr">{row.code.cn_code}</bdi>
                      </div>
                    </td>
                    <td>
                      <span className={`tl-pill ${row.code.egypt_specific ? 'tl-pill-emerald' : 'tl-pill-amber'}`}>
                        {row.code.code_digits === '72142000' ? (isAr ? 'مصر من 2027' : 'Egypt from 2027') : row.code.egypt_specific
                          ? (isAr ? 'خاص بمصر' : 'Egypt-Specific')
                          : (isAr ? 'جدول عالمي' : 'Global Fallback')}
                      </span>
                    </td>
                    <td className="mono"><bdi dir="ltr">{row.tonnes.toLocaleString('en-US')} t/yr</bdi></td>
                    <td className="mono">
                      <bdi dir="ltr">{row.code.code_digits === '72142000' ? '3.996 (2026), 0.725 (2027+)' : row.code.total.toFixed(3)} / {row.actualIntensity.toFixed(2)}</bdi>
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      <bdi dir="ltr">{fmtEur(row.cumDefault)}</bdi>
                    </td>
                    <td className="mono">
                      <bdi dir="ltr">{fmtEur(row.cumActual)}</bdi>
                    </td>
                    <td className="mono" style={{ fontWeight: 700, color: 'var(--emerald)' }}>
                      <bdi dir="ltr">{fmtEur(row.cashPreserved)}</bdi>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <DefaultCoverage lang={lang} />

      <section id="factors" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>
                {isAr
                  ? 'مطابقة سلاسل معامل انبعاثات شبكة الكهرباء المصرية'
                  : 'Reconciling Egypt Electricity Grid Emission Factor Series'}
              </h2>
              <p>
                {isAr
                  ? 'قارن الغازات وكميات التوليد وفترات القياس التي تستند إليها الأرقام الخمسة.'
                  : 'Compare the gases, generation totals and reporting periods behind five published and calculated figures.'}
              </p>
            </div>
            <AstryxButton
              variant="secondary"
              href={localizeRoute(ROUTES.sectorGrid, lang)}
              label={isAr ? 'استعراض 17 سلسلة للشبكة' : 'Inspect All 17 Grid Series'}
            />
          </div>

          <p className="tl-table-tip">{isAr ? 'مرّر الجدول أفقيًا لعرض المعاملات ونسب الفروق.' : 'Scroll sideways for factors and percentage differences.'}</p>
          <div className="tl-table-wrap"
            tabIndex={0}
            role="region"
            aria-label={isAr ? 'مطابقة معاملات الشبكة المصرية' : 'Egypt grid emission factor reconciliation'}
          >
            <table className="tl-table">
              <thead>
                <tr>
                  <th>{isAr ? 'السلسلة' : 'Series'}</th>
                  <th>{isAr ? 'المصدر والفترة' : 'Source & Period'}</th>
                  <th>{isAr ? 'حدود القياس' : 'Boundary'}</th>
                  <th>{isAr ? 'المعامل (جم/ك.و.س)' : 'Factor (gCO2(e)/kWh)'}</th>
                  <th>{isAr ? 'الفارق مقابل EEHC الرسمي' : 'Spread vs EEHC Official'}</th>
                </tr>
              </thead>
              <tbody>
                {GRID_BENCHMARKS.map((g) => (
                  <tr key={g.seriesEn}>
                    <td style={{ fontWeight: 600 }}>{isAr ? g.seriesAr : g.seriesEn}</td>
                    <td>{isAr ? g.sourceAr : g.sourceEn}</td>
                    <td>{isAr ? g.boundaryAr : g.boundaryEn}</td>
                    <td
                      className="mono"
                      style={{
                        fontWeight: 700,
                        color:
                          g.highlight === 'emerald'
                            ? 'var(--emerald)'
                            : g.highlight === 'amber'
                              ? 'var(--amber)'
                              : 'var(--ink)',
                      }}
                    >
                      <bdi dir="ltr">{g.factor}</bdi>
                    </td>
                    <td className="mono">
                      <bdi dir="ltr">{isAr ? g.spreadAr : g.spreadEn}</bdi>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="reproduce" className="tl-section">
        <div className="tl-container">
          <div className="tl-grid-2">
            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>{isAr ? 'تحقّق من مثال حديد التسليح عبر الواجهة البرمجية' : 'Check the rebar example via the API'}</h3>
                <button type="button" className="tl-tab" aria-live="polite" onClick={() => clipboard.copy(command)}>
                  {copiedApi ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copiedApi ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الأمر' : 'Copy cURL')}
                </button>
              </div>
              {clipboard.blocked(command) && <ManualCopy text={command} ar={isAr} />}
              <pre tabIndex={0} className="tl-code-block" style={{ marginBlockEnd: 'var(--space-4)' }}>
                {`curl -s "${sampleApiUrl}"`}
              </pre>
              <div className="tl-actions">
                <a
                  href={sampleApiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tl-btn tl-btn-secondary"
                >
                  {isAr ? 'فتح استجابة JSON مباشرة' : 'Open Live JSON Response'}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a
                  href={localizeRoute(ROUTES.docs, lang) + '#examples'}
                  className="tl-btn tl-btn-secondary"
                >
                  {isAr ? 'دليل Excel وPython وMCP' : 'Excel, Python & MCP Docs'}
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="tl-card">
              <h3 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'اختبر الحسابات في نظامك' : 'Test the calculation in your system'}
              </h3>
              <p className="tl-body-muted" style={{ fontSize: '0.9rem', marginBlockEnd: 'var(--space-4)' }}>
                {isAr
                  ? 'استخدم مثال حديد التسليح لاختبار طلب واحد. إذا كنت تقارن منتجات متعددة، اذكر في طلب التجربة عدد البنود ودورية الحساب. الأرقام توضيحية ولا تحل محل التحقق المعتمد أو المشورة القانونية والضريبية والجمركية.'
                  : 'Use the rebar example to test a single request. For a larger trial, include the number of codes and how often you run the calculation. These scenarios are illustrative and do not provide accredited verification or legal, tax or customs advice.'}
              </p>
              <div className="tl-actions">
                <AstryxButton
                  variant="primary"
                  href={enquiryUrl(lang, 'sandbox', 'cbam')}
                  label={isAr ? 'طلب مفتاح تجربة API' : 'Request a sandbox key'}
                />
                <AstryxButton
                  variant="secondary"
                  href={localizeRoute(ROUTES.methodology, lang)}
                  label={isAr ? 'سجل المنهجية وSHA-256' : 'Methodology & SHA-256'}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
