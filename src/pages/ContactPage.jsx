import React, { useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { AstryxBreadcrumbs } from '../components/AstryxPrimitives.jsx';
import { ROUTES, localizeRoute, useApp } from '../context/AppContext.jsx';
import { getCopy } from '../data/i18n.js';

const TOPICS = [
  {
    id: 'pro',
    to: 'contact@thabitlabs.com',
    labelEn: 'Pro Data & API Commercial Licence',
    labelAr: 'ترخيص Pro التجاري للبيانات والواجهة البرمجية',
    subject: 'Pro Data & API Commercial Licence Enquiry',
  },
  {
    id: 'enterprise',
    to: 'contact@thabitlabs.com',
    labelEn: 'Enterprise Redistribution Licence',
    labelAr: 'ترخيص إعادة التوزيع المؤسسي',
    subject: 'Enterprise Redistribution Licence Enquiry',
  },
  {
    id: 'custom',
    to: 'contact@thabitlabs.com',
    labelEn: 'Custom CBAM / Grid Analytical Package',
    labelAr: 'حزمة تحليلية مخصصة لآلية CBAM أو الشبكة',
    subject: 'Custom Analytical Package Enquiry',
  },
  {
    id: 'billing',
    to: 'billing@thabitlabs.com',
    labelEn: 'Billing, Invoice, or Renewal Request',
    labelAr: 'طلب فاتورة أو تجديد اشتراك أو فوترة',
    subject: 'Billing & Invoice Request',
  },
  {
    id: 'legal',
    to: 'legal@thabitlabs.com',
    labelEn: 'Legal & Data Provenance Notice',
    labelAr: 'إشعار قانوني أو توثيق مصادر البيانات',
    subject: 'Legal & Compliance Notice',
  },
];

export default function ContactPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';
  const t = getCopy(lang).contact;

  const [topicId, setTopicId] = useState('pro');
  const [org, setOrg] = useState('');
  const [scope, setScope] = useState('');
  const [copied, setCopied] = useState(false);

  const topic = TOPICS.find((item) => item.id === topicId) || TOPICS[0];
  const fullSubject = org.trim() ? `${topic.subject}: ${org.trim()}` : topic.subject;
  const bodyLines = [
    `Organisation: ${org.trim() || '(not specified)'}`,
    `Enquiry Type: ${topic.labelEn}`,
    '',
    'Scope / Notes:',
    scope.trim() || '(please outline target CN sectors, seat count, or API call volume)',
  ].join('\n');

  const mailtoHref = `mailto:${topic.to}?subject=${encodeURIComponent(
    fullSubject
  )}&body=${encodeURIComponent(bodyLines)}`;

  const copyBrief = () => {
    const text = `To: ${topic.to}\nSubject: ${fullSubject}\n\n${bodyLines}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <div style={{ marginBlockEnd: 'var(--space-4)' }}>
            <AstryxBreadcrumbs
              label={isAr ? 'مسار التنقل' : 'Breadcrumb'}
              items={[
                { label: isAr ? 'المنصة' : 'Platform', href: localizeRoute(ROUTES.home, lang) },
                { label: isAr ? 'التواصل' : 'Contact', current: true },
              ]}
            />
          </div>
          <h1>{t.h1}</h1>
          <p>{t.lead}</p>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-grid-2">
            <div className="tl-card">
              <h2>{t.desksTitle}</h2>
              <p style={{ marginBlockStart: 'var(--space-2)' }}>{t.desksLead}</p>

              <dl style={{ margin: 0, display: 'grid', gap: 'var(--space-4)' }}>
                <div>
                  <dt className="tl-stat-label">{t.deskGeneral}</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:contact@thabitlabs.com">
                      <bdi dir="ltr">contact@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskBilling}</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:billing@thabitlabs.com">
                      <bdi dir="ltr">billing@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskLegal}</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:legal@thabitlabs.com">
                      <bdi dir="ltr">legal@thabitlabs.com</bdi>
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskOffice}</dt>
                  <dd style={{ margin: 0 }}>
                    <bdi dir="ltr">
                      1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                    </bdi>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">{t.deskFootprint}</dt>
                  <dd style={{ margin: 0, color: 'var(--muted)' }}>
                    {t.deskFootprintVal}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-4)' }}>
                <h2>{t.builderTitle}</h2>
                <span className="tl-pill tl-pill-emerald">{t.localDraftBadge}</span>
              </div>

              <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-topic">
                    {t.topicLabel}
                  </label>
                  <select
                    id="inq-topic"
                    className="tl-select"
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                  >
                    {TOPICS.map((item) => (
                      <option key={item.id} value={item.id}>
                        {isAr ? item.labelAr : item.labelEn}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-org">
                    {t.orgLabel}
                  </label>
                  <input
                    id="inq-org"
                    className="tl-input"
                    type="text"
                    placeholder={t.orgPlaceholder}
                    value={org}
                    onChange={(e) => setOrg(e.target.value)}
                  />
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-scope">
                    {t.scopeLabel}
                  </label>
                  <textarea
                    id="inq-scope"
                    className="tl-textarea"
                    placeholder={t.scopePlaceholder}
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                  />
                </div>

                <div className="tl-actions">
                  <a className="tl-btn tl-btn-primary" href={mailtoHref}>
                    <Mail size={16} aria-hidden="true" />
                    <span>{t.openMail}</span>
                  </a>
                  <button type="button" className="tl-btn tl-btn-secondary" onClick={copyBrief}>
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    <span>{copied ? t.copiedBrief : t.copyBrief}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
