import React from 'react';
import { ArrowUpRight, CheckCircle2, Palette } from 'lucide-react';
import {
  AstryxBadge,
  AstryxBreadcrumbs,
  AstryxButton,
} from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';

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
    sourceEn: 'EEHC 2024/25 Official Reports',
    sourceAr: 'التقارير الرسمية للشركة القابضة لكهرباء مصر 2024/25',
    scopeEn: 'Official printed 380.86 gCO2/kWh generation baseline across 240,091.4 GWh',
    scopeAr: 'خط الأساس الرسمي المطبوع 380.86 جم/ك.و.س عبر إجمالي توليد 240,091.4 جيجاوات ساعة',
    statusEn: 'Verified Primary',
    statusAr: 'مصدر أولي موثق',
    tone: 'emerald',
  },
  {
    sourceEn: 'UNFCCC IFI & Ember',
    sourceAr: 'بيانات UNFCCC IFI وتقارير Ember العالمية',
    scopeEn: 'Combined margin (411 / 483 gCO2/kWh) and lifecycle (563.23 gCO2e/kWh) boundaries exposing the +47.9% proxy spread',
    scopeAr: 'حدود الهامش المركب (411 و483) ودورة الحياة (563.23 جم/ك.و.س) لكشف فجوة +47.9% في البدائل العالمية',
    statusEn: 'Reconciled',
    statusAr: 'مطابق منهجياً',
    tone: 'emerald',
  },
  {
    sourceEn: 'EgyptERA Official Circulars & Model Contracts',
    sourceAr: 'الكتب الدورية والعقود النموذجية لجهاز تنظيم مرفق الكهرباء (EgyptERA)',
    scopeEn: '149 Arabic/English PDFs covering net metering, P2P wheeling, tariffs, and storage controls',
    scopeAr: '149 وثيقة عربية وإنجليزية تغطي صافي القياس والاتفاقيات الثنائية والتعريفات وتخزين الطاقة',
    statusEn: '46 Verified / 103 Indexed',
    statusAr: '46 موثقة / 103 مفهرسة',
    tone: 'amber',
  },
];

const ENTRY_INDEX = [
  {
    num: '01',
    titleEn: 'Industrial Exporters',
    titleAr: 'المصدرون الصناعيون',
    descEn: 'Steel, cement, aluminium, and fertiliser plants modelling EU CBAM certificates from 2026 to 2034.',
    descAr: 'مصانع الحديد والأسمنت والألمنيوم والأسمدة لحساب التزامات CBAM الأوروبية من 2026 حتى 2034.',
    metricEn: 'Rebar deduction of 1.3299 tCO2e/t in 2026',
    metricAr: 'خصم حديد التسليح 1.3299 طن مكافئ للطن في 2026',
    ctaEn: 'Steel CBAM Model',
    ctaAr: 'نموذج الصلب',
    href: '/cbam-egypt-steel/',
  },
  {
    num: '02',
    titleEn: 'Banks & DFI Credit Desks',
    titleAr: 'البنوك ومكاتب الائتمان التنموي',
    descEn: 'Commercial lenders and development finance teams reconciling Scope 2 baselines and EgyptERA solar rules.',
    descAr: 'البنوك التجارية ومؤسسات التمويل التنموي لتوحيد خط أساس النطاق 2 ولوائح الطاقة الشمسية.',
    metricEn: '380.86 gCO2/kWh EEHC baseline',
    metricAr: 'خط أساس EEHC عند 380.86 جم/ك.و.س',
    ctaEn: 'Egypt Grid Spread',
    ctaAr: 'فجوة الشبكة المصرية',
    href: '/egypt-grid-emission-factor/',
  },
  {
    num: '03',
    titleEn: 'ESG Platforms & AI Agents',
    titleAr: 'منصات ESG والوكلاء الأذكياء',
    descEn: 'Carbon accounting software, ERP pipelines, and autonomous retrieval agents consuming checksummed JSON endpoints.',
    descAr: 'منصات محاسبة الكربون وأنظمة ERP والوكلاء البرمجيون عبر واجهات JSON موثقة على حافة الشبكة.',
    metricEn: '5 Edge APIs + SDKs + MCP',
    metricAr: '5 واجهات Edge + حزم SDK + خادم MCP',
    ctaEn: 'Open API Docs',
    ctaAr: 'توثيق الواجهة',
    href: ROUTES.docs,
  },
];

