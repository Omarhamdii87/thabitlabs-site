import React from 'react';
import { AstryxBreadcrumbs } from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';

export default function LegalPage({ doc = 'terms' }) {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).legal;

  const currentLabel =
    doc === 'privacy'
      ? t.privacyTitle
      : doc === 'refund'
      ? t.refundTitle
      : t.termsTitle;

  const sections = {
    terms: isAr
      ? ['الخدمات', 'التراخيص', 'الفواتير', 'الملكية الفكرية', 'المسؤولية', 'القانون الحاكم']
      : ['Services', 'Licences', 'Billing', 'Ownership', 'Liability', 'Governing law'],
    privacy: isAr
      ? ['البيانات', 'المدفوعات', 'التخزين', 'حقوقك', 'المقر']
      : ['Data collected', 'Payments', 'Storage', 'Your rights', 'Office'],
    refund: isAr
      ? ['الاشتراكات السنوية', 'الطلبات المخصصة', 'الفواتير', 'المقر']
      : ['Annual subscriptions', 'Custom work', 'Billing disputes', 'Office'],
  };
  const contents = (
    <nav className="tl-chapters" aria-label={isAr ? 'محتويات الصفحة' : 'On this page'}>
      {sections[doc].map((label, i) => <a key={label} href={`#section-${i + 1}`}>{label}</a>)}
    </nav>
  );

  const related = (
    <nav className="tl-file-links" aria-label={isAr ? 'سياسات ذات صلة' : 'Related policies'}>
      {doc !== 'privacy' && <a href={localizeRoute(ROUTES.privacy, lang)}>{t.privacyTitle}</a>}
      {doc !== 'terms' && <a href={localizeRoute(ROUTES.terms, lang)}>{t.termsTitle}</a>}
      {doc !== 'refund' && <a href={localizeRoute(ROUTES.refund, lang)}>{t.refundTitle}</a>}
      <a href="#main-content">{isAr ? 'العودة إلى الأعلى' : 'Back to top'}</a>
    </nav>
  );

  const breadcrumb = (
    <div style={{ marginBlockEnd: 'var(--space-4)' }}>
      <AstryxBreadcrumbs
        label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
        items={[
          { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
          { label: currentLabel, current: true },
        ]}
      />
    </div>
  );

  if (doc === 'privacy') {
    return (
      <>
        <section className="tl-page-head">
          <div className="tl-container">
            {breadcrumb}
            <h1>{t.privacyTitle}</h1>
            <p>{t.effective}</p>
            <p>{t.privacyUpdated}</p>
            {contents}
          </div>
        </section>

        <section className="tl-section tl-policy">
          <div className="tl-container">
            <article className="tl-card tl-prose">
              {isAr ? (
                <>
                  <p>
                    تحترم شركة <strong>Thabit Labs LLC</strong> خصوصيتك ولا تجمع سوى الحد الأدنى من المعلومات اللازمة لتشغيل أدواتنا البرمجية وإصدار الفواتير وتقديم الدعم الفني.
                  </p>
                  <h2 id="section-1">1. المعلومات التي نجمعها</h2>
                  <p>
                    تعمل جميع الحاسبات على <bdi dir="ltr"><code>thabitlabs.com</code></bdi> محلياً داخل متصفحك، ولا تُرسل مدخلات الحساب إلى خوادمنا. عند شراء ترخيص تجاري أو مراسلتنا بالبريد الإلكتروني، نجمع الاسم والبريد الإلكتروني المهني واسم المؤسسة وعنوان الفوترة وبيانات تأكيد الدفع فقط.
                  </p>
                  <h2 id="section-2">2. معالجة المدفوعات</h2>
                  <p>
                    تتم معالجة المدفوعات المصرفية والتجارية عبر مزودي دفع مرخصين (التحويل المصرفي الدولي أو ACH أو بوابات الدفع عند التفعيل). لا تخزن شركة Thabit Labs LLC أرقام بطاقات الدفع الكاملة على خوادمها.
                  </p>
                  <h2 id="section-3">3. التخزين والتتبع</h2>
                  <p>
                    لا نبيع البيانات الشخصية ولا نستخدم أدوات تتبع إعلانية تابعة لأطراف ثالثة. تُحفظ تفضيلات المظهر واللغة وموافقة ملفات الارتباط محلياً في متصفحك فقط، بينما تدير Cloudflare سجلات الاستضافة والأمان الأساسية. تُحمَّل الخطوط من <bdi dir="ltr">thabitlabs.com</bdi> نفسه، فلا يذهب أي طلب إلى مزود خطوط خارجي.
                  </p>
                  <p>
                    يمكنك حذف مرجع الموقع واللغة ونوع الطلب من عنوان مسودة البريد قبل إرسالها. نستخدمه لفرز الرسائل الواردة. التحليلات اختيارية. عند الموافقة، تستخدم «إحصاءات Google» ملفات ارتباط لقياس زيارات الصفحات ونقرات تنزيل البيانات وفتح البريد، دون إرسال نص الرسالة أو بيانات الحسابات التي تدخلها. تقيس Cloudflare أداء الصفحة دون ملفات ارتباط. يمكنك سحب الموافقة من إعدادات ملفات الارتباط. يتوقف قياس Google فوراً ويتوقف قياس Cloudflare عند تحميل الصفحة التالية.
                  </p>
                  <h2 id="section-4">4. الاحتفاظ بالبيانات والحقوق</h2>
                  <p>
                    نحتفظ بسجلات الفواتير والضرائب لمدة لا تقل عن 6 سنوات وفقاً لمتطلبات مسك الدفاتر الفيدرالية الأمريكية. يمكنك طلب الوصول إلى بيانات التواصل غير الإلزامية أو تصحيحها أو حذفها في أي وقت عبر البريد الإلكتروني{' '}
                    <a href="mailto:contact@thabitlabs.com">
                      <bdi dir="ltr">contact@thabitlabs.com</bdi>
                    </a>
                    .
                  </p>
                  <h2 id="section-5">5. المكتب المسجل</h2>
                  <p>
                    <bdi dir="ltr">
                      Thabit Labs LLC, 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                    </bdi>
                    . الإشعارات القانونية:{' '}
                    <a href="mailto:legal@thabitlabs.com">
                      <bdi dir="ltr">legal@thabitlabs.com</bdi>
                    </a>
                    .
                  </p>
                </>
              ) : (
                <>
                  <p>
                    Thabit Labs LLC respects your privacy and collects only the minimum
                    information required to operate our software tools, process invoices,
                    and deliver support.
                  </p>

                  <h2 id="section-1">1. Information We Collect</h2>
                  <p>
                    Browser calculators on <code>thabitlabs.com</code> run locally in your
                    browser; calculation inputs are not transmitted to our servers. When you
                    purchase a commercial licence or email us, we collect your name, business
                    email, organisation name, billing address, and payment confirmation
                    metadata.
                  </p>

                  <h2 id="section-2">2. Payment Processing</h2>
                  <p>
                    Bank and commercial payments are processed by regulated third-party providers
                    (international wire, ACH, or card processors once commercial rails are live). Thabit Labs LLC never
                    stores full payment card numbers on its servers.
                  </p>

                  <h2 id="section-3">3. Storage and Tracking</h2>
                  <p>
                    We do not sell personal data and do not deploy third-party advertising
                    trackers. Theme, language, and consent preferences are stored solely in
                    your browser local storage. Essential edge hosting and security logs are
                    handled by Cloudflare. Fonts are served from thabitlabs.com itself, so no
                    request goes to a font provider.
                  </p>
                  <p>
                    We use an editable site, language and topic reference in email subjects to sort incoming requests. You can remove it before sending. With your permission, Google Analytics uses cookies to measure visits,
                    resource clicks and email enquiries started. We exclude query strings,
                    calculator inputs and message text from these events. Cloudflare Web
                    Analytics measures performance without cookies. You can withdraw consent
                    in cookie settings. Google measurement stops immediately and Cloudflare
                    measurement stops on the next page load.
                  </p>

                  <h2 id="section-4">4. Data Retention and Rights</h2>
                  <p>
                    We retain billing and tax records for at least 6 years as required by US
                    federal bookkeeping rules. You may request access, correction, or deletion
                    of non-statutory personal contact data at any time by emailing{' '}
                    <a href="mailto:contact@thabitlabs.com">contact@thabitlabs.com</a>.
                  </p>

                  <h2 id="section-5">5. Registered Office</h2>
                  <p>
                    Thabit Labs LLC, 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110,
                    USA. Legal notices:{' '}
                    <a href="mailto:legal@thabitlabs.com">legal@thabitlabs.com</a>.
                  </p>
                </>
              )}
            </article>
            {related}
          </div>
        </section>
      </>
    );
  }

  if (doc === 'refund') {
    return (
      <>
        <section className="tl-page-head">
          <div className="tl-container">
            {breadcrumb}
            <h1>{t.refundTitle}</h1>
            <p>{t.effective}</p>
            {contents}
          </div>
        </section>

        <section className="tl-section tl-policy">
          <div className="tl-container">
            <article className="tl-card tl-prose">
              {isAr ? (
                <>
                  <h2 id="section-1">1. اشتراكات البيانات والواجهة البرمجية السنوية</h2>
                  <p>
                    يحق للمشتركين الجدد في باقة Pro طلب استرداد كامل خلال 14 يوماً تقويمياً من تاريخ الشراء الأولي بشرط عدم تنزيل حزم البيانات المجمعة أو تصديرها عبر الواجهة البرمجية. يمكن إلغاء التجديد في أي وقت قبل تاريخ الاستحقاق دون رسوم عبر مراسلة{' '}
                    <a href="mailto:billing@thabitlabs.com">
                      <bdi dir="ltr">billing@thabitlabs.com</bdi>
                    </a>
                    .
                  </p>
                  <h2 id="section-2">2. الحزم التحليلية المخصصة والتقييمات المسبقة</h2>
                  <p>
                    تخضع الحزم المخصصة محددة النطاق لفوترة المراحل المحددة في بيان العمل الموقع (SOW). تُرد الدفعات المقدمة بالكامل قبل بدء التنفيذ، وبعد بدء العمل تكون المراحل المكتملة غير قابلة للاسترداد ويُرد أي رصيد متبق للمراحل غير المنفذة خلال 10 أيام عمل من الإلغاء الكتابي.
                  </p>
                  <h2 id="section-3">3. مراجعة الفواتير والمدفوعات</h2>
                  <p>
                    عند ملاحظة أي خطأ في الفاتورة أو خصم مكرر، يرجى التواصل أولاً عبر{' '}
                    <a href="mailto:billing@thabitlabs.com">
                      <bdi dir="ltr">billing@thabitlabs.com</bdi>
                    </a>
                    . نرد خلال يوم عمل واحد ونعالج الأخطاء المؤكدة خلال 5 أيام عمل.
                  </p>
                  <h2 id="section-4">4. المكتب المسجل</h2>
                  <p>
                    <bdi dir="ltr">
                      Thabit Labs LLC, 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                    </bdi>
                    .
                  </p>
                </>
              ) : (
                <>
                  <h2 id="section-1">1. Annual SaaS &amp; Data API Subscriptions</h2>
                  <p>
                    New Pro Data &amp; API subscribers may request a full refund within 14
                    calendar days of initial purchase if bulk dataset archives have not yet
                    been downloaded or exported via API. Renewals may be cancelled at any time
                    before the renewal date with no penalty by emailing{' '}
                    <a href="mailto:billing@thabitlabs.com">billing@thabitlabs.com</a>.
                  </p>

                  <h2 id="section-2">2. Custom Analytical Packages &amp; Pre-Assessments</h2>
                  <p>
                    Custom fixed-scope packages follow milestone billing as defined in the
                    signed Statement of Work (SOW). Deposits are fully refundable prior to
                    project kick-off. Once work commences, completed milestones are
                    non-refundable and any unused future milestone balance is refunded within
                    10 business days of written cancellation.
                  </p>

                  <h2 id="section-3">3. Billing Disputes</h2>
                  <p>
                    If you notice a billing error or duplicate charge, contact{' '}
                    <a href="mailto:billing@thabitlabs.com">billing@thabitlabs.com</a> first.
                    We respond within 1 business day and resolve verified billing errors within
                    5 business days.
                  </p>

                  <h2 id="section-4">4. Registered Office</h2>
                  <p>
                    Thabit Labs LLC, 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110,
                    USA.
                  </p>
                </>
              )}
            </article>
            {related}
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          {breadcrumb}
          <h1>{t.termsTitle}</h1>
          <p>{t.effective}</p>
          {contents}
        </div>
      </section>

      <section className="tl-section tl-policy">
        <div className="tl-container">
          <article className="tl-card tl-prose">
            {isAr ? (
              <>
                <p>
                  تنظم شروط الخدمة هذه وصولك واستخدامك للمواقع وحاسبات الويب والواجهات البرمجية ومجموعات البيانات المنظمة والمخرجات التحليلية التي تقدمها شركة <strong>Thabit Labs LLC</strong>، وهي شركة ذات مسؤولية محدودة مسجلة في ولاية نيو مكسيكو بالولايات المتحدة (رقم الكيان <bdi dir="ltr">0008148065</bdi>، سارية منذ 4 ديسمبر 2026).
                </p>
                <h2 id="section-1">1. طبيعة الخدمات</h2>
                <p>
                  تقدم ثابت لابز أدوات برمجية رقمية ومجموعات بيانات منظمة للتمويل المناخي وخدمات تحليلية فنية عن بُعد. جميع المخرجات تمثل مراجع تحليلية ولا تُعد استشارة قانونية أو ضريبية أو محاسبية أو تدقيقاً نظامياً أو نصيحة استثمارية منظمة.
                </p>
                <h2 id="section-2">2. التراخيص والاستخدام المصرح به</h2>
                <p>
                  تحمل لقطات البيانات المفتوحة رخصة Creative Commons المعلنة على كل مجموعة بيانات. تمنح تراخيص Pro التجارية للبيانات والواجهة البرمجية ترخيصاً داخلياً غير حصري وغير قابل للتحويل للمؤسسة المشتركة، بينما تتطلب إعادة التوزيع التجارية للغير اتفاقية خطية منفصلة لإعادة التوزيع المؤسسي.
                </p>
                <h2 id="section-3">3. الرسوم والفوترة والضرائب</h2>
                <p>
                  تُفوتر الاشتراكات والحزم محددة النطاق بالدولار الأمريكي عبر التحويل المصرفي الدولي أو ACH أو فواتير البطاقات التجارية عند تفعيلها. تتجدد الاشتراكات سنوياً ما لم يتم الإلغاء قبل 7 أيام على الأقل من موعد التجديد عبر مراسلة{' '}
                  <a href="mailto:billing@thabitlabs.com">
                    <bdi dir="ltr">billing@thabitlabs.com</bdi>
                  </a>
                  . يتحمل العميل مسؤولية أي ضرائب محلية أو ضريبة مضافة في نطاق اختصاصه.
                </p>
                <h2 id="section-4">4. الملكية الفكرية</h2>
                <p>
                  تظل جميع الأكواد البرمجية وهياكل قواعد البيانات المجمعة والتوثيق وأصول المنهجية ملكية حصرية لشركة Thabit Labs LLC ما لم يُنص صراحة على خلاف ذلك في بيان عمل موقع.
                </p>
                <h2 id="section-5">5. تحديد المسؤولية</h2>
                <p>
                  تُقدم الخدمات كما هي دون ضمانات لملاءمتها لإفصاح تنظيمي محدد. وإلى الحد الأقصى الذي يسمح به قانون ولاية نيو مكسيكو، لا يتجاوز إجمالي مسؤولية Thabit Labs LLC الرسوم التي سددها العميل خلال الأشهر الاثني عشر السابقة للمطالبة.
                </p>
                <h2 id="section-6">6. القانون الحاكم والمكتب المسجل</h2>
                <p>
                  تخضع هذه الشروط لقوانين ولاية نيو مكسيكو بالولايات المتحدة. المكتب المسجل:{' '}
                  <bdi dir="ltr">
                    1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                  </bdi>
                  . الإشعارات القانونية:{' '}
                  <a href="mailto:legal@thabitlabs.com">
                    <bdi dir="ltr">legal@thabitlabs.com</bdi>
                  </a>{' '}
                  | الدعم:{' '}
                  <a href="mailto:contact@thabitlabs.com">
                    <bdi dir="ltr">contact@thabitlabs.com</bdi>
                  </a>
                  .
                </p>
              </>
            ) : (
              <>
                <p>
                  These Terms of Service govern your access to and use of the websites, web
                  calculators, APIs, structured datasets, and analytical deliverables provided
                  by <strong>Thabit Labs LLC</strong>, a New Mexico limited liability company (Entity ID 0008148065, effective 4 December 2026).
                </p>

                <h2 id="section-1">1. Nature of Services</h2>
                <p>
                  Thabit Labs provides digital software tools, structured climate-finance
                  datasets, and technical analytical services delivered remotely. All outputs
                  are analytical references and do not constitute legal, tax, accounting,
                  statutory audit, or regulated investment advice.
                </p>

                <h2 id="section-2">2. Licences and Permitted Use</h2>
                <p>
                  Open-core public snapshots carry the specific Creative Commons or open-source
                  licence stated on the dataset. Commercial Pro Data &amp; API Licences grant a
                  non-exclusive, non-transferable internal business licence to the subscribing
                  organisation. Commercial redistribution to third parties requires a separate
                  written Enterprise Redistribution Licence.
                </p>

                <h2 id="section-3">3. Fees, Billing and Taxes</h2>
                <p>
                  Subscriptions and fixed-scope packages are billed in US Dollars (USD) via
                  international wire transfer, ACH, or card invoicing once commercial rails are live. Subscriptions renew annually
                  unless cancelled at least 7 days before the renewal date by emailing{' '}
                  <a href="mailto:billing@thabitlabs.com">billing@thabitlabs.com</a>. Customers
                  are responsible for any local VAT, GST, or withholding obligations in their
                  own jurisdiction.
                </p>

                <h2 id="section-4">4. Intellectual Property</h2>
                <p>
                  All software code, compiled database schemas, documentation, and methodology
                  assets remain the exclusive property of Thabit Labs LLC unless explicitly
                  assigned in a signed statement of work.
                </p>

                <h2 id="section-5">5. Limitation of Liability</h2>
                <p>
                  Services are provided as is without warranties of fitness for a particular
                  regulatory filing. To the maximum extent permitted by New Mexico law, Thabit
                  Labs LLC aggregate liability shall not exceed the fees paid by the customer
                  during the 12 months preceding the claim.
                </p>

                <h2 id="section-6">6. Governing Law &amp; Registered Office</h2>
                <p>
                  These Terms are governed by the laws of the State of New Mexico, United
                  States. Registered Office: 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM
                  87110, USA. Legal notices:{' '}
                  <a href="mailto:legal@thabitlabs.com">legal@thabitlabs.com</a> | Support:{' '}
                  <a href="mailto:contact@thabitlabs.com">contact@thabitlabs.com</a>.
                </p>
              </>
            )}
          </article>
            {related}
        </div>
      </section>
    </>
  );
}
