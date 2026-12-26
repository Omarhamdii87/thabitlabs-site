import { enquiryUrl } from '../components/DataAccess.jsx';
import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { DATASETS } from '../data/seoRoutes.js';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';

const factors = ['eehc_printed_2024_25', 'ember_lifecycle_2025'].map(
  id => DATASETS.grid.series.find(row => row.series_id === id).g_per_kwh
);

// Crossarms, insulators and conductors are drawn as one engraving.
function Transmission() {
  return (
    <svg viewBox="0 0 520 130" className="about-lines" fill="none" stroke="currentColor" aria-hidden="true">
      <defs>
        <pattern id="solar-hatch" width="4" height="4" patternUnits="userSpaceOnUse">
          <path d="M0 1H4" strokeWidth="2" />
        </pattern>
        <g id="support">
          <path d="M-27 120L-11 65L-5 20L0 1L5 20L11 65L27 120M-32 120H32M-26 119L19 95L-12 69L9 50L-6 30L5 19H-5L6 30L-9 50L12 69L-19 95L26 119" />
          <path d="M-41 32L-6 20H6L41 32H-41L-25 25L-20 32L-13 23L-7 32M-51 54L-9 42H9L51 54H-51L-33 49L-25 54L-17 45L-11 54M-14 76H14M-20 97H20" />
          <path strokeWidth="4" strokeDasharray="1 1.5" d="M-39 32v8M39 32v8M-49 54v8M49 54v8" />
        </g>
      </defs>
      <circle cx="366" cy="63" r="54" fill="url(#solar-hatch)" stroke="none" opacity=".6" />
      <g strokeWidth=".75">
        <path d="M0 120H520M64 125H338M422 125H505M0 107L70 112L100 108L195 118L309 109L367 114L482 102L520 108" opacity=".5" />
        <path d="M0 69Q46 88 90 77Q200 93 277 43Q385 94 520 31M0 55Q68 89 131 77Q250 95 355 43Q432 81 520 55M0 87Q45 100 85 89Q181 106 267 65Q387 110 520 57M0 80Q74 97 136 89Q262 104 365 65Q429 100 520 79" />
      </g>
      <use href="#support" transform="translate(111 55) scale(.54)" />
      <use href="#support" transform="translate(316 3)" strokeWidth="1.3" />
    </svg>
  );
}

