import { defaultForYear } from '../../lib/cbam-allocation.js';
import React, { useState } from 'react';
import { enquiryUrl } from '../components/DataAccess.jsx';
import { DATASETS } from '../data/seoRoutes.js';

const register = DATASETS.cbam;
const sectorsAr = {
  'Iron and steel': 'الحديد والصلب',
  Fertilisers: 'الأسمدة',
  Aluminium: 'الألمنيوم',
  Cement: 'الأسمنت',
  Hydrogen: 'الهيدروجين',
};

function coverage(rows) {
  const sectors = register.counts.sectors.map(name => {
    const codes = rows.filter(row => row.sector === name);
    const egypt = codes.filter(row => row.egypt_specific).length;
    return { name, total: codes.length, egypt, fallback: codes.length - egypt };
  }).filter(s => s.total).sort((a,b) => b.total - a.total);
  const fallback = sectors.reduce((sum,s) => sum + s.fallback, 0);
  return { sectors, fallback, total: rows.length };
}

const registers = [2026, 2027].map(year => {
  const rows = register.codes.map(row => defaultForYear(row, year));
  return { all: coverage(rows), traded: coverage(rows.filter(code => code.egypt_exports_2025)) };
});

export default function DefaultCoverage({ lang }) {
  const [tradeOnly, setTradeOnly] = useState(true);
  const ar = lang === 'ar';
  const [year, setYear] = useState(2027);
  const { traded, all } = registers[year - 2026];
  const { sectors, fallback, total } = tradeOnly ? traded : all;
  const steel = sectors.find(row => row.name === 'Iron and steel');
  return (
    <section id="coverage" className="tl-section tl-coverage" aria-labelledby="coverage-heading">
      <div className="tl-container">
        <div className="tl-section-head">
          <h2 id="coverage-heading">{ar ? 'أي البنود لها قيم خاصة بمصر؟' : 'Which codes have Egypt-specific defaults?'}</h2>
          <div className="tl-actions" role="group" aria-label={ar ? 'سنة الاستيراد' : 'Import year'}>
            {[2026, 2027].map(y => (
              <button key={y} type="button" className={'tl-tab' + (year === y ? ' is-active' : '')}
                aria-pressed={year === y} onClick={() => setYear(y)}>{y}</button>
            ))}
          </div>
          <div className="tl-actions" role="group" aria-label={ar ? 'البنود المشمولة' : 'Codes included'}>
            {[true, false].map(only => (
              <button key={String(only)} type="button" className={'tl-tab' + (tradeOnly === only ? ' is-active' : '')}
                aria-pressed={tradeOnly === only} onClick={() => setTradeOnly(only)}>
                {only ? (ar ? 'صادرات 2025' : '2025 exports') : (ar ? 'كل البنود' : 'All codes')}
              </button>
            ))}
          </div>
        </div>
        <div className="coverage-split">
          <div role="status" aria-atomic="true">
            <strong className="coverage-ratio tabular">
              {ar ? `${fallback} من ${total}` : `${fallback} of ${total}`}
            </strong>
            <p>{tradeOnly
              ? (ar ? 'بنداً مسجلاً للصادرات المصرية إلى الاتحاد الأوروبي في 2025 يستخدم الجدول البديل.' : 'codes flagged for Egyptian exports to the EU in 2025 use the fallback table.')
              : (ar ? 'بنداً في السجل الكامل يستخدم الجدول البديل.' : 'codes in the full register use the fallback table.')}</p>
            <p>{ar
              ? `منها ${steel.fallback} بنداً للحديد والصلب. راجع البند الجمركي قبل اختيار القيمة الافتراضية.`
              : `Iron and steel account for ${steel.fallback} of those codes. Check the exact CN code before choosing a default.`}</p>
          </div>
          <table className="coverage-table" aria-label={ar ? 'عدد البنود حسب القطاع ومصدر القيمة' : 'Code counts by sector and source of default'}>
            <thead>
              <tr>
                <th scope="col">{ar ? 'القطاع' : 'Sector'}</th>
                <th scope="col">{ar ? 'خاص بمصر' : 'Egypt-specific'}</th>
                <th scope="col">{ar ? 'البديل' : 'Fallback'}</th>
              </tr>
            </thead>
            <tbody>
              {sectors.map(s => (
                <tr key={s.name}>
                  <th scope="row">
                    {ar ? sectorsAr[s.name] : s.name}
                    <span className="coverage-bar" aria-hidden="true">
                      <span style={{ width: (100 * s.egypt / s.total) + '%' }} />
                    </span>
                  </th>
                  <td>{s.egypt}</td>
                  <td>{s.fallback}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="coverage-method">
          {ar
            ? 'نحسب كل بند مرة واحدة بصرف النظر عن وزن الصادرات أو قيمتها. نطابق بيانات التجارة من Eurostat Comext لعام 2025 مع جداول المفوضية الأوروبية. إذا غابت قيمة خاصة بمصر نستخدم جدول «الدول والأقاليم الأخرى».'
            : 'Each code counts once, regardless of trade value or tonnage. We match Eurostat Comext 2025 trade flags to European Commission defaults. Codes without an Egypt entry use the “Other countries and territories” table.'}
          {' '}<a href={DATASETS.manifest.datasets.cbam_egypt_2026.static_url} download>
            {ar ? 'حمّل بيانات 2026 (JSON)' : 'Download the 2026 register (JSON)'}
          </a>{' · '}
          <a href="https://eur-lex.europa.eu/eli/reg_impl/2026/2865/oj/eng">{ar ? 'تعديل 2027' : '2027 amendment'}</a>
        </p>
        <div className="tl-file-links">
          <strong>{ar ? 'هل تراجع بنوداً متعددة بانتظام؟' : 'Reviewing several codes regularly?'}</strong>
          <a href={enquiryUrl(lang, 'pro', 'coverage')}>
            {ar ? 'استفسر عن ترخيص تحديثات القيم الافتراضية' : 'Ask about licensing updates to CBAM defaults'}
          </a>
        </div>
      </div>
    </section>
  );
}
