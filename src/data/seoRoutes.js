import cbamData from '../../public/data/cbam_egypt_2026.json';
import gridData from '../../public/data/egypt_grid_factors.json';
import regsData from '../../public/data/egypt_electricity_regulations.json';
import manifestData from '../../public/data/manifest.json';

export const SITE_URL = 'https://thabitlabs.com';

export const DATASETS = {
  cbam: cbamData,
  grid: gridData,
  regs: regsData,
  manifest: manifestData,
};

export const CBAM_PHASE_IN = {
  2026: 0.025,
  2027: 0.05,
  2028: 0.1,
  2029: 0.225,
  2030: 0.485,
  2031: 0.61,
  2032: 0.735,
  2033: 0.86,
  2034: 1.0,
};

export function getMarkupRate(sector, year) {
  if (sector === 'Fertilisers') return 0.01;
  if (year <= 2026) return 0.1;
  if (year === 2027) return 0.2;
  return 0.3;
}

export function computeCbamLiability({ totalIntensity, sector, year, tonnes, etsEur = 75 }) {
  const phaseIn = CBAM_PHASE_IN[year] ?? 0.025;
  const markup = getMarkupRate(sector, year);
  const effectiveIntensity = totalIntensity * (1 + markup);
  const embeddedEmissions = effectiveIntensity * tonnes;
  const chargeableEmissions = embeddedEmissions * phaseIn;
  const liabilityEur = chargeableEmissions * etsEur;
  return {
    phaseIn,
    markup,
    effectiveIntensity,
    embeddedEmissions,
    chargeableEmissions,
    liabilityEur,
  };
}

const ORG_LD = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'Thabit Labs LLC',
  url: `${SITE_URL}/`,
  logo: `${SITE_URL}/favicon.svg`,
  email: 'contact@thabitlabs.com',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '1209 Mountain Road Pl NE, Ste N',
    addressLocality: 'Albuquerque',
    addressRegion: 'NM',
    postalCode: '87110',
    addressCountry: 'US',
  },
};

function makeBreadcrumb(items) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: `${SITE_URL}${item.path}`,
    })),
  };
}

function makeDatasetLd(key, name, description, url, inLanguage = 'en') {
  return {
    '@type': 'Dataset',
    name,
    description,
    inLanguage,
    url: `${SITE_URL}${url}`,
    license: 'https://creativecommons.org/licenses/by/4.0/',
    creator: { '@id': `${SITE_URL}/#organization` },
    distribution: {
      '@type': 'DataDownload',
      encodingFormat: 'application/json',
      contentUrl: `${SITE_URL}${manifestData.datasets[key].static_url}`,
    },
  };
}