export default function AboutPage() {
  const { lang } = useApp();
  const [mwh, setMwh] = useState(1000);
  const t = (en, ar) => lang === 'ar' ? ar : en;
  const url = route => localizeRoute(route, lang);
  const grid = url(ROUTES.home) + '?tool=grid&mwh=' + mwh + '#workbench';
  const choices = [
    [ROUTES.home + '#workbench', t('Exporters', 'للمصدّرين'), t('Estimate CBAM costs for a shipment or compare several products', 'قدّر تكلفة الكربون لشحنة واحدة أو قارن بين عدة منتجات')],
    [ROUTES.sectorGrid, t('Egypt’s grid', 'شبكة كهرباء مصر'), t('Compare generation, project and lifecycle factors', 'قارن بين معاملات التوليد والمشروعات ودورة الحياة')],
    [enquiryUrl('en', 'pro', 'grid'), t('Recurring reports', 'التقارير الدورية'), t('Ask about grid updates for your reporting cycle', 'استفسر عن تحديثات معاملات الشبكة وفق دورية تقاريرك')],
    [ROUTES.docs + '#builder', t('For developers', 'للمطورين'), t('Run a sample API request', 'جرّب طلباً على واجهة البرمجة')],
  ];
  return (
    <div className="tl-container about-page">
      <section className="about-intro">
        <div>
          <p className="about-label">{t('About Thabit Labs', 'عن ثابت لابز')}</p>
          <h1>{t('Which emissions figure belongs in your report?', 'أي رقم للانبعاثات تضعه في تقريرك؟')}</h1>
          <p className="tl-hero-lead">{t(
            'Thabit Labs builds tools for Egyptian exporters and the teams financing them. Check what an emissions factor covers, trace it to its source and test how it changes your estimate.',
            'نبني في ثابت لابز أدوات للمصدّرين في مصر والجهات التي تموّلهم. تحقّق مما يشمله معامل الانبعاثات، وارجع إلى مصدره، ثم اختبر أثره على تقديراتك.'
          )}</p>
          <div className="tl-actions">
            <a className="tl-btn tl-btn-primary" href={url(ROUTES.home) + '#workbench'}>{t('Estimate CBAM costs', 'احسب تكلفة الكربون')}</a>
            <a href={url(ROUTES.methodology)}>{t('How we calculate', 'طريقة الحساب')}</a>
          </div>
        </div>
        <figure className="about-grid">
          <figcaption>{t('Electricity in Egypt', 'الكهرباء في مصر')}</figcaption>
          <Transmission />
          <div className="about-picker" role="group" aria-label={t('Electricity use in MWh', 'استهلاك الكهرباء بالميجاوات ساعة')}>
            {[10,100,1000].map(n => (
              <button type="button" key={n} aria-pressed={mwh === n} onClick={() => setMwh(n)}><bdi>{n.toLocaleString('en-GB')} MWh</bdi></button>
            ))}
          </div>
          <div aria-live="polite" aria-atomic="true">
            {factors.map((factor, i) => (
              <div className="about-reading" key={factor}>
                <div>
                  <span>{i ? t('Lifecycle', 'دورة الحياة') : t('Direct generation', 'التوليد المباشر')}</span>
                  <strong><bdi>{Number((factor*mwh/1000).toFixed(4))} tCO₂{i ? 'e' : ''}</bdi></strong>
                </div>
                <div className="about-scale" aria-hidden="true"><div style={{width: (factor / 600 * 100) + '%'}} /></div>
                <small><bdi>{i ? 'Ember 2025' : 'EEHC 2024/25 · p. 30'} · {factor} gCO₂{i ? 'e' : ''}/kWh</bdi></small>
              </div>
            ))}
          </div>
          <p>{t('Both bars use the same scale for the selected consumption. The first figure counts CO₂ at the power plant. The second includes other gases and stages of the electricity lifecycle. The years also differ.',
            'يستخدم الشريطان المقياس نفسه للاستهلاك المختار. الرقم الأول يحسب ثاني أكسيد الكربون عند التوليد. والثاني يشمل غازات أخرى ومراحل من دورة حياة الكهرباء. وتختلف سنة القياس أيضاً.')}</p>
          <a href={grid}>{t('Compare all 17 series', 'قارن بين السلاسل الـ17')} <ArrowRight size={16} className="icon-directional" aria-hidden="true" /></a>
        </figure>
      </section>
      <nav className="about-choices" aria-label={t('Explore the data', 'استكشف البيانات')}>
        {choices.map(([route, title, detail]) => (
          <a key={route} href={url(route)}>
            <strong>{title}</strong><span>{detail}</span>
            <ArrowRight size={18} className="icon-directional" aria-hidden="true" />
          </a>
        ))}
      </nav>
      <section className="about-company">
        <div>
          <h2>{t('Sources and reuse', 'المصادر وإعادة الاستخدام')}</h2>
          <p>{t('Download the tables and check the source notes before using a figure. Estimates help you plan. They do not verify a plant’s actual emissions.',
            'نزّل الجداول وراجع ملاحظات المصدر قبل استخدام أي رقم. التقديرات تساعدك على التخطيط ولا تثبت الانبعاثات الفعلية للمصنع.')}</p>
          <a href={url(ROUTES.datasets)}>{t('Download the data', 'نزّل البيانات')}</a>
          <a href={enquiryUrl(lang, 'open')}>{t('Ask how to credit a source', 'استفسر عن توثيق المصدر')}</a>
        </div>
        <div>
          <h2>{t('Registered office', 'المقر المسجل')}</h2>
          <p>{t('Thabit Labs LLC registered in New Mexico on 4 December 2026.', 'سُجّلت شركة Thabit Labs LLC في نيو مكسيكو في 4 ديسمبر 2026.')} {t('Entity ID', 'رقم الكيان')} <bdi>0008148065</bdi></p>
          <p><bdi dir="ltr">1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA</bdi></p>
          <a href="mailto:contact@thabitlabs.com"><bdi>contact@thabitlabs.com</bdi></a>
          <a href="mailto:legal@thabitlabs.com"><bdi>legal@thabitlabs.com</bdi></a>
          <a href={url(ROUTES.brand)}>{t('Logos and press files', 'الشعارات وملفات الصحافة')}</a>
        </div>
      </section>
    </div>
  );
}
