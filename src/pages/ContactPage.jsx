import React, { useState } from 'react';
import { Check, Copy, Mail } from 'lucide-react';
import { useApp } from '../context/AppContext.jsx';

const TOPICS = [
  {
    id: 'pro',
    to: 'contact@thabitlabs.com',
    label: 'Pro Data & API Commercial Licence',
    subject: 'Pro Data & API Commercial Licence Enquiry',
  },
  {
    id: 'enterprise',
    to: 'contact@thabitlabs.com',
    label: 'Enterprise Redistribution Licence',
    subject: 'Enterprise Redistribution Licence Enquiry',
  },
  {
    id: 'custom',
    to: 'contact@thabitlabs.com',
    label: 'Custom CBAM / Grid Analytical Package',
    subject: 'Custom Analytical Package Enquiry',
  },
  {
    id: 'billing',
    to: 'billing@thabitlabs.com',
    label: 'Billing, Invoice, or Renewal Request',
    subject: 'Billing & Invoice Request',
  },
  {
    id: 'legal',
    to: 'legal@thabitlabs.com',
    label: 'Legal & Data Provenance Notice',
    subject: 'Legal & Compliance Notice',
  },
];

export default function ContactPage() {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  const [topicId, setTopicId] = useState('pro');
  const [org, setOrg] = useState('');
  const [scope, setScope] = useState('');
  const [copied, setCopied] = useState(false);

  const topic = TOPICS.find((t) => t.id === topicId) || TOPICS[0];
  const fullSubject = org.trim() ? `${topic.subject}: ${org.trim()}` : topic.subject;
  const bodyLines = [
    `Organisation: ${org.trim() || '(not specified)'}`,
    `Enquiry Type: ${topic.label}`,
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
          <h1>{isAr ? 'التواصل والتراخيص التجارية' : 'Contact Thabit Labs LLC'}</h1>
          <p>
            {isAr
              ? 'الرد خلال يوم عمل واحد للاستفسارات التجارية والفوترة والامتثال القانوني.'
              : 'Response target: within 1 business day for commercial licensing, billing, and legal enquiries.'}
          </p>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <div className="tl-grid-2">
            <div className="tl-card">
              <h2>{isAr ? 'القنوات الرسمية' : 'Official Desks'}</h2>
              <p style={{ marginBlockStart: 'var(--space-2)' }}>
                {isAr
                  ? 'تواصل مباشرة مع القسم المختص للتراخيص أو الفواتير أو الإشعارات القانونية.'
                  : 'Reach the right desk directly for commercial licences, Stripe invoices, or compliance notices.'}
              </p>

              <dl style={{ margin: 0, display: 'grid', gap: 'var(--space-4)' }}>
                <div>
                  <dt className="tl-stat-label">General &amp; Commercial Licensing</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:contact@thabitlabs.com">
                      contact@thabitlabs.com
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">Billing, Invoices &amp; Refunds</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:billing@thabitlabs.com">
                      billing@thabitlabs.com
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">Legal &amp; Data Compliance</dt>
                  <dd style={{ margin: 0 }}>
                    <a className="mono" href="mailto:legal@thabitlabs.com">
                      legal@thabitlabs.com
                    </a>
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">Registered Office</dt>
                  <dd style={{ margin: 0 }}>
                    1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110, USA
                  </dd>
                </div>
                <div>
                  <dt className="tl-stat-label">Operational Footprint</dt>
                  <dd style={{ margin: 0, color: 'var(--muted)' }}>
                    MENA &amp; Global Climate-Finance Infrastructure
                  </dd>
                </div>
              </dl>
            </div>

            <div className="tl-card">
              <div className="tl-section-head" style={{ marginBlockEnd: 'var(--space-4)' }}>
                <h2>{isAr ? 'إعداد رسالة الترخيص' : 'Licensing Enquiry Builder'}</h2>
                <span className="tl-pill tl-pill-emerald">Local Draft Only</span>
              </div>

              <div style={{ display: 'grid', gap: 'var(--space-4)' }}>
                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-topic">
                    Enquiry Type
                  </label>
                  <select
                    id="inq-topic"
                    className="tl-select"
                    value={topicId}
                    onChange={(e) => setTopicId(e.target.value)}
                  >
                    {TOPICS.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-org">
                    Organisation Name
                  </label>
                  <input
                    id="inq-org"
                    className="tl-input"
                    type="text"
                    placeholder="e.g. Mediterranean Industrial Exports SAE"
                    value={org}
                    onChange={(e) => setOrg(e.target.value)}
                  />
                </div>

                <div className="tl-field">
                  <label className="tl-label" htmlFor="inq-scope">
                    Datasets or Scope Notes
                  </label>
                  <textarea
                    id="inq-scope"
                    className="tl-textarea"
                    placeholder="Optional: CN sectors, monthly API volume, seat count, or target start date"
                    value={scope}
                    onChange={(e) => setScope(e.target.value)}
                  />
                </div>

                <div className="tl-actions">
                  <a className="tl-btn tl-btn-primary" href={mailtoHref}>
                    <Mail size={16} aria-hidden="true" />
                    <span>Open Draft in Mail Client</span>
                  </a>
                  <button type="button" className="tl-btn tl-btn-secondary" onClick={copyBrief}>
                    {copied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
                    <span>{copied ? 'Copied Brief' : 'Copy Subject & Brief'}</span>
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
