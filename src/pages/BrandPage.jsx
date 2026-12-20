import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  XCircle,
} from 'lucide-react';
import {
  AstryxBreadcrumbs,
  AstryxButton,
} from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';

const SYMBOL_MODES = [
  { id: 'obsidian', labelEn: 'Obsidian', labelAr: 'أوبسيديان' },
  { id: 'sandstone', labelEn: 'Sandstone', labelAr: 'الحجر الرملي' },
  { id: 'mono', labelEn: 'Monochrome', labelAr: 'أحادي اللون' },
  { id: 'arabic', labelEn: 'Arabic Lockup', labelAr: 'الشعار العربي' },
];

const PRESS_SVGS = [
  {
    href: '/brand/thabit-symbol-dark.svg',
    file: 'thabit-symbol-dark.svg',
    labelEn: 'Symbol (Dark SVG)',
    labelAr: 'الرمز (نسخة داكنة SVG)',
  },
  {
    href: '/brand/thabit-symbol-light.svg',
    file: 'thabit-symbol-light.svg',
    labelEn: 'Symbol (Light SVG)',
    labelAr: 'الرمز (نسخة فاتحة SVG)',
  },
  {
    href: '/brand/thabit-lockup-en.svg',
    file: 'thabit-lockup-en.svg',
    labelEn: 'English Lockup SVG',
    labelAr: 'الشعار الإنجليزي SVG',
  },
  {
    href: '/brand/thabit-lockup-ar.svg',
    file: 'thabit-lockup-ar.svg',
    labelEn: 'Arabic RTL Lockup SVG',
    labelAr: 'الشعار العربي RTL SVG',
  },
];

const SWATCHES = [
  {
    id: 'obsidian',
    nameEn: 'Obsidian Void',
    nameAr: 'فراغ الأوبسيديان',
    hex: '#05070A',
    cssVar: '--bg',
    chipMod: 'obsidian',
    roleEn: 'Primary dark observatory canvas and favicon ground',
    roleAr: 'خلفية المرصد الداكنة الأساسية وأرضية الشعار',
  },
  {
    id: 'basalt',
    nameEn: 'Basalt Surface',
    nameAr: 'سطح البازلت',
    hex: '#0F151E',
    cssVar: '--surface',
    chipMod: 'basalt',
    roleEn: 'Raised panel, data table, and architectural card plane',
    roleAr: 'أسطح البطاقات المرتفعة وجداول البيانات',
  },
  {
    id: 'sandstone',
    nameEn: 'Warm Sandstone',
    nameAr: 'الحجر الرملي الدافئ',
    hex: '#F6F3EC',
    cssVar: '--bg (light)',
    chipMod: 'sandstone',
    roleEn: 'Daylight reading paper and print brand book ground',
    roleAr: 'أرضية الوضع النهاري والنسخ المطبوعة الرسمية',
  },
  {
    id: 'brass',
    nameEn: 'Calibrated Brass',
    nameAr: 'النحاس المعاير',
    hex: '#E5A93C',
    cssVar: '--amber',
    chipMod: 'brass',
    roleEn: 'Primary meridian slit, lintel crest, and interactive focus',
    roleAr: 'خط الزوال المركزي والعتبة العلوية وعناصر التركيز',
  },
  {
    id: 'brass-deep',
    nameEn: 'Deep Brass',
    nameAr: 'النحاس العميق',
    hex: '#9E6307',
    cssVar: '--amber (light)',
    chipMod: 'brass-deep',
    roleEn: 'Light-mode high-contrast brass (WCAG AA >= 5.2:1)',
    roleAr: 'نحاس الوضع النهاري عالي التباين لمعيار WCAG AA',
  },
  {
    id: 'emerald',
    nameEn: 'Verified Emerald',
    nameAr: 'الزمرد الموثق',
    hex: '#1BC47D',
    cssVar: '--emerald',
    chipMod: 'emerald',
    roleEn: 'Verified primary-source status and avoided CBAM penalties',
    roleAr: 'حالة التوثيق الأولي والوفورات المؤكدة في CBAM',
  },
];

