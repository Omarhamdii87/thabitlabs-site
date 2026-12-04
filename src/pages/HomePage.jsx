import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Printer,
} from 'lucide-react';
import { AstryxBadge, AstryxButton } from '../components/AstryxPrimitives.jsx';
import {
  CbamCostCurveChart,
  GridSpreadWaterfallChart,
} from '../components/charts/index.js';
import { CbamTerrainFigure } from '../components/hairline/index.js';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';
import {
  CBAM_PHASE_IN,
  DATASETS,
  computeCbamLiability,
} from '../data/seoRoutes.js';
import {
  downloadCsv,
  downloadJson,
  triggerAuditPrint,
} from '../utils/exportData.js';

const SECTOR_TO_HAIRLINE = {
  'Iron and steel': 'steel',
  Cement: 'cement',
  Aluminium: 'aluminium',
  Fertilisers: 'fertilisers',
  Hydrogen: 'hydrogen',
};

const HAIRLINE_TO_SECTOR = {
  steel: 'Iron and steel',
  cement: 'Cement',
  aluminium: 'Aluminium',
  fertilisers: 'Fertilisers',
  hydrogen: 'Hydrogen',
};

const SECTOR_HUBS = [
  {
    href: ROUTES.sectorSteel,
    titleEn: 'Egypt Steel Defaults',
    titleAr: 'معاملات الصلب المصري',
    statEn: '200 CN codes',
    statAr: '200 كود جمركي',
    descEn: 'CN 7214 rebar, CN 7208 hot-rolled coil, and CN 7213 wire rod.',
    descAr: 'أكواد حديد التسليح واللفائف المدرفلة على الساخن.',
  },
  {
    href: ROUTES.sectorCement,
    titleEn: 'Egypt Cement Defaults',
    titleAr: 'معاملات الأسمنت المصري',
    statEn: '6 Egypt defaults',
    statAr: '6 معاملات لمصر',
    descEn: 'CN 2523 clinker, white and grey Portland cement with indirect scope.',
    descAr: 'الكلنكر والأسمنت البورتلاندي الأبيض والرمادي.',
  },
  {
    href: ROUTES.sectorAluminium,
    titleEn: 'Egypt Aluminium Defaults',
    titleAr: 'معاملات الألمنيوم المصري',
    statEn: '24 Egypt defaults',
    statAr: '24 معاملاً لمصر',
    descEn: 'CN 7601 unwrought aluminium, CN 7604 profiles, and CN 7606 sheets.',
    descAr: 'الألمنيوم الخام والقضبان والقطاعات والألواح المدرفلة.',
  },
  {
    href: ROUTES.sectorFertilisers,
    titleEn: 'Egypt Fertilisers Defaults',
    titleAr: 'معاملات الأسمدة المصرية',
    statEn: '27 Egypt defaults',
    statAr: '27 معاملاً لمصر',
    descEn: 'CN 3102 urea, CN 2814 anhydrous ammonia, and 1% mark-up schedule.',
    descAr: 'اليوريا والأمونيا اللامائية ونترات الأمونيوم بنسبة إضافة 1%.',
  },
  {
    href: ROUTES.sectorGrid,
    titleEn: 'Egypt Grid Emission Factor',
    titleAr: 'معامل انبعاثات الشبكة المصرية',
    statEn: '380.86 gCO2/kWh',
    statAr: '380.86 جم/ك.و.س',
    descEn: 'Reconciled EEHC 2024/25 official baseline vs UNFCCC IFI and Ember.',
    descAr: 'مقارنة التقرير الرسمي للشركة القابضة مع معاملات IFI وEmber.',
  },
];

function isVerifiedDoc(verification) {
  return verification === 'page image read' || verification === 'OCR extraction';
}