export const SECTOR_CONFIGS = {
  '/cbam-egypt-steel/': {
    slug: 'cbam-egypt-steel',
    sectorFilter: 'Iron and steel',
    hairlineSector: 'steel',
    nameEn: 'EU CBAM Egypt Steel Defaults',
    nameAr: 'معاملات الكربون للصلب المصري في CBAM',
    h1En: 'EU CBAM Egypt Steel Default Emissions',
    h1Ar: 'انبعاثات الصلب المصري الافتراضية في CBAM',
    leadEn:
      '200 EU CBAM iron and steel CN codes compiled from Commission tables, including CN 7214 rebar, CN 7208 hot-rolled coil, and CN 7213 wire rod.',
    leadAr:
      '200 كود جمركي للحديد والصلب من جداول المفوضية الأوروبية بما في ذلك حديد التسليح واللفائف المدرفلة على الساخن.',
    featuredPrefixes: ['7214', '7208', '7213', '7202', '7209', '7210'],
    defaultCnDigits: '72142000',
    defaultTonnes: 10000,
    datasetKey: 'cbam_egypt_2026',
    faqs: [
      {
        q: 'Which EU CBAM default table applies to Egypt CN 7214 steel rebar?',
        a: 'In the compiled European Commission default dataset, CN 7214 20 00 rebar falls under the Other countries and territories table at 3.996 tCO2e per tonne direct emissions, before the 2026 to 2028 phase-in mark-up.',
      },
      {
        q: 'Which iron and steel CN codes have Egypt-specific EU defaults?',
        a: 'Three ferro-alloy codes carry Egypt-specific entries in the Commission table: CN 7202 11 ferro-manganese (1.69 tCO2e/t), CN 7202 41 ferro-chromium (2.35 tCO2e/t), and CN 7202 60 00 ferro-nickel (3.48 tCO2e/t).',
      },
      {
        q: 'How does the CBAM mark-up affect steel importers from 2026 to 2034?',
        a: 'Importers relying on default intensities face a 10% mark-up in 2026, 20% in 2027, and 30% from 2028 onwards, multiplied by the EU ETS phase-in schedule from 2.5% in 2026 to 100% in 2034.',
      },
    ],
    faqsAr: [
      {
        q: 'أي جدول افتراضي لآلية CBAM ينطبق على حديد التسليح المصري CN 7214؟',
        a: 'في جداول المفوضية الأوروبية المجمعة، يندرج حديد التسليح CN 7214 20 00 ضمن جدول الدول والأقاليم الأخرى بكثافة انبعاثات مباشرة تبلغ 3.996 طن مكافئ للطن قبل نسبة الإضافة التصاعدية.',
      },
      {
        q: 'ما هي أكواد الحديد والصلب التي تحمل معاملات خاصة بمصر؟',
        a: 'تحمل ثلاثة أكواد من السبائك الحديدية معاملات خاصة بمصر: فيرو منجنيز CN 7202 11 (1.69 طن/طن)، وفيرو كروم CN 7202 41 (2.35 طن/طن)، وفيرو نيكل CN 7202 60 00 (3.48 طن/طن).',
      },
      {
        q: 'كيف تؤثر نسبة الإضافة الافتراضية على واردات الصلب بين 2026 و2034؟',
        a: 'تُطبق نسبة إضافة 10% في 2026 و20% في 2027 و30% اعتباراً من 2028 على المعاملات الافتراضية، مضروبة في جدول التطبيق التدريجي لنظام تداول الانبعاثات الأوروبي من 2.5% حتى 100% في 2034.',
      },
    ],
  },
  '/cbam-egypt-cement/': {
    slug: 'cbam-egypt-cement',
    sectorFilter: 'Cement',
    hairlineSector: 'cement',
    nameEn: 'EU CBAM Egypt Cement Defaults',
    nameAr: 'معاملات الكربون للأسمنت المصري في CBAM',
    h1En: 'EU CBAM Egypt Cement Default Emissions',
    h1Ar: 'انبعاثات الأسمنت المصري الافتراضية في CBAM',
    leadEn:
      '8 cement CN codes with 6 Egypt-specific European Commission defaults covering CN 2523 clinker, white Portland cement, and grey Portland cement.',
    leadAr:
      '8 أكواد جمركية للأسمنت منها 6 معاملات خاصة بمصر تشمل الكلنكر والأسمنت البورتلاندي الأبيض والرمادي.',
    featuredPrefixes: ['2523', '2507'],
    defaultCnDigits: '25232900',
    defaultTonnes: 25000,
    datasetKey: 'cbam_egypt_2026',
    faqs: [
      {
        q: 'What is the EU CBAM default intensity for Egyptian grey Portland cement?',
        a: 'CN 2523 29 00 grey Portland cement carries an Egypt-specific EU default total of 1.29 tCO2e per tonne (1.24 direct and 0.05 indirect), with indirect emissions included in the CBAM scope.',
      },
      {
        q: 'Are indirect electricity emissions counted for Egyptian cement under CBAM?',
        a: 'Yes. Cement and clinker CN codes under heading 2523 include both direct process emissions and indirect electricity emissions in their CBAM default totals.',
      },
      {
        q: 'What is the default intensity for Egyptian grey clinker CN 2523 10 00 90?',
        a: 'Grey clinker (CN 2523 10 00 90) has an Egypt-specific EU default of 1.27 tCO2e per tonne (1.24 direct and 0.03 indirect), compared with 1.33 tCO2e per tonne for white clinker.',
      },
    ],
    faqsAr: [
      {
        q: 'ما هو المعامل الافتراضي للأسمنت البورتلاندي الرمادي المصري في CBAM؟',
        a: 'يحمل الأسمنت البورتلاندي الرمادي CN 2523 29 00 معاملاً خاصاً بمصر يبلغ 1.29 طن مكافئ للطن (1.24 مباشر و0.05 غير مباشر)، مع احتساب انبعاثات الكهرباء غير المباشرة ضمن نطاق CBAM.',
      },
      {
        q: 'هل تدخل انبعاثات الكهرباء غير المباشرة في حساب الأسمنت المصري؟',
        a: 'نعم، تشمل أكواد الأسمنت والكلنكر تحت البند 2523 الانبعاثات المباشرة للعملية الصناعية والانبعاثات غير المباشرة للكهرباء في الإجمالي الافتراضي.',
      },
      {
        q: 'ما هو المعامل الافتراضي للكلنكر الرمادي المصري CN 2523 10 00 90؟',
        a: 'يبلغ المعامل الخاص بمصر للكلنكر الرمادي 1.27 طن مكافئ للطن (1.24 مباشر و0.03 غير مباشر) مقارنة بمقدار 1.33 طن مكافئ للطن للكلنكر الأبيض.',
      },
    ],
  },
  '/cbam-egypt-aluminium/': {
    slug: 'cbam-egypt-aluminium',
    sectorFilter: 'Aluminium',
    hairlineSector: 'aluminium',
    nameEn: 'EU CBAM Egypt Aluminium Defaults',
    nameAr: 'معاملات الكربون للألمنيوم المصري في CBAM',
    h1En: 'EU CBAM Egypt Aluminium Default Emissions',
    h1Ar: 'انبعاثات الألمنيوم المصري الافتراضية في CBAM',
    leadEn:
      'All 24 EU CBAM aluminium CN codes carry Egypt-specific defaults covering CN 7601 unwrought aluminium, CN 7604 bars and profiles, and CN 7606 sheets.',
    leadAr:
      'جميع الأكواد الجمركية 24 للألمنيوم تحمل معاملات خاصة بمصر تشمل الألمنيوم الخام والقضبان والألواح.',
    featuredPrefixes: ['7601', '7604', '7606', '7605', '7607'],
    defaultCnDigits: '7601',
    defaultTonnes: 5000,
    datasetKey: 'cbam_egypt_2026',
    faqs: [
      {
        q: 'What is the Egypt-specific CBAM default for unwrought aluminium CN 7601?',
        a: 'CN 7601 unwrought aluminium carries an Egypt-specific direct emission default of 1.87 tCO2e per tonne in the compiled European Commission table.',
      },
      {
        q: 'Do rolled aluminium plates and extruded profiles have higher defaults?',
        a: 'Yes. Downstream fabricated codes such as CN 7604 bars and profiles carry Egypt-specific direct defaults between 2.997 and 3.025 tCO2e per tonne due to precursor and processing steps.',
      },
      {
        q: 'How can Egyptian aluminium exporters reduce CBAM exposure?',
        a: 'Replacing default intensities with verified plant-level actual emissions avoids the escalating 10% to 30% CBAM mark-up schedule between 2026 and 2028.',
      },
    ],
    faqsAr: [
      {
        q: 'ما هو المعامل الخاص بمصر للألمنيوم الخام CN 7601 في جدول CBAM؟',
        a: 'يحمل الألمنيوم الخام CN 7601 معاملاً افتراضياً خاصاً بمصر يبلغ 1.87 طن مكافئ للطن للانبعاثات المباشرة في جدول المفوضية الأوروبية.',
      },
      {
        q: 'هل تحمل الألواح والقطاعات المشكلة معاملات افتراضية أعلى؟',
        a: 'نعم، تحمل المنتجات اللاحقة مثل قضبان وقطاعات الألمنيوم CN 7604 معاملات تتراوح بين 2.997 و3.025 طن مكافئ للطن بسبب خطوات التشكيل والمدخلات الأولية.',
      },
      {
        q: 'كيف يقلص مصدرو الألمنيوم في مصر التزامات CBAM؟',
        a: 'يؤدي استبدال المعاملات الافتراضية بانبعاثات فعلية مدققة على مستوى المصنع إلى تجنب نسب الإضافة التصاعدية من 10% إلى 30% بين 2026 و2028.',
      },
    ],
  },
  '/cbam-egypt-fertilisers/': {
    slug: 'cbam-egypt-fertilisers',
    sectorFilter: 'Fertilisers',
    hairlineSector: 'fertilisers',
    nameEn: 'EU CBAM Egypt Fertilisers Defaults',
    nameAr: 'معاملات الكربون للأسمدة المصرية في CBAM',
    h1En: 'EU CBAM Egypt Fertilisers Default Emissions',
    h1Ar: 'انبعاثات الأسمدة المصرية الافتراضية في CBAM',
    leadEn:
      'All 27 EU CBAM fertiliser CN codes carry Egypt-specific defaults including CN 3102 urea, CN 2814 anhydrous ammonia, and ammonium nitrate.',
    leadAr:
      'جميع الأكواد 27 للأسمدة تحمل معاملات خاصة بمصر تشمل اليوريا والأمونيا اللامائية ونترات الأمونيوم.',
    featuredPrefixes: ['3102', '2814', '3105', '2808'],
    defaultCnDigits: '31021019',
    defaultTonnes: 20000,
    datasetKey: 'cbam_egypt_2026',
    faqs: [
      {
        q: 'What is the Egypt-specific CBAM default for solid urea CN 3102 10 19?',
        a: 'CN 3102 10 19 urea carries an Egypt-specific EU default of 1.39 tCO2e per tonne (1.32 direct and 0.08 indirect emissions).',
      },
      {
        q: 'Why is the CBAM mark-up lower for fertilisers than steel or cement?',
        a: 'Under the European Commission mark-up schedule, fertiliser CN codes carry a flat 1% mark-up across 2026, 2027, and 2028 onwards, compared with 10% to 30% for steel, cement, aluminium, and hydrogen.',
      },
      {
        q: 'What is the default intensity for Egyptian anhydrous ammonia CN 2814 10 00?',
        a: 'Anhydrous ammonia (CN 2814 10 00) carries an Egypt-specific total default of 2.05 tCO2e per tonne (1.96 direct and 0.10 indirect).',
      },
    ],
    faqsAr: [
      {
        q: 'ما هو المعامل الافتراضي لليوريا الصلبة المصرية CN 3102 10 19؟',
        a: 'تحمل اليوريا الصلبة CN 3102 10 19 معاملاً خاصاً بمصر يبلغ 1.39 طن مكافئ للطن (1.32 مباشر و0.08 غير مباشر).',
      },
      {
        q: 'لماذا تكون نسبة الإضافة للأسمدة أقل من الصلب والأسمنت؟',
        a: 'وفقاً لجدول المفوضية الأوروبية، تخضع أكواد الأسمدة لنسبة إضافة ثابتة قدرها 1% طوال الفترة من 2026 وما بعدها مقارنة بنسبة 10% إلى 30% لباقي القطاعات.',
      },
      {
        q: 'ما هو المعامل الافتراضي للأمونيا اللامائية المصرية CN 2814 10 00؟',
        a: 'تحمل الأمونيا اللامائية معاملاً إجمالياً خاصاً بمصر قدره 2.05 طن مكافئ للطن (1.96 مباشر و0.10 غير مباشر).',
      },
    ],
  },
  '/egypt-grid-emission-factor/': {
    slug: 'egypt-grid-emission-factor',
    isGridPage: true,
    nameEn: 'Egypt Grid Emission Factor',
    nameAr: 'معامل انبعاثات شبكة الكهرباء المصرية',
    h1En: 'Egypt Grid Emission Factor Reconciled Series',
    h1Ar: 'السلسلة الموحدة لمعامل انبعاثات شبكة الكهرباء المصرية',
    leadEn:
      '17 reconciled Egypt electricity grid factors comparing EEHC 2024/25 official 380.86 gCO2/kWh against UNFCCC IFI combined margins and Ember lifecycle series.',
    leadAr:
      '17 سلسلة موحدة لمعامل انبعاثات شبكة الكهرباء المصرية مقارنة بين التقرير الرسمي للشركة القابضة 380.86 جم/ك.و.س ومعاملات IFI وEmber.',
    datasetKey: 'egypt_grid_factors',
    faqs: [
      {
        q: 'What is the official EEHC Egypt grid emission factor for 2024/25?',
        a: 'The Egyptian Electricity Holding Company (EEHC) Annual Report 2024/25 (p.30) publishes an official all-source generation baseline of 380.86 gCO2/kWh (0.38086 tCO2/MWh) across 240,091.4 GWh.',
      },
      {
        q: 'Why does Ember report 563.23 gCO2e/kWh while EEHC reports 380.86 gCO2/kWh?',
        a: 'The 47.9% spread stems from boundary differences: EEHC reports direct CO2 generation intensity on a fiscal year basis, whereas Ember / OWID reports full calendar-year lifecycle CO2e including upstream methane and fuel supply chain factors.',
      },
      {
        q: 'Which Egypt grid factor should be used for renewable project baselines?',
        a: 'For Scope 2 corporate reporting, EEHC 380.86 gCO2/kWh is the primary national generation index; for DFI renewable additionality, UNFCCC IFI Harmonised Grid v2.0 specifies 411.0 gCO2/kWh (firm) and 483.0 gCO2/kWh (intermittent solar and wind).',
      },
    ],
    faqsAr: [
      {
        q: 'ما هو معامل انبعاثات شبكة الكهرباء الرسمي من الشركة القابضة لعام 2024/25؟',
        a: 'ينشر التقرير السنوي للشركة القابضة لكهرباء مصر 2024/25 (صفحة 30) معاملاً رسمياً لجميع مصادر التوليد يبلغ 380.86 جم ثاني أكسيد كربون/ك.و.س عبر إجمالي توليد قدره 240,091.4 جيجاوات ساعة.',
      },
      {
        q: 'لماذا تسجل Ember قيمة 563.23 جم/ك.و.س بينما يسجل التقرير الرسمي 380.86؟',
        a: 'يعود الفارق البالغ 47.9% إلى اختلاف حدود القياس: يقيس تقرير الشركة القابضة الانبعاثات المباشرة عند التوليد على أساس السنة المالية، بينما تشمل بيانات Ember دورة الحياة الكاملة وسلاسل الوقود والميثان على أساس السنة الميلادية.',
      },
      {
        q: 'أي معامل يُعتمد لخطوط أساس مشروعات الطاقة المتجددة في مصر؟',
        a: 'لتقارير النطاق 2 للشركات يُعتمد معامل الشركة القابضة 380.86 جم/ك.و.س، بينما تحدد قائمة UNFCCC IFI v2.0 لمؤسسات التمويل التنموي 411.0 للطاقة المستقرة و483.0 للطاقة الشمسية والرياح.',
      },
    ],
  },
};