const TYPE_SPECIMENS = [
  {
    id: 'display',
    family: 'Space Grotesk',
    roleEn: 'Architectural Display & Monumental Numerals',
    roleAr: 'العناوين المعمارية والأرقام الرئيسية',
    weights: '500 / 600 / 700',
    sampleClass: 'brand-type-sample--display',
    sample: 'Fixed truth for emerging industry. +47.9%',
    dir: 'ltr',
  },
  {
    id: 'editorial',
    family: 'Newsreader (Roman Only)',
    roleEn: 'Editorial Monograph Pull-Quotes & Thesis Leads',
    roleAr: 'الاقتباسات التحريرية والمقدمات التفسيرية (روماني فقط)',
    weights: '400 / 500 (normal)',
    sampleClass: 'brand-type-sample--editorial',
    sample: 'A fixed primary-source meridian turns regulatory exposure into checkable arithmetic.',
    dir: 'ltr',
  },
  {
    id: 'body',
    family: 'Plus Jakarta Sans',
    roleEn: 'Interface Controls, Tables & Documentation Prose',
    roleAr: 'عناصر الواجهة والجداول ونصوص التوثيق الإنجليزية',
    weights: '400 / 500 / 600 / 700',
    sampleClass: 'brand-type-sample--body',
    sample: '260 EU CBAM CN codes, 17 reconciled Egypt electricity grid factors, and 149 EgyptERA circulars delivered with SHA-256 verification.',
    dir: 'ltr',
  },
  {
    id: 'mono',
    family: 'JetBrains Mono',
    roleEn: 'Tabular Telemetry, CN Codes & SHA-256 Digests',
    roleAr: 'القياس الرقمي والأكواد الجمركية وبصمات SHA-256',
    weights: '400 / 500 / 600 (tabular-nums)',
    sampleClass: 'brand-type-sample--mono',
    sample: 'CN 7214 20 00 | 3.996 tCO2e/t | EEHC 380.86 gCO2/kWh | EUR 436,064',
    dir: 'ltr',
  },
  {
    id: 'arabic',
    family: 'IBM Plex Sans Arabic',
    roleEn: 'Arabic RTL Headlines, Tables & Wordmark (letter-spacing: 0)',
    roleAr: 'العناوين والجداول والشعار العربي (تباعد أحرف 0 دون تطويل)',
    weights: '400 / 500 / 600 / 700',
    sampleClass: 'brand-type-sample--arabic',
    sample: 'ثابت لابز: الحقيقة الثابتة للصناعة الصاعدة وبنية بيانات التمويل المناخي.',
    dir: 'rtl',
    lang: 'ar',
  },
];

