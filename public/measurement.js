/* No tag or consent ping until affirmative consent. Only controlled event names
   and dimensions. Never forward mailto targets, user input or URL parameters. */
(function () {
  const domain = 'thabitlabs.com', id = 'G-93FNBVYNF1', key = 'thabit_consent';
  if (![domain, 'www.' + domain].includes(location.hostname) || document.querySelector('meta[name="robots"][content*="noindex"]') && !location.pathname.endsWith('/search/')) return;
  const blocked = () => navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1';
  const language = () => document.documentElement.lang === 'ar' ? 'ar' : 'en';
  // Add an editable inbox reference to direct or dynamically generated email links.
  // No identifiers, storage, network calls or user inputs are needed for this.
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || link.protocol !== 'mailto:' ||
        link.pathname.toLowerCase() !== 'contact@thabitlabs.com') return;
    const original = link.getAttribute('href');
    const url = new URL(link.href);
    const subject = url.searchParams.get('subject') || '';
    if (subject.includes('[TLweb ')) return;
    const label = subject || (language() === 'ar' ? 'استفسار' : 'Enquiry');
    const ref = ' [TLweb ' + language().toUpperCase() + ']';
    const value = encodeURIComponent(label + ref);
    // Preserve the rest of the original encoding, including spaces in mail bodies.
    const updated = /[?&]subject=/i.test(original)
      ? original.replace(/([?&]subject=)[^&]*/i, '$1' + value)
      : original + (original.includes('?') ? '&' : '?') + 'subject=' + value;
    link.setAttribute('href', updated);
    setTimeout(() => {
      if (link.getAttribute('href') === updated) link.setAttribute('href', original);
    }, 0);
  }, true);
  let active = false;
  let pageViewed = false;
  const tag = function () { window.dataLayer.push(arguments); };
  function measure(name, fields = {}) {
    if (!active || blocked()) return;
    tag('event', name, {send_to:id, site_language:language(), ...fields});
  }
  function enable(yes) {
    if (!yes || blocked()) {
      if (active) {
        active = false;
        window['ga-disable-' + id] = true;
        tag('consent','update',{analytics_storage:'denied'});
        for (const c of document.cookie.split(';')) {
          const name = c.split('=')[0].trim();
          if (name === '_ga' || name === '_ga_' + id.slice(2)) {
            for (const d of ['', '; Domain=' + domain]) document.cookie = name + '=; Max-Age=0; Path=/' + d;
          }
        }
      }
      return;
    }
    if (active) return;
    active = true;
    window['ga-disable-' + id] = false;
    window.dataLayer = window.dataLayer || [];
    // Resuming consent on this document is not another page load.
    if (pageViewed) {
      tag('consent','update',{analytics_storage:'granted'});
      return;
    }
    tag('consent','default',{analytics_storage:'granted',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    const clean = location.origin + location.pathname;
    let from = '';
    try { from = new URL(document.referrer).origin; } catch {}
    // The Analytics destination also runs on container initialisation, before
    // it reads the on-page config. Both stages need the same safe defaults.
    const settings = {send_page_view:false,page_location:clean,page_referrer:from,
      allow_google_signals:false,allow_ad_personalization_signals:false,cookie_expires:15552000};
    tag('set',settings);
    tag('js',new Date());
    tag('config',id,settings);
    measure('page_view');
    pageViewed = true;
    if (!document.getElementById('optional-ga4')) {
      const script = document.createElement('script');
      script.async = true;
      script.id = 'optional-ga4';
      script.referrerPolicy = 'no-referrer';
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
      document.head.appendChild(script);
    }
  }
  document.addEventListener('click', e => {
    if (!active || e.defaultPrevented) return;
    const a = e.target.closest('a[href]');
    if (!a) return;
    if (a.protocol === 'mailto:' && a.pathname.toLowerCase() === 'contact@thabitlabs.com') {
      const topic = a.dataset.enquiry;
      const route = ['pro','enterprise','custom','open','sandbox'].includes(topic) ? topic :
        a.closest('#df-send') ? 'brief' : a.closest('footer') ? 'footer' : 'direct';
      measure('enquiry_email_click',{contact_route:route});
    } else if (a.origin === location.origin) {
      const file = /\.(pdf|xlsx|csv|json|bib|ris|zip)$/i.exec(a.pathname);
      if (file) measure('resource_click',{resource_type:file[1].toLowerCase()});
      if (a.hash === '#pricing') measure('pricing_click');
      if (a.hash === '#enquiry-builder') measure('enquiry_start');
    }
  });
  let localOnly = null;
  window.addEventListener('storage', e => {
    if (e.key === key || e.key === null) {
      localOnly = null;
      enable(read());
    }
  });
  window.addEventListener('pageshow', e => { if (e.persisted) enable(read()); });
  function read() {
    if (typeof localOnly === 'boolean') return localOnly;
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value?.analytics === true && value?.version === 2;
    } catch { return false; }
  }
  window.addEventListener('thabit:consent', e => {
    localOnly = e?.detail?.localOnly;
    enable(read());
  });
  enable(read());
})();