export default function HomePage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).home;

  const [activeTab, setActiveTab] = useState('cbam');
  const [sector, setSector] = useState('Iron and steel');
  const [selectedCn, setSelectedCn] = useState('72142000');
  const [year, setYear] = useState(2026);
  const [tonnes, setTonnes] = useState(10000);
  const [etsEur, setEtsEur] = useState(75);
  const [copiedLink, setCopiedLink] = useState(false);

  const [gridMwh, setGridMwh] = useState(10000);
  const [activeGridKey, setActiveGridKey] = useState('eehc');
  const [regQuery, setRegQuery] = useState('');
  const [regFilter, setRegFilter] = useState('all');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const cnParam = params.get('cn');
    const yearParam = Number(params.get('year'));
    const tonnesParam = Number(params.get('tonnes'));
    const etsParam = Number(params.get('ets'));

    if (cnParam) {
      const digits = cnParam.replace(/\s+/g, '');
      const match = DATASETS.cbam.codes.find(
        (c) => c.code_digits === digits || c.cn_code.replace(/\s+/g, '') === digits
      );
      if (match) {
        setSector(match.sector);
        setSelectedCn(match.code_digits);
      }
    }
    if (yearParam >= 2026 && yearParam <= 2034) setYear(yearParam);
    if (tonnesParam > 0 && Number.isFinite(tonnesParam)) setTonnes(tonnesParam);
    if (etsParam > 0 && Number.isFinite(etsParam)) setEtsEur(etsParam);
  }, []);

  const sectorCodes = useMemo(
    () => DATASETS.cbam.codes.filter((c) => c.sector === sector),
    [sector]
  );

  const currentCode = useMemo(() => {
    return (
      sectorCodes.find((c) => c.code_digits === selectedCn) ||
      sectorCodes[0] ||
      DATASETS.cbam.codes[0]
    );
  }, [sectorCodes, selectedCn]);

  const calc = useMemo(
    () =>
      computeCbamLiability({
        totalIntensity: currentCode.total || 0,
        sector: currentCode.sector,
        year,
        tonnes,
        etsEur,
      }),
    [currentCode, year, tonnes, etsEur]
  );

  const handleSectorChange = (nextSector) => {
    setSector(nextSector);
    const first = DATASETS.cbam.codes.find((c) => c.sector === nextSector);
    if (first) setSelectedCn(first.code_digits);
  };

  const handleHairlineSelect = (hlSector) => {
    const mapped = HAIRLINE_TO_SECTOR[hlSector];
    if (mapped) handleSectorChange(mapped);
  };

  const copyDeepLink = () => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    url.searchParams.set('cn', currentCode.code_digits);
    url.searchParams.set('year', String(year));
    url.searchParams.set('tonnes', String(tonnes));
    url.searchParams.set('ets', String(etsEur));
    window.history.replaceState({}, '', url.toString());
    if (navigator.clipboard) {
      navigator.clipboard.writeText(url.toString()).catch(() => {});
    }
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 1800);
  };

  const handleExportCsv = () => {
    if (activeTab === 'grid') {
      downloadCsv(
        `thabit-egypt-grid-factors-${gridMwh}mwh.csv`,
        ['Series ID', 'Source', 'Period', 'Boundary', 'gCO2/kWh', 'tCO2/MWh', `Scope 2 (${gridMwh} MWh)`],
        DATASETS.grid.series.map((row) => [
          row.series_id,
          row.source,
          row.period,
          row.boundary,
          row.g_per_kwh.toFixed(2),
          row.t_per_mwh.toFixed(5),
          Math.round(row.t_per_mwh * gridMwh),
        ])
      );
      return;
    }

    if (activeTab === 'regs') {
      downloadCsv(
        'thabit-egyptera-regulations.csv',
        ['ID', 'Status', 'Year', 'English Title', 'Arabic Title', 'Source URL'],
        filteredRegs.map((doc) => [
          doc.id,
          isVerifiedDoc(doc.verification) ? 'Verified' : 'Indexed',
          doc.year || 'N/A',
          doc.title_en || '',
          doc.title_ar || '',
          doc.source_url,
        ])
      );
      return;
    }

    const years = Object.keys(CBAM_PHASE_IN).map(Number);
    downloadCsv(
      `thabit-cbam-${currentCode.code_digits}-2026-2034.csv`,
      [
        'CN Code',
        'Sector',
        'Year',
        'Phase-In %',
        'Mark-Up %',
        'Base Intensity (tCO2e/t)',
        'Effective Intensity (tCO2e/t)',
        'Tonnes',
        'Chargeable tCO2e',
        'EU ETS (EUR/t)',
        'Estimated CBAM Cost (EUR)',
      ],
      years.map((y) => {
        const res = computeCbamLiability({
          totalIntensity: currentCode.total || 0,
          sector: currentCode.sector,
          year: y,
          tonnes,
          etsEur,
        });
        return [
          currentCode.cn_code,
          currentCode.sector,
          y,
          (res.phaseIn * 100).toFixed(1),
          Math.round(res.markup * 100),
          currentCode.total,
          res.effectiveIntensity.toFixed(3),
          tonnes,
          res.chargeableEmissions.toFixed(2),
          etsEur,
          res.liabilityEur.toFixed(2),
        ];
      })
    );
  };

  const handleExportJson = () => {
    downloadJson(`thabit-cbam-${currentCode.code_digits}-${year}.json`, {
      publisher: 'Thabit Labs LLC',
      generated_at: new Date().toISOString(),
      cn_code: currentCode.cn_code,
      sector: currentCode.sector,
      table_used: currentCode.table_used,
      year,
      tonnes,
      ets_eur: etsEur,
      direct_tco2e_per_t: currentCode.direct,
      indirect_tco2e_per_t: currentCode.indirect,
      default_total_tco2e_per_t: currentCode.total,
      markup_rate: calc.markup,
      phase_in_rate: calc.phaseIn,
      embedded_emissions_tco2e: Number(calc.embeddedEmissions.toFixed(2)),
      chargeable_emissions_tco2e: Number(calc.chargeableEmissions.toFixed(2)),
      estimated_cbam_eur: Number(calc.liabilityEur.toFixed(2)),
    });
  };

  const verifiedCount = useMemo(
    () => DATASETS.regs.documents.filter((d) => isVerifiedDoc(d.verification)).length,
    []
  );

  const filteredRegs = useMemo(() => {
    const q = regQuery.trim().toLowerCase();
    return DATASETS.regs.documents
      .filter((doc) => {
        if (regFilter === 'verified' && !isVerifiedDoc(doc.verification)) return false;
        if (regFilter === 'indexed' && isVerifiedDoc(doc.verification)) return false;
        if (!q) return true;
        return (
          (doc.title_en || '').toLowerCase().includes(q) ||
          (doc.title_ar || '').toLowerCase().includes(q) ||
          (doc.topic_tags || '').toLowerCase().includes(q) ||
          String(doc.year || '').includes(q)
        );
      })
      .slice(0, 24);
  }, [regQuery, regFilter]);

  return (
    <>
      <section className="tl-hero hero-editorial-backdrop">
        <div className="tl-container">
          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <h1>{t.h1}</h1>
              <p className="tl-hero-lead">{t.lead}</p>
              <div className="tl-actions">
                <AstryxButton variant="primary" href="#workbench" label={t.ctaPrimary} />
                <AstryxButton
                  variant="secondary"
                  href={localizeRoute(ROUTES.docs, lang)}
                  label={t.ctaSecondary}
                />
              </div>
              <div className="tl-grid-3" style={{ marginBlockStart: 'var(--space-2)' }}>
                <div className="tl-stat-card">
                  <span className="tl-stat-label">{t.statCbamLabel}</span>
                  <span className="tl-stat-num">
                    <bdi dir="ltr">260</bdi>
                  </span>
                  <span className="tl-stat-sub">{t.statCbamSub}</span>
                </div>
                <div className="tl-stat-card">
                  <span className="tl-stat-label">{t.statGridLabel}</span>
                  <span className="tl-stat-num tl-stat-num--amber">
                    <bdi dir="ltr">380.86</bdi>
                  </span>
                  <span className="tl-stat-sub">{t.statGridSub}</span>
                </div>
                <div className="tl-stat-card">
                  <span className="tl-stat-label">{t.statRegsLabel}</span>
                  <span className="tl-stat-num tl-stat-num--emerald">
                    <bdi dir="ltr">149</bdi>
                  </span>
                  <span className="tl-stat-sub">
                    {t.statRegsSub(verifiedCount, 149 - verifiedCount)}
                  </span>
                </div>
              </div>
            </div>

            <div className="tl-hero-visual">
              <div className="hero-editorial-frame">
                <CbamTerrainFigure
                  activeSector={SECTOR_TO_HAIRLINE[sector] || 'steel'}
                  intensity={currentCode.total || 2.6}
                  onSelectSector={handleHairlineSelect}
                />
              </div>
              <div className="tl-hero-caption">
                <span>{t.heroCaption}</span>
                <span className="mono">
                  <bdi dir="ltr">
                    CN {currentCode.cn_code} ({currentCode.total} tCO2e/t)
                  </bdi>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="tl-section-tight" aria-label={lang === 'ar' ? 'مسار المشتري السريع' : 'Quick buyer paths'}>
        <div className="tl-container">
          <div className="buyer-strip-grid">
            <a className="buyer-strip-card" href={localizeRoute(ROUTES.sectorSteel, lang)}>
              <span className="buyer-strip-role">
                {lang === 'ar' ? 'المصدرون الصناعيون' : 'Industrial Exporters'}
              </span>
              <strong className="buyer-strip-title">
                {lang === 'ar' ? 'حساب التزام CBAM 2026 إلى 2034' : 'Model 2026 to 2034 CBAM EUR Cost'}
              </strong>
              <span className="buyer-strip-meta">
                {lang === 'ar' ? 'الصلب والأسمنت والألمنيوم والأسمدة مع تصدير CSV' : 'Steel, cement, aluminium, fertilisers with CSV export'}
              </span>
            </a>
            <a className="buyer-strip-card" href={localizeRoute(ROUTES.sectorGrid, lang)}>
              <span className="buyer-strip-role">
                {lang === 'ar' ? 'البنوك ومؤسسات التمويل' : 'Banks & DFI Credit Teams'}
              </span>
              <strong className="buyer-strip-title">
                {lang === 'ar' ? 'تدقيق خط الأساس الرسمي 380.86 للشبكة' : 'Audit Egypt 380.86 Grid Baseline'}
              </strong>
              <span className="buyer-strip-meta">
                {lang === 'ar' ? 'كشف فجوة +47.9% في البدائل العالمية و149 لائحة رسمية' : 'Reconcile +47.9% proxy spread across 17 grid series'}
              </span>
            </a>
            <a className="buyer-strip-card" href={localizeRoute(ROUTES.docs, lang)}>
              <span className="buyer-strip-role">
                {lang === 'ar' ? 'منصات ESG والفرق الهندسية' : 'ESG Software & API Teams'}
              </span>
              <strong className="buyer-strip-title">
                {lang === 'ar' ? 'اختبار 5 نقاط نهاية سريعة على الحافة' : 'Test 5 Live Cloudflare Edge APIs'}
              </strong>
              <span className="buyer-strip-meta">
                {lang === 'ar' ? 'مواصفات OpenAPI 3.1 دون مفتاح برمجي للفئة المفتوحة' : 'OpenAPI 3.1 v1.1.0 with zero API key for Open Core'}
              </span>
            </a>
          </div>
        </div>
      </section>

      <section className="tl-section-tight" aria-labelledby="proof-gallery-heading">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2 id="proof-gallery-heading">{t.proofTitle}</h2>
              <p>{t.proofLead}</p>
            </div>
          </div>

          <div className="proof-gallery-grid">
            <a
              href={localizeRoute(ROUTES.sectorGrid, lang)}
              className="proof-editorial-card"
            >
              <div className="proof-editorial-media">
                <img
                  src="/bento-grid.webp"
                  alt={t.proofGridTitle}
                  width="1280"
                  height="720"
                  loading="lazy"
                />
                <div className="proof-editorial-overlay">
                  <AstryxBadge tone="emerald" label={t.proofGridBadge} />
                  <span className="proof-editorial-stat">
                    <bdi dir="ltr">+47.9%</bdi>
                  </span>
                </div>
              </div>
              <div className="proof-editorial-body">
                <div>
                  <h3>{t.proofGridTitle}</h3>
                  <p style={{ marginBlockStart: 'var(--space-2)' }}>{t.proofGridDesc}</p>
                </div>
                <div className="proof-editorial-meta">
                  <span className="proof-editorial-stat proof-editorial-stat--emerald">
                    <bdi dir="ltr">380.86 gCO2/kWh</bdi>
                  </span>
                  <span style={{ fontWeight: 600, color: 'var(--amber)' }}>
                    {t.proofGridCta}
                  </span>
                </div>
              </div>
            </a>

            <a
              href={localizeRoute(ROUTES.sectorSteel, lang)}
              className="proof-editorial-card"
            >
              <div className="proof-editorial-media">
                <img
                  src="/bento-industry.webp"
                  alt={t.proofIndustryTitle}
                  width="1280"
                  height="720"
                  loading="lazy"
                />
                <div className="proof-editorial-overlay">
                  <AstryxBadge tone="amber" label={t.proofIndustryBadge} />
                  <span className="proof-editorial-stat">
                    <bdi dir="ltr">260 CN</bdi>
                  </span>
                </div>
              </div>
              <div className="proof-editorial-body">
                <div>
                  <h3>{t.proofIndustryTitle}</h3>
                  <p style={{ marginBlockStart: 'var(--space-2)' }}>{t.proofIndustryDesc}</p>
                </div>
                <div className="proof-editorial-meta">
                  <span className="proof-editorial-stat">
                    <bdi dir="ltr">CN 7214: 3.996 tCO2e/t</bdi>
                  </span>
                  <span style={{ fontWeight: 600, color: 'var(--amber)' }}>
                    {t.proofIndustryCta}
                  </span>
                </div>
              </div>
            </a>
          </div>
        </div>
      </section>

      <section id="workbench" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{t.wbTitle}</h2>
              <p>{t.wbLead}</p>
            </div>
            <div className="tl-actions tl-no-print">
              <button type="button" className="tl-btn tl-btn-ghost" onClick={copyDeepLink}>
                {copiedLink ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Copy size={16} aria-hidden="true" />
                )}
                <span>{copiedLink ? t.linkCopied : t.shareLink}</span>
              </button>
              <button type="button" className="tl-btn tl-btn-ghost" onClick={handleExportCsv}>
                <FileSpreadsheet size={16} aria-hidden="true" />
                <span>{t.exportCsv}</span>
              </button>
              <button type="button" className="tl-btn tl-btn-ghost" onClick={handleExportJson}>
                <Download size={16} aria-hidden="true" />
                <span>{t.exportJson}</span>
              </button>
              <button type="button" className="tl-btn tl-btn-ghost" onClick={triggerAuditPrint}>
                <Printer size={16} aria-hidden="true" />
                <span>{t.printAudit}</span>
              </button>
            </div>
          </div>

          <div className="tl-tabs" role="tablist" aria-label="Quant Workbench Views">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'cbam'}
              className="tl-tab"
              onClick={() => setActiveTab('cbam')}
            >
              {t.tabCbam}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'grid'}
              className="tl-tab"
              onClick={() => setActiveTab('grid')}
            >
              {t.tabGrid}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'regs'}
              className="tl-tab"
              onClick={() => setActiveTab('regs')}
            >
              {t.tabRegs}
            </button>
          </div>

          {activeTab === 'cbam' && (
            <div className="tl-card">
              <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-sector">
                    {t.sectorLabel}
                  </label>
                  <select
                    id="wb-sector"
                    className="tl-select"
                    value={sector}
                    onChange={(e) => handleSectorChange(e.target.value)}
                  >
                    {DATASETS.cbam.counts.sectors.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-cn">
                    {t.cnLabel}
                  </label>
                  <select
                    id="wb-cn"
                    className="tl-select"
                    value={currentCode.code_digits}
                    onChange={(e) => setSelectedCn(e.target.value)}
                  >
                    {sectorCodes.map((c) => (
                      <option key={c.code_digits} value={c.code_digits}>
                        {c.cn_code} ({c.total} tCO2e/t)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-year">
                    {t.yearLabel}
                  </label>
                  <select
                    id="wb-year"
                    className="tl-select"
                    value={year}
                    onChange={(e) => setYear(Number(e.target.value))}
                  >
                    {Object.keys(CBAM_PHASE_IN).map((y) => (
                      <option key={y} value={y}>
                        {y} ({Math.round(CBAM_PHASE_IN[y] * 1000) / 10}%)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-tonnes">
                    {t.tonnesLabel}
                  </label>
                  <input
                    id="wb-tonnes"
                    className="tl-input mono"
                    type="number"
                    min="1"
                    step="100"
                    value={tonnes}
                    onChange={(e) => setTonnes(Math.max(1, Number(e.target.value) || 0))}
                  />
                </div>
              </div>

              <div className="tl-grid-4" style={{ marginBlockEnd: 'var(--space-6)' }}>
                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">{t.kpiCostLabel}</span>
                  <span className="tl-stat-num tl-stat-num--amber">
                    <bdi dir="ltr">
                      EUR {Math.round(calc.liabilityEur).toLocaleString('en-GB')}
                    </bdi>
                  </span>
                  <span className="tl-stat-sub">{t.kpiCostSub(etsEur)}</span>
                </div>

                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">{t.kpiChargeableLabel}</span>
                  <span className="tl-stat-num">
                    <bdi dir="ltr">
                      {Math.round(calc.chargeableEmissions).toLocaleString('en-GB')} tCO2e
                    </bdi>
                  </span>
                  <span className="tl-stat-sub">
                    {t.kpiChargeableSub((calc.phaseIn * 100).toFixed(1))}
                  </span>
                </div>

                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">{t.kpiEffLabel}</span>
                  <span className="tl-stat-num">
                    <bdi dir="ltr">{calc.effectiveIntensity.toFixed(3)} tCO2e/t</bdi>
                  </span>
                  <span className="tl-stat-sub">
                    {t.kpiEffSub(currentCode.total, Math.round(calc.markup * 100))}
                  </span>
                </div>

                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">{t.kpiTableLabel}</span>
                  <span className="tl-stat-num tl-stat-num--emerald">
                    {currentCode.egypt_specific ? t.tableEgypt : t.tableGlobal}
                  </span>
                  <span className="tl-stat-sub">{currentCode.category}</span>
                </div>
              </div>

              <div style={{ marginBlockEnd: 'var(--space-6)' }}>
                <CbamCostCurveChart
                  cnCode={currentCode.cn_code}
                  intensity={currentCode.total || 0}
                  tonnes={tonnes}
                  etsPrice={etsEur}
                  sector={currentCode.sector}
                  selectedYear={year}
                  lang={lang}
                  onSelectYear={(nextYear) => setYear(nextYear)}
                />
              </div>

              <div className="tl-grid-2">
                <div>
                  <span className="tl-label">{t.cnDescLabel}</span>
                  <p style={{ marginBlockStart: 'var(--space-2)', marginBlockEnd: 0 }}>
                    {currentCode.description}
                  </p>
                </div>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="wb-ets">
                    {t.etsLabel}
                  </label>
                  <input
                    id="wb-ets"
                    className="tl-input mono"
                    type="number"
                    min="20"
                    max="250"
                    value={etsEur}
                    onChange={(e) => setEtsEur(Math.max(1, Number(e.target.value) || 75))}
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'grid' && (
            <div className="tl-card">
              <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-6)', alignItems: 'end' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="grid-mwh">
                    {t.gridMwhLabel}
                  </label>
                  <input
                    id="grid-mwh"
                    className="tl-input mono"
                    type="number"
                    min="1"
                    step="500"
                    value={gridMwh}
                    onChange={(e) => setGridMwh(Math.max(1, Number(e.target.value) || 0))}
                  />
                </div>
                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">{t.gridSpreadLabel}</span>
                  <span className="tl-stat-num tl-stat-num--amber">
                    <bdi dir="ltr">+47.9%</bdi>
                  </span>
                  <span className="tl-stat-sub">{t.gridSpreadSub}</span>
                </div>
              </div>

              <div style={{ marginBlockEnd: 'var(--space-6)' }}>
                <GridSpreadWaterfallChart
                  activeKey={activeGridKey}
                  onSelectKey={setActiveGridKey}
                  mwh={gridMwh}
                  lang={lang}
                />
              </div>

              <div className="tl-table-wrap">
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>{t.colSeries}</th>
                      <th>{t.colPeriod}</th>
                      <th>{t.colBoundary}</th>
                      <th>{t.colGperKwh}</th>
                      <th>{t.colScope2}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {DATASETS.grid.series.map((row) => (
                      <tr key={row.series_id}>
                        <td>
                          <strong>{row.source}</strong>
                          <div style={{ fontSize: '0.75rem', color: 'var(--subtle)' }}>
                            {row.notes}
                          </div>
                        </td>
                        <td className="mono">
                          <bdi dir="ltr">{row.period}</bdi>
                        </td>
                        <td>{row.boundary}</td>
                        <td className="mono">
                          <bdi dir="ltr">{row.g_per_kwh.toFixed(2)}</bdi>
                        </td>
                        <td className="mono">
                          <bdi dir="ltr">
                            {Math.round(row.t_per_mwh * gridMwh).toLocaleString('en-GB')}
                          </bdi>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'regs' && (
            <div className="tl-card">
              <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-5)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="reg-search">
                    {t.regSearchLabel}
                  </label>
                  <input
                    id="reg-search"
                    className="tl-input"
                    type="search"
                    placeholder={t.regSearchPlaceholder}
                    value={regQuery}
                    onChange={(e) => setRegQuery(e.target.value)}
                  />
                </div>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="reg-status">
                    {t.regStatusLabel}
                  </label>
                  <select
                    id="reg-status"
                    className="tl-select"
                    value={regFilter}
                    onChange={(e) => setRegFilter(e.target.value)}
                  >
                    <option value="all">{t.regOptAll}</option>
                    <option value="verified">{t.regOptVerified(verifiedCount)}</option>
                    <option value="indexed">{t.regOptIndexed(149 - verifiedCount)}</option>
                  </select>
                </div>
              </div>

              <div className="tl-table-wrap">
                <table className="tl-table">
                  <thead>
                    <tr>
                      <th>{t.colStatus}</th>
                      <th>{t.colYear}</th>
                      <th>{t.colDocTitle}</th>
                      <th>{t.colSourcePdf}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRegs.map((doc) => {
                      const verified = isVerifiedDoc(doc.verification);
                      return (
                        <tr key={doc.id}>
                          <td>
                            <span
                              className={
                                verified ? 'tl-pill tl-pill-emerald' : 'tl-pill tl-pill-amber'
                              }
                            >
                              {verified ? t.statusVerified : t.statusIndexed}
                            </span>
                          </td>
                          <td className="mono">
                            <bdi dir="ltr">{doc.year || 'N/A'}</bdi>
                          </td>
                          <td>
                            <div style={{ fontWeight: 600, color: 'var(--ink)' }}>
                              {isAr ? doc.title_ar || doc.title_en : doc.title_en || doc.title_ar}
                            </div>
                            {doc.title_en && doc.title_ar && (
                              <div
                                dir={isAr ? 'ltr' : 'rtl'}
                                style={{
                                  fontSize: '0.8125rem',
                                  color: 'var(--muted)',
                                  marginBlockStart: 'var(--space-1)',
                                }}
                              >
                                {isAr ? doc.title_en : doc.title_ar}
                              </div>
                            )}
                          </td>
                          <td>
                            <a
                              href={doc.source_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="tl-icon-btn"
                            >
                              <span>PDF</span>
                              <ExternalLink size={14} aria-hidden="true" />
                            </a>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p style={{ marginBlockStart: 'var(--space-3)', marginBlockEnd: 0, fontSize: '0.8125rem' }}>
                {t.regFooterPrefix(filteredRegs.length)}
                <a href={localizeRoute(ROUTES.docs, lang)}>
                  <bdi dir="ltr">GET /api/v1/regulations</bdi>
                </a>
                {t.regFooterSuffix}
              </p>
            </div>
          )}
        </div>
      </section>

      <section className="tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{t.hubsTitle}</h2>
              <p>{t.hubsLead}</p>
            </div>
          </div>
          <div className="tl-grid-3">
            {SECTOR_HUBS.map((hub) => (
              <a
                key={hub.href}
                href={localizeRoute(hub.href, lang)}
                className="tl-sector-card"
              >
                <div>
                  <span className="tl-pill tl-pill-amber">
                    {isAr ? hub.statAr : hub.statEn}
                  </span>
                  <h3 style={{ marginBlockStart: 'var(--space-3)' }}>
                    {isAr ? hub.titleAr : hub.titleEn}
                  </h3>
                  <p style={{ marginBlockStart: 'var(--space-2)', marginBlockEnd: 0 }}>
                    {isAr ? hub.descAr : hub.descEn}
                  </p>
                </div>
                <span style={{ fontSize: '0.875rem', fontWeight: 600, color: 'var(--amber)' }}>
                  {t.hubCta}
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="pricing" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <div>
              <h2>{t.pricingTitle}</h2>
              <p>{t.pricingLead}</p>
            </div>
          </div>

          <div className="tl-grid-3">
            <div className="tl-pricing-card">
              <div>
                <h3>{t.tierOpenTitle}</h3>
                <div className="tl-stat-num" style={{ marginBlock: 'var(--space-3)' }}>
                  {t.tierOpenPrice}
                </div>
                <ul className="tl-list">
                  {t.tierOpenItems.map((item, idx) => (
                    <li key={idx}>
                      <Check size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <AstryxButton
                variant="secondary"
                href={localizeRoute(ROUTES.datasets, lang)}
                label={t.tierOpenCta}
              />
            </div>

            <div className="tl-pricing-card tl-pricing-card--featured">
              <div>
                <h3>{t.tierProTitle}</h3>
                <div
                  className="tl-stat-num tl-stat-num--amber"
                  style={{ marginBlock: 'var(--space-3)' }}
                >
                  {t.tierProPrice}
                </div>
                <ul className="tl-list">
                  {t.tierProItems.map((item, idx) => (
                    <li key={idx}>
                      <Check size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <AstryxButton
                variant="primary"
                href={localizeRoute(ROUTES.contact, lang)}
                label={t.tierProCta}
              />
            </div>

            <div className="tl-pricing-card">
              <div>
                <h3>{t.tierEntTitle}</h3>
                <div className="tl-stat-num" style={{ marginBlock: 'var(--space-3)' }}>
                  {t.tierEntPrice}
                </div>
                <ul className="tl-list">
                  {t.tierEntItems.map((item, idx) => (
                    <li key={idx}>
                      <Check size={16} aria-hidden="true" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <AstryxButton
                variant="secondary"
                href={localizeRoute(ROUTES.contact, lang)}
                label={t.tierEntCta}
              />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