const PHOTO_PLATES = [
  {
    src: '/about-observatory.webp',
    wide: true,
    titleEn: 'Plate 01: Twilight Basalt Observatory',
    titleAr: 'لوحة 01: مرصد البازلت عند الغسق',
    meta: 'about-observatory.webp | Monograph Hero',
    altEn: 'Twilight basalt and calibrated brass architectural observatory plate',
    altAr: 'مرصد معماري من البازلت والنحاس المعاير عند الغسق',
  },
  {
    src: '/about-heliostat.webp',
    wide: false,
    titleEn: 'Plate 02: Desert Solar Heliostat',
    titleAr: 'لوحة 02: مصفوفة المرايا الشمسية',
    meta: 'about-heliostat.webp | Grid Spread',
    altEn: 'Desert solar heliostat mirrors architectural study',
    altAr: 'دراسة معمارية لمرايا الطاقة الشمسية في الصحراء',
  },
  {
    src: '/hero-visual.webp',
    wide: false,
    titleEn: 'Plate 03: Meridian Industrial Horizon',
    titleAr: 'لوحة 03: الأفق الصناعي لخط الزوال',
    meta: 'hero-visual.webp | Platform Hero',
    altEn: 'Twilight industrial energy infrastructure horizon plate',
    altAr: 'منظر معماري للبنية التحتية للطاقة والصناعة عند الغسق',
  },
  {
    src: '/bento-grid.webp',
    wide: false,
    titleEn: 'Plate 04: High-Voltage Transmission Corridor',
    titleAr: 'لوحة 04: ممر نقل الجهد العالي',
    meta: 'bento-grid.webp | Grid Intelligence',
    altEn: 'High-voltage electricity transmission corridor at dusk',
    altAr: 'ممر نقل الكهرباء عالي الجهد عند الغسق',
  },
  {
    src: '/bento-industry.webp',
    wide: false,
    titleEn: 'Plate 05: Heavy Industrial Silhouette',
    titleAr: 'لوحة 05: الكتلة الصناعية الثقيلة',
    meta: 'bento-industry.webp | CBAM Sectors',
    altEn: 'Heavy steel and industrial silhouette under twilight sky',
    altAr: 'مشهد معماري لصناعات الحديد الثقيلة تحت سماء الغسق',
  },
];

const DO_RULES = [
  {
    en: 'Preserve the exact 64x64 Split-Meridian Monolith geometry and at least 0.25x clearspace on every side.',
    ar: 'حافظ على هندسة شعار خط الزوال الثابت (64x64) وهامش أمان لا يقل عن ربع عرض الرمز من كل جهة.',
  },
  {
    en: 'Use British spelling, exact primary-source citations, tabular numerals, and colons or commas instead of long dashes.',
    ar: 'التزم بالتهجئة البريطانية والاستشهاد بالمصادر الأولية والأرقام الجدولية مع تجنب الشرطات الطويلة.',
  },
  {
    en: 'Set Newsreader strictly in roman 400 or 500 weight and enforce letter-spacing: 0 on all Arabic typography.',
    ar: 'استخدم خط Newsreader بالنمط الروماني فقط (400 أو 500) مع تباعد أحرف صفري كامل لجميع النصوص العربية.',
  },
  {
    en: 'Keep architectural photography and single-stroke Hairline instruments on separate dedicated planes.',
    ar: 'افصل التصوير المعماري عن رسومات Hairline أحادية الخط في مستويات مستقلة دون تراكب.',
  },
];

const DONT_RULES = [
  {
    en: 'Never rotate, stretch, drop-shadow, apply neon glows, or separate the brass sun-slit from the top lintel.',
    ar: 'لا تدوّر الشعار أو تمطّه أو تضف إليه ظلالاً أو توهجاً نيونياً أو تفصل الخط النحاسي المركزي عن العتبة العلوية.',
  },
  {
    en: 'Never place italic styling inside headings, gradient text fills, emoji UI icons, or pulsing status badges.',
    ar: 'لا تستخدم الخط المائل داخل العناوين أو تدرجات النص اللونية أو الرموز التعبيرية في عناصر الواجهة.',
  },
  {
    en: 'Never use em dashes, en dashes, Arabic tatweel elongation, or promotional clichés in product copy.',
    ar: 'لا تستخدم الشرطات الطويلة أو المتوسطة أو التطويل العربي أو العبارات التسويقية المبالغ فيها.',
  },
  {
    en: 'Never use stock handshake photography, sci-fi globes, or unverified proxy numbers without boundary disclosure.',
    ar: 'لا تستخدم صور المصافحات التجارية الجاهزة أو الأرقام البديلة دون الإفصاح الكامل عن حدود القياس.',
  },
];

