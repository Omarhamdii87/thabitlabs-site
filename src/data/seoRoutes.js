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

function makeDatasetLd(key, name, description, url) {
  return {
    '@type': 'Dataset',
    name,
    description,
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
      'جميع الأكواد الجمركية الـ24 للألمنيوم تحمل معاملات خاصة بمصر تشمل الألمنيوم الخام والقضبان والألواح.',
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
      'جميع الأكواد الـ27 للأسمدة تحمل معاملات خاصة بمصر تشمل اليوريا والأمونيا اللامائية ونترات الأمونيوم.',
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
  },
};

export const SEO_ROUTES = [
  {
    path: '/',
    outFile: 'index.html',
    title: 'Thabit Labs | MENA Climate Finance Data & EU CBAM API',
    description:
      'Primary-source EU CBAM Egypt defaults, reconciled EEHC grid emission factors, and 149 EgyptERA circulars delivered via Cloudflare Edge REST APIs.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        {
          '@type': 'SoftwareApplication',
          name: 'Thabit Labs Quant Workbench',
          applicationCategory: 'FinanceApplication',
          operatingSystem: 'Web',
          url: `${SITE_URL}/`,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          publisher: { '@id': `${SITE_URL}/#organization` },
        },
        {
          '@type': 'FAQPage',
          mainEntity: [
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
    }),
  },
  {
    path: '/about.html',
    outFile: 'about.html',
    title: 'About Thabit Labs | MENA Climate Data Infrastructure',
    description:
      'Interactive 60-second brand film and corporate identity for Thabit Labs LLC, registered in Albuquerque, New Mexico, building MENA climate data infrastructure.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'About', path: '/about.html' },
        ]),
      ],
    }),
  },
  {
    path: '/docs.html',
    outFile: 'docs.html',
    title: 'Edge REST API v1.0 Reference | Thabit Labs OpenAPI 3.1',
    description:
      'Interactive Cloudflare Edge REST API documentation for querying 260 EU CBAM CN codes, 17 Egypt grid emission factors, and 149 EgyptERA regulatory PDFs.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        {
          '@type': 'WebAPI',
          name: 'Thabit Labs Edge REST API v1.0',
          documentation: `${SITE_URL}/docs.html`,
          url: `${SITE_URL}/api/v1/openapi.json`,
          provider: { '@id': `${SITE_URL}/#organization` },
        },
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'API Docs', path: '/docs.html' },
        ]),
      ],
    }),
  },
  {
    path: '/datasets.html',
    outFile: 'datasets.html',
    title: 'Open Data Catalogue & SHA-256 Manifest | Thabit Labs',
    description:
      'Download CC BY 4.0 climate-finance JSON snapshots with live SHA-256 verification: EU CBAM Egypt defaults, EEHC grid factors, and EgyptERA register.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeDatasetLd(
          'cbam_egypt_2026',
          'EU CBAM Egypt Defaults 2026',
          '260 EU CBAM CN codes including 61 Egypt-specific default emission intensities and 2026-2034 phase-in mark-up schedules.',
          '/datasets.html'
        ),
        makeDatasetLd(
          'egypt_grid_factors',
          'Egypt Reconciled Grid Emission Factors',
          '17 reconciled Egypt electricity grid emission factor series across EEHC 2024/25, UNFCCC IFI Harmonised Grid v2.0, and Ember lifecycle boundaries.',
          '/datasets.html'
        ),
        makeDatasetLd(
          'egypt_electricity_regulations',
          'EgyptERA Electricity Regulation Register',
          '149 indexed official EgyptERA PDF circulars, model contracts, net metering rules, P2P wheeling frameworks, and storage permits.',
          '/datasets.html'
        ),
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'Datasets', path: '/datasets.html' },
        ]),
      ],
    }),
  },
  {
    path: '/contact.html',
    outFile: 'contact.html',
    title: 'Contact & Commercial Licensing Desk | Thabit Labs LLC',
    description:
      'Contact Thabit Labs LLC for Pro Data and API commercial licences, enterprise redistribution agreements, billing support, and legal compliance notices.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'Contact', path: '/contact.html' },
        ]),
      ],
    }),
  },
  {
    path: '/terms.html',
    outFile: 'terms.html',
    title: 'Terms of Service & Licensing Rules | Thabit Labs LLC',
    description:
      'Commercial and open-core Terms of Service for Thabit Labs LLC websites, browser calculators, structured climate-finance datasets, and Edge REST APIs.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'Terms of Service', path: '/terms.html' },
        ]),
      ],
    }),
  },
  {
    path: '/privacy.html',
    outFile: 'privacy.html',
    title: 'Privacy Policy & Local Storage Notice | Thabit Labs',
    description:
      'Privacy Policy for Thabit Labs LLC detailing local browser calculator execution, Stripe payment handling, essential storage, and data retention rights.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'Privacy Policy', path: '/privacy.html' },
        ]),
      ],
    }),
  },
  {
    path: '/refund.html',
    outFile: 'refund.html',
    title: 'Refund & Cancellation Policy | Thabit Labs LLC Billing',
    description:
      'Refund and cancellation terms for Thabit Labs LLC annual Pro Data and API commercial subscriptions and custom fixed-scope analytical packages.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'Refund Policy', path: '/refund.html' },
        ]),
      ],
    }),
  },
  {
    path: '/cbam-egypt-steel/',
    outFile: 'cbam-egypt-steel/index.html',
    title: 'EU CBAM Egypt Steel Defaults (CN 7214, 7208, 7213)',
    description:
      'Verified EU CBAM default intensities for 200 Egypt iron and steel CN codes including CN 7214 rebar, CN 7208 hot-rolled coil, and 2026-2034 ETS costs.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'EU CBAM Egypt Steel', path: '/cbam-egypt-steel/' },
        ]),
        makeDatasetLd(
          'cbam_egypt_2026',
          'EU CBAM Egypt Steel Default Emissions',
          '200 iron and steel CN codes compiled from European Commission CBAM default tables with 2026-2034 liability schedules.',
          '/cbam-egypt-steel/'
        ),
        {
          '@type': 'FAQPage',
          mainEntity: SECTOR_CONFIGS['/cbam-egypt-steel/'].faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }),
  },
  {
    path: '/cbam-egypt-cement/',
    outFile: 'cbam-egypt-cement/index.html',
    title: 'EU CBAM Egypt Cement Defaults (CN 2523 Clinker Table)',
    description:
      'Egypt-specific EU CBAM default emission intensities for CN 2523 clinker, white and grey Portland cement, indirect power scope, and 2026-2034 costs.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'EU CBAM Egypt Cement', path: '/cbam-egypt-cement/' },
        ]),
        makeDatasetLd(
          'cbam_egypt_2026',
          'EU CBAM Egypt Cement Default Emissions',
          '8 cement CN codes (6 Egypt-specific) including CN 2523 clinker and Portland cement default emission intensities.',
          '/cbam-egypt-cement/'
        ),
        {
          '@type': 'FAQPage',
          mainEntity: SECTOR_CONFIGS['/cbam-egypt-cement/'].faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }),
  },
  {
    path: '/cbam-egypt-aluminium/',
    outFile: 'cbam-egypt-aluminium/index.html',
    title: 'EU CBAM Egypt Aluminium Defaults (CN 7601, 7604, 7606)',
    description:
      'All 24 Egypt-specific EU CBAM aluminium CN codes including CN 7601 unwrought, CN 7604 profiles, and CN 7606 sheets with 2026-2034 cost calculator.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'EU CBAM Egypt Aluminium', path: '/cbam-egypt-aluminium/' },
        ]),
        makeDatasetLd(
          'cbam_egypt_2026',
          'EU CBAM Egypt Aluminium Default Emissions',
          '24 Egypt-specific aluminium CN codes covering unwrought metal, bars, profiles, and rolled sheets under EU CBAM.',
          '/cbam-egypt-aluminium/'
        ),
        {
          '@type': 'FAQPage',
          mainEntity: SECTOR_CONFIGS['/cbam-egypt-aluminium/'].faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }),
  },
  {
    path: '/cbam-egypt-fertilisers/',
    outFile: 'cbam-egypt-fertilisers/index.html',
    title: 'EU CBAM Egypt Fertilisers Defaults (CN 3102, CN 2814)',
    description:
      'All 27 Egypt-specific EU CBAM fertiliser CN codes including CN 3102 urea, CN 2814 anhydrous ammonia, and ammonium nitrate with 1% mark-up calculator.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'EU CBAM Egypt Fertilisers', path: '/cbam-egypt-fertilisers/' },
        ]),
        makeDatasetLd(
          'cbam_egypt_2026',
          'EU CBAM Egypt Fertilisers Default Emissions',
          '27 Egypt-specific fertiliser CN codes covering urea, ammonia, nitric acid, and mixed nitrogen fertilisers under EU CBAM.',
          '/cbam-egypt-fertilisers/'
        ),
        {
          '@type': 'FAQPage',
          mainEntity: SECTOR_CONFIGS['/cbam-egypt-fertilisers/'].faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }),
  },
  {
    path: '/egypt-grid-emission-factor/',
    outFile: 'egypt-grid-emission-factor/index.html',
    title: 'Egypt Grid Emission Factor (EEHC 380.86 gCO2/kWh 2025)',
    description:
      'Reconciled Egypt electricity grid emission factors comparing EEHC 2024/25 official 380.86 gCO2/kWh against UNFCCC IFI combined margins and Ember series.',
    jsonLd: () => ({
      '@context': 'https://schema.org',
      '@graph': [
        ORG_LD,
        makeBreadcrumb([
          { name: 'Platform', path: '/' },
          { name: 'Egypt Grid Emission Factor', path: '/egypt-grid-emission-factor/' },
        ]),
        makeDatasetLd(
          'egypt_grid_factors',
          'Egypt Reconciled Grid Emission Factors 2020-2025',
          '17 reconciled grid emission factor series comparing EEHC 2024/25 official baseline, 56-plant Scope 1 sum, IFI combined margin, and Ember lifecycle.',
          '/egypt-grid-emission-factor/'
        ),
        {
          '@type': 'FAQPage',
          mainEntity: SECTOR_CONFIGS['/egypt-grid-emission-factor/'].faqs.map((f) => ({
            '@type': 'Question',
            name: f.q,
            acceptedAnswer: { '@type': 'Answer', text: f.a },
          })),
        },
      ],
    }),
  },
];

export function normalizePath(pathname) {
  if (!pathname || pathname === '/index.html') return '/';
  if (pathname.endsWith('/index.html')) {
    return pathname.slice(0, -'index.html'.length);
  }
  const clean = pathname.split('?')[0].split('#')[0];
  if (SECTOR_CONFIGS[`${clean}/`]) return `${clean}/`;
  return clean;
}
