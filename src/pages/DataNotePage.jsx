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
    actualNoteEn: 'Illustrative verified EAF plant',
    actualNoteAr: 'مصنع قوس كهربائي مدقق (توضيحي)',
    href: ROUTES.sectorSteel,
  },
  {
    codeDigits: '25232900',
    labelEn: 'Grey Portland Cement',
    labelAr: 'الأسمنت البورتلاندي الرمادي',
    tonnes: 25000,
    actualIntensity: 0.78,
    actualNoteEn: 'Illustrative verified blended plant',
    actualNoteAr: 'مصنع أسمنت مدقق (توضيحي)',
    href: ROUTES.sectorCement,
  },
  {
    codeDigits: '7601',
    labelEn: 'Unwrought Aluminium',
    labelAr: 'الألمنيوم الخام',
    tonnes: 5000,
    actualIntensity: 1.55,
    actualNoteEn: 'Illustrative verified smelter',
    actualNoteAr: 'مصهر ألمنيوم مدقق (توضيحي)',
    href: ROUTES.sectorAluminium,
  },
  {
    codeDigits: '31021019',
    labelEn: 'Solid Urea',
    labelAr: 'اليوريا الصلبة',
    tonnes: 20000,
    actualIntensity: 1.15,
    actualNoteEn: 'Illustrative verified gas-fed plant',
    actualNoteAr: 'مصنع أسمدة مدقق (توضيحي)',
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
    sourceEn: 'Ember Global Electricity Review 2025',
    sourceAr: 'مراجعة Ember العالمية للكهرباء 2025',
    boundaryEn: 'Full lifecycle (upstream fuel + infrastructure)',
    boundaryAr: 'دورة الحياة الكاملة (سلسلة الوقود والبنية التحتية)',
    factor: '563.23',
    spreadEn: '+47.9%',
    spreadAr: '+47.9%',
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
  const [copiedApi, setCopiedApi] = useState(false);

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
          totalIntensity: code.total,
          sector: code.sector,
          year: y,
          tonnes: item.tonnes,
          etsEur,
        });
        const baseCost = code.total * item.tonnes * res.phaseIn * etsEur;
        const actualCost = item.actualIntensity * item.tonnes * res.phaseIn * etsEur;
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

  const handleCopyApi = async () => {
    try {
      await navigator.clipboard.writeText(`curl -s "${sampleApiUrl}"`);
      setCopiedApi(true);
      window.setTimeout(() => setCopiedApi(false), 1800);
    } catch {
      // Ignore clipboard error in headless contexts
    }
  };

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
              ? 'كيف تشوه نسب الإضافة الافتراضية وفارق معامل الشبكة تسعير CBAM لمصر في 2026'
              : 'Why Default Mark-Ups and Grid Proxies Misprice Egypt 2026 EU CBAM Exposure'}
          </h1>
          <p>
            {isAr
              ? 'تحليل كمي من المصادر الأولية لتكلفة آلية تعديل حدود الكربون الأوروبية عبر أربعة قطاعات تصديرية مصرية بين 2026 و2034، ومطابقة فارق +47.9% بين التقرير الرسمي للشركة القابضة للكهرباء والتقديرات العالمية.'
              : 'Primary-source quantitative brief comparing statutory 2026 to 2034 EU CBAM default mark-ups against verified plant actuals across four Egyptian export sectors, plus a five-series reconciliation of the +47.9% Egypt electricity grid emission factor spread.'}
          </p>

          <div className="note-meta-strip">
            <span>{isAr ? 'الناشر: Thabit Labs LLC' : 'Publisher: Thabit Labs LLC'}</span>
            <span><bdi dir="ltr">Snapshot: {manifest.built_at} (v{manifest.api_version})</bdi></span>
            <span><bdi dir="ltr">Coverage: 260 CN Codes | 17 Grid Series | 149 EgyptERA PDFs</bdi></span>
          </div>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <blockquote className="note-thesis-quote">
            {isAr
              ? 'تضاعف نسب الإضافة القانونية (+10% إلى +30%) والاعتماد على تقديرات عالمية للشبكة (+47.9% فوق الرقم الرسمي للشركة القابضة) تكلفة الامتثال المالي على المستوردين الأوروبيين والمصدرين المصريين ما لم تُربط النماذج ببيانات المصادر الأولية والانبعاثات الفعلية المدققة.'
              : 'Escalating statutory mark-ups (+10% to +30%) and secondary electricity grid proxies (+47.9% above the official EEHC generation baseline) systematically distort EU importer budgets and Egyptian exporter margins unless credit and treasury models anchor to primary-source tables and verified plant actuals.'}
          </blockquote>

          <div className="tl-grid-2">
            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? '1. تصاعد نسب الإضافة الافتراضية (2026 إلى 2034)' : '1. Statutory Default Mark-Ups Compound Sharply'}
              </h2>
              <p className="note-prose" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'عندما يفتقر المستورد الأوروبي إلى بيانات انبعاثات فعلية مدققة من المصنع، تضيف لائحة المفوضية الأوروبية نسبة إضافة قانونية قدرها +10% في 2026، و+20% في 2027، و+30% من 2028 فصاعداً على الصلب والألمنيوم والأسمنت (و+1% على الأسمدة)، بالتوازي مع ارتفاع نسبة التطبيق التدريجي لنظام ETS من 2.5% في 2026 إلى 100% في 2034.'
                  : 'When an EU importer lacks verified plant-level emissions from an Egyptian mill, European Commission default intensities carry an escalating statutory mark-up of +10% in 2026, +20% in 2027, and +30% from 2028 onwards for steel, aluminium, and cement (+1% for fertilisers), compounding alongside the EU ETS phase-in from 2.5% in 2026 to 100% in 2034.'}
              </p>
            </div>
            <div className="tl-card">
              <h2 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? '2. فجوة +47.9% في معامل شبكة الكهرباء المصرية' : '2. Secondary Grid Proxies Diverge by +47.9%'}
              </h2>
              <p className="note-prose" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'تضع السلاسل العالمية لدورة الحياة معامل شبكة الكهرباء المصرية عند 563.23 جم/ك.و.س (Ember 2025)، أي أعلى بنسبة +47.9% من معامل التوليد المباشر الرسمي المطبوع في التقرير السنوي للشركة القابضة لكهرباء مصر لعام 2024/25 البالغ 380.86 جم/ك.و.س عبر 240,091.4 جيجاوات ساعة.'
                  : 'Global lifecycle electricity estimates for Egypt (563.23 gCO2e/kWh, Ember 2025 lifecycle boundary) sit +47.9% above the official direct generation emission factor printed in the Egyptian Electricity Holding Company (EEHC) FY 2024/25 Annual Report (380.86 gCO2/kWh across 240,091.4 GWh). Mixing boundaries without attribution misprices Scope 2 and indirect CBAM liabilities.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section">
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
                  <bdi dir="ltr">10,000 t/yr | EUR {etsEur}/t | 4.396 to 5.195 tCO2e/t</bdi>
                </span>
              </div>
              <div className="tl-kpi-cell">
                <span className="tl-stat-label">
                  {isAr ? 'تكلفة الانبعاثات الفعلية المدققة (2.10 طن/طن)' : 'Verified EAF Actuals (2.100 tCO2e/t)'}
                </span>
                <span className="tl-stat-num">
                  <bdi dir="ltr">{fmtEur(rebarRow.cumActual)}</bdi>
                </span>
                <span className="tl-stat-sub">
                  {isAr ? 'تجنب كامل لنسب الإضافة 10% إلى 30%' : 'Avoids escalating 10% to 30% statutory mark-up'}
                </span>
              </div>
              <div className="tl-kpi-cell">
                <span className="tl-stat-label">
                  {isAr ? 'السيولة المحفوظة (2026 إلى 2034)' : '9-Year Cash Preserved (CN 7214)'}
                </span>
                <span className="tl-stat-num tl-stat-num--emerald">
                  <bdi dir="ltr">{fmtEur(rebarRow.cashPreserved)}</bdi>
                </span>
                <span className="tl-stat-sub">
                  <bdi dir="ltr">
                    {isAr
                      ? `منها ${fmtEur(rebarRow.markupCost)} تكلفة إضافة قانونية فقط`
                      : `Includes ${fmtEur(rebarRow.markupCost)} pure statutory mark-up penalty`}
                  </bdi>
                </span>
              </div>
            </div>
          )}

          <div
            className="tl-table-wrap"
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
                  <th>{isAr ? 'الأساس / الفعلي' : 'Base / Actual (tCO2e/t)'}</th>
                  <th>{isAr ? 'تكلفة الافتراضي + الإضافة (9 سنوات)' : '9-Yr Default + Mark-Up'}</th>
                  <th>{isAr ? 'تكلفة الفعلي المدقق (9 سنوات)' : '9-Yr Verified Actuals'}</th>
                  <th>{isAr ? 'السيولة المحفوظة' : 'Cash Preserved'}</th>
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
                        {row.code.egypt_specific
                          ? (isAr ? 'خاص بمصر' : 'Egypt-Specific')
                          : (isAr ? 'جدول عالمي' : 'Global Fallback')}
                      </span>
                    </td>
                    <td className="mono"><bdi dir="ltr">{row.tonnes.toLocaleString('en-US')} t/yr</bdi></td>
                    <td className="mono">
                      <bdi dir="ltr">{row.code.total.toFixed(3)} / {row.actualIntensity.toFixed(2)}</bdi>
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

      <section className="tl-section">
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
                  ? 'مقارنة خمس سلاسل مرجعية توضح كيف يؤدي الخلط بين حدود القياس إلى انحراف يصل إلى +47.9%.'
                  : 'Five primary and benchmark series showing why mixing direct generation, thermal-only denominators, combined grid margins, and full lifecycle boundaries introduces up to +47.9% variance.'}
              </p>
            </div>
            <AstryxButton
              variant="secondary"
              href={localizeRoute(ROUTES.sectorGrid, lang)}
              label={isAr ? 'استعراض 17 سلسلة للشبكة' : 'Inspect All 17 Grid Series'}
            />
          </div>

          <div
            className="tl-table-wrap"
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

      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-grid-2">
            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-3)' }}>
                <h3>{isAr ? 'تحقق من كل رقم عبر الواجهة البرمجية' : 'Verify Every Figure via Live Edge API'}</h3>
                <button type="button" className="tl-tab" onClick={handleCopyApi}>
                  {copiedApi ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copiedApi ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ الأمر' : 'Copy cURL')}
                </button>
              </div>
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
                  href={localizeRoute(ROUTES.docs, lang)}
                  className="tl-btn tl-btn-secondary"
                >
                  {isAr ? 'دليل Excel وPython وMCP' : 'Excel, Python & MCP Docs'}
                  <ArrowRight size={14} aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="tl-card">
              <h3 style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'إخلاء المسؤولية المنهجي والمشتريات' : 'Analytical Notice & Commercial Licensing'}
              </h3>
              <p className="tl-body-muted" style={{ fontSize: '0.9rem', marginBlockEnd: 'var(--space-4)' }}>
                {isAr
                  ? 'تُصدر هذه المذكرة لدعم القرار المالي والتحليلي فقط، ولا تُعد استشارة قانونية أو ضريبية أو جمركية أو تحققاً معتمداً وفق لوائح الاتحاد الأوروبي. لا تجمع منصة ثابت لابز أي بيانات شخصية أو أسرار مصانع، وتصدر الفواتير التجارية بالدولار عبر Thabit Labs LLC مع نموذج W-8BEN عند الطلب.'
                  : 'This brief is published for financial and analytical decision support only; it does not constitute legal, tax, customs, or accredited EU CBAM verification advice. Thabit Labs APIs process zero personal data (no GDPR DPA required) and license annual institutional USD access via Thabit Labs LLC (New Mexico, USA) with IRS Form W-8BEN supplied on request.'}
              </p>
              <div className="tl-actions">
                <AstryxButton
                  variant="primary"
                  href={localizeRoute(ROUTES.contact, lang)}
                  label={isAr ? 'طلب مفتاح تجربة API' : 'Request Sandbox API Key'}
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
