import React from 'react';
import { localizeRoute, ROUTES } from '../context/AppContext.jsx';

const subjects = {
  grid: ['Egyptian grid emission factors', 'معاملات انبعاثات شبكة الكهرباء المصرية'],
  regs: ['EgyptERA electricity regulations', 'لوائح جهاز تنظيم مرفق الكهرباء'],
  coverage: ['CBAM defaults by CN code and source table', 'قيم CBAM الافتراضية حسب البند الجمركي وجدول المصدر'],
  cbam: ['Egyptian CBAM defaults', 'قيم الكربون الافتراضية لمصر'],
  steel: ['Egyptian steel exports', 'صادرات الصلب المصري'],
  cement: ['Egyptian cement exports', 'صادرات الأسمنت المصري'],
  aluminium: ['Egyptian aluminium exports', 'صادرات الألمنيوم المصري'],
  fertilisers: ['Egyptian fertiliser exports', 'صادرات الأسمدة المصرية'],
  portfolio: ['Multi-product CBAM estimates', 'تقديرات الكربون لعدة منتجات'],
};

export function subjectLabel(key, ar) {
  return Object.hasOwn(subjects, key) ? subjects[key][ar ? 1 : 0] : '';
}

export function enquiryUrl(lang, topic, area, anchor = 'enquiry-builder') {
  const query = new URLSearchParams({ topic });
  if (subjectLabel(area, false)) query.set('area', area);
  return localizeRoute(ROUTES.contact, lang) + '?' + query + '#' + anchor;
}

export default function DataAccess({ lang, area, sectorPage = false }) {
  const ar = lang === 'ar';
  const t = (en, arabic) => ar ? arabic : en;
  const sectorPrompt = {
    steel: t('Tracking rebar and coil orders?', 'هل تتابع طلبات حديد التسليح واللفائف؟'),
    cement: t('Comparing clinker and cement contracts?', 'هل تقارن عقود الكلنكر والأسمنت؟'),
    aluminium: t('Tracking several aluminium products?', 'هل تتابع أكثر من منتج ألمنيوم؟'),
    fertilisers: t('Comparing urea and ammonia shipments?', 'هل تقارن شحنات اليوريا والأمونيا؟'),
    portfolio: t('Repeating this portfolio review?', 'هل تراجع هذه المجموعة بصفة دورية؟'),
  }[area];
  const grid = area === 'grid';
  const regs = area === 'regs';
  const endpoint = grid ? 'grid-factor' : regs ? 'regulations' : 'cbam-calc';
  const docs = localizeRoute(ROUTES.docs, lang) + '?endpoint=' + encodeURIComponent('/api/v1/' + endpoint) + '#builder';
  return (
    <section className="tl-access" id="data-access" aria-labelledby="access-title">
      <div>
        {!sectorPage && <div className="tl-access-label">{subjectLabel(area, ar)}</div>}
        <h2 id="access-title">{grid
          ? t('Will you need this factor again?', 'هل تحتاج هذا المعامل في كل تقرير؟')
          : regs ? t('Following a specific regulation?', 'هل تتابع لائحة بعينها؟')
          : sectorPrompt || t('Pricing more than one shipment?', 'هل تحسب تكلفة أكثر من شحنة؟')}</h2>
        <p>{grid
          ? t('For one report, keep the source, period and gases with the figure. For recurring reports, test the API or ask about update alerts for the series you use.',
              'لتقرير واحد، احتفظ بالمصدر والفترة والغازات المشمولة مع الرقم. للتقارير الدورية، جرّب الواجهة أو استفسر عن تنبيهات التحديث للسلسلة التي تستخدمها.')
          : regs
            ? t('Search the free register by topic or year. For ongoing monitoring, tell us which decisions matter and how often your team checks them.',
                'ابحث في السجل المجاني بالموضوع أو السنة. للمتابعة الدورية، حدّد القرارات التي تهم فريقك ومواعيد مراجعتها.')
            : t('Test a single customs code with the free API. For a recurring cost review, tell us the product groups, number of codes and reporting frequency.',
                'جرّب بنداً جمركياً واحداً عبر الواجهة المجانية. للمراجعة الدورية، حدّد مجموعات المنتجات وعدد البنود ودورية التقارير.')}</p>
      </div>
      <div className="tl-access-links">
        <a href={docs}>{t('Try the free API', 'جرّب الواجهة مجاناً')}</a>
        <a className="tl-btn tl-btn-primary" href={enquiryUrl(lang, 'pro', area)}>
          {grid ? t('Ask about grid updates', 'استفسر عن تحديثات الشبكة') : regs ? t('Ask about monitoring', 'استفسر عن المتابعة') : t('Ask about bulk access', sectorPage ? 'استفسر عن حزم البيانات' : 'استفسر عن البيانات المجمّعة')}
        </a>
        <a href={enquiryUrl(lang, 'pro', area, 'licensing-tiers-heading')}>{t('Compare plans', 'قارن الباقات')}</a>
      </div>
    </section>
  );
}