function toArOutFile(enOutFile) {
  return `ar/${enOutFile}`;
}

function toArPath(enPath) {
  return enPath === '/' ? '/ar/' : `/ar${enPath}`;
}

const EN_ROUTE_DEFS = [
  {
    path: '/',
    outFile: 'index.html',
    title: 'Thabit Labs | MENA Climate Finance Data & EU CBAM API',
    description:
      'Primary-source EU CBAM Egypt defaults, reconciled EEHC grid emission factors, and 149 EgyptERA circulars delivered via Cloudflare Edge REST APIs.',
    titleAr: 'ثابت لابز | بيانات التمويل المناخي وواجهة CBAM الأوروبية',
    descriptionAr:
      'معاملات CBAM الأوروبية لمصر، والسلسلة الموحدة لمعامل انبعاثات شبكة الكهرباء المصرية، وسجل 149 لائحة رسمية لجهاز تنظيم الكهرباء عبر واجهة Edge API.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const base = isAr ? '/ar/' : '/';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          {
            '@type': 'SoftwareApplication',
            name: isAr ? 'منصة التحليل الكمي من ثابت لابز' : 'Thabit Labs Quant Workbench',
            applicationCategory: 'FinanceApplication',
            operatingSystem: 'Web',
            inLanguage: lang,
            url: `${SITE_URL}${base}`,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
            publisher: { '@id': `${SITE_URL}/#organization` },
          },
          {
            '@type': 'FAQPage',
            inLanguage: lang,
            mainEntity: isAr
              ? [
                  {
                    '@type': 'Question',
                    name: 'ما هي مجموعات البيانات التي تصدرها ثابت لابز؟',
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: 'تصدر ثابت لابز 260 كوداً جمركياً لآلية CBAM الأوروبية منها 61 معاملاً خاصاً بمصر، و17 سلسلة موحدة لمعامل انبعاثات شبكة الكهرباء المصرية، وسجلاً يضم 149 وثيقة رسمية لجهاز تنظيم مرفق الكهرباء.',
                    },
                  },
                  {
                    '@type': 'Question',
                    name: 'هل مجموعات البيانات المفتوحة مجانية للتحميل؟',
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: 'نعم، تُنشر ملفات JSON المفتوحة مع التجزئة التشفيرية SHA-256 تحت رخصة CC BY 4.0 مع الإشارة إلى Thabit Labs LLC والمصادر الرسمية الأولية.',
                    },
                  },
                ]
              : [
                  {
                    '@type': 'Question',
                    name: 'What datasets does Thabit Labs compile?',
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: 'Thabit Labs compiles 260 EU CBAM CN codes (61 Egypt-specific defaults), 17 reconciled Egypt electricity grid emission factor series, and 149 indexed EgyptERA regulatory PDFs.',
                    },
                  },
                  {
                    '@type': 'Question',
                    name: 'Are the open-core datasets free to download?',
                    acceptedAnswer: {
                      '@type': 'Answer',
                      text: 'Yes. Public JSON snapshots with SHA-256 checksums are published under CC BY 4.0 with attribution to Thabit Labs LLC and primary official sources.',
                    },
                  },
                ],
          },
        ],
      };
    },
  },
  {
    path: '/about',
    outFile: 'about.html',
    title: 'About Thabit Labs | Fixed Truth for Emerging Industry',
    description:
      'Architectural monograph, primary-source provenance ledger, operational entry index, and corporate governance for Thabit Labs LLC (New Mexico, USA).',
    titleAr: 'عن ثابت لابز | الحقيقة الثابتة للصناعة الصاعدة',
    descriptionAr:
      'منهجية التوثيق الأولي وسجل المراجع الرسمية والهوية المؤسسية لشركة Thabit Labs LLC (نيو مكسيكو، الولايات المتحدة) لبناء بنية بيانات التمويل المناخي.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'عن ثابت لابز' : 'About', path: isAr ? '/ar/about' : '/about' },
          ]),
        ],
      };
    },
  },
  {
    path: '/brand',
    outFile: 'brand.html',
    title: 'Brand Identity & Design System | Thabit Labs',
    description:
      'The Fixed Meridian: official Split-Meridian Monolith mark, press SVG downloads, Obsidian Void and Calibrated Brass colour tokens, and bilingual typography.',
    titleAr: 'الهوية البصرية ونظام التصميم | ثابت لابز',
    descriptionAr:
      'خط الزوال الثابت: الشعار الرسمي لثابت لابز، ملفات SVG الصحفية للتحميل، نظام الألوان المعاير، ونماذج الطباعة ثنائية اللغة للعربية والإنجليزية.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const brandPath = isAr ? '/ar/brand' : '/brand';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          {
            '@type': 'WebPage',
            name: isAr ? 'الهوية البصرية ونظام التصميم | ثابت لابز' : 'Thabit Labs Brand Identity & Design System',
            inLanguage: lang,
            url: `${SITE_URL}${brandPath}`,
            publisher: { '@id': `${SITE_URL}/#organization` },
          },
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'عن ثابت لابز' : 'About', path: isAr ? '/ar/about' : '/about' },
            { name: isAr ? 'الهوية البصرية' : 'Brand', path: brandPath },
          ]),
        ],
      };
    },
  },
  {
    path: '/docs',
    outFile: 'docs.html',
    title: 'Edge REST API v1.2 Reference | Thabit Labs OpenAPI 3.1',
    description:
      'Interactive Cloudflare Edge REST API v1.2 documentation for querying 260 EU CBAM CN codes, 17 Egypt grid emission factors, and 149 EgyptERA regulatory PDFs.',
    titleAr: 'توثيق الواجهة البرمجية Edge REST API v1.2 | ثابت لابز',
    descriptionAr:
      'توثيق تفاعلي للواجهة البرمجية على Cloudflare Edge للاستعلام عن 260 كود CBAM و17 سلسلة لمعامل الشبكة المصرية و149 لائحة رسمية لجهاز تنظيم الكهرباء.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const docsPath = isAr ? '/ar/docs' : '/docs';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          {
            '@type': 'WebAPI',
            name: isAr ? 'واجهة ثابت لابز البرمجية v1.2' : 'Thabit Labs Edge REST API v1.2',
            inLanguage: lang,
            documentation: `${SITE_URL}${docsPath}`,
            url: `${SITE_URL}/api/v1/openapi.json`,
            provider: { '@id': `${SITE_URL}/#organization` },
          },
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'الواجهة البرمجية' : 'API Docs', path: docsPath },
          ]),
        ],
      };
    },
  },
  {
    path: '/datasets',
    outFile: 'datasets.html',
    title: 'Open Data Catalogue & SHA-256 Manifest | Thabit Labs',
    description:
      'Download CC BY 4.0 climate-finance JSON snapshots with live SHA-256 verification: EU CBAM Egypt defaults, EEHC grid factors, and EgyptERA register.',
    titleAr: 'كتالوج البيانات المفتوحة SHA-256 | ثابت لابز',
    descriptionAr:
      'تحميل ملفات JSON المفتوحة تحت رخصة CC BY 4.0 مع التوثيق التشفيري SHA-256 لمعاملات CBAM لمصر ومعاملات الشبكة وسجل لوائح جهاز تنظيم الكهرباء.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const dsPath = isAr ? '/ar/datasets' : '/datasets';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeDatasetLd(
            'cbam_egypt_2026',
            isAr ? 'معاملات CBAM الأوروبية لمصر 2026' : 'EU CBAM Egypt Defaults 2026',
            isAr
              ? '260 كوداً جمركياً منها 61 معاملاً افتراضياً خاصاً بمصر وجدول التطبيق التدريجي 2026-2034.'
              : '260 EU CBAM CN codes including 61 Egypt-specific default emission intensities and 2026-2034 phase-in mark-up schedules.',
            dsPath,
            lang
          ),
          makeDatasetLd(
            'egypt_grid_factors',
            isAr ? 'السلسلة الموحدة لمعاملات الشبكة المصرية' : 'Egypt Reconciled Grid Emission Factors',
            isAr
              ? '17 سلسلة موحدة تقارن التقرير الرسمي للشركة القابضة للكهرباء 380.86 مع معاملات IFI وEmber.'
              : '17 reconciled Egypt electricity grid emission factor series across EEHC 2024/25, UNFCCC IFI Harmonised Grid v2.0, and Ember lifecycle boundaries.',
            dsPath,
            lang
          ),
          makeDatasetLd(
            'egypt_electricity_regulations',
            isAr ? 'سجل لوائح جهاز تنظيم مرفق الكهرباء المصري' : 'EgyptERA Electricity Regulation Register',
            isAr
              ? '149 وثيقة رسمية مفهرسة من جهاز تنظيم مرفق الكهرباء تشمل صافي القياس وعقود P2P وتخزين الطاقة.'
              : '149 indexed official EgyptERA PDF circulars, model contracts, net metering rules, P2P wheeling frameworks, and storage permits.',
            dsPath,
            lang
          ),
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'البيانات' : 'Datasets', path: dsPath },
          ]),
        ],
      };
    },
  },
  {
    path: '/methodology',
    outFile: 'methodology.html',
    title: 'Methodology, Worked CBAM Case & Trust Ledger | Thabit Labs',
    description:
      'EU CBAM calculation formulas, Egypt grid boundary reconciliation, CN 7214 worked factory case, SHA-256 release changelog, and data-handling SLA.',
    titleAr: 'المنهجية والحالة التطبيقية وسجل الثقة | ثابت لابز',
    descriptionAr:
      'معادلات حساب CBAM ومطابقة حدود الشبكة المصرية ومثال مصنع CN 7214 وسجل الإصدارات SHA-256 ومعايير الأمان ومستوى الخدمة.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const methPath = isAr ? '/ar/methodology' : '/methodology';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'المنهجية والثقة' : 'Methodology & Trust', path: methPath },
          ]),
        ],
      };
    },
  },
  {
    path: '/contact',
    outFile: 'contact.html',
    title: 'Contact & Commercial Licensing Desk | Thabit Labs LLC',
    description:
      'Contact Thabit Labs LLC for Pro Data and API commercial licences, enterprise redistribution agreements, billing support, and legal compliance notices.',
    titleAr: 'التواصل ومكتب التراخيص التجارية | ثابت لابز',
    descriptionAr:
      'تواصل مع شركة Thabit Labs LLC لطلبات تراخيص Pro التجارية للبيانات والواجهة البرمجية واتفاقيات إعادة التوزيع والفوترة والإشعارات القانونية.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'التواصل' : 'Contact', path: isAr ? '/ar/contact' : '/contact' },
          ]),
        ],
      };
    },
  },
  {
    path: '/terms',
    outFile: 'terms.html',
    title: 'Terms of Service & Licensing Rules | Thabit Labs LLC',
    description:
      'Commercial and open-core Terms of Service for Thabit Labs LLC websites, browser calculators, structured climate-finance datasets, and Edge REST APIs.',
    titleAr: 'شروط الخدمة وقواعد التراخيص | ثابت لابز',
    descriptionAr:
      'شروط الخدمة للتراخيص المفتوحة والتجارية لمواقع وحاسبات ومجموعات بيانات والواجهة البرمجية لشركة Thabit Labs LLC (نيو مكسيكو، الولايات المتحدة).',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'شروط الخدمة' : 'Terms of Service', path: isAr ? '/ar/terms' : '/terms' },
          ]),
        ],
      };
    },
  },
  {
    path: '/privacy',
    outFile: 'privacy.html',
    title: 'Privacy Policy & Local Storage Notice | Thabit Labs',
    description:
      'Privacy Policy for Thabit Labs LLC detailing local browser calculator execution, commercial billing privacy, essential storage, and data retention rights.',
    titleAr: 'سياسة الخصوصية والتخزين المحلي | ثابت لابز',
    descriptionAr:
      'سياسة الخصوصية لشركة Thabit Labs LLC حول التشغيل المحلي للحاسبات في المتصفح وخصوصية الفوترة التجارية والتخزين الأساسي وحقوق حفظ البيانات.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'سياسة الخصوصية' : 'Privacy Policy', path: isAr ? '/ar/privacy' : '/privacy' },
          ]),
        ],
      };
    },
  },
  {
    path: '/refund',
    outFile: 'refund.html',
    title: 'Refund & Cancellation Policy | Thabit Labs LLC Billing',
    description:
      'Refund and cancellation terms for Thabit Labs LLC annual Pro Data and API commercial subscriptions and custom fixed-scope analytical packages.',
    titleAr: 'سياسة الاسترداد والإلغاء | فواتير ثابت لابز',
    descriptionAr:
      'شروط الاسترداد والإلغاء لاشتراكات Pro التجارية السنوية للبيانات والواجهة البرمجية والحزم التحليلية المخصصة لدى شركة Thabit Labs LLC.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'سياسة الاسترداد' : 'Refund Policy', path: isAr ? '/ar/refund' : '/refund' },
          ]),
        ],
      };
    },
  },
  {
    path: '/cbam-egypt-steel/',
    outFile: 'cbam-egypt-steel/index.html',
    title: 'EU CBAM Egypt Steel Defaults (CN 7214, 7208, 7213)',
    description:
      'Verified EU CBAM default intensities for 200 Egypt iron and steel CN codes including CN 7214 rebar, CN 7208 hot-rolled coil, and 2026-2034 ETS costs.',
    titleAr: 'معاملات CBAM للصلب المصري (CN 7214 و7208 و7213)',
    descriptionAr:
      'معاملات الكربون الافتراضية لآلية CBAM الأوروبية لعدد 200 كود جمركي للحديد والصلب المصري تشمل حديد التسليح واللفائف وحاسبة تكاليف 2026-2034.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const p = isAr ? '/ar/cbam-egypt-steel/' : '/cbam-egypt-steel/';
      const cfg = SECTOR_CONFIGS['/cbam-egypt-steel/'];
      const faqs = isAr ? cfg.faqsAr : cfg.faqs;
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? cfg.nameAr : 'EU CBAM Egypt Steel', path: p },
          ]),
          makeDatasetLd(
            'cbam_egypt_2026',
            isAr ? cfg.h1Ar : 'EU CBAM Egypt Steel Default Emissions',
            isAr
              ? '200 كود جمركي للحديد والصلب من جداول المفوضية الأوروبية مع منحنى تكلفة 2026-2034.'
              : '200 iron and steel CN codes compiled from European Commission CBAM default tables with 2026-2034 liability schedules.',
            p,
            lang
          ),
          {
            '@type': 'FAQPage',
            inLanguage: lang,
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
      };
    },
  },
  {
    path: '/cbam-egypt-cement/',
    outFile: 'cbam-egypt-cement/index.html',
    title: 'EU CBAM Egypt Cement Defaults (CN 2523 Clinker Table)',
    description:
      'Egypt-specific EU CBAM default emission intensities for CN 2523 clinker, white and grey Portland cement, indirect power scope, and 2026-2034 costs.',
    titleAr: 'معاملات CBAM للأسمنت المصري (جدول الكلنكر CN 2523)',
    descriptionAr:
      'المعاملات الافتراضية الخاصة بمصر في آلية CBAM الأوروبية للكلنكر والأسمنت البورتلاندي الأبيض والرمادي مع نطاق الكهرباء غير المباشر وحاسبة 2026-2034.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const p = isAr ? '/ar/cbam-egypt-cement/' : '/cbam-egypt-cement/';
      const cfg = SECTOR_CONFIGS['/cbam-egypt-cement/'];
      const faqs = isAr ? cfg.faqsAr : cfg.faqs;
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? cfg.nameAr : 'EU CBAM Egypt Cement', path: p },
          ]),
          makeDatasetLd(
            'cbam_egypt_2026',
            isAr ? cfg.h1Ar : 'EU CBAM Egypt Cement Default Emissions',
            isAr
              ? '8 أكواد جمركية للأسمنت منها 6 معاملات خاصة بمصر تشمل الكلنكر والأسمنت البورتلاندي.'
              : '8 cement CN codes (6 Egypt-specific) including CN 2523 clinker and Portland cement default emission intensities.',
            p,
            lang
          ),
          {
            '@type': 'FAQPage',
            inLanguage: lang,
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
      };
    },
  },
  {
    path: '/cbam-egypt-aluminium/',
    outFile: 'cbam-egypt-aluminium/index.html',
    title: 'EU CBAM Egypt Aluminium Defaults (CN 7601, 7604, 7606)',
    description:
      'All 24 Egypt-specific EU CBAM aluminium CN codes including CN 7601 unwrought, CN 7604 profiles, and CN 7606 sheets with 2026-2034 cost calculator.',
    titleAr: 'معاملات CBAM للألمنيوم المصري (CN 7601 و7604 و7606)',
    descriptionAr:
      'جميع الأكواد الجمركية 24 الخاصة بمصر للألمنيوم في آلية CBAM الأوروبية بما فيها الألمنيوم الخام والقطاعات والألواح مع حاسبة 2026-2034.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const p = isAr ? '/ar/cbam-egypt-aluminium/' : '/cbam-egypt-aluminium/';
      const cfg = SECTOR_CONFIGS['/cbam-egypt-aluminium/'];
      const faqs = isAr ? cfg.faqsAr : cfg.faqs;
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? cfg.nameAr : 'EU CBAM Egypt Aluminium', path: p },
          ]),
          makeDatasetLd(
            'cbam_egypt_2026',
            isAr ? cfg.h1Ar : 'EU CBAM Egypt Aluminium Default Emissions',
            isAr
              ? '24 كوداً جمركياً للألمنيوم المصري تغطي الخام والقضبان والقطاعات والألواح المدرفلة.'
              : '24 Egypt-specific aluminium CN codes covering unwrought metal, bars, profiles, and rolled sheets under EU CBAM.',
            p,
            lang
          ),
          {
            '@type': 'FAQPage',
            inLanguage: lang,
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
      };
    },
  },
  {
    path: '/cbam-egypt-fertilisers/',
    outFile: 'cbam-egypt-fertilisers/index.html',
    title: 'EU CBAM Egypt Fertilisers Defaults (CN 3102, CN 2814)',
    description:
      'All 27 Egypt-specific EU CBAM fertiliser CN codes including CN 3102 urea, CN 2814 anhydrous ammonia, and ammonium nitrate with 1% mark-up calculator.',
    titleAr: 'معاملات CBAM للأسمدة المصرية (CN 3102 وCN 2814)',
    descriptionAr:
      'جميع الأكواد 27 الخاصة بمصر للأسمدة في آلية CBAM الأوروبية تشمل اليوريا والأمونيا اللامائية ونترات الأمونيوم مع نسبة الإضافة 1%.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const p = isAr ? '/ar/cbam-egypt-fertilisers/' : '/cbam-egypt-fertilisers/';
      const cfg = SECTOR_CONFIGS['/cbam-egypt-fertilisers/'];
      const faqs = isAr ? cfg.faqsAr : cfg.faqs;
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? cfg.nameAr : 'EU CBAM Egypt Fertilisers', path: p },
          ]),
          makeDatasetLd(
            'cbam_egypt_2026',
            isAr ? cfg.h1Ar : 'EU CBAM Egypt Fertilisers Default Emissions',
            isAr
              ? '27 كوداً جمركياً للأسمدة المصرية تغطي اليوريا والأمونيا وحمض النيتريك والأسمدة النيتروجينية.'
              : '27 Egypt-specific fertiliser CN codes covering urea, ammonia, nitric acid, and mixed nitrogen fertilisers under EU CBAM.',
            p,
            lang
          ),
          {
            '@type': 'FAQPage',
            inLanguage: lang,
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
      };
    },
  },
  {
    path: '/egypt-grid-emission-factor/',
    outFile: 'egypt-grid-emission-factor/index.html',
    title: 'Egypt Grid Emission Factor (EEHC 380.86 gCO2/kWh 2025)',
    description:
      'Reconciled Egypt electricity grid emission factors comparing EEHC 2024/25 official 380.86 gCO2/kWh against UNFCCC IFI combined margins and Ember series.',
    titleAr: 'معامل انبعاثات شبكة الكهرباء المصرية (EEHC 380.86 جم/ك.و.س)',
    descriptionAr:
      '17 سلسلة موحدة لمعامل انبعاثات شبكة الكهرباء المصرية تقارن التقرير الرسمي للشركة القابضة 380.86 جم/ك.و.س مع معاملات UNFCCC IFI وسلسلة Ember.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const p = isAr ? '/ar/egypt-grid-emission-factor/' : '/egypt-grid-emission-factor/';
      const cfg = SECTOR_CONFIGS['/egypt-grid-emission-factor/'];
      const faqs = isAr ? cfg.faqsAr : cfg.faqs;
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? cfg.nameAr : 'Egypt Grid Emission Factor', path: p },
          ]),
          makeDatasetLd(
            'egypt_grid_factors',
            isAr ? cfg.h1Ar : 'Egypt Reconciled Grid Emission Factors 2020-2025',
            isAr
              ? '17 سلسلة موحدة تقارن التقرير الرسمي للشركة القابضة ومجموع 56 محطة ومعاملات IFI وEmber.'
              : '17 reconciled grid emission factor series comparing EEHC 2024/25 official baseline, 56-plant Scope 1 sum, IFI combined margin, and Ember lifecycle.',
            p,
            lang
          ),
          {
            '@type': 'FAQPage',
            inLanguage: lang,
            mainEntity: faqs.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          },
        ],
      };
    },
  },
  {
    path: '/notes/cbam-egypt-2026',
    outFile: 'notes/cbam-egypt-2026/index.html',
    title: 'Data Note #01: Egypt 2026 EU CBAM Mark-Ups & Grid Spread | Thabit Labs',
    description:
      'Primary-source analysis of 2026-2034 EU CBAM default mark-ups across Egyptian steel, cement, aluminium, and fertilisers plus the +47.9% Egypt grid emission factor spread.',
    titleAr: 'مذكرة البيانات 01: تكلفة CBAM للصادرات المصرية وفارق الشبكة | ثابت لابز',
    descriptionAr:
      'تحليل من المصادر الأولية لنسب الإضافة الافتراضية في CBAM الأوروبية للصلب والأسمنت والألمنيوم والأسمدة المصرية مع مطابقة فارق الشبكة الكهربائية +47.9%.',
    jsonLd: (lang) => {
      const isAr = lang === 'ar';
      const p = isAr ? '/ar/notes/cbam-egypt-2026' : '/notes/cbam-egypt-2026';
      return {
        '@context': 'https://schema.org',
        '@graph': [
          ORG_LD,
          makeBreadcrumb([
            { name: isAr ? 'المنصة' : 'Platform', path: isAr ? '/ar/' : '/' },
            { name: isAr ? 'مذكرة البيانات 01' : 'Data Note #01', path: p },
          ]),
          {
            '@type': 'Article',
            headline: isAr
              ? 'مذكرة البيانات 01: كيف تشوه نسب الإضافة الافتراضية وفارق معامل الشبكة تسعير CBAM لمصر'
              : 'Data Note #01: Why Default Mark-Ups and Grid Proxies Misprice Egypt 2026 EU CBAM Exposure',
            inLanguage: lang,
            datePublished: '2026-12-20',
            dateModified: '2026-12-20',
            url: `${SITE_URL}${p}`,
            author: { '@id': `${SITE_URL}/#organization` },
            publisher: { '@id': `${SITE_URL}/#organization` },
            isAccessibleForFree: true,
          },
          makeDatasetLd(
            'cbam_egypt_2026',
            isAr ? 'مجموعة بيانات CBAM لمصر (260 كوداً جمركياً)' : 'Egypt EU CBAM Default Register (260 CN Codes)',
            isAr
              ? 'جداول المفوضية الأوروبية الكاملة للصادرات المصرية عبر 5 قطاعات مع نسب الإضافة 2026-2034.'
              : 'Compiled European Commission default emissions across 260 CN codes and 5 sectors with 2026-2034 statutory phase-in schedules.',
            p,
            lang
          ),
        ],
      };
    },
  },
];