function SymbolSpecimen({ mode }) {
  const isSandstone = mode === 'sandstone';
  const isMono = mode === 'mono';
  const isArabic = mode === 'arabic';

  const tileFill = isSandstone
    ? 'var(--specimen-sandstone)'
    : isMono
    ? 'var(--bg)'
    : 'var(--specimen-obsidian)';
  const brassFill = isSandstone
    ? 'var(--specimen-brass-deep)'
    : isMono
    ? 'var(--ink)'
    : 'var(--specimen-brass)';
  const flankFill = isSandstone
    ? 'var(--specimen-flank-light)'
    : isMono
    ? 'var(--subtle)'
    : 'var(--specimen-flank-dark)';
  const tileStroke = isSandstone
    ? 'var(--specimen-brass-deep)'
    : isMono
    ? 'var(--line-strong)'
    : 'var(--amber-border)';

  if (isArabic) {
    return (
      <svg
        viewBox="0 0 360 120"
        width="360"
        height="120"
        role="img"
        aria-label="ثابت لابز الشعار العربي الرسمي على شبكة الإنشاء"
        style={{ width: '100%', maxWidth: '420px', height: 'auto' }}
      >
        <line x1="20" y1="24" x2="340" y2="24" stroke="var(--grid-line-accent)" strokeWidth="1" strokeDasharray="4 4" />
        <line x1="20" y1="96" x2="340" y2="96" stroke="var(--grid-line-accent)" strokeWidth="1" strokeDasharray="4 4" />
        <line x1="256" y1="12" x2="256" y2="108" stroke="var(--grid-line-accent)" strokeWidth="1" strokeDasharray="4 4" />
        <g transform="translate(272, 28)">
          <rect width="64" height="64" rx="14" fill="var(--specimen-obsidian)" stroke="var(--amber-border)" strokeWidth="1.5" />
          <rect x="13" y="13" width="38" height="8" rx="1.5" fill="var(--specimen-brass)" />
          <path d="M13 25 H26 V51 H15 C13.9 51 13 50.1 13 49 Z" fill="var(--specimen-flank-dark)" />
          <path d="M38 25 H51 V49 C51 50.1 50.1 51 49 51 H38 Z" fill="var(--specimen-flank-dark)" />
          <rect x="29.5" y="21" width="5" height="30" rx="1.2" fill="var(--specimen-brass)" />
        </g>
        <text
          x="244"
          y="58"
          textAnchor="end"
          direction="rtl"
          fill="var(--specimen-ink-light)"
          fontFamily="IBM Plex Sans Arabic, sans-serif"
          fontWeight="700"
          fontSize="26"
          letterSpacing="0"
        >
          ثابت لابز
        </text>
        <text
          x="244"
          y="80"
          textAnchor="end"
          direction="rtl"
          fill="var(--specimen-brass)"
          fontFamily="IBM Plex Sans Arabic, sans-serif"
          fontWeight="500"
          fontSize="12"
          letterSpacing="0"
        >
          البنية التحتية لبيانات التمويل المناخي
        </text>
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 224 176"
      width="224"
      height="176"
      role="img"
      aria-label="Thabit Labs Split-Meridian Monolith 64x64 construction blueprint"
      style={{ width: '100%', maxWidth: '280px', height: 'auto' }}
    >
      {/* Clearspace & Meridian Axes */}
      <rect
        x="48"
        y="24"
        width="128"
        height="128"
        rx="28"
        fill="none"
        stroke="var(--grid-line-accent)"
        strokeWidth="1"
        strokeDasharray="4 4"
      />
      <line x1="112" y1="8" x2="112" y2="168" stroke="var(--grid-line-accent)" strokeWidth="1" strokeDasharray="3 3" />
      <line x1="24" y1="62" x2="200" y2="62" stroke="var(--grid-line-accent)" strokeWidth="1" strokeDasharray="3 3" />

      {/* Canonical 64x64 Split-Meridian Monolith scaled 1.5x (96x96) */}
      <g transform="translate(64, 40) scale(1.5)">
        <rect width="64" height="64" rx="14" fill={tileFill} stroke={tileStroke} strokeWidth="1.5" />
        <rect x="13" y="13" width="38" height="8" rx="1.5" fill={brassFill} />
        <path d="M13 25 H26 V51 H15 C13.9 51 13 50.1 13 49 Z" fill={flankFill} />
        <path d="M38 25 H51 V49 C51 50.1 50.1 51 49 51 H38 Z" fill={flankFill} />
        <rect x="29.5" y="21" width="5" height="30" rx="1.2" fill={brassFill} />
      </g>

      {/* Blueprint labels */}
      <text
        x="112"
        y="16"
        textAnchor="middle"
        fill="var(--muted)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="9"
      >
        MERIDIAN AXIS 32u
      </text>
      <text
        x="112"
        y="170"
        textAnchor="middle"
        fill="var(--muted)"
        fontFamily="JetBrains Mono, monospace"
        fontSize="9"
      >
        TILE 64u x 64u | CLEARSPACE 16u
      </text>
    </svg>
  );
}

export default function BrandPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const [symbolMode, setSymbolMode] = useState('obsidian');
  const [copiedId, setCopiedId] = useState(null);

  const breadcrumbs = [
    { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
    { label: isAr ? 'عن ثابت لابز' : 'About', href: localizeRoute(ROUTES.about, lang) },
    { label: isAr ? 'الهوية البصرية' : 'Brand System', current: true },
  ];

  async function handleCopySwatch(swatch) {
    const payload = `${swatch.hex} (${swatch.cssVar})`;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(payload);
      }
    } catch {
      // Clipboard fallback ignored cleanly in restricted contexts
    }
    setCopiedId(swatch.id);
    if (typeof window !== 'undefined') {
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === swatch.id ? null : prev));
      }, 2200);
    }
  }

  const canvasClass =
    symbolMode === 'sandstone'
      ? 'brand-grid-canvas brand-grid-canvas--sandstone'
      : symbolMode === 'mono'
      ? 'brand-grid-canvas brand-grid-canvas--mono'
      : 'brand-grid-canvas';

  return (
    <div className="tl-page">
      {/* Header Intro */}
      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <AstryxBreadcrumbs items={breadcrumbs} />
          <div className="tl-section-head">
            <h1 className="tl-h1">
              {isAr ? 'خط الزوال الثابت: نظام الهوية البصرية' : 'The Fixed Meridian: Brand Identity System'}
            </h1>
            <p className="tl-editorial-lead">
              {isAr
                ? 'النظام البصري الرسمي والملفات الصحفية لشركة ثابت لابز: رمز خط الزوال، لوحة الأوبسيديان والنحاس، والطباعة ثنائية اللغة.'
                : 'Canonical mark geometry, colour tokens, press SVGs, and bilingual typography for Thabit Labs.'}
            </p>
          </div>
        </div>
      </section>

      {/* 01 · The Fixed Meridian */}
      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">01</span>{' '}
              {isAr ? 'خط الزوال الثابت وأصل التسمية' : 'The Fixed Meridian'}
            </h2>
          </div>

          <div className="tl-grid-2">
            <div className="mono-etymology">
              <div className="mono-etymology-term">
                {isAr
                  ? 'ثابت (Thabit): الثبات المعاير أمام انجراف البيانات'
                  : 'ثابت (Thabit): calibrated permanence against data drift'}
              </div>
              <p className="mono-etymology-body">
                {isAr
                  ? 'يعبّر اسم ثابت لابز عن الجذر العربي «ثابت»: النقطة الفلكية والمعمارية التي يُقاس إليها كل متغير. تستلهم الهوية البصرية مرصداً بازلتياً داكناً يقطعه خط زوال نحاسي دقيق، ليحيل مباشرة إلى المعايرة والمصدر الأولي والوضوح التحليلي.'
                  : 'Thabit Labs takes its name from the Arabic root thabit: fixed, calibrated, and holding its coordinates when estimates around it drift. The visual world pairs volcanic obsidian basalt with calibrated brass and warm sandstone paper.'}
              </p>
            </div>

            <div className="tl-card">
              <h3 className="tl-h3" style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'استقلال الهوية المؤسسية' : 'Commercial Identity Governance'}
              </h3>
              <p className="tl-body-muted" style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr
                  ? 'تحكم هذه الوثيقة جميع أسطح ثابت لابز التجارية: الموقع الإلكتروني، واجهات برمجة التطبيقات، بطاقات المشاركة الاجتماعية، الحزم الصحفية، والملفات البحثية.'
                  : 'This system governs every commercial surface of Thabit Labs LLC across web platforms, OpenAPI documentation, OG social cards, PDF prospectuses, and press materials.'}
              </p>
              <div className="tl-telemetry-strip" style={{ marginBlockStart: 'var(--space-4)' }}>
                <span className="tl-telemetry-item">
                  <span>{isAr ? 'الإصدار' : 'Edition'}</span>
                  <span className="tl-telemetry-val--amber">
                    <bdi dir="ltr">v1.0 (2026/27)</bdi>
                  </span>
                </span>
                <span className="tl-telemetry-item">
                  <span>{isAr ? 'النظام' : 'Architecture'}</span>
                  <span className="tl-telemetry-val">
                    <bdi dir="ltr">Token-Only CSS</bdi>
                  </span>
                </span>
                <span className="tl-telemetry-item">
                  <span>{isAr ? 'التباين' : 'Contrast'}</span>
                  <span className="tl-telemetry-val--emerald">
                    <bdi dir="ltr">WCAG 2.2 AA</bdi>
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 02 · Interactive Split-Meridian Symbol & Construction Grid */}
      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">02</span>{' '}
              {isAr ? 'شعار خط الزوال الثابت وشبكة الإنشاء' : 'Interactive Split-Meridian Symbol & Construction Grid'}
            </h2>
            <p className="tl-body-muted">
              {isAr
                ? 'بدّل بين أنماط العرض الرسمية لفحص هندسة الشعار (64x64) وتحميل ملفات SVG الصحفية الجاهزة.'
                : 'Switch finishes to inspect the canonical 64x64 Split-Meridian Monolith geometry across dark, light, monochrome, and Arabic RTL lockups, or download press-ready SVGs below.'}
            </p>
          </div>

          <div
            className="brand-grid-controls"
            role="group"
            aria-label={isAr ? 'اختر نمط عرض الشعار' : 'Select logo finish'}
          >
            <div className="portfolio-mode-switch">
              {SYMBOL_MODES.map((m) => {
                const active = symbolMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={active}
                    className={`portfolio-mode-btn${active ? ' is-active' : ''}`}
                    onClick={() => setSymbolMode(m.id)}
                  >
                    {isAr ? m.labelAr : m.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          <div className={canvasClass} data-symbol-mode={symbolMode}>
            <SymbolSpecimen mode={symbolMode} />
            <div className="brand-grid-stage-meta">
              <span>
                <bdi dir="ltr">Lintel: 38u x 8u</bdi>
              </span>
              <span>
                <bdi dir="ltr">Meridian Slit: 5u x 30u</bdi>
              </span>
              <span>
                <bdi dir="ltr">Flanks: 13u x 26u</bdi>
              </span>
              <span>
                <bdi dir="ltr">Min Print: 10mm</bdi>
              </span>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--space-3)',
              marginBlockStart: 'var(--space-5)',
            }}
          >
            {PRESS_SVGS.map((asset) => (
              <AstryxButton
                key={asset.file}
                variant="secondary"
                size="sm"
                href={asset.href}
                download={asset.file}
                icon={<Download size={15} aria-hidden="true" />}
              >
                {isAr ? asset.labelAr : asset.labelEn}
              </AstryxButton>
            ))}
          </div>
        </div>
      </section>

      {/* 03 · Interactive Colour Architecture */}
      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">03</span>{' '}
              {isAr ? 'معمارية الألوان التفاعلية' : 'Interactive Colour Architecture'}
            </h2>
            <p className="tl-body-muted">
              {isAr
                ? 'اضغط على أي بطاقة لون لنسخ رمز HEX واسم المتغير في CSS مباشرة.'
                : 'Click any calibrated colour swatch below to copy its HEX code and CSS custom property to your clipboard.'}
            </p>
          </div>

          <div className="brand-swatch-grid">
            {SWATCHES.map((swatch) => {
              const isCopied = copiedId === swatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  className="brand-swatch"
                  onClick={() => handleCopySwatch(swatch)}
                  aria-label={
                    isAr
                      ? `نسخ اللون ${swatch.nameAr} ${swatch.hex}`
                      : `Copy ${swatch.nameEn} ${swatch.hex} ${swatch.cssVar}`
                  }
                >
                  <span className={`brand-swatch-chip brand-swatch-chip--${swatch.chipMod}`}>
                    <span
                      className="mono"
                      role="status"
                      aria-live="polite"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 'var(--space-1)',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                      }}
                    >
                      {isCopied ? (
                        <>
                          <Check size={14} aria-hidden="true" />
                          <span>{isAr ? 'تم النسخ' : 'Copied'}</span>
                        </>
                      ) : (
                        <>
                          <Copy size={13} aria-hidden="true" />
                          <span>{isAr ? 'نسخ' : 'Copy'}</span>
                        </>
                      )}
                    </span>
                  </span>
                  <span className="brand-swatch-body">
                    <span className="brand-swatch-name">
                      {isAr ? swatch.nameAr : swatch.nameEn}
                    </span>
                    <span className="brand-swatch-meta">
                      <bdi dir="ltr">{swatch.hex}</bdi>
                      <bdi dir="ltr">{swatch.cssVar}</bdi>
                    </span>
                    <span className="brand-swatch-role">
                      {isAr ? swatch.roleAr : swatch.roleEn}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 04 · Bilingual Typography Specimen */}
      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">04</span>{' '}
              {isAr ? 'نماذج الطباعة ثنائية اللغة' : 'Bilingual Typography Specimen'}
            </h2>
            <p className="tl-body-muted">
              {isAr
                ? 'خمس عائلات خطوط معتمدة فقط، مع حظر الخط المائل في العناوين وإلزام التباعد الصفري للخط العربي.'
                : 'Five approved families across web and print: Space Grotesk, roman-only Newsreader, Plus Jakarta Sans, tabular JetBrains Mono, and zero-tracking IBM Plex Sans Arabic.'}
            </p>
          </div>

          <div className="brand-type-list">
            {TYPE_SPECIMENS.map((spec) => (
              <div key={spec.id} className="brand-type-row">
                <div className="brand-type-meta">
                  <div style={{ fontFamily: 'var(--font-display)', fontWeight: 600, color: 'var(--ink)' }}>
                    <bdi dir="ltr">{spec.family}</bdi>
                  </div>
                  <div style={{ fontSize: '0.875rem', color: 'var(--muted)' }}>
                    {isAr ? spec.roleAr : spec.roleEn}
                  </div>
                  <div className="mono" style={{ fontSize: '0.75rem', color: 'var(--subtle)' }}>
                    <bdi dir="ltr">{spec.weights}</bdi>
                  </div>
                </div>
                <div
                  className={`brand-type-sample ${spec.sampleClass}`}
                  dir={spec.dir}
                  lang={spec.lang}
                >
                  {spec.sample}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 05 · Architectural Photography & Hairline Grammar */}
      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">05</span>{' '}
              {isAr ? 'التصوير المعماري وقواعد رسوم Hairline' : 'Architectural Photography & Hairline Grammar'}
            </h2>
            <p className="tl-body-muted">
              {isAr
                ? 'جميع اللوحات الخمس المعتمدة لتصوير البنية التحتية الصناعية عند الغسق، مفصولة بصرياً عن رسومات Hairline التقنية.'
                : 'Our five art-directed architectural plates paired with clear separation rules between photography and single-stroke isometric Hairline instruments.'}
            </p>
          </div>

          <div className="brand-photo-grid" style={{ marginBlockEnd: 'var(--space-6)' }}>
            {PHOTO_PLATES.map((plate) => (
              <figure
                key={plate.src}
                className={`brand-photo-card${plate.wide ? ' brand-photo-card--wide' : ''}`}
              >
                <img
                  src={plate.src}
                  alt={isAr ? plate.altAr : plate.altEn}
                  width="1200"
                  height="750"
                  loading="lazy"
                  decoding="async"
                />
                <figcaption className="brand-photo-caption">
                  <span className="brand-photo-title">
                    {isAr ? plate.titleAr : plate.titleEn}
                  </span>
                  <span className="brand-photo-meta">
                    <bdi dir="ltr">{plate.meta}</bdi>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>

          <div className="tl-grid-2">
            <div className="tl-card">
              <h3 className="tl-h3" style={{ marginBlockEnd: 'var(--space-2)' }}>
                {isAr ? 'سجل التصوير المعماري' : 'Architectural Photography Register'}
              </h3>
              <p className="tl-body-muted" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'مشاهد غسق هادئة للبنية التحتية للطاقة والصناعة والمراصد البازلتية مع تدرج داكن مضبوط بالمتغيرات اللونية لضمان وضوح العناوين دون أي تشويش بصري.'
                  : 'Twilight desert observatories, solar heliostats, grid transmission corridors, and industrial silhouettes framed behind token-calibrated directional scrims for crisp headline contrast.'}
              </p>
            </div>
            <div className="tl-card">
              <h3 className="tl-h3" style={{ marginBlockEnd: 'var(--space-2)' }}>
                {isAr ? 'قواعد أدوات Hairline أحادية الخط' : 'Single-Stroke Hairline Instrument Grammar'}
              </h3>
              <p className="tl-body-muted" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'رسوم أيزومترية أحادية السُمك بمتغيرات النحاس والزمرد فقط للاستجابة الدقيقة لحركة المؤشر داخل لوحات البيانات، ولا تُوضع أبداً فوق الصور الفوتوغرافية.'
                  : 'Crisp single-stroke isometric figures drawn strictly in token inks (--amber, --emerald, --line-strong) for technical mechanisms and sector diagrams. Never layer Hairline strokes directly over photography.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 06 · Voice & Visual Guardrails */}
      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">06</span>{' '}
              {isAr ? 'ضوابط النبرة التحريرية والبصرية' : 'Voice & Visual Guardrails'}
            </h2>
          </div>

          <div className="brand-dodont-grid">
            <div className="brand-dodont-card brand-dodont-card--do">
              <h3 className="tl-h3">
                {isAr ? 'المعتمد (Do)' : 'Approved Practice (Do)'}
              </h3>
              <ul className="tl-check-list">
                {DO_RULES.map((rule, i) => (
                  <li key={i}>
                    <CheckCircle2 size={16} aria-hidden="true" />
                    <span>{isAr ? rule.ar : rule.en}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="brand-dodont-card brand-dodont-card--dont">
              <h3 className="tl-h3">
                {isAr ? 'المحظور (Do Not)' : 'Forbidden Practice (Do Not)'}
              </h3>
              <ul className="tl-check-list">
                {DONT_RULES.map((rule, i) => (
                  <li key={i}>
                    <XCircle size={16} style={{ color: 'var(--danger)' }} aria-hidden="true" />
                    <span>{isAr ? rule.ar : rule.en}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