export default function AboutPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const breadcrumbs = [
    { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
    { label: isAr ? 'عن ثابت لابز' : 'About', current: true },
  ];

  return (
    <div className="tl-page">
      {/* Act I: Full-Bleed Twilight Observatory Manifesto Hero */}
      <section className="mono-hero">
        <img
          src="/about-observatory.webp"
          alt={
            isAr
              ? 'مرصد معماري من البازلت والنحاس المعاير عند الغسق الصحراوي يمثل المرجع الثابت لثابت لابز'
              : 'Twilight desert architectural observatory monolith in dark basalt and calibrated brass representing Thabit Labs'
          }
          className="mono-hero-img"
          width="1600"
          height="900"
          loading="eager"
          decoding="async"
        />
        <div className="tl-container">
          <div className="mono-hero-inner">
            <AstryxBreadcrumbs items={breadcrumbs} />
            <h1 className="mono-hero-title">
              {isAr ? 'الحقيقة الثابتة للصناعة الصاعدة' : 'Fixed truth for emerging industry.'}
            </h1>
            <p className="tl-editorial-lead">
              {isAr
                ? 'بنية بيانات التمويل المناخي للأسواق الصاعدة انطلاقاً من الوثائق الرسمية الأولية.'
                : 'Primary-source climate-finance data infrastructure built from official national filings and Edge APIs.'}
            </p>
            <div className="mono-etymology">
              <div className="mono-etymology-term">
                {isAr
                  ? 'ثابت (Thabit): المرجع المعاير حين تتقلب التقديرات'
                  : 'ثابت (Thabit): what holds fixed and calibrated when everything around it shifts'}
              </div>
              <p className="mono-etymology-body">
                {isAr
                  ? 'في العربية، يشير الجذر «ثابت» إلى النقطة المرجعية الراسخة التي لا تنجرف مع التقديرات العشوائية. في أسواق التمويل المناخي وآلية تعديل حدود الكربون الأوروبية، يصنع هذا المرجع الثابت الفارق بين تسعير دقيق وغرامات بملايين اليورو.'
                  : 'In Arabic, thabit names what holds fixed and calibrated when estimates drift. For exporters facing European border carbon costs and banks underwriting transition credit, a fixed primary-source meridian turns regulatory exposure into checkable arithmetic.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Act II: Asymmetric Magazine Investigative Spread */}
      <section className="tl-section">
        <div className="tl-container">
          <div className="mono-spread">
            <div className="mono-spread-copy">
              <h2 className="tl-h2">
                <span className="brand-section-num">01</span>{' '}
                {isAr
                  ? 'لماذا تشوّه البدائل العالمية تسعير الكربون الصناعي'
                  : 'Why global proxy databases distort emerging-market carbon pricing'}
              </h2>
              <div className="tl-thesis-stat-block">
                <div className="tl-thesis-stat-giant">
                  <bdi dir="ltr">+47.9%</bdi>
                </div>
                <div className="tl-thesis-stat-caption">
                  {isAr
                    ? 'الفجوة بين البدائل العالمية لدورة الحياة (563.23 جم/ك.و.س) وخط الأساس الرسمي للشركة القابضة لكهرباء مصر 2024/25 (380.86 جم/ك.و.س).'
                    : 'Boundary spread between global lifecycle proxies (563.23 gCO2e/kWh) and the official EEHC 2024/25 generation baseline (380.86 gCO2/kWh).'}
                </div>
              </div>
              <blockquote className="tl-editorial-quote">
                {isAr
                  ? 'عندما يعتمد المصنع أو البنك على جداول بديلة لدورة الحياة بدل التقارير الوطنية الأولية للانبعاثات المباشرة، يرتفع معامل النطاق الثاني بفارق يقارب النصف نتيجة اختلاف حدود القياس، بينما تفرض علاوات CBAM الافتراضية الأوروبية زيادات متدرجة (+10% في 2026، و+20% في 2027، و+30% من 2028) على الصادرات التي تفتقر إلى بيانات فعلية موثقة.'
                  : 'When an exporter or credit desk applies a global lifecycle proxy instead of official direct generation filings, Egyptian Scope 2 figures diverge by nearly half across boundaries. Under EU CBAM, missing verified plant actuals triggers statutory default mark-ups stepping up from +10% (2026) to +20% (2027) and +30% (2028+).'}
                <cite className="tl-editorial-quote-cite">
                  <bdi dir="ltr">
                    {isAr
                      ? 'المصدر: التقرير السنوي للشركة القابضة للكهرباء 2024/25 (ص 30) وجداول المفوضية الأوروبية CBAM'
                      : 'Sources: EEHC Annual Report 2024/25 (p.30), Ember 2025 CSV, EU CBAM Default Tables'}
                  </bdi>
                </cite>
              </blockquote>
              <div>
                <AstryxButton
                  variant="secondary"
                  size="md"
                  href={localizeRoute('/egypt-grid-emission-factor/', lang)}
                  endContent={<ArrowUpRight size={16} className="icon-directional" aria-hidden="true" />}
                >
                  {isAr ? 'افحص تسوية السلاسل السبع عشرة للشبكة' : 'Inspect the 17-Series Grid Reconciliation'}
                </AstryxButton>
              </div>
            </div>

            <figure className="mono-spread-figure">
              <img
                src="/about-heliostat.webp"
                alt={
                  isAr
                    ? 'دراسة معمارية لمرايا هليوستات شمسية في الصحراء تمثل المعايرة الدقيقة لبيانات الشبكة الكهربائية'
                    : 'Architectural study of calibrated desert solar heliostat mirrors illustrating grid emission reconciliation'
                }
                className="mono-spread-img"
                width="1200"
                height="900"
                loading="lazy"
                decoding="async"
              />
              <figcaption className="mono-spread-caption">
                <span>
                  {isAr
                    ? 'لوحة 02: مصفوفة المعايرة الشمسية وحدود القياس الوطنية'
                    : 'Plate 02: Calibrated heliostat geometry and national boundary reconciliation'}
                </span>
                <span className="mono">
                  <bdi dir="ltr">380.86 vs 563.23 gCO2/kWh</bdi>
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Act III: Hairline Provenance Ledger & 3-Row Operational Entry Index */}
      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">02</span>{' '}
              {isAr ? 'سجل المراجع الأولية والتحقق' : 'Primary-Source Provenance Ledger'}
            </h2>
            <p className="tl-body-muted">
              {isAr
                ? 'كل سجل من السجلات البالغ عددها 426 سجلاً مرتبط بوثيقة حكومية أو تنظيمية رسمية ومنشور مع بصمة SHA-256.'
                : 'Every one of our 426 records traces back to an official authority publication with public SHA-256 verification.'}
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

      <section className="tl-section tl-section-tight">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">03</span>{' '}
              {isAr ? 'فهرس المسارات التشغيلية' : 'Operational Entry Index'}
            </h2>
            <p className="tl-body-muted">
              {isAr
                ? 'ادخل مباشرة إلى النموذج الكمي أو السلسلة الموحدة أو الواجهة البرمجية المطابقة لدورك المؤسسي.'
                : 'Enter directly into the live model, reconciled baseline, or Edge API built for your institutional desk.'}
            </p>
          </div>

          <ul className="mono-index-list">
            {ENTRY_INDEX.map((item) => (
              <li key={item.num}>
                <a className="mono-index-row" href={localizeRoute(item.href, lang)}>
                  <span className="mono-index-num">{item.num}</span>
                  <div>
                    <div className="mono-index-title">{isAr ? item.titleAr : item.titleEn}</div>
                    <div className="mono-index-desc">{isAr ? item.descAr : item.descEn}</div>
                  </div>
                  <div className="mono-index-metric">
                    <bdi dir="ltr">{isAr ? item.metricAr : item.metricEn}</bdi>
                  </div>
                  <span className="mono-index-cta">
                    <span>{isAr ? item.ctaAr : item.ctaEn}</span>
                    <ArrowUpRight size={16} className="icon-directional" aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Act IV: Corporate Governance & Brand Pressroom */}
      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-section-head">
            <h2 className="tl-h2">
              <span className="brand-section-num">04</span>{' '}
              {isAr ? 'الحوكمة المؤسسية وغرفة الهوية البصرية' : 'Corporate Governance & Brand Pressroom'}
            </h2>
          </div>

          <div className="tl-grid-2" style={{ marginBlockEnd: 'var(--space-8)' }}>
            <div className="tl-card">
              <h3 className="tl-h3" style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'الهوية المؤسسية والمقر المسجل' : 'Corporate Identity & Registered Office'}
              </h3>
              <p className="tl-body-muted" style={{ marginBlockEnd: 'var(--space-4)' }}>
                {isAr
                  ? 'ثابت لابز (Thabit Labs LLC) شركة برمجيات وبنية بيانات مناخية مستقلة مسجلة في ولاية نيو مكسيكو بالولايات المتحدة الأمريكية (رقم الكيان 0008148065، سارية منذ 4 ديسمبر 2026).'
                  : 'Thabit Labs LLC is an independent software and climate-data publisher registered in the State of New Mexico, United States (Entity ID 0008148065, effective 4 December 2026).'}
              </p>
              <dl className="tl-dl">
                <div className="tl-dl-row">
                  <dt>{isAr ? 'الكيان القانوني' : 'Legal Entity'}</dt>
                  <dd>
                    <bdi dir="ltr">Thabit Labs LLC (New Mexico, USA | Entity ID 0008148065)</bdi>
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
                  <dt>{isAr ? 'المكاتب التجارية والقانونية' : 'Commercial & Legal Desks'}</dt>
                  <dd className="mono">
                    <a href="mailto:contact@thabitlabs.com">
                      <bdi dir="ltr">contact@thabitlabs.com</bdi>
                    </a>
                    {' | '}
                    <a href="mailto:legal@thabitlabs.com">
                      <bdi dir="ltr">legal@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
              </dl>
            </div>

            <div className="tl-card">
              <h3 className="tl-h3" style={{ marginBlockEnd: 'var(--space-3)' }}>
                {isAr ? 'مبادئ الهندسة والحوكمة' : 'Engineering & Governance Guarantees'}
              </h3>
              <ul className="tl-check-list">
                <li>
                  <CheckCircle2 size={16} aria-hidden="true" />
                  <span>
                    {isAr
                      ? 'مصادر أولية رسمية فقط، مع كشف صريح بين السجلات الموثقة (46) والمفهرسة (103).'
                      : 'Primary official filings only, with transparent separation between verified (46) and indexed (103) circulars.'}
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
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-3)', marginBlockStart: 'var(--space-5)' }}>
                <AstryxButton variant="primary" size="sm" href={localizeRoute(ROUTES.datasets, lang)}>
                  {isAr ? 'افحص ملفات SHA-256' : 'Inspect SHA-256 Datasets'}
                </AstryxButton>
                <AstryxButton variant="secondary" size="sm" href={localizeRoute(ROUTES.contact, lang)}>
                  {isAr ? 'تواصل مع مكتب التراخيص' : 'Contact Licensing Desk'}
                </AstryxButton>
              </div>
            </div>
          </div>

          <div className="mono-gateway-card">
            <div style={{ maxWidth: '58ch' }}>
              <h3 className="tl-h3" style={{ marginBlockEnd: 'var(--space-2)' }}>
                {isAr
                  ? 'خط الزوال الثابت: نظام الهوية البصرية والملفات الصحفية'
                  : 'The Fixed Meridian: Brand Identity & Design System'}
              </h3>
              <p className="tl-body-muted" style={{ marginBlockEnd: 0 }}>
                {isAr
                  ? 'افحص هندسة الشعار على شبكة الإنشاء، حمّل ملفات SVG الرسمية للعربية والإنجليزية، وانسخ رموز الألوان ومعايير الطباعة ثنائية اللغة.'
                  : 'Inspect the Split-Meridian Monolith on its geometric construction grid, download official EN and Arabic press SVGs, copy colour tokens, and review bilingual type rules.'}
              </p>
            </div>
            <AstryxButton
              variant="primary"
              size="lg"
              href={localizeRoute(ROUTES.brand, lang)}
              icon={<Palette size={18} aria-hidden="true" />}
              endContent={<ArrowUpRight size={16} className="icon-directional" aria-hidden="true" />}
            >
              {isAr ? 'استكشف الهوية البصرية ونظام التصميم' : 'Explore the Brand Identity & Design System'}
            </AstryxButton>
          </div>
        </div>
      </section>
    </div>
  );
}