export const SEO_ROUTES = [
  ...EN_ROUTE_DEFS.map((r) => ({
    path: r.path,
    outFile: r.outFile,
    lang: 'en',
    dir: 'ltr',
    enPath: r.path,
    arPath: toArPath(r.path),
    title: r.title,
    description: r.description,
    jsonLd: () => r.jsonLd('en'),
  })),
  ...EN_ROUTE_DEFS.map((r) => ({
    path: toArPath(r.path),
    outFile: toArOutFile(r.outFile),
    lang: 'ar',
    dir: 'rtl',
    enPath: r.path,
    arPath: toArPath(r.path),
    title: r.titleAr,
    description: r.descriptionAr,
    jsonLd: () => r.jsonLd('ar'),
  })),
];

const HTML_PRETTY_SLUGS = new Set([
  '/about',
  '/brand',
  '/docs',
  '/datasets',
  '/methodology',
  '/notes/cbam-egypt-2026',
  '/contact',
  '/terms',
  '/privacy',
  '/refund',
]);

export function normalizePath(pathname) {
  if (!pathname || pathname === '/index.html') return '/';
  let clean = pathname.split('?')[0].split('#')[0];
  if (clean === '/ar' || clean === '/ar/index.html') return '/ar/';
  if (clean.endsWith('/index.html')) {
    clean = clean.slice(0, -'index.html'.length);
  }
  const noTrail = clean.length > 1 && clean.endsWith('/') ? clean.slice(0, -1) : clean;
  const strippedHtml = noTrail.endsWith('.html') ? noTrail.slice(0, -5) : noTrail;
  if (HTML_PRETTY_SLUGS.has(strippedHtml)) {
    return strippedHtml;
  }
  if (strippedHtml.startsWith('/ar/')) {
    const arSub = strippedHtml.slice(3);
    if (HTML_PRETTY_SLUGS.has(arSub)) {
      return `/ar${arSub}`;
    }
  }
  if (SECTOR_CONFIGS[`${noTrail}/`]) return `${noTrail}/`;
  if (noTrail.startsWith('/ar/')) {
    const stripped = noTrail.slice(3);
    if (SECTOR_CONFIGS[`${stripped}/`]) return `/ar${stripped}/`;
  }
  return clean;
}
