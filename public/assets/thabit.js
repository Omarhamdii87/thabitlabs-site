/* ==========================================================================
   Thabit Labs LLC | Shared Platform Runtime (v6)
   Theme, EN/AR i18n, Global Ctrl+K Command Palette (426 records),
   Spotlight hover, Reveal motion, Active nav, Mobile drawer & Toast.
   ========================================================================== */
(function () {
  'use strict';

  var THEME_KEY = 'thabit_v5_scheme';
  var LANG_KEY = 'thabit_lang';
  var CONSENT_KEY = 'thabit_consent';

  var SHARED_I18N = {
    en: {
      'nav.platform': 'Platform',
      'nav.workbench': 'Workbench',
      'nav.datasets': 'Datasets',
      'nav.docs': 'API Docs',
      'nav.about': 'About',
      'nav.contact': 'Contact',
      'nav.search': 'Search 426 records...',
      'nav.api_live': 'API v1.0 Live',
      'footer.tagline': 'Primary-source MENA climate-finance datasets, EU CBAM engines, and Cloudflare Edge REST APIs.',
      'footer.platform': 'Platform',
      'footer.resources': 'Resources',
      'footer.legal': 'Legal',
      'footer.terms': 'Terms of Service',
      'footer.privacy': 'Privacy Policy',
      'footer.refund': 'Refund Policy',
      'footer.cookies': 'Cookie Settings',
      'footer.contact': 'Contact & Licensing',
      'footer.openapi': 'OpenAPI 3.1 Spec',
      'footer.rights': 'Thabit Labs LLC (New Mexico, USA). All rights reserved.',
      'cmdk.placeholder': 'Search 260 CBAM CN codes, 17 grid series, 149 EgyptERA PDFs, or pages...',
      'cmdk.empty': 'No matching records found. Try a CN code like 7214, "cement", "EEHC", or "net metering".',
      'cmdk.footer_nav': 'Use arrow keys to navigate, Enter to open, Esc to close',
      'cmdk.loading': 'Indexing 426 live records...',
      'cookie.title': 'Privacy & Storage Preferences',
      'cookie.desc': 'Zero advertising trackers. We store theme and language locally in your browser. Choose whether to enable privacy-first aggregate analytics.',
      'cookie.essential_label': 'Essential Storage',
      'cookie.essential_sub': 'Theme, language, and calculator state (always on)',
      'cookie.analytics_label': 'Optional Aggregate Analytics',
      'cookie.analytics_sub': 'Cookieless performance diagnostics (off by default)',
      'cookie.accept_essential': 'Accept Essential',
      'cookie.save': 'Save Preferences',
      'cookie.saved_toast': 'Storage preferences saved'
    },
    ar: {
      'nav.platform': 'المنصة',
      'nav.workbench': 'منصة التحليل',
      'nav.datasets': 'قواعد البيانات',
      'nav.docs': 'توثيق الواجهة',
      'nav.about': 'عن المختبر',
      'nav.contact': 'تواصل معنا',
      'nav.search': 'ابحث في 426 سجلاً...',
      'nav.api_live': 'API v1.0 متصل',
      'footer.tagline': 'قواعد بيانات تمويل مناخي أولية لمنطقة الشرق الأوسط وشمال أفريقيا، محركات CBAM الأوروبية، وواجهات برمجية على الحافة.',
      'footer.platform': 'المنصة',
      'footer.resources': 'الموارد',
      'footer.legal': 'قانوني',
      'footer.terms': 'شروط الخدمة',
      'footer.privacy': 'سياسة الخصوصية',
      'footer.refund': 'سياسة الاسترداد',
      'footer.cookies': 'إعدادات ملفات الارتباط',
      'footer.contact': 'التواصل والتراخيص',
      'footer.openapi': 'مواصفة OpenAPI 3.1',
      'footer.rights': 'شركة ثابت لابس (نيو مكسيكو، الولايات المتحدة). جميع الحقوق محفوظة.',
      'cmdk.placeholder': 'ابحث في 260 رمز CBAM، 17 سلسلة كهرباء، 149 قرار مرفق الكهرباء، أو الصفحات...',
      'cmdk.empty': 'لم يتم العثور على نتائج مطابقة. جرّب رمزاً مثل 7214 أو "cement" أو "صافي القياس".',
      'cmdk.footer_nav': 'استخدم الأسهم للتنقل، Enter للفتح، و Esc للإغلاق',
      'cmdk.loading': 'جارٍ فهرسة 426 سجلاً مباشراً...',
      'cookie.title': 'تفضيلات الخصوصية والتخزين',
      'cookie.desc': 'لا توجد أدوات تتبع إعلانية. نحفظ المظهر واللغة محلياً في متصفحك. اختر ما إذا كنت ترغب في تفعيل تحليلات الأداء المجمعة.',
      'cookie.essential_label': 'التخزين الأساسي',
      'cookie.essential_sub': 'المظهر واللغة وحالة الحاسبة (مفعل دائماً)',
      'cookie.analytics_label': 'تحليلات الأداء الاختيارية',
      'cookie.analytics_sub': 'تشخيص الأداء بدون ملفات تتبع (معطل افتراضياً)',
      'cookie.accept_essential': 'الأساسي فقط',
      'cookie.save': 'حفظ التفضيلات',
      'cookie.saved_toast': 'تم حفظ تفضيلات الخصوصية'
    }
  };

  /* ---------- Theme Engine ---------- */

  function getTheme() {
    try {
      var saved = localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch (e) {}
    return document.documentElement.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  }

  function applyTheme(theme, persist) {
    var mode = theme === 'light' ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', mode);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', mode);
    if (persist !== false) {
      try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
    }
    var btns = document.querySelectorAll('[data-theme-toggle]');
    btns.forEach(function (btn) {
      btn.setAttribute('aria-label', mode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
      btn.setAttribute('title', mode === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
      btn.innerHTML = mode === 'dark'
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>';
    });
  }

  /* ---------- Bilingual EN / AR Engine ---------- */

  function getLang() {
    try {
      var saved = localStorage.getItem(LANG_KEY);
      if (saved === 'ar' || saved === 'en') return saved;
    } catch (e) {}
    return document.documentElement.lang === 'ar' ? 'ar' : 'en';
  }

  function applyLang(lang, persist) {
    var code = lang === 'ar' ? 'ar' : 'en';
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    if (persist !== false) {
      try { localStorage.setItem(LANG_KEY, code); } catch (e) {}
    }

    var dict = SHARED_I18N[code] || SHARED_I18N.en;
    document.querySelectorAll('[data-i18n]').forEach(function (el) {
      var key = el.getAttribute('data-i18n');
      if (dict[key] !== undefined) {
        el.textContent = dict[key];
      }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(function (el) {
      var key = el.getAttribute('data-i18n-placeholder');
      if (dict[key] !== undefined) {
        el.setAttribute('placeholder', dict[key]);
      }
    });

    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      btn.textContent = code === 'ar' ? 'EN' : 'العربية';
      btn.setAttribute('aria-label', code === 'ar' ? 'Switch to English' : 'التبديل إلى العربية');
    });

    if (typeof window.THABIT_ON_LANG === 'function') {
      try { window.THABIT_ON_LANG(code); } catch (e) {}
    }
    try {
      window.dispatchEvent(new CustomEvent('thabit:lang', { detail: { lang: code } }));
    } catch (e) {}
  }

  /* ---------- Toast & Clipboard ---------- */

  var toastTimer = null;
  function showToast(msg) {
    var el = document.getElementById('thabit-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'thabit-toast';
      el.className = 'thabit-toast';
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.classList.remove('is-visible');
    }, 2600);
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        showToast(successMsg || 'Copied to clipboard');
      }).catch(function () {
        fallbackCopy(text, successMsg);
      });
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg || 'Copied to clipboard');
    } catch (e) {}
    document.body.removeChild(ta);
  }

  /* ---------- Lazy Dataset Loader (426 Records) ---------- */

  var dataPromise = null;
  function loadDatasets() {
    if (dataPromise) return dataPromise;
    dataPromise = Promise.all([
      fetch('/data/cbam_egypt_2026.json').then(function (r) { return r.ok ? r.json() : { codes: [] }; }).catch(function () { return { codes: [] }; }),
      fetch('/data/egypt_grid_factors.json').then(function (r) { return r.ok ? r.json() : { series: [] }; }).catch(function () { return { series: [] }; }),
      fetch('/data/egypt_electricity_regulations.json').then(function (r) { return r.ok ? r.json() : { documents: [] }; }).catch(function () { return { documents: [] }; })
    ]).then(function (res) {
      return {
        cbam: Array.isArray(res[0].codes) ? res[0].codes : [],
        grid: Array.isArray(res[1].series) ? res[1].series : [],
        regs: Array.isArray(res[2].documents) ? res[2].documents : [],
        raw: { cbam: res[0], grid: res[1], regs: res[2] }
      };
    });
    return dataPromise;
  }

  /* ---------- Global Ctrl+K Command Palette ---------- */

  var STATIC_PAGES = [
    { group: 'Pages', title: 'Platform Home & Quant Workbench', sub: 'CBAM calculator, grid factors, and EDGE simulator', href: 'index.html', badge: 'Page' },
    { group: 'Pages', title: 'About Thabit Labs & Brand Film', sub: '60-second interactive brand film and New Mexico corporate identity', href: 'about.html', badge: 'About' },
    { group: 'Pages', title: 'Edge REST API Documentation', sub: 'Live request builder, OpenAPI 3.1, cURL / Python / JS / Excel M', href: 'docs.html', badge: 'Docs' },
    { group: 'Pages', title: 'Open-Core & Pro Data Catalogue', sub: 'SHA-256 checksums, JSON & CSV exports, BibTeX / APA citations', href: 'datasets.html', badge: 'Data' },
    { group: 'Pages', title: 'Contact & Commercial Licensing', sub: 'Pro API licences, enterprise redistribution, billing & legal', href: 'contact.html', badge: 'Contact' },
    { group: 'Pages', title: 'Terms of Service', sub: 'Thabit Labs LLC commercial & open-core licence terms', href: 'terms.html', badge: 'Legal' },
    { group: 'Pages', title: 'Privacy Policy', sub: 'Local browser processing, billing metadata, Cloudflare logs', href: 'privacy.html', badge: 'Legal' },
    { group: 'Pages', title: 'Refund & Cancellation Policy', sub: '14-day SaaS refund window and milestone billing terms', href: 'refund.html', badge: 'Legal' }
  ];

  var STATIC_APIS = [
    { group: 'API Endpoints', title: 'GET /api/v1/health', sub: 'Edge runtime status, version, and dataset record counts', href: 'docs.html#endpoint-health', badge: 'GET' },
    { group: 'API Endpoints', title: 'GET /api/v1/cbam', sub: 'Query 260 EU CBAM CN codes and compute EUR liability', href: 'docs.html#endpoint-cbam', badge: 'GET' },
    { group: 'API Endpoints', title: 'GET /api/v1/grid-factor', sub: 'Query 17 reconciled Egypt EEHC / IFI / Ember grid series', href: 'docs.html#endpoint-grid', badge: 'GET' },
    { group: 'API Endpoints', title: 'GET /api/v1/regulations', sub: 'Search 149 EgyptERA regulatory PDFs by keyword, year, or tag', href: 'docs.html#endpoint-regulations', badge: 'GET' },
    { group: 'API Endpoints', title: 'GET /api/v1/openapi.json', sub: 'Machine-readable OpenAPI 3.1 specification', href: '/api/v1/openapi.json', badge: 'JSON', external: true }
  ];

  var cmdkState = {
    open: false,
    items: [],
    selectedIndex: 0,
    loaded: false,
    datasets: null
  };

  function ensureCmdkModal() {
    var existing = document.getElementById('cmdk-modal');
    if (existing) return existing;

    var lang = getLang();
    var dict = SHARED_I18N[lang] || SHARED_I18N.en;
    var wrap = document.createElement('div');
    wrap.id = 'cmdk-modal';
    wrap.className = 'cmdk-backdrop';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-label', 'Command Palette');
    wrap.innerHTML =
      '<div class="cmdk-dialog">' +
        '<div class="cmdk-head">' +
          '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color:var(--amber);flex-shrink:0;" aria-hidden="true"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>' +
          '<input type="search" id="cmdk-input" class="cmdk-input" autocomplete="off" spellcheck="false" data-i18n-placeholder="cmdk.placeholder" placeholder="' + escapeHtml(dict['cmdk.placeholder']) + '">' +
          '<button type="button" class="cmdk-close" id="cmdk-close" aria-label="Close search">ESC</button>' +
        '</div>' +
        '<div class="cmdk-list" id="cmdk-list" role="listbox"></div>' +
        '<div class="cmdk-footer">' +
          '<span data-i18n="cmdk.footer_nav">' + escapeHtml(dict['cmdk.footer_nav']) + '</span>' +
          '<span class="mono" id="cmdk-count">426 records</span>' +
        '</div>' +
      '</div>';

    document.body.appendChild(wrap);

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap) closeCmdk();
    });
    document.getElementById('cmdk-close').addEventListener('click', closeCmdk);
    var input = document.getElementById('cmdk-input');
    input.addEventListener('input', function () {
      cmdkState.selectedIndex = 0;
      renderCmdkResults(input.value);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (cmdkState.items.length) {
          cmdkState.selectedIndex = (cmdkState.selectedIndex + 1) % cmdkState.items.length;
          updateCmdkSelection();
        }
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (cmdkState.items.length) {
          cmdkState.selectedIndex = (cmdkState.selectedIndex - 1 + cmdkState.items.length) % cmdkState.items.length;
          updateCmdkSelection();
        }
      } else if (e.key === 'Enter') {
        if (cmdkState.items[cmdkState.selectedIndex]) {
          e.preventDefault();
          activateCmdkItem(cmdkState.items[cmdkState.selectedIndex]);
        }
      } else if (e.key === 'Escape') {
        e.preventDefault();
        closeCmdk();
      }
    });

    return wrap;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function openCmdk(initialQuery) {
    var modal = ensureCmdkModal();
    modal.classList.add('is-open');
    cmdkState.open = true;
    var input = document.getElementById('cmdk-input');
    if (typeof initialQuery === 'string') input.value = initialQuery;
    setTimeout(function () { input.focus(); input.select(); }, 20);

    renderCmdkResults(input.value);

    if (!cmdkState.loaded) {
      var list = document.getElementById('cmdk-list');
      if (!input.value.trim()) {
        // Already showing static items; quietly load datasets in background
      } else {
        var dict = SHARED_I18N[getLang()] || SHARED_I18N.en;
        list.innerHTML = '<div class="cmdk-empty">' + escapeHtml(dict['cmdk.loading']) + '</div>';
      }
      loadDatasets().then(function (data) {
        cmdkState.datasets = data;
        cmdkState.loaded = true;
        var total = data.cbam.length + data.grid.length + data.regs.length;
        var countEl = document.getElementById('cmdk-count');
        if (countEl) countEl.textContent = total + ' records indexed';
        if (cmdkState.open) {
          renderCmdkResults(document.getElementById('cmdk-input').value);
        }
      });
    }
  }

  function closeCmdk() {
    var modal = document.getElementById('cmdk-modal');
    if (modal) modal.classList.remove('is-open');
    cmdkState.open = false;
  }

  function buildSearchResults(query) {
    var q = String(query || '').trim().toLowerCase();
    var qDigits = q.replace(/\s+/g, '');
    var results = [];

    if (!q) {
      STATIC_PAGES.slice(0, 4).forEach(function (p) { results.push(p); });
      STATIC_APIS.slice(0, 4).forEach(function (a) { results.push(a); });
      if (cmdkState.datasets) {
        cmdkState.datasets.cbam.slice(0, 3).forEach(function (c) {
          results.push(formatCbamItem(c));
        });
        cmdkState.datasets.grid.slice(0, 2).forEach(function (g) {
          results.push(formatGridItem(g));
        });
      }
      return results;
    }

    // 1. CBAM CN Codes (highest priority for digits / industrial queries)
    if (cmdkState.datasets) {
      var cbamHits = [];
      var cbam = cmdkState.datasets.cbam;
      for (var i = 0; i < cbam.length; i++) {
        var c = cbam[i];
        var hay = (c.cn_code + ' ' + c.code_digits + ' ' + c.sector + ' ' + c.category + ' ' + c.description).toLowerCase();
        if (hay.indexOf(q) !== -1 || (qDigits.length >= 2 && String(c.code_digits || '').indexOf(qDigits) !== -1)) {
          cbamHits.push(formatCbamItem(c));
          if (cbamHits.length >= 8) break;
        }
      }
      results = results.concat(cbamHits);

      // 2. Grid Emission Factors
      var gridHits = [];
      var grid = cmdkState.datasets.grid;
      for (var j = 0; j < grid.length; j++) {
        var g = grid[j];
        var ghay = (g.series_id + ' ' + g.source + ' ' + g.period + ' ' + g.metric_type + ' ' + g.notes + ' ' + g.g_per_kwh).toLowerCase();
        if (ghay.indexOf(q) !== -1) {
          gridHits.push(formatGridItem(g));
          if (gridHits.length >= 5) break;
        }
      }
      results = results.concat(gridHits);

      // 3. EgyptERA Regulatory PDFs
      var regHits = [];
      var regs = cmdkState.datasets.regs;
      for (var k = 0; k < regs.length; k++) {
        var r = regs[k];
        var rhay = ((r.title_en || '') + ' ' + (r.title_ar || '') + ' ' + (r.year || '') + ' ' + (r.number || '') + ' ' + (r.topic_tags || '') + ' ' + (r.doc_type || '')).toLowerCase();
        if (rhay.indexOf(q) !== -1) {
          regHits.push(formatRegItem(r));
          if (regHits.length >= 6) break;
        }
      }
      results = results.concat(regHits);
    }

    // 4. Pages & APIs
    STATIC_PAGES.forEach(function (p) {
      if ((p.title + ' ' + p.sub).toLowerCase().indexOf(q) !== -1) results.push(p);
    });
    STATIC_APIS.forEach(function (a) {
      if ((a.title + ' ' + a.sub).toLowerCase().indexOf(q) !== -1) results.push(a);
    });

    return results;
  }

  function formatCbamItem(c) {
    return {
      group: 'EU CBAM CN Codes',
      title: 'CN ' + c.cn_code + ' · ' + c.sector,
      sub: c.description + ' (' + c.total + ' tCO2e/t)',
      href: 'index.html?cn=' + encodeURIComponent(c.code_digits) + '#workbench',
      cn: c.code_digits,
      badge: c.egypt_specific ? 'Egypt' : 'EU Default'
    };
  }

  function formatGridItem(g) {
    return {
      group: 'Egypt Grid Factors',
      title: g.series_id + ' · ' + g.g_per_kwh + ' g/kWh',
      sub: g.source + ' (' + g.period + ')',
      href: 'index.html?tab=grid&series=' + encodeURIComponent(g.series_id) + '#workbench',
      badge: g.period
    };
  }

  function formatRegItem(r) {
    return {
      group: 'EgyptERA Regulations',
      title: r.title_en || r.title_ar || r.id,
      sub: (r.year ? r.year + ' · ' : '') + (r.doc_type || 'PDF') + (r.topic_tags ? ' · ' + r.topic_tags.replace(/;/g, ', ') : ''),
      href: r.source_url,
      external: true,
      badge: 'PDF ↗'
    };
  }

  function renderCmdkResults(query) {
    var list = document.getElementById('cmdk-list');
    if (!list) return;
    var items = buildSearchResults(query);
    cmdkState.items = items;
    if (cmdkState.selectedIndex >= items.length) cmdkState.selectedIndex = 0;

    if (!items.length) {
      var dict = SHARED_I18N[getLang()] || SHARED_I18N.en;
      list.innerHTML = '<div class="cmdk-empty">' + escapeHtml(dict['cmdk.empty']) + '</div>';
      return;
    }

    var html = '';
    var currentGroup = '';
    items.forEach(function (item, idx) {
      if (item.group !== currentGroup) {
        currentGroup = item.group;
        html += '<div class="cmdk-group-label">' + escapeHtml(currentGroup) + '</div>';
      }
      var sel = idx === cmdkState.selectedIndex ? ' is-selected' : '';
      html +=
        '<button type="button" class="cmdk-item' + sel + '" data-cmdk-idx="' + idx + '" role="option" aria-selected="' + (idx === cmdkState.selectedIndex ? 'true' : 'false') + '">' +
          '<span class="cmdk-item-main">' +
            '<span class="cmdk-item-title">' + escapeHtml(item.title) + '</span>' +
            '<span class="cmdk-item-sub">' + escapeHtml(item.sub) + '</span>' +
          '</span>' +
          '<span class="badge ' + (item.badge === 'Egypt' || item.badge === 'GET' ? 'badge-emerald' : 'badge-amber') + '">' + escapeHtml(item.badge) + '</span>' +
        '</button>';
    });
    list.innerHTML = html;

    list.querySelectorAll('[data-cmdk-idx]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var i = parseInt(btn.getAttribute('data-cmdk-idx'), 10);
        if (cmdkState.items[i]) activateCmdkItem(cmdkState.items[i]);
      });
    });
  }

  function updateCmdkSelection() {
    var list = document.getElementById('cmdk-list');
    if (!list) return;
    var nodes = list.querySelectorAll('[data-cmdk-idx]');
    nodes.forEach(function (node, idx) {
      var isSel = idx === cmdkState.selectedIndex;
      node.classList.toggle('is-selected', isSel);
      node.setAttribute('aria-selected', isSel ? 'true' : 'false');
      if (isSel) node.scrollIntoView({ block: 'nearest' });
    });
  }

  function activateCmdkItem(item) {
    closeCmdk();
    if (item.external) {
      window.open(item.href, '_blank', 'noopener,noreferrer');
      return;
    }
    var path = window.location.pathname;
    var isHome = path === '/' || path.endsWith('/index.html') || path === '';
    if (item.cn && isHome) {
      try {
        var url = new URL(window.location.href);
        url.searchParams.set('cn', item.cn);
        url.hash = '#workbench';
        window.history.replaceState({}, '', url.toString());
        window.dispatchEvent(new CustomEvent('thabit:select-cn', { detail: { cn: item.cn } }));
        var wb = document.getElementById('workbench');
        if (wb) wb.scrollIntoView({ behavior: 'smooth' });
        return;
      } catch (e) {}
    }
    window.location.href = item.href;
  }

  /* ---------- Spotlight Hover & Reveal Motion ---------- */

  function initSpotlight() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    document.addEventListener('pointermove', function (e) {
      var card = e.target && e.target.closest ? e.target.closest('.spotlight-card') : null;
      if (!card) return;
      var rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (e.clientX - rect.left) + 'px');
      card.style.setProperty('--my', (e.clientY - rect.top) + 'px');
    }, { passive: true });
  }

  function initReveal() {
    var nodes = document.querySelectorAll('.reveal');
    if (!nodes.length) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof IntersectionObserver === 'undefined') {
      nodes.forEach(function (n) { n.classList.add('is-visible'); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

    nodes.forEach(function (n) { io.observe(n); });
  }

  /* ---------- Active Nav & Mobile Drawer ---------- */

  function initNav() {
    var path = window.location.pathname.split('/').pop() || 'index.html';
    document.querySelectorAll('.site-nav .nav-link, .mobile-drawer .nav-link').forEach(function (link) {
      var href = (link.getAttribute('href') || '').split('#')[0] || 'index.html';
      if (href === path || (path === '' && href === 'index.html')) {
        if ((link.getAttribute('href') || '').indexOf('#') === -1) {
          link.classList.add('is-active');
        }
      }
    });

    var menuBtn = document.querySelector('[data-mobile-menu-toggle]');
    var drawer = document.getElementById('mobile-drawer');
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', function () {
        var open = drawer.classList.toggle('is-open');
        menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      });
      drawer.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () {
          drawer.classList.remove('is-open');
          menuBtn.setAttribute('aria-expanded', 'false');
        });
      });
    }
  }

  /* ---------- GDPR Cookie & Storage Preference Manager ---------- */

  function getConsent() {
    try {
      var raw = localStorage.getItem(CONSENT_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && typeof parsed.essential === 'boolean') return parsed;
      }
    } catch (e) {}
    return null;
  }

  function saveConsent(analyticsEnabled) {
    var record = {
      essential: true,
      analytics: !!analyticsEnabled,
      updatedAt: new Date().toISOString()
    };
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(record)); } catch (e) {}
    closeCookies();
    var dict = SHARED_I18N[getLang()] || SHARED_I18N.en;
    showToast(dict['cookie.saved_toast']);
    try {
      window.dispatchEvent(new CustomEvent('thabit:consent', { detail: record }));
    } catch (e) {}
    return record;
  }

  function ensureCookieBanner() {
    var existing = document.getElementById('thabit-cookie-banner');
    if (existing) return existing;

    var dict = SHARED_I18N[getLang()] || SHARED_I18N.en;
    var current = getConsent();
    var analyticsChecked = current && current.analytics ? ' checked' : '';

    var box = document.createElement('aside');
    box.id = 'thabit-cookie-banner';
    box.className = 'cookie-banner';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', 'Cookie and storage preferences');
    box.innerHTML =
      '<div class="cookie-header">' +
        '<span class="cookie-title" data-i18n="cookie.title">' + escapeHtml(dict['cookie.title']) + '</span>' +
        '<button type="button" class="cmdk-close" id="thabit-cookie-close" aria-label="Close preferences">✕</button>' +
      '</div>' +
      '<p class="cookie-desc" data-i18n="cookie.desc">' + escapeHtml(dict['cookie.desc']) + '</p>' +
      '<div class="cookie-row">' +
        '<div class="cookie-row-text">' +
          '<span class="cookie-row-label" data-i18n="cookie.essential_label">' + escapeHtml(dict['cookie.essential_label']) + '</span>' +
          '<span class="cookie-row-sub" data-i18n="cookie.essential_sub">' + escapeHtml(dict['cookie.essential_sub']) + '</span>' +
        '</div>' +
        '<input type="checkbox" class="cookie-switch" checked disabled aria-label="Essential storage always enabled">' +
      '</div>' +
      '<div class="cookie-row">' +
        '<label class="cookie-row-text" for="thabit-cookie-analytics" style="cursor:pointer;">' +
          '<span class="cookie-row-label" data-i18n="cookie.analytics_label">' + escapeHtml(dict['cookie.analytics_label']) + '</span>' +
          '<span class="cookie-row-sub" data-i18n="cookie.analytics_sub">' + escapeHtml(dict['cookie.analytics_sub']) + '</span>' +
        '</label>' +
        '<input type="checkbox" id="thabit-cookie-analytics" class="cookie-switch"' + analyticsChecked + '>' +
      '</div>' +
      '<div class="cookie-actions">' +
        '<button type="button" class="btn btn-ghost btn-sm" id="thabit-cookie-essential" data-i18n="cookie.accept_essential">' + escapeHtml(dict['cookie.accept_essential']) + '</button>' +
        '<button type="button" class="btn btn-primary btn-sm" id="thabit-cookie-save" data-i18n="cookie.save">' + escapeHtml(dict['cookie.save']) + '</button>' +
      '</div>';

    document.body.appendChild(box);

    document.getElementById('thabit-cookie-close').addEventListener('click', closeCookies);
    document.getElementById('thabit-cookie-essential').addEventListener('click', function () {
      var cb = document.getElementById('thabit-cookie-analytics');
      if (cb) cb.checked = false;
      saveConsent(false);
    });
    document.getElementById('thabit-cookie-save').addEventListener('click', function () {
      var cb = document.getElementById('thabit-cookie-analytics');
      saveConsent(cb ? cb.checked : false);
    });

    return box;
  }

  function openCookies() {
    var box = ensureCookieBanner();
    var current = getConsent();
    var cb = document.getElementById('thabit-cookie-analytics');
    if (cb) cb.checked = !!(current && current.analytics);
    box.classList.add('is-open');
  }

  function closeCookies() {
    var box = document.getElementById('thabit-cookie-banner');
    if (box) box.classList.remove('is-open');
  }

  function initCookies() {
    document.querySelectorAll('[data-cookie-settings]').forEach(function (el) {
      el.addEventListener('click', function (e) {
        e.preventDefault();
        openCookies();
      });
    });

    if (!getConsent()) {
      setTimeout(function () {
        if (!getConsent()) openCookies();
      }, 450);
    }
  }

  /* ---------- Bootstrap ---------- */

  function init() {
    applyTheme(getTheme(), false);
    applyLang(getLang(), false);
    initNav();
    initSpotlight();
    initReveal();
    initCookies();

    document.querySelectorAll('[data-theme-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyTheme(getTheme() === 'dark' ? 'light' : 'dark', true);
      });
    });

    document.querySelectorAll('[data-lang-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyLang(getLang() === 'en' ? 'ar' : 'en', true);
      });
    });

    document.querySelectorAll('[data-cmdk-open]').forEach(function (btn) {
      btn.addEventListener('click', function () { openCmdk(); });
    });

    document.addEventListener('keydown', function (e) {
      if ((e.ctrlKey || e.metaKey) && String(e.key).toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdkState.open) closeCmdk();
        else openCmdk();
      }
    });

    window.addEventListener('storage', function (e) {
      if (e.key === THEME_KEY && (e.newValue === 'light' || e.newValue === 'dark')) {
        applyTheme(e.newValue, false);
      }
      if (e.key === LANG_KEY && (e.newValue === 'en' || e.newValue === 'ar')) {
        applyLang(e.newValue, false);
      }
    });
  }

  window.Thabit = {
    getTheme: getTheme,
    setTheme: function (m) { applyTheme(m, true); },
    getLang: getLang,
    setLang: function (l) { applyLang(l, true); },
    openCmdk: openCmdk,
    closeCmdk: closeCmdk,
    openCookies: openCookies,
    closeCookies: closeCookies,
    getConsent: getConsent,
    toast: showToast,
    copy: copyText,
    loadDatasets: loadDatasets
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
