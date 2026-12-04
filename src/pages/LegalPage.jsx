import React from 'react';
import { useApp } from '../context/AppContext.jsx';

export default function LegalPage({ doc = 'terms' }) {
  const { lang } = useApp();
  const isAr = lang === 'ar';

  if (doc === 'privacy') {
    return (
      <>
        <section className="tl-page-head">
          <div className="tl-container">
            <h1>{isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}</h1>
            <p>
              Effective: 1 January 2027. Issued by Thabit Labs LLC (New Mexico, USA).
            </p>
          </div>
        </section>

        <section className="tl-section">
          <div className="tl-container">
            <article className="tl-card tl-prose">
              <p>
                Thabit Labs LLC respects your privacy and collects only the minimum
                information required to operate our software tools, process invoices,
                and deliver support.
              </p>

              <h2>1. Information We Collect</h2>
              <p>
                Browser calculators on <code>thabitlabs.com</code> run locally in your
                browser; calculation inputs are not transmitted to our servers. When you
                purchase a commercial licence or email us, we collect your name, business
                email, organisation name, billing address, and payment confirmation
                metadata.
              </p>

              <h2>2. Payment Processing</h2>
              <p>
                Card and bank payments are processed by regulated third-party providers
                (such as Stripe, Inc., Mercury, or Relay Financial). Thabit Labs LLC never
                stores full payment card numbers on its servers.
              </p>

              <h2>3. Storage and Tracking</h2>
              <p>
                We do not sell personal data and do not deploy third-party advertising
                trackers. Theme, language, and consent preferences are stored solely in
                your browser local storage. Essential edge hosting and security logs are
                handled by Cloudflare.
              </p>

              <h2>4. Data Retention and Rights</h2>
              <p>
                We retain billing and tax records for at least 6 years as required by US
                federal bookkeeping rules. You may request access, correction, or deletion
                of non-statutory personal contact data at any time by emailing{' '}
                <a href="mailto:contact@thabitlabs.com">contact@thabitlabs.com</a>.
              </p>

              <h2>5. Registered Office</h2>
              <p>
                Thabit Labs LLC, 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110,
                USA. Legal notices:{' '}
                <a href="mailto:legal@thabitlabs.com">legal@thabitlabs.com</a>.
              </p>
            </article>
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
            <h1>{isAr ? 'سياسة الاسترداد والإلغاء' : 'Refund & Cancellation Policy'}</h1>
            <p>
              Effective: 1 January 2027. Issued by Thabit Labs LLC (New Mexico, USA).
            </p>
          </div>
        </section>

        <section className="tl-section">
          <div className="tl-container">
            <article className="tl-card tl-prose">
              <h2>1. Annual SaaS &amp; Data API Subscriptions</h2>
              <p>
                New Pro Data &amp; API subscribers may request a full refund within 14
                calendar days of initial purchase if bulk dataset archives have not yet
                been downloaded or exported via API. Renewals may be cancelled at any time
                before the renewal date with no penalty by emailing{' '}
                <a href="mailto:billing@thabitlabs.com">billing@thabitlabs.com</a>.
              </p>

              <h2>2. Custom Analytical Packages &amp; Pre-Assessments</h2>
              <p>
                Custom fixed-scope packages follow milestone billing as defined in the
                signed Statement of Work (SOW). Deposits are fully refundable prior to
                project kick-off. Once work commences, completed milestones are
                non-refundable and any unused future milestone balance is refunded within
                10 business days of written cancellation.
              </p>

              <h2>3. Billing Disputes</h2>
              <p>
                If you notice a billing error or duplicate charge, contact{' '}
                <a href="mailto:billing@thabitlabs.com">billing@thabitlabs.com</a> first.
                We respond within 1 business day and resolve verified billing errors within
                5 business days.
              </p>

              <h2>4. Registered Office</h2>
              <p>
                Thabit Labs LLC, 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM 87110,
                USA.
              </p>
            </article>
          </div>
        </section>
      </>
    );
  }

  return (
    <>
      <section className="tl-page-head">
        <div className="tl-container">
          <h1>{isAr ? 'شروط الخدمة' : 'Terms of Service'}</h1>
          <p>
            Effective: 1 January 2027. Issued by Thabit Labs LLC (New Mexico, USA).
          </p>
        </div>
      </section>

      <section className="tl-section">
        <div className="tl-container">
          <article className="tl-card tl-prose">
            <p>
              These Terms of Service govern your access to and use of the websites, web
              calculators, APIs, structured datasets, and analytical deliverables provided
              by <strong>Thabit Labs LLC</strong>, a New Mexico Limited Liability Company.
            </p>

            <h2>1. Nature of Services</h2>
            <p>
              Thabit Labs provides digital software tools, structured climate-finance
              datasets, and technical analytical services delivered remotely. All outputs
              are analytical references and do not constitute legal, tax, accounting,
              statutory audit, or regulated investment advice.
            </p>

            <h2>2. Licences and Permitted Use</h2>
            <p>
              Open-core public snapshots carry the specific Creative Commons or open-source
              licence stated on the dataset. Commercial Pro Data &amp; API Licences grant a
              non-exclusive, non-transferable internal business licence to the subscribing
              organisation. Commercial redistribution to third parties requires a separate
              written Enterprise Redistribution Licence.
            </p>

            <h2>3. Fees, Billing and Taxes</h2>
            <p>
              Subscriptions and fixed-scope packages are billed in US Dollars (USD) via
              Stripe, ACH, or international wire transfer. Subscriptions renew annually
              unless cancelled at least 7 days before the renewal date by emailing{' '}
              <a href="mailto:billing@thabitlabs.com">billing@thabitlabs.com</a>. Customers
              are responsible for any local VAT, GST, or withholding obligations in their
              own jurisdiction.
            </p>

            <h2>4. Intellectual Property</h2>
            <p>
              All software code, compiled database schemas, documentation, and methodology
              assets remain the exclusive property of Thabit Labs LLC unless explicitly
              assigned in a signed statement of work.
            </p>

            <h2>5. Limitation of Liability</h2>
            <p>
              Services are provided as is without warranties of fitness for a particular
              regulatory filing. To the maximum extent permitted by New Mexico law, Thabit
              Labs LLC aggregate liability shall not exceed the fees paid by the customer
              during the 12 months preceding the claim.
            </p>

            <h2>6. Governing Law &amp; Registered Office</h2>
            <p>
              These Terms are governed by the laws of the State of New Mexico, United
              States. Registered Office: 1209 Mountain Road Pl NE, Ste N, Albuquerque, NM
              87110, USA. Legal notices:{' '}
              <a href="mailto:legal@thabitlabs.com">legal@thabitlabs.com</a> | Support:{' '}
              <a href="mailto:contact@thabitlabs.com">contact@thabitlabs.com</a>.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
