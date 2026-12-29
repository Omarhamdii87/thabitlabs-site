import DataAccess from '../components/DataAccess.jsx';
import AllocationNote from '../components/AllocationNote.jsx';
import { defaultForYear, comparisonCost, allocationFields, ASSUMPTIONS, detailRow, round } from '../../lib/cbam-allocation.js';
import { PRICING_CODES } from '../data/seoRoutes.js';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Factory,
  Zap,
  BookOpen,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { AstryxBadge, AstryxButton } from '../components/AstryxPrimitives.jsx';
import {
  CbamCostCurveChart,
  GridSpreadWaterfallChart,
} from '../components/charts/index.js';
import Shipment from './Shipment.jsx';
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

const SECTOR_HUBS = [
  {
    href: ROUTES.sectorSteel,
    titleEn: 'Steel',
    titleAr: 'معاملات الصلب المصري',
    statEn: '200 CN codes',
    statAr: '200 كود جمركي',
    descEn: 'CN 7214 rebar, CN 7208 hot-rolled coil, and CN 7213 wire rod.',
    descAr: 'أكواد حديد التسليح واللفائف المدرفلة على الساخن.',
  },
  {
    href: ROUTES.sectorCement,
    titleEn: 'Cement',
    titleAr: 'معاملات الأسمنت المصري',
    statEn: '6 Egypt defaults',
    statAr: '6 معاملات لمصر',
    descEn: 'CN 2523 clinker, white and grey Portland cement with indirect scope.',
    descAr: 'الكلنكر والأسمنت البورتلاندي الأبيض والرمادي.',
  },
  {
    href: ROUTES.sectorAluminium,
    titleEn: 'Aluminium',
    titleAr: 'معاملات الألمنيوم المصري',
    statEn: '24 Egypt defaults',
    statAr: '24 معاملاً لمصر',
    descEn: 'CN 7601 unwrought aluminium, CN 7604 profiles, and CN 7606 sheets.',
    descAr: 'الألمنيوم الخام والقضبان والقطاعات والألواح المدرفلة.',
  },
  {
    href: ROUTES.sectorFertilisers,
    titleEn: 'Fertilisers',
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
  {
    href: ROUTES.methodology,
    titleEn: 'How we calculate costs',
    titleAr: 'المنهجية والحالة التطبيقية',
    statEn: 'Source files',
    statAr: 'سجل SHA-256',
    descEn: 'Follow a rebar shipment from its default value to its estimated cost.',
    descAr: 'المعادلات ومثال مصنع CN 7214 وسجل الإصدارات واتفاقية مستوى الخدمة.',
  },
];

function isVerifiedDoc(verification) {
  return verification === 'page image read' || verification === 'OCR extraction';
}

const CBAM_YEARS = Object.keys(CBAM_PHASE_IN).map(Number);
const MAX_PORTFOLIO_LINES = 10;

const sectorAr = { Aluminium: 'الألمنيوم', Cement: 'الأسمنت', Fertilisers: 'الأسمدة', Hydrogen: 'الهيدروجين', 'Iron and steel': 'الحديد والصلب' };

const CBAM_CODE_MAP = new Map(
  PRICING_CODES.map((c) => [c.code_digits, c])
);

const CBAM_SECTOR_GROUPS = DATASETS.cbam.counts.sectors.map((sectorName) => ({
  sector: sectorName,
  codes: PRICING_CODES.filter((c) => c.sector === sectorName),
}));

const PORTFOLIO_FALLBACK_SEEDS = [
  { match: (c) => c.code_digits === '7601', tonnes: 4000 },
  { match: (c) => c.code_digits === '31021019' || c.code_digits.startsWith('3102'), tonnes: 12000 },
  { match: (c) => c.code_digits.startsWith('7213'), tonnes: 6000 },
  { match: (c) => c.code_digits === '2523100090' || (c.code_digits.startsWith('2523') && c.egypt_specific), tonnes: 10000 },
  { match: (c) => c.code_digits.startsWith('7604'), tonnes: 3000 },
  { match: (c) => c.code_digits.startsWith('2814'), tonnes: 8000 },
  { match: (c) => c.code_digits.startsWith('7209'), tonnes: 5000 },
];

function findPortfolioCode(predicate) {
  return PRICING_CODES.find(predicate) || PRICING_CODES[0];
}

function buildInitialPortfolioRows() {
  const rebar = findPortfolioCode((c) => c.code_digits === '72142000');
  const hrc = findPortfolioCode(
    (c) => c.code_digits === '72081000' || c.code_digits.startsWith('7208')
  );
  const cement = findPortfolioCode(
    (c) =>
      c.code_digits === '25232900' ||
      (c.code_digits.startsWith('2523') && c.egypt_specific)
  );
  return [
    { id: 'pf-1', codeDigits: rebar.code_digits, tonnes: 10000, actualIntensity: '' },
    { id: 'pf-2', codeDigits: hrc.code_digits, tonnes: 5000, actualIntensity: '' },
    { id: 'pf-3', codeDigits: cement.code_digits, tonnes: 15000, actualIntensity: '' },
  ];
}

function computeLineYearBreakdown(code, targetYear, rowTonnes, targetEts, customActualInput = '') {
  const safeTonnes = Math.max(0, Number(rowTonnes) || 0);
  const baseIntensity = defaultForYear(code, targetYear).total || 0;
  const rawActual = String(customActualInput ?? '').trim();
  const parsedActual = rawActual !== '' ? Number(rawActual) : NaN;
  const hasCustomActual = Number.isFinite(parsedActual) && parsedActual >= 0;
  const actualIntensity = hasCustomActual ? parsedActual : baseIntensity;
  const res = computeCbamLiability({
    code: code.code_digits, totalIntensity: baseIntensity,
    sector: code.sector,
    year: targetYear,
    tonnes: safeTonnes,
    etsEur: targetEts,
  });
  const verifiedActualsEur = comparisonCost(actualIntensity, res.sefa, safeTonnes, targetEts);
  const avoidablePenaltyEur = res.liabilityEur - verifiedActualsEur;
  return {
    ...res,
    actualIntensity,
    hasCustomActual,
    verifiedActualsEur,
    avoidablePenaltyEur,
  };
}

const categoryAr = {
  'Unwrought aluminium': 'الألمنيوم الخام', 'Aluminium products': 'منتجات الألمنيوم',
  'Iron or steel products': 'منتجات الحديد أو الصلب', 'Crude steel': 'الصلب الخام',
  'Pig Iron': 'الحديد الغفل', 'Sintered Ore': 'الخام الملبّد', DRI: 'الحديد المختزل مباشرة',
  Cement: 'الأسمنت', 'Cement clinker': 'كلنكر الأسمنت', 'Aluminous cement': 'الأسمنت الألوميني',
  'Calcined clay': 'الطين المكلسن', Hydrogen: 'الهيدروجين', Urea: 'اليوريا', Ammonia: 'الأمونيا',
  'Nitric acid': 'حمض النيتريك', 'Mixed fertilisers': 'الأسمدة المخلوطة',
};
const descriptionAr = {
  '7601': 'الألمنيوم الخام',
  '2523100010': 'كلنكر أبيض',
  '72142000': 'قضبان وعيدان من حديد أو صلب غير مخلوط، ذات تجاويف أو أضلاع أو أخاديد أو تشوهات أخرى ناتجة عن الدرفلة.',
};

function formatCodeOptionLabel(code, ar) {
  const rawDesc = (ar && descriptionAr[code.code_digits]) || code.description || code.category || '';
  const shortDesc = rawDesc.length > 52 ? `${rawDesc.slice(0, 52).trimEnd()}...` : rawDesc;
  return `${code.cn_code} (${code.total} tCO2e/t): ${shortDesc}`;
}

// Keep the last committed calculation while a user clears the field to retype.
function Quantity({ id, value, onChange }) {
  const [editing, setEditing] = useState(false);
  return (
    <input id={id} className="tl-input mono" type="number" step="any" min="1"
      value={editing ? '' : value}
      onBlur={() => setEditing(false)}
      onChange={e => {
        const empty = e.target.value === '';
        setEditing(empty);
        if (!empty) onChange(Math.max(1, Number(e.target.value)));
      }} />
  );
}

function CostComparison({ isAr, year, tonnes, etsEur, calc, comparison, lang }) {
  const euro = amount => <bdi dir="ltr">€{amount.toLocaleString('en-GB', { maximumFractionDigits: 2 })}</bdi>;
  const direction = delta => {
    if (Math.abs(delta) < 0.005) return isAr ? 'لا فرق' : 'No difference';
    const lower = delta > 0;
    return <>{euro(Math.abs(delta))} {isAr ? (lower ? 'أقل' : 'أكثر') : (lower ? 'less' : 'more')}</>;
  };
  return (
    <section className="wb-comparison">
      <h3>{isAr ? 'تقدير التكلفة لعام' : 'Cost estimate for'} {year}
        <span><bdi dir="ltr">{tonnes.toLocaleString('en-GB', {maximumFractionDigits: 12})} t · EUR {etsEur}/tCO2e</bdi></span>
      </h3>
      <div className="wb-pair">
        <div>
          <span>{isAr ? 'بالقيمة الافتراضية' : 'Using the default'}</span>
          <strong className="tl-stat-num tl-stat-num--amber">{euro(calc.liabilityEur)}</strong>
          <bdi dir="ltr">{calc.effectiveIntensity} tCO2e/t</bdi>
        </div>
        <div>
          <span>{comparison.hasCustom ? (isAr ? 'بالكثافة التي أدخلتها' : 'Using your intensity')
            : (isAr ? 'من دون العلاوة' : 'Without the mark-up')}</span>
          <strong className="tl-stat-num">{euro(comparison.selectedActualEur)}</strong>
          <bdi dir="ltr">{comparison.actualIntensity} tCO2e/t</bdi>
        </div>
      </div>
      <div className="wb-difference" aria-live="polite" aria-atomic="true">
        <strong>{direction(comparison.selectedSavingEur)} {isAr ? 'في' : 'in'} {year}</strong>
        <span>{direction(comparison.cumSavingEur)} {isAr ? 'من 2026 إلى 2034 عند ثبات الكمية السنوية والسعر.' : 'over 2026 to 2034 at the same annual volume and price.'}</span>
      </div>
      <p>
        {etsEur === 0
          ? (isAr ? 'التكلفة صفر في الحالتين لأن سعر الكربون صفر. اختر سعراً للمقارنة.' : 'Both costs are zero at a carbon price of zero. Choose a price to compare costs.')
          : comparison.actualIntensity <= calc.sefa
            ? (isAr ? 'التكلفة البديلة صفر لأن الخصم يغطي الكثافة البديلة بالكامل.' : 'The alternative costs zero because the deduction covers its entire intensity.')
            : (isAr ? 'نطبّق خصم كل سنة على الحالتين.' : 'For each year we apply that year’s deduction to both estimates.')}{' '}
        {isAr ? 'اطلب من المصنع بيانات انبعاثات المنتج للتحقق من الكثافة.' : 'Check the intensity against the producer’s emissions data for this product.'}{' '}
        <a href={localizeRoute(ROUTES.methodology, lang) + '#worked-case'}>{isAr ? 'راجع مثال حديد التسليح' : 'See the rebar calculation'}</a>
      </p>
    </section>
  );
}

export default function HomePage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).home;

  const [activeTab, setActiveTab] = useState('cbam');
  const [cbamMode, setCbamMode] = useState('single');
  const [sector, setSector] = useState('Iron and steel');
  const [selectedCn, setSelectedCn] = useState('72142000');
  const [year, setYear] = useState(2026);
  const [tonnes, setTonnes] = useState(10000);
  const [etsEur, setEtsEur] = useState(75);
  const [actualIntensityInput, setActualIntensityInput] = useState('');
  const [gridMwh, setGridMwh] = useState(10000);
  const [manualLink, setManualLink] = useState('');
  const [shareStatus, setShareStatus] = useState('');
  useEffect(() => {
    if (!shareStatus) return;
    const timer = setTimeout(() => setShareStatus(''), 2400);
    return () => clearTimeout(timer);
  }, [shareStatus]);

  useEffect(() => {
    setManualLink('');
    setShareStatus('');
  }, [activeTab, cbamMode, selectedCn, tonnes, actualIntensityInput, etsEur, year, lang, gridMwh]);

  const chooseTool = (tool) => {
    setActiveTab(tool);
    setShareStatus('');
  };

  const [portfolioRows, setPortfolioRows] = useState(buildInitialPortfolioRows);
  const [nextPortfolioSeq, setNextPortfolioSeq] = useState(4);

  const [activeGridKey, setActiveGridKey] = useState('eehc');
  const [regPage, setRegPage] = useState(0);
  const [regQuery, setRegQuery] = useState('');
  const [regFilter, setRegFilter] = useState('all');
  const [specificCode, setSpecificCode] = useState(null);
  const [unresolved, setUnresolved] = useState('');
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const tool = params.get('tool');
    if (tool === 'grid' || tool === 'regs') {
      setActiveTab(tool);
      const mwh = Number(params.get('mwh'));
      if (tool === 'grid' && Number.isFinite(mwh) && mwh >= 1) setGridMwh(mwh);
      return;
    }
    const cnParam = params.get('cn');
    const modeParam = params.get('mode');
    const yearParam = Number(params.get('year'));
    const tonnesParam = Number(params.get('tonnes'));
    const etsParam = Number(params.get('ets'));
    const actualParam = params.get('actual');

    if (modeParam === 'portfolio') setCbamMode('portfolio');

    if (cnParam) {
      const digits = cnParam.replace(/\s+/g, '');
      const match = PRICING_CODES.find(
        (c) => c.code_digits === digits || c.cn_code.replace(/\s+/g, '') === digits
      ) || detailRow(DATASETS.cbam.codes, digits);
      if (match) {
        if (!PRICING_CODES.includes(match)) setSpecificCode(match);
        setSector(match.sector);
        setSelectedCn(match.code_digits);
      } else {
        setUnresolved(digits);
        return;
      }
    }
    if (Number.isInteger(yearParam) && yearParam >= 2026 && yearParam <= 2034) setYear(yearParam);
    if (tonnesParam > 0 && Number.isFinite(tonnesParam)) setTonnes(tonnesParam);
    if (params.get('ets')?.trim() && etsParam >= 0 && Number.isFinite(etsParam)) setEtsEur(etsParam);
    if (actualParam !== null && actualParam.trim() !== '' && Number.isFinite(Number(actualParam)) && Number(actualParam) >= 0) {
      setActualIntensityInput(actualParam.trim());
    }
  }, []);

  const sectorCodes = useMemo(
    () => {
      const rows = PRICING_CODES.filter((c) => c.sector === sector);
      return (specificCode?.sector === sector ? [...rows, specificCode] : rows).map(row => defaultForYear(row, year));
    },
    [sector, specificCode, year]
  );

  const currentCode = useMemo(() => {
    return (
      sectorCodes.find((c) => c.code_digits === selectedCn) ||
      sectorCodes[0] ||
      PRICING_CODES[0]
    );
  }, [sectorCodes, selectedCn]);

  const calc = useMemo(
    () =>
      computeCbamLiability({
        code: currentCode.code_digits, totalIntensity: currentCode.total || 0,
        sector: currentCode.sector,
        year,
        tonnes,
        etsEur,
      }),
    [currentCode, year, tonnes, etsEur]
  );

  const verifiedComparison = useMemo(() => {
    const parsed = actualIntensityInput.trim() !== '' ? Number(actualIntensityInput) : NaN;
    const hasCustom = Number.isFinite(parsed) && parsed >= 0;
    const actualIntensity = hasCustom ? parsed : currentCode.total || 0;
    const selectedActualEur = comparisonCost(actualIntensity, calc.sefa, tonnes, etsEur);
    const selectedSavingEur = calc.liabilityEur - selectedActualEur;

    let cumDefaultEur = 0;
    let cumActualEur = 0;
    for (const yr of CBAM_YEARS) {
      const yrRes = computeCbamLiability({
        code: currentCode.code_digits, totalIntensity: currentCode.total || 0,
        sector: currentCode.sector,
        year: yr,
        tonnes,
        etsEur,
      });
      cumDefaultEur += yrRes.liabilityEur;
      cumActualEur += comparisonCost(hasCustom ? actualIntensity : yrRes.baseIntensity, yrRes.sefa, tonnes, etsEur);
    }

    return {
      hasCustom,
      actualIntensity,
      selectedActualEur,
      selectedSavingEur,
      cumDefaultEur,
      cumActualEur,
      cumSavingEur: cumDefaultEur - cumActualEur,
    };
  }, [actualIntensityInput, currentCode, tonnes, etsEur, calc]);

  const portfolioSummary = useMemo(() => {
    let totalTonnes = 0;
    let selectedDefaultEur = 0;
    let selectedActualsEur = 0;
    let selectedPenaltyEur = 0;
    let cumulativeDefaultEur = 0;
    let cumulativeActualsEur = 0;
    let cumulativeSavingsEur = 0;

    const lines = portfolioRows.map((row, idx) => {
      const code = CBAM_CODE_MAP.get(row.codeDigits) || PRICING_CODES[0];
      const safeTonnes = Math.max(0, Number(row.tonnes) || 0);
      const current = computeLineYearBreakdown(code, year, safeTonnes, etsEur, row.actualIntensity);

      let lineCumDefaultEur = 0;
      let lineCumActualsEur = 0;
      let lineCumSavingsEur = 0;
      for (const y of CBAM_YEARS) {
        const yr = computeLineYearBreakdown(code, y, safeTonnes, etsEur, row.actualIntensity);
        lineCumDefaultEur += yr.liabilityEur;
        lineCumActualsEur += yr.verifiedActualsEur;
        lineCumSavingsEur += yr.avoidablePenaltyEur;
      }

      totalTonnes += safeTonnes;
      selectedDefaultEur += current.liabilityEur;
      selectedActualsEur += current.verifiedActualsEur;
      selectedPenaltyEur += current.avoidablePenaltyEur;
      cumulativeDefaultEur += lineCumDefaultEur;
      cumulativeActualsEur += lineCumActualsEur;
      cumulativeSavingsEur += lineCumSavingsEur;

      return {
        ...row,
        lineNumber: idx + 1,
        code: defaultForYear(code, year),
        safeTonnes,
        current,
        lineCumDefaultEur,
        lineCumActualsEur,
        lineCumSavingsEur,
      };
    });

    const hasAnyCustomActual = lines.some((line) => line.current.hasCustomActual);

    return {
      lines,
      hasAnyCustomActual,
      totalTonnes,
      selectedDefaultEur,
      selectedActualsEur,
      selectedPenaltyEur,
      cumulativeDefaultEur,
      cumulativeActualsEur,
      cumulativeSavingsEur,
    };
  }, [portfolioRows, year, etsEur]);

  const handlePortfolioCodeChange = (rowId, nextDigits) => {
    setPortfolioRows((prev) =>
      prev.map((row) =>
        row.id === rowId ? { ...row, codeDigits: nextDigits, actualIntensity: '' } : row
      )
    );
  };

  const handlePortfolioTonnesChange = (rowId, rawVal) => {
    const parsed = Number(rawVal);
    const safeVal = Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
    setPortfolioRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, tonnes: safeVal } : row))
    );
  };

  const handlePortfolioActualChange = (rowId, rawVal) => {
    setPortfolioRows((prev) =>
      prev.map((row) => (row.id === rowId ? { ...row, actualIntensity: rawVal } : row))
    );
  };

  const handleRemovePortfolioRow = (rowId) => {
    setPortfolioRows((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((row) => row.id !== rowId);
    });
  };

  const handleAddPortfolioRow = () => {
    if (portfolioRows.length >= MAX_PORTFOLIO_LINES) return;
    const used = new Set(portfolioRows.map((r) => r.codeDigits));
    let pickedCode = null;
    let pickedTonnes = 5000;
    for (const seed of PORTFOLIO_FALLBACK_SEEDS) {
      const candidate = PRICING_CODES.find(seed.match);
      if (candidate && !used.has(candidate.code_digits)) {
        pickedCode = candidate;
        pickedTonnes = seed.tonnes;
        break;
      }
    }
    if (!pickedCode) {
      pickedCode =
        PRICING_CODES.find((c) => !used.has(c.code_digits)) ||
        PRICING_CODES[0];
    }
    const newId = `pf-${nextPortfolioSeq}`;
    setPortfolioRows((prev) => {
      if (prev.length >= MAX_PORTFOLIO_LINES) return prev;
      return [...prev, { id: newId, codeDigits: pickedCode.code_digits, tonnes: pickedTonnes, actualIntensity: '' }];
    });
    setNextPortfolioSeq((n) => n + 1);
  };

  const handleExportPortfolioCsv = () => {
    const headers = [
      'Line',
      'CN Code',
      'Sector',
      'Default Table',
      'Compliance Year',
      'Phase-In %',
      'Mark-Up %',
      'Annual Export Tonnes',
      'Base Intensity (tCO2e/t)',
      'Comparison Intensity (tCO2e/t)',
      'Effective Default Intensity (tCO2e/t)',
      'EU ETS (EUR/t)',
      'Default CBAM Cost (EUR)',
      'Comparison Cost (EUR)',
      'Default Minus Comparison (EUR)',
      'Cumulative 2026-2034 Default Cost (EUR)',
      'Cumulative 2026-2034 Comparison Difference (EUR)',
      'Column B (tCO2e/t)', 'CBAM factor', 'CSCF', 'SEFA (tCO2e/t)', 'Deduction (tCO2e)', 'Allocation basis',
    ];
    const rows = portfolioSummary.lines.map((line) => [
      line.lineNumber,
      line.code.cn_code,
      line.code.sector,
      line.code.table_used,
      year,
      (line.current.phaseIn * 100).toFixed(1),
      Math.round(line.current.markup * 100),
      line.safeTonnes,
      line.code.total,
      line.current.actualIntensity,
      line.current.effectiveIntensity,
      etsEur,
      line.current.liabilityEur.toFixed(2),
      line.current.verifiedActualsEur.toFixed(2),
      line.current.avoidablePenaltyEur.toFixed(2),
      line.lineCumDefaultEur.toFixed(2),
      line.lineCumSavingsEur.toFixed(2),
      line.current.benchmark, line.current.cbamFactor, line.current.cscf, line.current.sefa,
      allocationFields(line.current).free_allocation_tco2e, line.current.status,
    ]);
    rows.push([
      'TOTAL',
      `${portfolioSummary.lines.length} CN lines`,
      'Portfolio',
      'Mixed',
      year,
      ((CBAM_PHASE_IN[year] ?? 0.025) * 100).toFixed(1),
      'Statutory',
      portfolioSummary.totalTonnes,
      '',
      '',
      '',
      etsEur,
      portfolioSummary.selectedDefaultEur.toFixed(2),
      portfolioSummary.selectedActualsEur.toFixed(2),
      portfolioSummary.selectedPenaltyEur.toFixed(2),
      portfolioSummary.cumulativeDefaultEur.toFixed(2),
      portfolioSummary.cumulativeSavingsEur.toFixed(2),
      '', '', '', '', '', '2031 to 2033 use 2030 inputs. Fixed SEFA sensitivity.',
    ]);
    downloadCsv(`thabit-cbam-portfolio-${year}.csv`, headers, rows);
  };

  const handleSectorChange = (nextSector) => {
    setUnresolved('');
    setActualIntensityInput('');
    setSector(nextSector);
    const first = PRICING_CODES.find((c) => c.sector === nextSector);
    if (first) setSelectedCn(first.code_digits);
  };

  const openShipment = () => {
    chooseTool('cbam');
    setCbamMode('single');
  };

  const selectShipment = (cn) => {
    const next = CBAM_CODE_MAP.get(cn);
    if (!next) return;
    if (currentCode.code_digits !== cn) setActualIntensityInput('');
    setSector(next.sector);
    setSelectedCn(cn);
    setUnresolved('');
    openShipment();
  };

  const copyDeepLink = async () => {
    // Build from the public path only. Never forward unrelated query strings,
    // free-text searches, portfolio rows or a previous tool's inputs.
    const url = new URL(window.location.pathname, window.location.origin);
    url.hash = 'workbench';
    if (activeTab === 'cbam') {
      url.searchParams.set('year', String(year));
      url.searchParams.set('ets', String(etsEur));
      if (cbamMode === 'portfolio') {
        url.searchParams.set('mode', 'portfolio');
      } else {
        url.searchParams.set('cn', currentCode.code_digits);
        url.searchParams.set('tonnes', String(tonnes));
        if (verifiedComparison.hasCustom) url.searchParams.set('actual', actualIntensityInput.trim());
      }
    } else {
      url.searchParams.set('tool', activeTab);
      if (activeTab === 'grid') url.searchParams.set('mwh', String(gridMwh));
    }
    try {
      await navigator.clipboard.writeText(url.href);
      setManualLink('');
      setShareStatus('copied');
    } catch {
      setManualLink(url.href);
      setShareStatus('error');
    }
  };

  const handleExportCsv = () => {
    if (activeTab === 'grid') {
      downloadCsv(
        `thabit-egypt-grid-factors-${gridMwh}mwh.csv`,
        ['Series ID', 'Source', 'Period', 'Boundary', 'Gases', 'g/kWh', 't/MWh', `Tonnes (${gridMwh} MWh)`],
        DATASETS.grid.series.map((row) => [
          row.series_id,
          row.source,
          row.period,
          row.boundary,
          row.gases,
          row.g_per_kwh.toFixed(2),
          row.t_per_mwh.toFixed(5),
          Number((row.t_per_mwh * gridMwh).toFixed(6)),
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

    if (activeTab === 'cbam' && cbamMode === 'portfolio') {
      handleExportPortfolioCsv();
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
        'Column B (tCO2e/t)', 'CBAM factor', 'CSCF', 'SEFA (tCO2e/t)', 'Deduction (tCO2e)', 'Allocation basis',
      ],
      years.map((y) => {
        const res = computeCbamLiability({
          code: currentCode.code_digits, totalIntensity: currentCode.total || 0,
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
          res.baseIntensity,
          res.effectiveIntensity,
          tonnes,
          allocationFields(res).chargeable_tco2e,
          etsEur,
          res.liabilityEur.toFixed(2),
          res.benchmark, res.cbamFactor, res.cscf, res.sefa,
          allocationFields(res).free_allocation_tco2e, res.status,
        ];
      })
    );
  };

  const handleExportJson = () => {
    if (activeTab === 'cbam' && cbamMode === 'portfolio') {
      downloadJson(`thabit-cbam-portfolio-${year}.json`, {
        publisher: 'Thabit Labs LLC',
        generated_at: new Date().toISOString(),
        mode: 'multi_cn_portfolio',
        compliance_year: year,
        allocation_method: ASSUMPTIONS, phase_in_rate: CBAM_PHASE_IN[year] ?? 0.025,
        ets_eur: etsEur,
        total_tonnes: portfolioSummary.totalTonnes,
        selected_year_default_cbam_eur: Number(portfolioSummary.selectedDefaultEur.toFixed(2)),
        selected_year_comparison_cost_eur: Number(portfolioSummary.selectedActualsEur.toFixed(2)),
        selected_year_comparison_difference_eur: Number(portfolioSummary.selectedPenaltyEur.toFixed(2)),
        cumulative_2026_2034_default_eur: Number(portfolioSummary.cumulativeDefaultEur.toFixed(2)),
        cumulative_2026_2034_comparison_difference_eur: Number(portfolioSummary.cumulativeSavingsEur.toFixed(2)),
        lines: portfolioSummary.lines.map((line) => ({
          line: line.lineNumber,
          cn_code: line.code.cn_code,
          sector: line.code.sector,
          table_used: line.code.table_used,
          tonnes: line.safeTonnes,
          base_intensity_tco2e_per_t: line.code.total,
          actual_intensity_tco2e_per_t: line.current.actualIntensity,
          has_custom_actual: line.current.hasCustomActual,
          effective_intensity_tco2e_per_t: line.current.effectiveIntensity,
          markup_rate: line.current.markup,
          ...allocationFields(line.current), default_cbam_eur: Number(line.current.liabilityEur.toFixed(2)),
          comparison_cost_eur: Number(line.current.verifiedActualsEur.toFixed(2)),
          comparison_difference_eur: Number(line.current.avoidablePenaltyEur.toFixed(2)),
          cumulative_2026_2034_default_eur: Number(line.lineCumDefaultEur.toFixed(2)),
          cumulative_2026_2034_comparison_difference_eur: Number(line.lineCumSavingsEur.toFixed(2)),
        })),
      });
      return;
    }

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
      effective_intensity_tco2e_per_t: calc.effectiveIntensity,
      markup_rate: calc.markup,
      ...allocationFields(calc),
      allocation_method: ASSUMPTIONS, phase_in_rate: calc.phaseIn,
      embedded_emissions_tco2e: round(calc.embeddedEmissions, 8),
      chargeable_emissions_tco2e: allocationFields(calc).chargeable_tco2e,
      estimated_cbam_eur: Number(calc.liabilityEur.toFixed(2)),
      actual_intensity_tco2e_per_t: verifiedComparison.actualIntensity,
      has_custom_actual: verifiedComparison.hasCustom,
      cumulative_2026_2034_default_eur: Number(verifiedComparison.cumDefaultEur.toFixed(2)),
      cumulative_2026_2034_comparison_difference_eur: Number(verifiedComparison.cumSavingEur.toFixed(2)),
    });
  };

  const verifiedCount = useMemo(
    () => DATASETS.regs.documents.filter((d) => isVerifiedDoc(d.verification)).length,
    []
  );

  const filteredRegs = useMemo(() => {
    const q = regQuery.trim().toLowerCase().replace(/[٠-٩]/g, d => String(d.charCodeAt(0) - 1632));
    return DATASETS.regs.documents
      .filter((doc) => {
        if (regFilter === 'verified' && !isVerifiedDoc(doc.verification)) return false;
        if (regFilter === 'indexed' && isVerifiedDoc(doc.verification)) return false;
        if (!q) return true;
        return (
          String(doc.id).toLowerCase().includes(q) ||
          (doc.title_en || '').toLowerCase().includes(q) ||
          (doc.title_ar || '').toLowerCase().includes(q) ||
          (doc.topic_tags || '').toLowerCase().includes(q) ||
          String(doc.year || '').includes(q)
        );
      });
  }, [regQuery, regFilter]);
  const pageSize = 24;
  const firstRecord = regPage * pageSize;
  const shownRegs = filteredRegs.slice(firstRecord, firstRecord + pageSize);

  return (
    <>
      <section className="tl-hero">
        <div className="tl-container">
          <div className="tl-hero-grid">
            <div className="tl-hero-copy">
              <div className="tl-route-label">
                <span>{isAr ? 'مصر' : 'Egypt'}</span>
                <ArrowRight size={18} aria-hidden="true" />
                <span>{isAr ? 'الاتحاد الأوروبي' : 'European Union'}</span>
              </div>
              <h1>{t.h1}</h1>
              <p className="tl-hero-lead">{t.lead}</p>
              <div className="tl-actions">
                <AstryxButton variant="primary" href="#workbench" onClick={openShipment} label={t.ctaPrimary} />
                <a className="tl-source-note" href={localizeRoute(ROUTES.dataNote01, lang)}>
                  {isAr ? 'مصدر البيانات' : 'Data note'}
                  <ArrowRight size={16} aria-hidden="true" />
                </a>
              </div>
              <div className="wb-guide-title">{isAr ? 'أدلة القطاعات' : 'Sector guides'}</div>
              <nav className="tl-sector-index" aria-label={isAr ? 'حاسبات حسب المنتج' : 'Product calculators'}>
                {[
                  [ROUTES.sectorSteel, 'Steel', 'الصلب'],
                  [ROUTES.sectorCement, 'Cement', 'الأسمنت'],
                  [ROUTES.sectorAluminium, 'Aluminium', 'الألمنيوم'],
                  [ROUTES.sectorFertilisers, 'Fertilisers', 'الأسمدة'],
                ].map(([path, en, ar]) => (
                  <a key={path} href={localizeRoute(path, lang)}>{isAr ? ar : en}</a>
                ))}
              </nav>
            </div>

            <Shipment ar={isAr} code={currentCode} calc={calc} year={year} setYear={setYear}
              tonnes={tonnes} etsEur={etsEur} select={selectShipment} unresolved={unresolved}
              open={openShipment} />
          </div>

          <nav className="tl-tool-index" aria-label={isAr ? 'أدوات البيانات' : 'Data tools'}>
            {[
              ['datasets', isAr ? 'تصفّح البيانات' : 'Browse datasets', isAr ? '260 بنداً جمركياً' : '260 customs codes'],
              ['grid', isAr ? 'قارن معاملات الشبكة' : 'Compare grid factors', isAr ? '17 سلسلة بيانات' : '17 grid series'],
              ['regs', isAr ? 'ابحث في لوائح الكهرباء' : 'Search regulations', isAr ? '149 وثيقة رسمية' : '149 EgyptERA documents'],
              ['docs', t.ctaSecondary, isAr ? '5 نقاط اتصال' : '5 API endpoints'],
            ].map(([tool, title, detail]) => (
              <a key={tool}
                href={ROUTES[tool] ? localizeRoute(ROUTES[tool], lang) : `?tool=${tool}#workbench`}
                onClick={ROUTES[tool] ? undefined : (event) => {
                  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                  event.preventDefault();
                  chooseTool(tool);
                  const target = document.getElementById('workbench');
                  target.focus({ preventScroll: true });
                  target.scrollIntoView();
                }}>
                <span>{title}</span><small>{detail}</small>
                <ArrowRight size={16} aria-hidden="true" />
              </a>
            ))}
          </nav>
        </div>
      </section>

      <section id="workbench" tabIndex={-1} aria-labelledby="workbench-title" className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head wb-heading">
            <div>
              <h2 id="workbench-title">{t.wbTitle}</h2>
              <p>{t.wbLead}</p>
            </div>
            <div className="tl-actions tl-no-print wb-exports">
              <button type="button" className="tl-btn tl-btn-ghost" onClick={copyDeepLink}>
                {shareStatus === 'copied' ? (
                  <Check size={16} aria-hidden="true" />
                ) : (
                  <Copy size={16} aria-hidden="true" />
                )}
                <span className="wb-long" aria-live="polite">
                  {shareStatus === 'error' ? (isAr ? 'تعذّر النسخ' : 'Copy failed')
                    : shareStatus === 'copied' ? t.linkCopied
                    : activeTab === 'regs' ? (isAr ? 'انسخ رابط السجل' : 'Copy register link')
                    : activeTab === 'grid' ? (isAr ? 'انسخ رابط استهلاك الكهرباء' : 'Copy link with MWh')
                    : cbamMode === 'portfolio' ? (isAr ? 'انسخ السنة والسعر فقط' : 'Copy year and price only')
                    : t.shareLink}
                </span>
                <span className="wb-short" aria-hidden="true">{shareStatus === 'copied' ? (isAr ? 'نُسخ' : 'Copied') : (isAr ? 'رابط' : 'Link')}</span>
              </button>
              <button type="button" className="tl-btn tl-btn-ghost" onClick={handleExportCsv}>
                <FileSpreadsheet size={16} aria-hidden="true" />
                <span className="wb-long">{t.exportCsv}</span><span className="wb-short" aria-hidden="true">CSV</span>
              </button>
              <button type="button" className="tl-btn tl-btn-ghost" onClick={handleExportJson}>
                <Download size={16} aria-hidden="true" />
                <span className="wb-long">{t.exportJson}</span><span className="wb-short" aria-hidden="true">JSON</span>
              </button>
              <button type="button" className="tl-btn tl-btn-ghost" onClick={triggerAuditPrint}>
                <Printer size={16} aria-hidden="true" />
                <span className="wb-long">{t.printAudit}</span><span className="wb-short" aria-hidden="true">{isAr ? 'طباعة' : 'Print'}</span>
              </button>
            </div>
          </div>

          {manualLink && (
            <label className="tl-field wb-manual tl-no-print">
              {isAr ? 'تعذّر النسخ التلقائي. انسخ الرابط المحدد يدوياً.' : 'Clipboard blocked. Copy the selected link manually.'}
              <input type="text" dir="ltr" className="tl-input" readOnly value={manualLink}
                autoFocus onFocus={e => e.target.select()} onKeyDown={e => {
                  if (e.key === 'Escape') {
                    setManualLink('');
                    document.querySelector('.wb-exports button')?.focus();
                  }
                }} />
            </label>
          )}

          <div className="tl-tabs wb-tools" role="tablist" aria-label={isAr ? 'أدوات البيانات' : 'Data tools'}
            onKeyDown={event => {
              const keys = { Home: 0, End: 2, ArrowRight: isAr ? -1 : 1, ArrowLeft: isAr ? 1 : -1 };
              if (!Object.hasOwn(keys, event.key)) return;
              event.preventDefault();
              const tabs = Array.from(event.currentTarget.children);
              const next = event.key.startsWith('Arrow')
                ? (tabs.indexOf(event.target) + keys[event.key] + tabs.length) % tabs.length
                : keys[event.key];
              tabs[next].focus();
              tabs[next].click();
            }}>
            {[
              ['cbam', Factory, 'CBAM', isAr ? 'قدّر تكلفة الصادرات' : 'Estimate export costs'],
              ['grid', Zap, isAr ? 'الكهرباء' : 'Grid', isAr ? 'قارن معاملات الانبعاثات' : 'Compare electricity factors'],
              ['regs', BookOpen, isAr ? 'اللوائح' : 'Regulations', isAr ? 'ابحث في قرارات الجهاز' : 'Search EgyptERA decisions'],
            ].map(([key, Icon, name, detail]) => (
              <button key={key} id={'wb-tab-' + key} type="button" role="tab" className="tl-tab"
                aria-selected={activeTab === key} tabIndex={activeTab === key ? 0 : -1}
                aria-controls="wb-panel" onClick={() => chooseTool(key)}>
                <Icon size={22} aria-hidden="true" />
                <span>{name}<small>{detail}</small></span>
              </button>
            ))}
          </div>
          <div id="wb-panel" role="tabpanel" aria-labelledby={'wb-tab-' + activeTab}>

          {activeTab === 'cbam' && (
            <div className="tl-card">
              <div className="portfolio-mode-bar tl-no-print">
                <div
                  className="portfolio-mode-switch"
                  role="group"
                  aria-label={isAr ? 'وضع حساب آلية تعديل الكربون' : 'CBAM calculation mode'}
                >
                  <button
                    type="button"
                    className={`portfolio-mode-btn${cbamMode === 'single' ? ' is-active' : ''}`}
                    aria-pressed={cbamMode === 'single'}
                    onClick={() => setCbamMode('single')}
                  >
                    {isAr ? 'بند واحد' : 'One code'}
                  </button>
                  <button
                    type="button"
                    className={`portfolio-mode-btn${cbamMode === 'portfolio' ? ' is-active' : ''}`}
                    aria-pressed={cbamMode === 'portfolio'}
                    onClick={() => setCbamMode('portfolio')}
                  >
                    {isAr ? 'عدة بنود' : 'Multiple codes'}
                  </button>
                </div>
                <span className="portfolio-mode-hint">
                  {cbamMode === 'portfolio'
                    ? (isAr ? 'اجمع تكلفة ما يصل إلى 10 بنود' : 'Combine costs for up to 10 codes')
                    : (isAr ? 'قارن تكلفة البند من 2026 إلى 2034' : 'Compare annual costs from 2026 to 2034')}
                </span>
              </div>
              {unresolved && (
                <p role="alert" className="tl-card">
                  {isAr ? 'تعذر تسعير الرمز' : 'No estimate for'} <bdi>{unresolved}</bdi>.{' '}
                  {isAr ? 'تظهر بيانات المثال. اختر رمزاً محدداً من القائمة.' : 'Showing the sample. Select a specific product below.'}
                </p>
              )}
              {cbamMode === 'single' ? (
                <>
                  <div className="tl-grid-4 wb-fields" style={{ marginBlockEnd: 'var(--space-6)' }}>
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
                            {isAr ? sectorAr[s] : s}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tl-field">
                      <label className="tl-label" htmlFor="wb-cn">
                        {t.cnLabel}
                      </label>
                      <select
                        id="wb-cn" dir="ltr"
                        className="tl-select"
                        value={currentCode.code_digits}
                        onChange={(e) => { setActualIntensityInput(''); setSelectedCn(e.target.value); setUnresolved(''); }}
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
                        id="wb-year" dir="ltr"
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
                        {isAr ? 'الكمية بالطن' : 'Volume (t)'}
                      </label>
                      <Quantity id="wb-tonnes" value={tonnes} onChange={setTonnes} />
                    </div>
                  </div>

                  <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-5)' }}>
                    <div className="tl-field">
                      <label className="tl-label" htmlFor="wb-ets">
                        {t.etsLabel}
                      </label>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          id="wb-ets"
                          className="tl-input mono"
                          type="number"
                          min="0"
                          step="any"
                          value={etsEur}
                          style={{ maxWidth: '132px' }}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            setEtsEur(Number.isFinite(n) && n >= 0 ? n : 75);
                          }}
                        />
                        {[
                          { val: 55, labelEn: 'Low 55', labelAr: 'منخفض 55' },
                          { val: 75, labelEn: 'Base 75', labelAr: 'أساسي 75' },
                          { val: 100, labelEn: 'High 100', labelAr: 'مرتفع 100' },
                        ].map((sc) => (
                          <button
                            key={sc.val}
                            type="button"
                            className={`tl-btn tl-btn-sm ${etsEur === sc.val ? 'tl-btn-primary' : 'tl-btn-ghost'}`}
                            aria-pressed={etsEur === sc.val}
                            onClick={() => setEtsEur(sc.val)}
                          >
                            <bdi dir="ltr">{isAr ? sc.labelAr : sc.labelEn}</bdi>
                          </button>
                        ))}
                      </div>
                      <span className="tl-stat-sub">
                        {isAr
                          ? 'أدخل سعراً أو اختر أحد الأمثلة أعلاه.'
                          : 'Enter a price or choose an example above.'}
                      </span>
                    </div>

                    <div className="tl-field">
                      <label className="tl-label" htmlFor="wb-actual">
                        {isAr
                          ? 'كثافة بديلة للمقارنة (اختيارية، طن مكافئ لكل طن)'
                          : 'Comparison intensity (optional, tCO2e/t)'}
                      </label>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexWrap: 'wrap' }}>
                        <input
                          id="wb-actual"
                          className="tl-input mono"
                          type="number"
                          min="0"
                          dir="ltr"
                          aria-describedby="wb-intensity-hint"
                          aria-invalid={actualIntensityInput !== '' && !verifiedComparison.hasCustom}
                          step="any"
                          placeholder={String(currentCode.total || 0)}
                          value={actualIntensityInput}
                          style={{ maxWidth: '160px' }}
                          onChange={(e) => setActualIntensityInput(e.target.value)}
                        />
                        {actualIntensityInput !== '' && (
                          <button
                            type="button"
                            className="tl-btn tl-btn-sm tl-btn-ghost"
                            onClick={() => setActualIntensityInput('')}
                          >
                            {isAr ? 'إعادة للأساس' : 'Reset'}
                          </button>
                        )}
                      </div>
                      <span id="wb-intensity-hint" className="tl-stat-sub">
                        {actualIntensityInput !== '' && !verifiedComparison.hasCustom
                          ? (isAr ? 'أدخل صفراً أو أكثر. نعرض الآن المقارنة من دون العلاوة.' : 'Enter zero or more. Showing the comparison without mark-up.')
                          : (isAr ? 'اترك الحقل فارغاً للمقارنة من دون العلاوة.' : 'Leave blank to compare the default with and without its mark-up.')}
                      </span>
                    </div>
                  </div>

                  <CostComparison isAr={isAr} year={year} tonnes={tonnes} etsEur={etsEur}
                    calc={calc} comparison={verifiedComparison} lang={lang} />
                  <div className="tl-grid-3 wb-basis" style={{ marginBlockEnd: 'var(--space-6)' }}>
                    <div className="tl-kpi-cell">
                      <span className="tl-stat-label">{t.kpiChargeableLabel}</span>
                      <span className="tl-stat-num">
                        <bdi dir="ltr">
                          {Math.round(calc.chargeableEmissions).toLocaleString('en-GB')} tCO2e
                        </bdi>
                      </span>
                      <span className="tl-stat-sub">
                          {isAr ? 'بعد خصم التخصيص المجاني' : 'After free allocation'}
                      </span>
                    </div>

                    <div className="tl-kpi-cell">
                      <span className="tl-stat-label">{t.kpiEffLabel}</span>
                      <span className="tl-stat-num">
                        <bdi dir="ltr">{calc.effectiveIntensity} tCO2e/t</bdi>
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
                      <span className="tl-stat-sub">{(isAr && categoryAr[currentCode.category]) || currentCode.category}</span>
                    </div>
                  </div>
                  <AllocationNote result={calc} isAr={isAr} />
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

                  <p>
                    <strong>{t.cnDescLabel}</strong>{' '}
                    {(isAr && descriptionAr[currentCode.code_digits]) || currentCode.description}
                  </p>
                </>
              ) : (
                <div className="portfolio-shell">
                  <div className="portfolio-header">
                    <div className="portfolio-header-copy">
                      <h3>
                        {isAr
                          ? 'ملخص التزامات CBAM لعدة بنود متعددة الأكواد'
                          : 'Multi-CN Factory CBAM Exposure Brief'}
                      </h3>
                      <p>
                        {isAr
                          ? 'اجمع حتى 10 بنود تصدير مصرية وفق جداول المفوضية الأوروبية لقياس تكلفة المعاملات الافتراضية وغرامات الإضافة القابلة للتجنب بين 2026 و2034.'
                          : 'Aggregate up to 10 Egyptian export lines under Commission default tables to quantify default costs and avoidable mark-up penalties from 2026 to 2034.'}
                      </p>
                    </div>
                    <div className="portfolio-header-actions tl-no-print">
                      <button
                        type="button"
                        className="tl-btn tl-btn-sm tl-btn-ghost portfolio-action-btn"
                        onClick={handleExportPortfolioCsv}
                      >
                        <FileSpreadsheet size={16} aria-hidden="true" />
                        <span>{isAr ? 'تصدير المحفظة CSV' : 'Export Portfolio CSV'}</span>
                      </button>
                      <button
                        type="button"
                        className="tl-btn tl-btn-sm tl-btn-ghost portfolio-action-btn"
                        onClick={triggerAuditPrint}
                      >
                        <Printer size={16} aria-hidden="true" />
                        <span>{isAr ? 'طباعة ملخص المحفظة' : 'Print Portfolio Brief'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="portfolio-shared-controls">
                    <div className="tl-field">
                      <label className="tl-label" htmlFor="pf-year">
                        {isAr ? 'سنة الامتثال (2026 إلى 2034)' : 'Compliance Year (2026 to 2034)'}
                      </label>
                      <select
                        id="pf-year"
                        className="tl-select"
                        value={year}
                        onChange={(e) => setYear(Number(e.target.value))}
                      >
                        {CBAM_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y} ({Math.round(CBAM_PHASE_IN[y] * 1000) / 10}%)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="tl-field">
                      <label className="tl-label" htmlFor="pf-ets">
                        {isAr
                          ? 'سعر الكربون الأوروبي (EUR/tCO2e)'
                          : 'EU ETS Carbon Price (EUR/tCO2e)'}
                      </label>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap', alignItems: 'center' }}>
                        <input
                          id="pf-ets"
                          className="tl-input mono"
                          type="number"
                          min="0"
                          max="500"
                          step="5"
                          value={etsEur}
                          style={{ maxWidth: '124px' }}
                          onChange={(e) => {
                            const n = Number(e.target.value);
                            setEtsEur(Number.isFinite(n) && n >= 0 ? n : 75);
                          }}
                        />
                        {[
                          { val: 55, labelEn: 'Low 55', labelAr: 'منخفض 55' },
                          { val: 75, labelEn: 'Base 75', labelAr: 'أساسي 75' },
                          { val: 100, labelEn: 'High 100', labelAr: 'مرتفع 100' },
                        ].map((sc) => (
                          <button
                            key={sc.val}
                            type="button"
                            className={`tl-btn tl-btn-sm ${etsEur === sc.val ? 'tl-btn-primary' : 'tl-btn-ghost'}`}
                            aria-pressed={etsEur === sc.val}
                            onClick={() => setEtsEur(sc.val)}
                          >
                            <bdi dir="ltr">{isAr ? sc.labelAr : sc.labelEn}</bdi>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="portfolio-add-slot tl-no-print">
                      <button
                        type="button"
                        className="tl-btn tl-btn-primary portfolio-add-btn"
                        onClick={handleAddPortfolioRow}
                        disabled={portfolioRows.length >= MAX_PORTFOLIO_LINES}
                      >
                        <Plus size={16} aria-hidden="true" />
                        <span>{isAr ? 'إضافة بند جمركي' : 'Add CN Line'}</span>
                        <span className="portfolio-count-pill mono">
                          <bdi dir="ltr">
                            {portfolioRows.length}/{MAX_PORTFOLIO_LINES}
                          </bdi>
                        </span>
                      </button>
                    </div>
                  </div>
                  <AllocationNote isAr={isAr} />
                  <div className="portfolio-kpi-grid">
                    <div className="portfolio-kpi-cell">
                      <span className="tl-stat-label">
                        {isAr ? (
                          <>
                            تكلفة CBAM الافتراضية (<bdi dir="ltr">{year}</bdi>)
                          </>
                        ) : (
                          <>
                            <bdi dir="ltr">{year}</bdi> Default CBAM Cost
                          </>
                        )}
                      </span>
                      <span className="tl-stat-num">
                        <bdi dir="ltr">
                          EUR {Math.round(portfolioSummary.selectedDefaultEur).toLocaleString('en-GB')}
                        </bdi>
                      </span>
                      <span className="tl-stat-sub">
                        {isAr ? (
                          <>
                            عند <bdi dir="ltr">EUR {etsEur}/tCO2e</bdi> ومعاملات افتراضية
                          </>
                        ) : (
                          <>
                            Commission defaults plus mark-up at <bdi dir="ltr">EUR {etsEur}/t</bdi>
                          </>
                        )}
                      </span>
                    </div>

                    <div className="portfolio-kpi-cell">
                      <span className="tl-stat-label">
                        {isAr ? (
                          <>
                            تكلفة المقارنة (<bdi dir="ltr">{year}</bdi>)
                          </>
                        ) : (
                          <>
                            <bdi dir="ltr">{year}</bdi> Comparison Cost
                          </>
                        )}
                      </span>
                      <span className="tl-stat-num">
                        <bdi dir="ltr">
                          EUR {Math.round(portfolioSummary.selectedActualsEur).toLocaleString('en-GB')}
                        </bdi>
                      </span>
                      <span className="tl-stat-sub">
                          {isAr ? 'للمقارنة مع ثبات الخصم' : 'Comparison at a fixed deduction'}
                      </span>
                    </div>

                    <div className="portfolio-kpi-cell portfolio-kpi-cell--emerald">
                      <span className="tl-stat-label">
                        {isAr ? (
                          <>
                            الوفر المالي السنوي (<bdi dir="ltr">{year}</bdi>)
                          </>
                        ) : (
                          <>
                            <bdi dir="ltr">{year}</bdi> Default Minus Comparison
                          </>
                        )}
                      </span>
                      <span className="tl-stat-num tl-stat-num--emerald">
                        <bdi dir="ltr">
                          EUR {Math.round(portfolioSummary.selectedPenaltyEur).toLocaleString('en-GB')}
                        </bdi>
                      </span>
                      <span className="tl-stat-sub">
                        {portfolioSummary.hasAnyCustomActual
                          ? isAr
                            ? 'تجنب علاوة الافتراضي زائد خفض كثافة المصنع'
                            : 'Default less comparison cost'
                          : isAr
                            ? 'فرق التكلفة عند ثبات الخصم'
                            : 'Annual difference at the same deduction'}
                      </span>
                    </div>

                    <div className="portfolio-kpi-cell portfolio-kpi-cell--amber">
                      <span className="tl-stat-label">
                        {isAr ? (
                          <>
                            الوفر التراكمي (<bdi dir="ltr">2026</bdi> إلى{' '}
                            <bdi dir="ltr">2034</bdi>)
                          </>
                        ) : (
                          <>
                            Cumulative <bdi dir="ltr">2026</bdi> to <bdi dir="ltr">2034</bdi>{' '}
                            Cost Difference
                          </>
                        )}
                      </span>
                      <span className="tl-stat-num tl-stat-num--amber">
                        <bdi dir="ltr">
                          EUR {Math.round(portfolioSummary.cumulativeSavingsEur).toLocaleString('en-GB')}
                        </bdi>
                      </span>
                      <span className="tl-stat-sub">
                        {isAr ? (
                          <>
                            إجمالي الوفر التراكمي عبر <bdi dir="ltr">{portfolioSummary.lines.length}</bdi>{' '}
                            بنود جمركية
                          </>
                        ) : (
                          <>
                            Total difference across{' '}
                            <bdi dir="ltr">{portfolioSummary.lines.length}</bdi> CN lines
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="portfolio-table-wrap">
                    <table className="tl-table portfolio-table">
                      <thead>
                        <tr>
                          <th>{isAr ? 'الكود الجمركي والمنتج' : 'CN Code & Product'}</th>
                          <th>{isAr ? 'الأطنان السنوية' : 'Annual Tonnes'}</th>
                          <th>
                            {isAr
                              ? 'كثافة المقارنة (اختياري)'
                              : 'Comparison (tCO2e/t)'}
                          </th>
                          <th>{isAr ? 'الافتراضي مع الإضافة' : 'Default + Mark-Up'}</th>
                          <th>
                            {isAr ? (
                              <>
                                التكلفة الافتراضية <bdi dir="ltr">{year}</bdi>
                              </>
                            ) : (
                              <>
                                <bdi dir="ltr">{year}</bdi> Default Cost
                              </>
                            )}
                          </th>
                          <th>
                            {isAr ? (
                              <>
                                الوفر السنوي <bdi dir="ltr">{year}</bdi>
                              </>
                            ) : (
                              <>
                                <bdi dir="ltr">{year}</bdi> Cost Difference
                              </>
                            )}
                          </th>
                          <th>
                            {isAr ? (
                              <>
                                وفر <bdi dir="ltr">2026</bdi> إلى <bdi dir="ltr">2034</bdi>
                              </>
                            ) : (
                              <>
                                <bdi dir="ltr">2026</bdi> to <bdi dir="ltr">2034</bdi> Difference
                              </>
                            )}
                          </th>
                          <th className="tl-no-print">
                            {isAr ? 'حذف' : 'Remove'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolioSummary.lines.map((line) => (
                          <tr key={line.id}>
                            <td className="portfolio-cell-cn">
                              <label className="portfolio-sr-only" htmlFor={`pf-cn-${line.id}`}>
                                {isAr
                                  ? `الكود الجمركي للبند ${line.lineNumber}`
                                  : `CN code for line ${line.lineNumber}`}
                              </label>
                              <select
                                id={`pf-cn-${line.id}`}
                                className="tl-select portfolio-select"
                                dir="ltr"
                                value={line.code.code_digits}
                                onChange={(e) => handlePortfolioCodeChange(line.id, e.target.value)}
                              >
                                {CBAM_SECTOR_GROUPS.map((group) => (
                                  <optgroup key={group.sector} label={isAr ? sectorAr[group.sector] : group.sector}>
                                    {group.codes.map((c) => (
                                      <option key={c.code_digits} value={c.code_digits}>
                                        {formatCodeOptionLabel(defaultForYear(c, year), isAr)}
                                      </option>
                                    ))}
                                  </optgroup>
                                ))}
                              </select>
                              <div className="portfolio-cn-meta">
                                <span
                                  className={
                                    line.code.egypt_specific
                                      ? 'tl-pill tl-pill-emerald'
                                      : 'tl-pill tl-pill-amber'
                                  }
                                >
                                  {line.code.egypt_specific ? t.tableEgypt : t.tableGlobal}
                                </span>
                                <span className="portfolio-meta-text">
                                  {line.code.sector}
                                </span>
                                <span className="portfolio-meta-text mono">
                                  <bdi dir="ltr">Base {line.code.total} tCO2e/t</bdi>
                                </span>
                              </div>
                            </td>
                            <td className="portfolio-cell-tonnes">
                              <label className="portfolio-sr-only" htmlFor={`pf-tonnes-${line.id}`}>
                                {isAr
                                  ? `الأطنان السنوية للبند ${line.lineNumber}`
                                  : `Annual export tonnes for line ${line.lineNumber}`}
                              </label>
                              <input
                                id={`pf-tonnes-${line.id}`}
                                className="tl-input mono portfolio-tonnes-input"
                                type="number"
                                min="0"
                                step="500"
                                value={line.tonnes}
                                onChange={(e) =>
                                  handlePortfolioTonnesChange(line.id, e.target.value)
                                }
                              />
                            </td>
                            <td className="portfolio-cell-actual">
                              <label className="portfolio-sr-only" htmlFor={`pf-actual-${line.id}`}>
                                {isAr
                                  ? `كثافة المقارنة للبند ${line.lineNumber}`
                                  : `Comparison intensity for line ${line.lineNumber}`}
                              </label>
                              <input
                                id={`pf-actual-${line.id}`}
                                className="tl-input mono portfolio-actual-input"
                                type="number"
                                min="0"
                                max="50"
                                step="0.05"
                                placeholder={String(line.code.total)}
                                value={line.actualIntensity}
                                onChange={(e) =>
                                  handlePortfolioActualChange(line.id, e.target.value)
                                }
                              />
                            </td>
                            <td className="mono">
                              <div>
                                <bdi dir="ltr">
                                  {line.current.effectiveIntensity} tCO2e/t
                                </bdi>
                              </div>
                              <div className="portfolio-sub-num">
                                <bdi dir="ltr">+{Math.round(line.current.markup * 100)}%</bdi>
                              </div>
                            </td>
                            <td className="mono">
                              <div className="portfolio-val-strong">
                                <bdi dir="ltr">
                                  EUR {Math.round(line.current.liabilityEur).toLocaleString('en-GB')}
                                </bdi>
                              </div>
                              <div className="portfolio-sub-num">
                                {isAr ? 'مقارنة ' : 'Comparison '}
                                <bdi dir="ltr">
                                  EUR{' '}
                                  {Math.round(line.current.verifiedActualsEur).toLocaleString(
                                    'en-GB'
                                  )}
                                </bdi>
                              </div>
                            </td>
                            <td className="mono">
                              <span className="portfolio-val-emerald">
                                <bdi dir="ltr">
                                  EUR{' '}
                                  {Math.round(line.current.avoidablePenaltyEur).toLocaleString(
                                    'en-GB'
                                  )}
                                </bdi>
                              </span>
                            </td>
                            <td className="mono">
                              <span className="portfolio-val-amber">
                                <bdi dir="ltr">
                                  EUR {Math.round(line.lineCumSavingsEur).toLocaleString('en-GB')}
                                </bdi>
                              </span>
                            </td>
                            <td className="portfolio-cell-action tl-no-print">
                              <button
                                type="button"
                                className="portfolio-remove-btn"
                                onClick={() => handleRemovePortfolioRow(line.id)}
                                disabled={portfolioRows.length <= 1}
                                aria-label={
                                  isAr
                                    ? `حذف البند الجمركي ${line.code.cn_code}`
                                    : `Remove CN line ${line.code.cn_code}`
                                }
                              >
                                <Trash2 size={16} aria-hidden="true" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="portfolio-total-row">
                          <td>
                            <strong>
                              {isAr ? (
                                <>
                                  إجمالي المحفظة (<bdi dir="ltr">{portfolioSummary.lines.length}</bdi>{' '}
                                  بنود)
                                </>
                              ) : (
                                <>
                                  Portfolio Total (
                                  <bdi dir="ltr">{portfolioSummary.lines.length}</bdi> lines)
                                </>
                              )}
                            </strong>
                          </td>
                          <td className="mono">
                            <strong>
                              <bdi dir="ltr">
                                {Math.round(portfolioSummary.totalTonnes).toLocaleString('en-GB')} t
                              </bdi>
                            </strong>
                          </td>
                          <td className="mono">
                            <span className="portfolio-meta-text">
                              {portfolioSummary.hasAnyCustomActual
                                ? isAr
                                  ? 'مخصص'
                                  : 'Custom'
                                : isAr
                                  ? 'أساس'
                                  : 'Base'}
                            </span>
                          </td>
                          <td className="mono">
                            <bdi dir="ltr">
                              {((CBAM_PHASE_IN[year] ?? 0.025) * 100).toFixed(1)}%
                            </bdi>
                          </td>
                          <td className="mono">
                            <div className="portfolio-val-strong">
                              <bdi dir="ltr">
                                EUR{' '}
                                {Math.round(portfolioSummary.selectedDefaultEur).toLocaleString(
                                  'en-GB'
                                )}
                              </bdi>
                            </div>
                            <div className="portfolio-sub-num">
                              {isAr ? 'مقارنة ' : 'Comparison '}
                              <bdi dir="ltr">
                                EUR{' '}
                                {Math.round(portfolioSummary.selectedActualsEur).toLocaleString(
                                  'en-GB'
                                )}
                              </bdi>
                            </div>
                          </td>
                          <td className="mono">
                            <span className="portfolio-val-emerald">
                              <bdi dir="ltr">
                                EUR{' '}
                                {Math.round(portfolioSummary.selectedPenaltyEur).toLocaleString(
                                  'en-GB'
                                )}
                              </bdi>
                            </span>
                          </td>
                          <td className="mono">
                            <span className="portfolio-val-amber">
                              <bdi dir="ltr">
                                EUR{' '}
                                {Math.round(portfolioSummary.cumulativeSavingsEur).toLocaleString(
                                  'en-GB'
                                )}
                              </bdi>
                            </span>
                          </td>
                          <td className="tl-no-print" />
                        </tr>
                      </tfoot>
                    </table>
                  </div>

                  <p className="portfolio-footnote">
                    {isAr
                      ? 'ترك الكثافة فارغة يقارن بالقيمة الأساسية دون إضافة مع ثبات الخصم.'
                      : 'Leave intensity blank to compare with the unmarked base at the same deduction. These estimates are for screening only.'}
                  </p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'grid' && (
            <div className="tl-card">
              <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-6)', alignItems: 'end' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="grid-mwh">
                    {t.gridMwhLabel}
                  </label>
                  <Quantity id="grid-mwh" value={gridMwh} onChange={setGridMwh} />
                </div>
                <div className="tl-kpi-cell">
                  <span className="tl-stat-label">{t.gridSpreadLabel}</span>
                  <span className="tl-stat-num tl-stat-num--amber">
                    <bdi dir="ltr">+46.7%</bdi>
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
                        <td>{row.boundary} · <bdi dir="ltr">{row.gases === 'CO2_only' ? 'CO₂' : 'CO₂e'}</bdi></td>
                        <td className="mono">
                          <bdi dir="ltr">{row.g_per_kwh.toFixed(2)}</bdi>
                        </td>
                        <td className="mono">
                          <bdi dir="ltr">
                            {(row.t_per_mwh * gridMwh).toLocaleString('en-GB', { maximumFractionDigits: 3 })}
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
                    onChange={(e) => { setRegQuery(e.target.value); setRegPage(0); }}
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
                    onChange={(e) => { setRegFilter(e.target.value); setRegPage(0); }}
                  >
                    <option value="all">{t.regOptAll}</option>
                    <option value="verified">{t.regOptVerified(verifiedCount)}</option>
                    <option value="indexed">{t.regOptIndexed(149 - verifiedCount)}</option>
                  </select>
                </div>
              </div>

              <div className="tl-actions" style={{ marginBlock: '1rem' }} id="reg-pages">
                <span role="status">{isAr ? 'الوثائق المطابقة' : 'Matching documents'} <bdi dir="ltr">
                  {filteredRegs.length ? `${firstRecord + 1}–${firstRecord + shownRegs.length} / ${filteredRegs.length}` : '0'}
                </bdi></span>
                {filteredRegs.length > pageSize && <>
                  <button type="button" className="tl-btn tl-btn-secondary" disabled={!regPage}
                    onClick={() => setRegPage(p => p - 1)}>{isAr ? 'السابق' : 'Previous'}</button>
                  <button type="button" className="tl-btn tl-btn-secondary" disabled={firstRecord + pageSize >= filteredRegs.length}
                    onClick={() => setRegPage(p => p + 1)}>{isAr ? 'التالي' : 'Next'}</button>
                </>}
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
                    {!filteredRegs.length && <tr><td colSpan={4} role="status">
                      {isAr ? 'لا توجد وثائق مطابقة. جرّب سنة أخرى أو غيّر حالة التحقق.' : 'No matching documents. Try a different year or verification status.'}
                    </td></tr>}
                    {shownRegs.map((doc) => {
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
                {isAr ? 'يشمل ملف CSV جميع النتائج المطابقة. للاستعلام البرمجي جرّب ' : 'The CSV includes all matching documents. For API access, try '}
                <a href={localizeRoute(ROUTES.docs, lang) + '?endpoint=%2Fapi%2Fv1%2Fregulations#builder'}>
                  <bdi dir="ltr">GET /api/v1/regulations</bdi>
                </a>
              </p>
            </div>
          )}
          </div>
          <DataAccess lang={lang} area={activeTab === 'cbam' && cbamMode === 'portfolio' ? 'portfolio' : activeTab} />
        </div>
      </section>

      <section className="tl-section-tight" aria-labelledby="proof-gallery-heading">
        <div className="tl-container">
          <div className="tl-thesis-spread">
            <div className="tl-thesis-copy">
              <div>
                <h2 id="proof-gallery-heading">{t.proofTitle}</h2>
                <p className="tl-editorial-lead">{t.proofLead}</p>
              </div>

              <div className="tl-thesis-stats">
                <div className="tl-thesis-stat-block">
                  <span className="tl-thesis-stat-giant">
                    <bdi dir="ltr">+46.7%</bdi>
                  </span>
                  <span className="tl-thesis-stat-caption">
                    {isAr
                      ? 'فارق نطاق القياس بين تقدير Ember لدورة الحياة (558.91 جم/ك.و.س) وتقرير EEHC الرسمي للانبعاثات المباشرة (380.86 جم/ك.و.س).'
                      : 'How much higher Ember’s 2025 lifecycle estimate (558.91 gCO2e/kWh) is than EEHC’s official 2024/25 figure for direct generation (380.86 gCO2/kWh). The two measure different boundaries.'}
                  </span>
                </div>
                <div className="tl-thesis-stat-block">
                  <span className="tl-thesis-stat-giant tl-thesis-stat-giant--emerald">
                <bdi dir="ltr">1.3299</bdi>
                  </span>
                  <span className="tl-thesis-stat-caption">
                    {isAr
                  ? 'طن مكافئ للطن خصم التخصيص المجاني لحديد التسليح في 2026. المعيار 1.364 مضروباً في 97.5% لفئة 7214 20 00.'
                  : 'tCO2e/t deducted as free allocation for rebar (CN 7214 20 00) in 2026: the default benchmark of 1.364 times the 97.5% CBAM factor.'}
                  </span>
                </div>
              </div>

              <blockquote className="tl-editorial-quote">
                {isAr
                  ? 'عندما تفترق التقديرات العالمية لدورة الحياة عن التقارير الوطنية للانبعاثات المباشرة بنحو النصف، وتتصاعد علاوات CBAM القانونية على المعاملات الافتراضية من +10% (2026) إلى +20% (2027) ثم +30% (2028 وما بعدها)، تدفع الصناعة الصاعدة ثمن غياب السجلات الأولية لا ثمن الكربون الفعلي.'
                  : 'Global estimates for Egypt’s grid run nearly half above the official figure, and the EU’s default mark-ups rise from 10% in 2026 to 20% in 2027 and 30% from 2028. An exporter without its own records pays for that gap, not for its actual carbon.'}
                <cite className="tl-editorial-quote-cite">
                  {isAr
                    ? 'مرجعية ثابت لابز | تقرير الشركة القابضة 2024/25 وجداول المفوضية الأوروبية'
                    : 'Thabit Labs | Sources: EEHC 2024/25 annual report and EU Commission default tables'}
                </cite>
              </blockquote>

              <div className="tl-actions">
                <AstryxButton
                  variant="secondary"
                  href={localizeRoute(ROUTES.about, lang)}
                  label={isAr ? 'كيف نعمل' : 'How we work'}
                />
                <AstryxButton
                  variant="ghost"
                  href={localizeRoute(ROUTES.methodology, lang)}
                  label={isAr ? 'اقرأ المنهجية' : 'Read the method'}
                />
              </div>
            </div>

            <div className="tl-thesis-media">
              <div className="tl-thesis-plate">
                <img
                  src="/about-heliostat.webp"
                  alt={
                    isAr
                      ? 'دراسة معمارية لهليوستات معايرة الإشعاع الشمسي في ثابت لابز'
                      : 'Architectural heliostat solar calibration study for Thabit Labs'
                  }
                  width="1280"
                  height="800"
                  loading="lazy"
                />
                <div className="tl-thesis-plate-overlay">
                  <AstryxBadge
                    tone="amber"
                    label={isAr ? 'مقارنة الشبكة' : 'Grid comparison'}
                  />
                  <span className="mono">
                    <bdi dir="ltr">EEHC 380.86 vs Ember 558.91</bdi>
                  </span>
                </div>
              </div>

              <div className="tl-thesis-subplates">
                <a
                  href={localizeRoute(ROUTES.sectorGrid, lang)}
                  className="tl-thesis-subcard"
                >
                  <div className="tl-thesis-subcard-media">
                    <img
                      src="/bento-grid.webp"
                      alt={t.proofGridTitle}
                      width="1280"
                      height="720"
                      loading="lazy"
                    />
                  </div>
                  <div className="tl-thesis-subcard-body">
                    <h3>{t.proofGridTitle}</h3>
                    <div className="tl-thesis-subcard-meta">
                      <span className="proof-editorial-stat--emerald">
                        <bdi dir="ltr">380.86 gCO2/kWh</bdi>
                      </span>
                      <span>{t.proofGridCta}</span>
                    </div>
                  </div>
                </a>

                <a
                  href={localizeRoute(ROUTES.sectorSteel, lang)}
                  className="tl-thesis-subcard"
                >
                  <div className="tl-thesis-subcard-media">
                    <img
                      src="/bento-industry.webp"
                      alt={t.proofIndustryTitle}
                      width="1280"
                      height="720"
                      loading="lazy"
                    />
                  </div>
                  <div className="tl-thesis-subcard-body">
                    <h3>{t.proofIndustryTitle}</h3>
                    <div className="tl-thesis-subcard-meta">
                      <span>
                        <bdi dir="ltr">CN 7214 20 00 · 2026 3.996 · 2027 0.725 tCO₂e/t</bdi>
                      </span>
                      <span>{t.proofIndustryCta}</span>
                    </div>
                  </div>
                </a>
              </div>
            </div>
          </div>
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
                  {hub.href === ROUTES.methodology ? (isAr ? 'راجع المثال' : 'Check the example')
                    : hub.href === ROUTES.sectorGrid ? (isAr ? 'قارن المعاملات' : 'Compare factors') : t.hubCta}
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
                href={localizeRoute(ROUTES.contact, lang) + "?topic=pro#enquiry-builder"}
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
                href={localizeRoute(ROUTES.contact, lang) + "?topic=enterprise#enquiry-builder"}
                label={t.tierEntCta}
              />
            </div>
          </div>
          <details id="planned-markets" className="tl-roadmap-details">
            <summary>{isAr ? 'الأسواق المخطّط إضافتها في 2027 و2028' : 'Planned markets for 2027 and 2028'}</summary>
          <div className="tl-corridor-roadmap" aria-label={isAr ? 'خارطة طريق الممرات التجارية 2027 إلى 2028' : '2027 to 2028 Corridor Roadmap'}>
            <div className="tl-corridor-head">
              <strong>{isAr ? 'خارطة طريق الممرات التصديرية (2027 إلى 2028)' : '2027 to 2028 Emerging Corridor Roadmap'}</strong>
              <span>{isAr ? 'نفس معيار SHA-256 وواجهة Edge API عبر خمسة ممرات عالية التعرض لآلية CBAM' : 'Identical SHA-256 verification and Edge API schema across five high-exposure EU CBAM corridors'}</span>
            </div>
            <div className="tl-corridor-grid">
              {[
                { num: '01', nameEn: 'Egypt', nameAr: 'مصر', statusEn: 'Live Now', statusAr: 'متاح الآن', live: true, detailEn: '260 CN codes, 17 grid series, 149 decrees', detailAr: '260 كوداً، 17 سلسلة شبكة، 149 قراراً' },
                { num: '02', nameEn: 'Turkey', nameAr: 'تركيا', statusEn: 'Q2/Q3 2027', statusAr: 'الربع 2/3 2027', live: false, detailEn: 'EUR 10.83B CBAM, ETKB 427/433/462, TR ETS', detailAr: '10.83 مليار يورو، معاملات ETKB الرسمية' },
                { num: '03', nameEn: 'Morocco', nameAr: 'المغرب', statusEn: 'Q3 2027', statusAr: 'الربع 3 2027', live: false, detailEn: 'EUR 1.00B CBAM, CN 3105 fertilisers, ONEE', detailAr: 'مليار يورو، أسمدة CN 3105 وبيانات ONEE' },
                { num: '04', nameEn: 'GCC (UAE / KSA)', nameAr: 'الخليج (الإمارات والسعودية)', statusEn: 'Q4 2027', statusAr: 'الربع 4 2027', live: false, detailEn: 'DEWA 383.3, KSA DNA 568 vs 676 proxy', detailAr: 'DEWA 383.3 ومقارنة الشبكة السعودية' },
                { num: '05', nameEn: 'India', nameAr: 'الهند', statusEn: 'Q1 2028', statusAr: 'الربع 1 2028', live: false, detailEn: 'USD 4.5B steel, CEA v20/v22, CPP boundary', detailAr: '4.5 مليار دولار صلب، قاعدة CEA الرسمية' },
              ].map((c) => (
                <div key={c.num} className={`tl-corridor-item${c.live ? ' tl-corridor-item--live' : ''}`}>
                  <div className="tl-corridor-top">
                    <span className="mono"><bdi dir="ltr">{c.num}</bdi></span>
                    <span className={`tl-corridor-pill${c.live ? ' tl-corridor-pill--live' : ''}`}>{isAr ? c.statusAr : c.statusEn}</span>
                  </div>
                  <strong>{isAr ? c.nameAr : c.nameEn}</strong>
                  <span>{isAr ? c.detailAr : c.detailEn}</span>
                </div>
              ))}
            </div>
          </div>
          </details>
          <p className="tl-body-muted" style={{ marginBlockStart: 'var(--space-5)', marginBlockEnd: 0, fontSize: '0.875rem' }}>
            {isAr ? (
              <>
                تشمل جميع باقات <bdi dir="ltr">Pro</bdi> السنوية سياسة استرداد خلال 14 يوماً قبل التحميل المجمع (<a href={localizeRoute(ROUTES.refund, lang)}>سياسة الاسترداد</a>). للاستفسار المباشر أو طلب مفتاح تجربة مخصص:{' '}
                <a href="mailto:contact@thabitlabs.com"><bdi dir="ltr">contact@thabitlabs.com</bdi></a>.
              </>
            ) : (
              <>
                All annual Pro licences carry a 14-day pre-export refund guarantee (<a href={localizeRoute(ROUTES.refund, lang)}>Refund Policy</a>). Direct commercial and sandbox API enquiries:{' '}
                <a href="mailto:contact@thabitlabs.com">contact@thabitlabs.com</a>.
              </>
            )}
          </p>
        </div>
      </section>
    </>
  );
}
