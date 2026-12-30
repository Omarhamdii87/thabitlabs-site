import { useApiOrigin } from '../utils/apiExamples.js';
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
  return n.toLocaleString('en-GB', { style: 'currency', currency: 'EUR' });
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
      const marked = {};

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
        marked[y] = res.effectiveIntensity;
      }

      return {
        ...item,
        code,
        cumDefault,
        cumBase,
        cumActual,
        markupCost: cumDefault - cumBase,
        difference: cumDefault - cumActual,
        marked,
      };
    }).filter(Boolean);
  }, [codeMap, etsEur]);

  const rebarRow = rows.find(row => row.codeDigits === '72142000');
  const annualTonnes = rebarRow?.tonnes.toLocaleString('en-GB');
  const manifest = DATASETS.manifest;
  const origin = useApiOrigin();
  const endpoint = '/api/v1/cbam-calc';
  const query = `?cn=72142000&tonnes=10000&ets_eur=${etsEur}&actual_intensity=2.10`;
  const sampleApiUrl = endpoint + query;
  const docsQuery = new URLSearchParams({ endpoint, query });
  const command = origin ? `curl -fsS "${origin}${sampleApiUrl}"` : '';
  const copiedApi = clipboard.copied(command);

  return (
    <>
      <section className="tl-page-head note-head">
        <div className="tl-container">
          <h1>
            {isAr
              ? 'تكلفة الكربون لأربعة منتجات مصرية'
              : 'CBAM costs for four Egyptian exports'}
          </h1>
          <p>
            {isAr
              ? 'قارن حديد التسليح والأسمنت والألمنيوم واليوريا من 2026 إلى 2034.'
              : 'Compare rebar, cement, aluminium and urea from 2026 to 2034.'}
          </p>

          <nav className="tl-chapters" aria-label={isAr ? 'محتوى المذكرة' : 'Data note sections'}>
            <a href="#scenarios">{isAr ? 'غيّر سعر الكربون' : 'Set the carbon price'}</a>
            <a href="#coverage">{isAr ? 'قارن مصادر القيم' : 'Default coverage'}</a>
            <a href="#factors">{isAr ? 'قارن معاملات الكهرباء' : 'Electricity factors'}</a>
            <a href="#reproduce">{isAr ? 'راجع الحساب' : 'Check the calculation'}</a>
          </nav>
          <div className="note-meta-strip">
            <span>{isAr ? 'مذكرة البيانات 01' : 'Data note 01'} <bdi dir="ltr">Thabit Labs LLC</bdi></span>
            <span><bdi dir="ltr">v{manifest.api_version}</bdi> <bdi dir="ltr">CC BY 4.0</bdi></span>
            <span>{isAr ? 'تاريخ البيانات' : 'Snapshot'} <bdi dir="ltr">{manifest.built_at.slice(0, 10)}</bdi></span>
            <span>{isAr ? '260 بنداً جمركياً و17 سلسلة للكهرباء' : '260 customs codes and 17 grid series'}</span>
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <p className="note-thesis-quote">
            {isAr
              ? 'يتغير الخصم بحسب المنتج والسنة. نثبت الخصم عند مقارنة كثافة الانبعاثات ونفصل بين أثر الإضافة وتغير الكثافة.'
              : 'The deduction depends on the product and year. Holding it fixed separates the effect of the default mark-up from the effect of changing intensity.'}
          </p>

          <div className="tl-grid-2">
            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'كيف تختلف الزيادة حسب المنتج؟' : 'How the mark-up varies by product'}
              </h2>
              <p className="note-prose" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'تضاف 10% في 2026 و20% في 2027 و30% من 2028 إلى القيم الافتراضية للصلب والألمنيوم والأسمنت. النسبة للأسمدة 1%. ثم نخصم التخصيص المجاني لكل طن.'
                  : 'Steel, aluminium and cement carry a 10% default mark-up in 2026, 20% in 2027 and 30% from 2028. Fertilisers carry 1%. The applicable free allocation is deducted after the mark-up.'}
              </p>
            </div>
            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'لماذا يزيد تقدير Ember بنسبة 46.7%؟' : 'Why the Ember estimate is 46.7% higher'}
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
                  ? 'تكلفة الصادرات من 2026 إلى 2034'
                  : 'Export costs from 2026 to 2034'}
              </h2>
              <p className="tl-body-muted" style={{ marginBlock: 'var(--space-2) 0' }}>
                {isAr
                  ? 'يعتمد الحساب على جدول 2026 ومعاملات الصلب المصري المعدلة من 2027. اختر سعر الكربون لتحديث الأمثلة الأربعة.'
                  : 'The calculation uses the 2026 register and the revised Egyptian steel defaults from 2027. Choose a carbon price to update all four examples.'}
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
            <section className="note-rebar" aria-labelledby="rebar-title" aria-live="polite">
              <h3 id="rebar-title">{isAr ? 'حديد التسليح' : 'Rebar'} <bdi dir="ltr">CN {rebarRow.code.cn_code}</bdi></h3>
              <p className="note-order">
                {isAr ? <>إجمالي تسع سنوات من 2026 إلى 2034 لشحنات قدرها {annualTonnes} طن سنوياً بسعر </> :
                  <>Nine-year totals for {annualTonnes} tonnes each year from 2026 to 2034 at </>}
                <bdi dir="ltr">€{etsEur}/tCO₂e</bdi>
              </p>
              <dl>
                <div>
                  <dt>{isAr ? 'التكلفة الافتراضية بعد الزيادة' : 'Default with mark-up'}</dt>
                  <dd><bdi dir="ltr">{fmtEur(rebarRow.cumDefault)}</bdi></dd>
                  <dd>{isAr ? 'منها تكلفة الزيادة ' : 'Includes a mark-up of '}<bdi dir="ltr">{fmtEur(rebarRow.markupCost)}</bdi></dd>
                </div>
                <div>
                  <dt>{isAr ? 'المقارنة بنفس الخصم' : 'Comparison at the same deduction'}</dt>
                  <dd><bdi dir="ltr">{fmtEur(rebarRow.cumActual)}</bdi></dd>
                  <dd>{isAr ? 'كثافة مفترضة ' : 'Assumed intensity '}<bdi dir="ltr">{rebarRow.actualIntensity.toFixed(2)} tCO₂e/t</bdi></dd>
                </div>
                <div>
                  <dt>{isAr ? 'الافتراضي ناقص المقارنة' : 'Default minus comparison'}</dt>
                  <dd><bdi dir="ltr">{fmtEur(rebarRow.difference)}</bdi></dd>
                  <dd>{isAr ? 'تكلفة المقارنة أعلى من 2027.' : 'The comparison costs more from 2027.'}</dd>
                </div>
              </dl>
              <div className="note-rates">
                <span>{isAr ? 'الكثافة بعد الزيادة وقبل الخصم' : 'After mark-up, before deduction'} <bdi dir="ltr">(tCO₂e/t)</bdi></span>
                {[2026, 2027, 2028].map(y => (
                  <span key={y}>{y === 2028 ? (isAr ? '2028 إلى 2034' : '2028 to 2034') : y}{' '}
                    <bdi dir="ltr" className="mono">{rebarRow.marked[y].toFixed(4)}</bdi>
                  </span>
                ))}
              </div>
            </section>
          )}

          <p className="tl-table-tip">{isAr ? 'مرّر الجدول أفقيًا لمقارنة التكاليف وفروقها خلال تسع سنوات.' : 'Scroll sideways for nine-year costs and differences.'}</p>
          <div className="tl-table-wrap note-costs"
            tabIndex={0}
            role="region"
            aria-label={isAr ? 'جدول مقارنة أربعة قطاعات مصرية' : 'Four-sector Egypt CBAM comparison table'}
          >
            <table className="tl-table">
              <thead>
                <tr>
                  <th>{isAr ? 'المنتج والبند الجمركي' : 'Product and CN code'}</th>
                  <th>{isAr ? 'الجدول' : 'Table'}</th>
                  <th>{isAr ? 'الكمية السنوية' : 'Annual volume'}</th>
                  <th>{isAr ? 'كثافة الانبعاثات' : 'Intensity'} <bdi dir="ltr">(tCO₂e/t)</bdi></th>
                  <th>{isAr ? 'تكلفة الافتراضي + الإضافة (9 سنوات)' : 'Nine-year default with mark-up'}</th>
                  <th>{isAr ? 'تكلفة المقارنة (9 سنوات)' : 'Nine-year comparison'}</th>
                  <th>{isAr ? 'الافتراضي ناقص المقارنة' : 'Default minus comparison'}</th>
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
                    <td>
                      {row.codeDigits === '72142000'
                        ? <><bdi dir="ltr" className="mono">3.996 (2026)</bdi><br /><bdi dir="ltr" className="mono">0.725 (2027+)</bdi></>
                        : <bdi dir="ltr" className="mono">{row.code.total.toFixed(3)}</bdi>}
                      <div>{isAr ? 'المقارنة' : 'Comparison'} <bdi dir="ltr" className="mono">{row.actualIntensity.toFixed(2)}</bdi></div>
                    </td>
                    <td className="mono" style={{ fontWeight: 600 }}>
                      <bdi dir="ltr">{fmtEur(row.cumDefault)}</bdi>
                    </td>
                    <td className="mono">
                      <bdi dir="ltr">{fmtEur(row.cumActual)}</bdi>
                    </td>
                    <td className="mono" style={{ fontWeight: 700 }}>
                      <bdi dir="ltr">{fmtEur(row.difference)}</bdi>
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
              label={isAr ? 'استعراض 17 سلسلة للشبكة' : 'View 17 grid series'}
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
                <h2>{isAr ? 'تحقّق من تكلفة حديد التسليح' : 'Check the rebar calculation'}</h2>
                <button type="button" className="tl-tab" disabled={!command} aria-live="polite" onClick={() => clipboard.copy(command)}>
                  {copiedApi ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copiedApi ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الأمر' : 'Copy cURL')}
                </button>
              </div>
              <p className="note-order">
                <bdi className="mono" dir="ltr">CN {rebarRow?.code.cn_code}</bdi>{' '}
                {isAr ? <>{annualTonnes} طن سنوياً من 2026 إلى 2034 بسعر </> : <>{annualTonnes} tonnes a year from 2026 to 2034 at </>}
                <bdi dir="ltr">€{etsEur}/tCO₂e</bdi>
              </p>
              {clipboard.blocked(command) && <ManualCopy text={command} ar={isAr} />}
              <pre tabIndex={0} className="tl-code-block" dir="ltr" style={{ marginBlockEnd: 'var(--space-4)' }}>
                {command}
              </pre>
              <div className="tl-actions">
                <a
                  href={sampleApiUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tl-btn tl-btn-secondary"
                >
                  {isAr ? 'افتح ملف JSON' : 'Open JSON'}
                  <ExternalLink size={14} aria-hidden="true" />
                </a>
                <a
                  href={localizeRoute(ROUTES.docs, lang) + '?' + docsQuery + '#examples'}
                  className="tl-btn tl-btn-secondary"
                >
                  {isAr ? 'أمثلة برمجية' : 'API examples'}
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'اختبر الحسابات في نظامك' : 'Test the calculation in your system'}
              </h2>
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
                  label={isAr ? 'المنهجية وبصمات الملفات' : 'Methods and hashes'}
                />
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
