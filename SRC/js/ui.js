/**
 * NYPO 2026 Hackathon Boilerplate — Complete UI & Motion Orchestrator
 * Owner: Person A (HTML, CSS, DOM Rendering, Charts & Mascot)
 *
 * Depends strictly on public interfaces from:
 * - window.APP_CONFIG (js/config.js)
 * - window.AppState   (js/state.js)
 * - window.AppEngine  (js/engine.js)
 *
 * Security: Never injects user input or AI responses via innerHTML.
 */
(function (global) {
  'use strict';

  var charts = {
    scores: null,
    status: null
  };

  var mascotState = {
    initialized: false,
    drawerOpen: false,
    activeTargetEl: null,
    lastTip: '',
    rafPending: false,
    io: null,
    targets: []
  };

  var pendingConfirmAction = null;
  var autoStreamTimer = null;
  var reduceMotion =
    global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function $(id) {
    return document.getElementById(id);
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function getConfig() {
    return global.APP_CONFIG || {};
  }

  function getStatusBadgeClass(status) {
    switch (status) {
      case 'High Priority':
        return 'bg-light-primary-container/25 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary';
      case 'In Progress':
        return 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container';
      case 'Done':
        return 'bg-light-surface-container dark:bg-dark-surface-container-high text-success dark:text-dark-secondary';
      case 'Flagged':
        return 'bg-amber-warm/20 text-warning dark:text-amber-warm';
      default:
        return 'bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant';
    }
  }

  /* ------------------------------------------------------------------------
     THEME & STICKY HEADER
     ------------------------------------------------------------------------ */
  function syncThemeIcons(isDark) {
    document.querySelectorAll('[data-theme-icon]').forEach(function (icon) {
      icon.textContent = isDark ? 'light_mode' : 'dark_mode';
    });
  }

  function applyTheme(theme) {
    var isDark = theme !== 'light';
    document.documentElement.classList.toggle('dark', isDark);
    syncThemeIcons(isDark);
  }

  function initStickyHeader() {
    var siteHeader = $('siteHeader');
    if (!siteHeader || document.querySelector('.header-fixed')) return;

    var fixedBar = document.createElement('div');
    fixedBar.className =
      'header-fixed bg-light-surface/95 dark:bg-dark-surface/95 glass-surface border-b border-light-outline-variant dark:border-dark-outline-variant';
    fixedBar.setAttribute('aria-hidden', 'true');

    var inner = siteHeader.cloneNode(true);
    inner.removeAttribute('id');
    inner.className =
      'max-w-[1360px] w-full mx-auto px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md';

    inner.querySelectorAll('a').forEach(function (a) {
      a.classList.remove('text-light-on-primary', 'hover:text-light-on-primary/80');
      if (!a.classList.contains('bg-light-primary-container')) {
        a.classList.add(
          'text-light-on-surface',
          'dark:text-dark-on-surface',
          'hover:text-light-primary',
          'dark:hover:text-dark-primary'
        );
      }
    });

    var clonedToggle = inner.querySelector('#themeToggleBtn');
    if (clonedToggle) clonedToggle.removeAttribute('id');
    var clonedIcon = inner.querySelector('#themeToggleIcon');
    if (clonedIcon) clonedIcon.removeAttribute('id');
    var clonedNav = inner.querySelector('#primaryNav');
    if (clonedNav) clonedNav.removeAttribute('id');

    fixedBar.appendChild(inner);
    document.body.appendChild(fixedBar);
    syncThemeIcons(document.documentElement.classList.contains('dark'));

    var lastY = global.scrollY || 0;
    var visible = false;
    global.addEventListener(
      'scroll',
      function () {
        var y = global.scrollY || 0;
        var next =
          y >= 200 && y < lastY - 4
            ? true
            : y < 200 || y > lastY + 4
            ? false
            : visible;
        if (next !== visible) {
          visible = next;
          fixedBar.classList.toggle('is-visible', visible);
          fixedBar.setAttribute('aria-hidden', String(!visible));
        }
        lastY = y;
      },
      { passive: true }
    );
  }

  /* ------------------------------------------------------------------------
     BLOOM SPLIT-TEXT, SCROLL REVEAL & COUNTERS
     ------------------------------------------------------------------------ */
  function splitLines(element) {
    if (reduceMotion || element.dataset.bloomSplitDone) return;
    var text = element.textContent.trim().replace(/\s+/g, ' ');
    if (!text) return;

    element.dataset.bloomSplitDone = '1';
    element.textContent = '';
    var words = text.split(' ');
    words.forEach(function (w, idx) {
      var span = el('span', 'inline-block', w);
      element.appendChild(span);
      if (idx < words.length - 1) {
        element.appendChild(document.createTextNode(' '));
      }
    });

    var spans = Array.from(element.children);
    var lines = [];
    var currentTop = null;
    var lineWords = [];

    spans.forEach(function (s) {
      var top = Math.round(s.getBoundingClientRect().top);
      if (currentTop === null || Math.abs(top - currentTop) <= 4) {
        currentTop = currentTop === null ? top : currentTop;
        lineWords.push(s.textContent);
      } else {
        lines.push(lineWords.join(' '));
        currentTop = top;
        lineWords = [s.textContent];
      }
    });
    if (lineWords.length) lines.push(lineWords.join(' '));

    element.textContent = '';
    lines.forEach(function (lineText, i) {
      var mask = el('span', 'bloom-line-mask');
      var inner = el('span', 'bloom-line-inner', lineText);
      inner.style.transitionDelay = i * 80 + 'ms';
      mask.appendChild(inner);
      element.appendChild(mask);
    });
  }

  function animateCounter(element, targetOverride) {
    if (element.dataset.counted === '1' && targetOverride === undefined) return;
    element.dataset.counted = '1';
    var raw =
      targetOverride !== undefined ? String(targetOverride) : element.textContent.trim();
    if (reduceMotion) {
      element.textContent = raw;
      return;
    }
    var num = parseFloat(raw.replace(/[^0-9.]/g, ''));
    if (isNaN(num)) {
      element.textContent = raw;
      return;
    }
    var suffix = raw.replace(/[0-9.,\s]/g, '');
    var start = performance.now();
    var duration = 900;
    function frame(now) {
      var p = Math.min(1, (now - start) / duration);
      var eased = 1 - Math.pow(1 - p, 3);
      var val = Math.round(num * eased);
      element.textContent = val.toLocaleString() + (p >= 1 ? suffix : '');
      if (p < 1) requestAnimationFrame(frame);
      else element.textContent = raw;
    }
    requestAnimationFrame(frame);
  }

  function initBloomMotion() {
    document.querySelectorAll('[data-bloom="lines"]').forEach(function (node) {
      if (node.offsetParent !== null) splitLines(node);
    });
    var bloomEls = Array.from(document.querySelectorAll('[data-bloom]')).filter(function (node) {
      return node.offsetParent !== null && !node.classList.contains('is-inview');
    });
    var vh = global.innerHeight || 900;
    var toObserve = [];

    bloomEls.forEach(function (node) {
      if (node.getBoundingClientRect().top < vh) {
        node.classList.add('is-inview');
        if (node.dataset.bloom === 'counter') animateCounter(node);
      } else {
        toObserve.push(node);
      }
    });

    if (!reduceMotion && 'IntersectionObserver' in global && toObserve.length) {
      var io = new IntersectionObserver(
        function (entries) {
          var batchIdx = 0;
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              var target = entry.target;
              if (target.dataset.bloom !== 'lines' && target.dataset.bloom !== 'counter') {
                target.style.transitionDelay = batchIdx * 65 + 'ms';
                batchIdx++;
              }
              target.classList.add('is-inview');
              if (target.dataset.bloom === 'counter') animateCounter(target);
              io.unobserve(target);
            }
          });
        },
        { threshold: 0.06, rootMargin: '0px 0px -24px 0px' }
      );
      toObserve.forEach(function (node) {
        io.observe(node);
      });
    } else {
      toObserve.forEach(function (node) {
        node.classList.add('is-inview');
      });
    }
  }

  /* ------------------------------------------------------------------------
     MARQUEE & BRANDING HYDRATION
     ------------------------------------------------------------------------ */
  function hydrateBrandingAndMarquee() {
    var cfg = getConfig();
    var state = global.AppState.getState();
    var brandName = (state.settings && state.settings.appName) || cfg.appName || 'ProjectName';

    document.querySelectorAll('[data-brand-name]').forEach(function (node) {
      node.textContent = brandName;
    });
    if ($('footerCopyright')) {
      $('footerCopyright').textContent = '© 2026 ' + brandName + ', Hackathon Edition';
    }
    document.title = brandName + ' — Hackathon Starter Template';

    if (cfg.domain) {
      var badge = $('heroTrackBadge');
      if (badge && cfg.domain.trackBadge) badge.textContent = cfg.domain.trackBadge;
      var sub = $('heroSubtitleText');
      if (sub && cfg.domain.heroSubtitle) sub.textContent = cfg.domain.heroSubtitle;
    }

    var rowA = $('marqueeRowA');
    var rowB = $('marqueeRowB');
    var itemsA = (cfg.domain && cfg.domain.marqueeRowA) || [];
    var itemsB = (cfg.domain && cfg.domain.marqueeRowB) || [];

    function fillMarqueeRow(container, items, alternateStyle) {
      if (!container || !items.length || container.children.length > 0) return;
      for (var copy = 0; copy < 2; copy++) {
        var group = el('div', 'flex items-center gap-gutter-md pr-gutter-md');
        if (copy === 1) group.setAttribute('aria-hidden', 'true');
        items.forEach(function (label, idx) {
          var isFilled = alternateStyle ? idx % 2 === 1 : idx % 2 === 0;
          var cls = isFilled
            ? idx === 1 && alternateStyle
              ? 'px-gutter-lg py-3 rounded-full bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-title text-title-md'
              : 'px-gutter-lg py-3 rounded-full bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface font-title text-title-md'
            : 'px-gutter-lg py-3 rounded-full border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface font-title text-title-md';
          group.appendChild(el('span', cls, label));
        });
        container.appendChild(group);
      }
    }

    fillMarqueeRow(rowA, itemsA, false);
    fillMarqueeRow(rowB, itemsB, true);
  }

  /* ------------------------------------------------------------------------
     TOAST NOTIFICATIONS
     ------------------------------------------------------------------------ */
  function showToast(type, title, message) {
    var cfg = getConfig();
    if (cfg.features && cfg.features.notifications === false) return;
    var container = $('toast-container');
    if (!container) return;

    var palette = {
      success: { icon: 'check_circle', border: 'border-lime-accent/45', color: 'text-lime-accent' },
      info: {
        icon: 'info',
        border: 'border-light-primary/45 dark:border-dark-primary/45',
        color: 'text-light-primary dark:text-dark-primary'
      },
      warning: { icon: 'warning', border: 'border-amber-warm/60', color: 'text-amber-warm' },
      error: {
        icon: 'error',
        border: 'border-light-error/60 dark:border-dark-error/60',
        color: 'text-light-error dark:text-dark-error'
      }
    }[type] || {
      icon: 'info',
      border: 'border-light-primary/45',
      color: 'text-light-primary'
    };

    var toast = el(
      'div',
      'toast-enter pointer-events-auto rounded-xl glass-surface bg-light-surface/90 dark:bg-dark-surface-container/90 border ' +
        palette.border +
        ' shadow-[0_8px_28px_rgba(0,0,0,0.28)] px-4 py-3 flex items-start gap-3'
    );
    var iconSpan = el('span', 'material-symbols-outlined ' + palette.color + ' text-title-md mt-0.5', palette.icon);
    iconSpan.setAttribute('aria-hidden', 'true');
    var body = el('div', 'flex-1');
    body.appendChild(el('p', 'font-label text-label-sm text-light-on-surface dark:text-dark-on-surface', title));
    body.appendChild(
      el('p', 'font-body text-[12px] text-light-on-surface-variant dark:text-dark-on-surface-variant', message)
    );
    toast.appendChild(iconSpan);
    toast.appendChild(body);
    container.appendChild(toast);

    setTimeout(function () {
      toast.classList.remove('toast-enter');
      toast.classList.add('toast-exit');
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 300);
    }, 3200);
  }

  /* ------------------------------------------------------------------------
     MODALS
     ------------------------------------------------------------------------ */
  function openModal(modalId, payload) {
    var modal = $(modalId);
    if (!modal) return;

    if (modalId === 'record-modal') {
      populateRecordForm(payload || null);
    } else if (modalId === 'detail-modal' && payload) {
      populateDetailModal(payload);
    } else if (modalId === 'command-palette-modal') {
      var cmdInput = $('command-palette-input');
      if (cmdInput) {
        cmdInput.value = '';
        document.querySelectorAll('[data-cmd-action]').forEach(function (row) {
          row.classList.remove('hidden');
        });
        setTimeout(function () { cmdInput.focus(); }, 40);
      }
    }

    modal.classList.remove('hidden');
    var firstInput = modal.querySelector('input:not([type="hidden"]), select, textarea, button');
    if (firstInput && modalId !== 'command-palette-modal') {
      setTimeout(function () { firstInput.focus(); }, 40);
    }
  }

  function closeModal(modalId) {
    if (modalId) {
      var modal = $(modalId);
      if (modal) modal.classList.add('hidden');
      return;
    }
    ['command-palette-modal', 'record-modal', 'detail-modal', 'confirm-modal'].forEach(function (id) {
      var m = $(id);
      if (m) m.classList.add('hidden');
    });
  }

  function openConfirm(title, message, onConfirm) {
    var titleEl = $('confirmModalTitle');
    var msgEl = $('confirmModalMessage');
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = message;
    pendingConfirmAction = onConfirm;
    openModal('confirm-modal');
  }

  function populateRecordForm(record) {
    var cfg = getConfig();
    var categories = (cfg.domain && cfg.domain.categories) || ['Gateway', 'Inference', 'Analytics'];
    var statuses = (cfg.statuses || []).map(function (s) { return s.id; });
    if (!statuses.length) statuses = ['High Priority', 'In Progress', 'Done', 'Flagged'];

    var catSel = $('recordFormCategory');
    var statusSel = $('recordFormStatus');
    if (catSel) {
      catSel.textContent = '';
      categories.forEach(function (c) {
        catSel.appendChild(el('option', '', c));
      });
    }
    if (statusSel) {
      statusSel.textContent = '';
      statuses.forEach(function (s) {
        statusSel.appendChild(el('option', '', s));
      });
    }

    $('recordModalTitle').textContent = record ? 'Edit Pipeline Record' : 'Create Pipeline Record';
    $('recordFormId').value = record ? record.id : '';
    $('recordFormTitle').value = record ? record.title : '';
    if (catSel && record) catSel.value = record.category;
    if (statusSel && record) statusSel.value = record.status;
    $('recordFormScore').value = record ? record.score : 95;
    $('recordFormLatency').value = record ? record.latencyMs : 28;
    $('recordFormOwner').value = record ? record.owner : 'Team';
    $('recordFormSummary').value = record ? record.summary : '';
    $('recordFormTags').value = record && Array.isArray(record.tags) ? record.tags.join(', ') : '';

    var errEl = $('recordFormError');
    if (errEl) {
      errEl.textContent = '';
      errEl.classList.add('hidden');
    }
  }

  function populateDetailModal(recordId) {
    var rec = global.AppEngine.getById(recordId);
    if (!rec) return;
    global.AppState.setState({ selectedRecordId: rec.id }, { type: 'select-record' });

    $('detailModalCategory').textContent = rec.category.toUpperCase() + ' · ' + rec.id;
    $('detailModalTitle').textContent = rec.title;

    var body = $('detailModalBody');
    body.textContent = '';

    var badgeRow = el('div', 'flex items-center justify-between gap-2 flex-wrap');
    badgeRow.appendChild(el('span', 'status-badge ' + getStatusBadgeClass(rec.status), rec.status));
    badgeRow.appendChild(
      el(
        'span',
        'font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant',
        'Updated ' + global.AppEngine.formatDate(rec.updatedAt, true)
      )
    );
    body.appendChild(badgeRow);

    body.appendChild(el('p', 'font-body text-body-md text-light-on-surface dark:text-dark-on-surface', rec.summary));

    var metricsGrid = el('div', 'grid grid-cols-3 gap-gutter-sm');
    [
      ['Score', rec.score + '%'],
      ['Latency', rec.latencyMs + 'ms'],
      ['Owner', rec.owner]
    ].forEach(function (pair) {
      var box = el('div', 'rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low p-3');
      box.appendChild(el('div', 'font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant', pair[0]));
      box.appendChild(el('div', 'font-headline text-title-md mt-0.5 tabular-nums', pair[1]));
      metricsGrid.appendChild(box);
    });
    body.appendChild(metricsGrid);

    if (Array.isArray(rec.tags) && rec.tags.length) {
      var tagsWrap = el('div', 'flex flex-wrap gap-1.5');
      rec.tags.forEach(function (tag) {
        tagsWrap.appendChild(
          el('span', 'px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-[11px]', '#' + tag)
        );
      });
      body.appendChild(tagsWrap);
    }

    var editBtn = $('detailEditBtn');
    if (editBtn) {
      editBtn.setAttribute('data-record-id', rec.id);
    }
  }

  /* ------------------------------------------------------------------------
     NAVIGATION
     ------------------------------------------------------------------------ */
  function navigate(viewId, updateHash) {
    var validViews = ['home', 'metrics', 'analyzer', 'monitor', 'settings'];
    var target = validViews.indexOf(viewId) !== -1 ? viewId : 'home';

    global.AppState.setState({ activeView: target }, { type: 'navigate' });

    if (updateHash !== false && global.location.hash !== '#' + target) {
      try {
        history.replaceState(null, '', '#' + target);
      } catch (_) {
        global.location.hash = target;
      }
    }

    // Close mobile nav if open
    var mob = $('mobile-nav-drawer');
    if (mob) mob.classList.add('hidden');

    renderViewVisibility(target);
    initBloomMotion();
    global.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    setTimeout(refreshMascotTargets, 120);
  }

  function renderViewVisibility(activeView) {
    var views = ['home', 'metrics', 'analyzer', 'monitor', 'settings'];
    views.forEach(function (v) {
      var node = $('view-' + v);
      if (node) node.classList.toggle('hidden', v !== activeView);
    });

    var heroTop = $('top');
    var heroSpacer = $('heroBottomSpacer');
    var heroSub = $('heroSubViewContent');
    var heroBackdrop = $('heroBackdropImg');
    var heroOverlay = $('heroBackdropOverlay');
    var heroGlowA = $('heroGlowA');
    var heroGlowB = $('heroGlowB');
    var topFrame = $('topBannerFrame');

    var isHome = activeView === 'home';
    if (heroTop) heroTop.classList.toggle('hidden', !isHome);
    if (heroSpacer) heroSpacer.classList.toggle('hidden', !isHome);
    if (heroSub) heroSub.classList.toggle('hidden', isHome);
    if (heroBackdrop) heroBackdrop.classList.toggle('hidden', !isHome);
    if (heroOverlay) heroOverlay.classList.toggle('hidden', !isHome);
    if (heroGlowA) heroGlowA.classList.toggle('hidden', !isHome);
    if (heroGlowB) heroGlowB.classList.toggle('hidden', !isHome);

    if (topFrame) {
      topFrame.classList.toggle('min-h-[720px]', isHome);
      topFrame.classList.toggle('bg-gradient-to-br', !isHome);
      topFrame.classList.toggle('from-light-primary', !isHome);
      topFrame.classList.toggle('via-light-primary-container', !isHome);
      topFrame.classList.toggle('to-light-primary', !isHome);
    }

    var subMeta = {
      metrics: {
        eyebrow: 'FEATURE 01 · LIVE METRICS',
        title: 'Real-Time Metrics & Pool Capacity',
        subtitle: 'Swap these 3 cards with your hackathon\'s live counters, model usage stats, or dataset totals.',
        showRefresh: true,
        secondaryText: 'Open Feature 2',
        secondaryView: 'analyzer'
      },
      analyzer: {
        eyebrow: 'FEATURE 02 · INTERACTIVE ANALYZER',
        title: 'Diagnostic & Scoring Tool',
        subtitle: 'Let judges enter an ID, URL, or input payload and watch your backend score, progress bar, and breakdown update live.',
        showRefresh: false,
        secondaryText: '',
        secondaryView: ''
      },
      monitor: {
        eyebrow: 'FEATURE 03 · LIVE MONITOR',
        title: 'Active Jobs & Event Stream',
        subtitle: 'Display background jobs, webhook logs, or live AI agent steps polling every 3 seconds.',
        showRefresh: false,
        secondaryText: 'Run New Analysis',
        secondaryView: 'analyzer'
      },
      settings: {
        eyebrow: 'SYSTEM · CONFIGURATION',
        title: 'Application Settings & Exports',
        subtitle: 'Configure app branding, optional Supabase AI proxy, download reports, or reset demo state.',
        showRefresh: false,
        secondaryText: 'Back to Home',
        secondaryView: 'home'
      }
    }[activeView];

    if (subMeta) {
      if ($('subViewEyebrow')) $('subViewEyebrow').textContent = subMeta.eyebrow;
      if ($('subViewTitle')) $('subViewTitle').textContent = subMeta.title;
      if ($('subViewSubtitle')) $('subViewSubtitle').textContent = subMeta.subtitle;
      if ($('btnRefreshMetrics')) $('btnRefreshMetrics').classList.toggle('hidden', !subMeta.showRefresh);
      var secLink = $('subViewSecondaryLink');
      if (secLink) {
        if (subMeta.secondaryText) {
          secLink.classList.remove('hidden');
          secLink.textContent = subMeta.secondaryText;
          secLink.setAttribute('data-nav-view', subMeta.secondaryView);
          secLink.setAttribute('href', '#' + subMeta.secondaryView);
        } else {
          secLink.classList.add('hidden');
        }
      }
    }

    document.querySelectorAll('[data-nav-view]').forEach(function (link) {
      var match = link.getAttribute('data-nav-view') === activeView;
      if (link.classList.contains('bloom-nav-link')) {
        link.classList.toggle('is-active', match);
        link.classList.toggle('underline', match);
        link.classList.toggle('underline-offset-8', match);
        link.classList.toggle('decoration-2', match);
      }
    });

    if (activeView === 'metrics') {
      renderCharts();
    }
  }

  /* ------------------------------------------------------------------------
     RENDERERS (Dashboard, Records, Sandbox, Analyzer, Monitor, Settings, Chat)
     ------------------------------------------------------------------------ */
  function renderDashboard() {
    var metrics = global.AppEngine.getMetrics();
    var state = global.AppState.getState();

    if ($('metricLatency')) $('metricLatency').textContent = String(metrics.avgLatencyMs);
    if ($('metricAccuracy')) $('metricAccuracy').textContent = String(Math.round(metrics.avgScore));
    if ($('metricRequests')) $('metricRequests').textContent = metrics.totalThroughput.toLocaleString();
    if ($('metricRuntimeMode')) {
      var hasProxy = state.settings && state.settings.supabaseUrl && state.settings.supabaseAnonKey;
      $('metricRuntimeMode').textContent = hasProxy ? 'Proxy + Fallback' : 'API + Fallback';
    }

    if ($('metricAVal')) $('metricAVal').textContent = metrics.totalRecords.toLocaleString();
    if ($('metricBVal')) $('metricBVal').textContent = String(Math.round(metrics.avgScore));
    if ($('metricCVal')) $('metricCVal').textContent = metrics.totalThroughput.toLocaleString();

    // Bento Telemetry Rings
    var mode = state.bentoMode === 'insights' ? 'insights' : 'overview';
    document.querySelectorAll('[data-bento-mode]').forEach(function (btn) {
      var active = btn.getAttribute('data-bento-mode') === mode;
      btn.setAttribute('aria-selected', String(active));
      btn.className = active
        ? 'px-4 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm transition-all duration-300'
        : 'px-4 py-1.5 rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm transition-all duration-300';
    });

    var bentoItems = (metrics.bento && metrics.bento[mode]) || [];
    bentoItems.forEach(function (item, idx) {
      var i = idx + 1;
      if ($('bento-tag-' + i)) $('bento-tag-' + i).textContent = item.tag;
      if ($('bento-title-' + i)) $('bento-title-' + i).textContent = item.title;
      if ($('bento-desc-' + i)) $('bento-desc-' + i).textContent = item.desc;
      if ($('bento-pct-' + i)) $('bento-pct-' + i).textContent = item.pct + '%';
      var ring = $('bento-ring-' + i);
      if (ring) ring.style.strokeDashoffset = String(Math.round(201 * (1 - item.pct / 100)));
    });

    // Sandbox State
    var sb = state.sandbox || {};
    var activeCls =
      'px-gutter-md py-2.5 rounded-lg border-2 border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-lg text-light-on-surface dark:text-dark-on-surface transition-colors';
    var idleCls =
      'px-gutter-md py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest font-label text-label-lg text-light-on-surface-variant dark:text-dark-on-surface-variant transition-colors';
    if ($('modeFastBtn')) $('modeFastBtn').className = sb.mode === 'deep' ? idleCls : activeCls;
    if ($('modeDeepBtn')) $('modeDeepBtn').className = sb.mode === 'deep' ? activeCls : idleCls;
    if ($('demoInput') && document.activeElement !== $('demoInput')) {
      $('demoInput').value = sb.input || '';
    }
    if ($('outputMeta')) {
      $('outputMeta').textContent =
        'LIVE RESPONSE · ' + (sb.mode === 'deep' ? 'DEEP ANALYSIS' : 'FAST MODE');
    }
    if ($('outputBadge')) {
      $('outputBadge').textContent = '200 OK · ' + (sb.lastLatencyMs || 38) + 'ms';
    }
    if ($('demoOutput')) {
      $('demoOutput').textContent = JSON.stringify(sb.lastOutput || {}, null, 2);
    }

    // Analyzer View
    var az = state.analyzer || {};
    var pActive =
      'text-left p-gutter-md rounded-lg border-2 border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container transition-colors duration-state-change';
    var pIdle =
      'text-left p-gutter-md rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface transition-colors duration-state-change';
    if ($('btnPresetA')) $('btnPresetA').className = az.preset === 'deep' ? pIdle : pActive;
    if ($('btnPresetB')) $('btnPresetB').className = az.preset === 'deep' ? pActive : pIdle;
    if ($('analyzerInput') && document.activeElement !== $('analyzerInput')) {
      $('analyzerInput').value = az.query || '';
    }
    if ($('auditMeta')) $('auditMeta').textContent = az.meta || 'ANALYSIS READY';
    if ($('targetTitle')) $('targetTitle').textContent = az.targetTitle || 'Target';
    if ($('targetSub')) $('targetSub').textContent = az.targetSub || '';
    if ($('scoreBadge')) $('scoreBadge').textContent = az.badge || 'OPTIMAL';
    if ($('scorePctText')) $('scorePctText').textContent = Number(az.score || 0).toFixed(1) + '%';
    if ($('scoreBar')) $('scoreBar').style.width = Math.min(100, Math.max(0, Number(az.score || 0))) + '%';
    if ($('passedVal')) $('passedVal').textContent = String(az.passed || 0);
    if ($('warnVal')) $('warnVal').textContent = String(az.warnings || 0);
    if ($('latVal')) $('latVal').textContent = String(az.latencyMs || 0);

    var breakdownList = $('analyzerBreakdownList');
    if (breakdownList) {
      breakdownList.textContent = '';
      (az.breakdown || []).forEach(function (chk) {
        var row = el(
          'div',
          'flex items-center justify-between px-3.5 py-2.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60'
        );
        var left = el('div', 'flex items-center gap-2');
        var isWarn = chk.status === 'warning';
        var icon = el(
          'span',
          'material-symbols-outlined text-title-md ' + (isWarn ? 'text-amber-warm' : 'text-success dark:text-dark-secondary'),
          isWarn ? 'warning' : 'check_circle'
        );
        icon.setAttribute('aria-hidden', 'true');
        left.appendChild(icon);
        left.appendChild(el('span', 'font-body text-body-md', chk.check));
        row.appendChild(left);
        row.appendChild(el('span', 'font-label text-label-sm tabular-nums', chk.score + '%'));
        breakdownList.appendChild(row);
      });
    }

    // Settings inputs
    var settings = state.settings || {};
    if ($('settingAppName') && document.activeElement !== $('settingAppName')) {
      $('settingAppName').value = settings.appName || getConfig().appName || 'BloomPulse';
    }
    if ($('settingAiProvider')) {
      $('settingAiProvider').value = settings.aiProvider || 'local';
    }
    if ($('settingSupabaseUrl') && document.activeElement !== $('settingSupabaseUrl')) {
      $('settingSupabaseUrl').value = settings.supabaseUrl || '';
    }
    if ($('settingSupabaseKey') && document.activeElement !== $('settingSupabaseKey')) {
      $('settingSupabaseKey').value = settings.supabaseAnonKey || '';
    }
  }

  function renderRecords() {
    var state = global.AppState.getState();
    var filters = state.filters || {};
    var cfg = getConfig();

    // Filter pills
    var pillsContainer = $('feed-filter-pills');
    if (pillsContainer) {
      pillsContainer.textContent = '';
      var statusOptions = ['All'].concat(
        (cfg.statuses || []).map(function (s) {
          return s.id;
        })
      );
      statusOptions.forEach(function (statusLabel) {
        var active = (filters.status || 'All') === statusLabel;
        var btn = el(
          'button',
          active
            ? 'px-4 py-1.5 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm transition-all duration-200 hover:scale-[1.03]'
            : 'px-4 py-1.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-sm transition-all duration-200 hover:border-light-primary dark:hover:border-dark-primary hover:scale-[1.03]',
          statusLabel
        );
        btn.type = 'button';
        btn.setAttribute('data-feed-filter', statusLabel);
        pillsContainer.appendChild(btn);
      });
    }

    if ($('feed-search') && document.activeElement !== $('feed-search')) {
      $('feed-search').value = filters.search || '';
    }
    if ($('feed-sort-select')) {
      $('feed-sort-select').value = (filters.sortBy || 'updatedAt') + ':' + (filters.sortDir || 'desc');
    }

    var records = global.AppEngine.list(filters);
    var grid = $('feed-cards-grid');
    var emptyCard = $('empty-state-card');
    if (!grid) return;

    grid.textContent = '';
    if (records.length === 0) {
      if (emptyCard) emptyCard.classList.remove('hidden');
      return;
    }
    if (emptyCard) emptyCard.classList.add('hidden');

    records.forEach(function (rec) {
      var card = el(
        'article',
        'bg-light-surface dark:bg-dark-surface-container rounded-xl p-gutter-lg border border-light-outline-variant dark:border-dark-outline-variant hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-gutter-md'
      );

      var topRow = el('div', 'flex items-center justify-between gap-2');
      topRow.appendChild(
        el(
          'span',
          'px-2.5 py-0.5 rounded-full font-label text-[11px] uppercase ' + getStatusBadgeClass(rec.status),
          rec.status
        )
      );
      topRow.appendChild(
        el(
          'span',
          'font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums',
          rec.latencyMs + 'ms · ' + rec.score + '%'
        )
      );
      card.appendChild(topRow);

      var body = el('div', 'cursor-pointer');
      body.setAttribute('data-action', 'inspect-record');
      body.setAttribute('data-record-id', rec.id);
      body.appendChild(el('h4', 'font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface', rec.title));
      body.appendChild(el('p', 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1', rec.summary));
      card.appendChild(body);

      var footer = el('div', 'flex items-center justify-between gap-2 pt-2 text-[12px]');
      footer.appendChild(
        el('span', 'font-label text-light-on-surface-variant dark:text-dark-on-surface-variant', rec.category + ' · ' + rec.owner)
      );

      var actions = el('div', 'flex items-center gap-2 opacity-80 hover:opacity-100 transition-opacity');
      var editBtn = el('button', 'font-label text-light-primary dark:text-dark-primary hover:underline', 'Edit');
      editBtn.type = 'button';
      editBtn.setAttribute('data-action', 'edit-record');
      editBtn.setAttribute('data-record-id', rec.id);

      var delBtn = el('button', 'font-label text-light-error dark:text-dark-error hover:underline', 'Delete');
      delBtn.type = 'button';
      delBtn.setAttribute('data-action', 'delete-record');
      delBtn.setAttribute('data-record-id', rec.id);

      actions.appendChild(editBtn);
      actions.appendChild(delBtn);
      footer.appendChild(actions);
      card.appendChild(footer);

      grid.appendChild(card);
    });
  }

  function renderMonitor() {
    var container = $('monitorActivityList');
    if (!container) return;
    var activity = global.AppState.getState().activity || [];

    container.textContent = '';
    if (!activity.length) {
      var empty = el(
        'div',
        'bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-12 text-center flex flex-col items-center gap-gutter-md'
      );
      empty.appendChild(el('h3', 'font-headline text-title-lg', 'All Pipelines Idle & Healthy'));
      empty.appendChild(
        el('p', 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant', 'Run a sandbox test, create a record, or simulate a live event to watch the stream.')
      );
      container.appendChild(empty);
      return;
    }

    activity.forEach(function (item) {
      var row = el(
        'article',
        'bg-light-surface dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant rounded-xl p-gutter-md flex items-center justify-between gap-gutter-md'
      );
      var left = el('div', 'flex items-start gap-gutter-md');
      var iconName =
        item.type === 'alert'
          ? 'warning'
          : item.type === 'create'
          ? 'add_circle'
          : item.type === 'delete'
          ? 'delete'
          : item.type === 'export'
          ? 'ios_share'
          : 'bolt';
      var iconCls =
        item.type === 'alert'
          ? 'text-amber-warm'
          : item.type === 'delete'
          ? 'text-light-error dark:text-dark-error'
          : 'text-light-primary dark:text-dark-primary';

      var iconSpan = el('span', 'material-symbols-outlined mt-0.5 ' + iconCls, iconName);
      iconSpan.setAttribute('aria-hidden', 'true');
      left.appendChild(iconSpan);

      var info = el('div');
      info.appendChild(el('h4', 'font-label text-label-lg', item.title));
      info.appendChild(
        el('p', 'font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant', item.detail)
      );
      left.appendChild(info);

      row.appendChild(left);
      row.appendChild(
        el(
          'span',
          'font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 tabular-nums',
          global.AppEngine.formatDate(item.timestamp, true)
        )
      );
      container.appendChild(row);
    });
  }

  function renderCharts() {
    var chartData = global.AppEngine.getChartData();
    var scoresCanvas = $('scoresChartCanvas');
    var statusCanvas = $('statusChartCanvas');
    var scoresFallback = $('scoresChartFallback');
    var statusFallback = $('statusChartFallback');

    if (typeof global.Chart !== 'function') {
      if (scoresFallback) {
        scoresFallback.classList.remove('hidden');
        scoresFallback.textContent =
          'Offline Chart Summary — ' +
          chartData.recordScores.labels
            .map(function (lbl, i) {
              return lbl + ': ' + chartData.recordScores.scores[i] + '%';
            })
            .join(' | ');
      }
      if (statusFallback) {
        statusFallback.classList.remove('hidden');
        statusFallback.textContent =
          'Status Counts — ' +
          chartData.statusDistribution.labels
            .map(function (lbl, i) {
              return lbl + ': ' + chartData.statusDistribution.values[i];
            })
            .join(' | ');
      }
      return;
    }

    if (scoresFallback) scoresFallback.classList.add('hidden');
    if (statusFallback) statusFallback.classList.add('hidden');

    var isDark = document.documentElement.classList.contains('dark');
    var textColor = isDark ? '#C9C4D5' : '#5F5C6B';
    var gridColor = isDark ? 'rgba(201,196,213,0.12)' : 'rgba(95,92,107,0.12)';

    if (scoresCanvas) {
      if (charts.scores) charts.scores.destroy();
      charts.scores = new global.Chart(scoresCanvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: chartData.recordScores.labels,
          datasets: [
            {
              label: 'Confidence Score (%)',
              data: chartData.recordScores.scores,
              backgroundColor: 'rgba(155, 125, 245, 0.78)',
              borderColor: '#C8BFFF',
              borderWidth: 1,
              borderRadius: 8
            },
            {
              label: 'Latency (ms)',
              data: chartData.recordScores.latencies,
              backgroundColor: 'rgba(196, 228, 61, 0.75)',
              borderColor: '#C4E43D',
              borderWidth: 1,
              borderRadius: 8
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: textColor } }
          },
          scales: {
            x: { ticks: { color: textColor }, grid: { color: gridColor } },
            y: { beginAtZero: true, ticks: { color: textColor }, grid: { color: gridColor } }
          }
        }
      });
    }

    if (statusCanvas) {
      if (charts.status) charts.status.destroy();
      charts.status = new global.Chart(statusCanvas.getContext('2d'), {
        type: 'doughnut',
        data: {
          labels: chartData.statusDistribution.labels,
          datasets: [
            {
              data: chartData.statusDistribution.values,
              backgroundColor: ['#9B7DF5', '#C4E43D', '#2E7D32', '#F4A261'],
              borderWidth: 0
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          cutout: '64%',
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, padding: 14 }
            }
          }
        }
      });
    }
  }

  /* ------------------------------------------------------------------------
     AI CHAT DRAWER & TITLE-HOPPING ANIMATED MASCOT
     ------------------------------------------------------------------------ */
  function renderChat() {
    var state = global.AppState.getState();
    var messagesEl = $('mascot-messages');
    var quickEl = $('mascot-quick-prompts');
    var providerSelect = $('mascot-provider-select');
    var sourceBadge = $('mascot-source-badge');

    if (providerSelect) {
      providerSelect.value = (state.settings && state.settings.aiProvider) || 'local';
    }

    var history = state.chatHistory || [];
    if (messagesEl) {
      messagesEl.textContent = '';
      history.forEach(function (msg) {
        var isUser = msg.role === 'user';
        var bubble = el(
          'div',
          isUser
            ? 'msg-enter self-end max-w-[85%] rounded-xl rounded-tr-sm bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary px-3.5 py-2 font-body text-body-md'
            : 'msg-enter self-start max-w-[90%] rounded-xl rounded-tl-sm bg-light-surface-container dark:bg-dark-surface-container-high border border-light-outline-variant/60 dark:border-dark-outline-variant/60 px-3.5 py-2.5 font-body text-body-md text-light-on-surface dark:text-dark-on-surface'
        );

        bubble.appendChild(el('p', '', msg.text));
        if (!isUser && msg.source) {
          var srcLabel =
            msg.source === 'groq'
              ? 'Groq AI'
              : msg.source === 'gemini'
              ? 'Gemini AI'
              : 'Local Assistant';
          bubble.appendChild(
            el(
              'span',
              'block mt-1 font-label text-[10px] uppercase tracking-wider text-light-primary dark:text-dark-primary',
              srcLabel
            )
          );
          if (sourceBadge) sourceBadge.textContent = msg.source.toUpperCase();
        }
        messagesEl.appendChild(bubble);
      });
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    if (quickEl && quickEl.children.length === 0) {
      var prompts = (getConfig().domain && getConfig().domain.quickPrompts) || [
        'Dashboard summary',
        'Top & lowest metrics',
        'Status breakdown',
        'Give demo tips'
      ];
      prompts.forEach(function (promptText) {
        var chip = el(
          'button',
          'px-2.5 py-1 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface transition-colors',
          promptText
        );
        chip.type = 'button';
        chip.setAttribute('data-quick-prompt', promptText);
        quickEl.appendChild(chip);
      });
    }
  }

  async function sendChatPrompt(promptText) {
    var clean = String(promptText || '').trim();
    if (!clean) return;

    var typing = $('mascot-typing');
    var providerSelect = $('mascot-provider-select');
    var provider = providerSelect ? providerSelect.value : undefined;
    if (typing) typing.classList.remove('hidden');

    try {
      await global.AppEngine.askAI(clean, provider);
    } finally {
      if (typing) typing.classList.add('hidden');
    }
  }

  function updateMascotPosition() {
    mascotState.rafPending = false;
    var widget = $('ai-mascot-widget');
    if (!widget) return;

    var vw = global.innerWidth || 1280;
    var vh = global.innerHeight || 800;
    var rect = widget.getBoundingClientRect();
    var widgetW = rect.width || 330;
    var widgetH = rect.height || 92;

    // On mobile or when chat drawer is open, dock safely bottom-right
    if (vw < 768 || mascotState.drawerOpen) {
      var dockX = Math.max(12, vw - widgetW - 18);
      var dockY = Math.max(76, vh - widgetH - 18);
      widget.style.transform = 'translate3d(' + Math.round(dockX) + 'px, ' + Math.round(dockY) + 'px, 0)';
      return;
    }

    var target = mascotState.activeTargetEl;
    if (!target || !target.isConnected || target.offsetParent === null) {
      var fallbackX = Math.max(16, vw - widgetW - 24);
      var fallbackY = Math.max(84, vh - widgetH - 24);
      widget.style.transform = 'translate3d(' + Math.round(fallbackX) + 'px, ' + Math.round(fallbackY) + 'px, 0)';
      return;
    }

    var hRect = target.getBoundingClientRect();
    // Place mascot cleanly on the right rail without covering headings or header controls.
    var desiredX = Math.min(vw - widgetW - 20, Math.max(hRect.right + 20, vw - widgetW - 32));
    var desiredY = hRect.top + hRect.height / 2 - widgetH / 2;

    // If the heading has right-aligned sibling controls (like #live-demo status badge + New Record button),
    // nudge the mascot slightly below the heading row so it never covers interactive controls.
    var headerRow = target.closest('.flex');
    if (headerRow && headerRow.getBoundingClientRect().width > vw * 0.6 && hRect.right < vw * 0.65) {
      desiredY = Math.max(desiredY, headerRow.getBoundingClientRect().bottom + 12);
    }

    var clampedX = Math.min(Math.max(16, desiredX), Math.max(16, vw - widgetW - 16));
    var clampedY = Math.min(Math.max(92, desiredY), Math.max(92, vh - widgetH - 20));

    widget.style.transform =
      'translate3d(' + Math.round(clampedX) + 'px, ' + Math.round(clampedY) + 'px, 0)';
  }

  function scheduleMascotUpdate() {
    if (mascotState.rafPending) return;
    mascotState.rafPending = true;
    requestAnimationFrame(updateMascotPosition);
  }

  function setMascotActiveTarget(headingEl) {
    if (!headingEl) return;
    mascotState.activeTargetEl = headingEl;

    var tip = headingEl.getAttribute('data-mascot-tip');
    var quoteBubble = $('mascot-quote-bubble');
    var quoteText = $('mascot-quote-text');

    if (tip && tip !== mascotState.lastTip && quoteText) {
      mascotState.lastTip = tip;
      if (quoteBubble) quoteBubble.classList.add('is-updating');
      setTimeout(function () {
        quoteText.textContent = tip;
        if (quoteBubble) quoteBubble.classList.remove('is-updating');
      }, 140);
    }
    scheduleMascotUpdate();
  }

  function refreshMascotTargets() {
    if (mascotState.io) mascotState.io.disconnect();

    var headings = Array.from(document.querySelectorAll('h1, h2, [data-mascot-title]')).filter(
      function (node) {
        return node.offsetParent !== null && !node.closest('#mascot-chat-drawer');
      }
    );
    mascotState.targets = headings;

    if (!headings.length) {
      scheduleMascotUpdate();
      return;
    }

    setMascotActiveTarget(headings[0]);

    if ('IntersectionObserver' in global) {
      mascotState.io = new IntersectionObserver(
        function (entries) {
          var best = null;
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              if (!best || entry.intersectionRatio > best.intersectionRatio) {
                best = entry;
              }
            }
          });
          if (best && best.target) {
            setMascotActiveTarget(best.target);
          }
        },
        { threshold: [0.25, 0.6], rootMargin: '-12% 0px -35% 0px' }
      );
      headings.forEach(function (h) {
        mascotState.io.observe(h);
      });
    }
  }

  function toggleMascotDrawer(open) {
    var drawer = $('mascot-chat-drawer');
    var widget = $('ai-mascot-widget');
    var btn = $('ai-mascot-btn');
    if (!drawer) return;

    var nextOpen = typeof open === 'boolean' ? open : drawer.classList.contains('hidden');
    mascotState.drawerOpen = nextOpen;
    drawer.classList.toggle('hidden', !nextOpen);
    if (widget) widget.classList.toggle('is-drawer-open', nextOpen);
    if (btn) btn.setAttribute('aria-expanded', String(nextOpen));

    scheduleMascotUpdate();
    if (nextOpen && $('mascot-input')) {
      setTimeout(function () {
        $('mascot-input').focus();
      }, 60);
    }
  }

  function initMascot() {
    if (mascotState.initialized) return;
    mascotState.initialized = true;

    var cfg = getConfig();
    var widget = $('ai-mascot-widget');
    if (cfg.features && cfg.features.mascot === false && widget) {
      widget.classList.add('hidden');
      return;
    }

    refreshMascotTargets();
    global.addEventListener('scroll', scheduleMascotUpdate, { passive: true });
    global.addEventListener('resize', scheduleMascotUpdate, { passive: true });
  }

  /* ------------------------------------------------------------------------
     REPORT DOWNLOAD HELPER
     ------------------------------------------------------------------------ */
  function triggerReportDownload(format) {
    var res = global.AppEngine.exportReport(format);
    if (!res || !res.ok) return;

    try {
      if (res.blob && global.URL && global.URL.createObjectURL) {
        var url = global.URL.createObjectURL(res.blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = res.filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () {
          global.URL.revokeObjectURL(url);
        }, 1000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText && format === 'json') {
        navigator.clipboard.writeText(res.content).catch(function () {});
      }
      showToast('success', 'Report Exported', 'Downloaded ' + res.filename);
    } catch (_) {
      showToast('info', 'Report Ready', 'Generated ' + res.format.toUpperCase() + ' summary.');
    }
  }

  /* ------------------------------------------------------------------------
     MAIN RENDER & EVENT DELEGATION
     ------------------------------------------------------------------------ */
  function render() {
    var state = global.AppState.getState();
    applyTheme(state.theme || 'dark');
    hydrateBrandingAndMarquee();
    renderDashboard();
    renderRecords();
    renderMonitor();
    renderChat();
    renderViewVisibility(state.activeView || 'home');
    if (state.activeView === 'metrics') {
      renderCharts();
    }
  }

  function bindEvents() {
    // Click Delegation
    document.addEventListener('click', function (e) {
      var navLink = e.target.closest('[data-nav-view]');
      if (navLink) {
        e.preventDefault();
        navigate(navLink.getAttribute('data-nav-view'));
        return;
      }

      var bentoBtn = e.target.closest('[data-bento-mode]');
      if (bentoBtn) {
        var mode = bentoBtn.getAttribute('data-bento-mode') === 'insights' ? 'insights' : 'overview';
        global.AppState.setState({ bentoMode: mode }, { type: 'bento-mode' });
        showToast('info', mode === 'insights' ? 'AI Insights Active' : 'Overview Active', 'Bento telemetry updated.');
        return;
      }

      var sbModeBtn = e.target.closest('[data-sandbox-mode]');
      if (sbModeBtn) {
        var sbMode = sbModeBtn.getAttribute('data-sandbox-mode') === 'deep' ? 'deep' : 'fast';
        global.AppState.setState(function (prev) {
          return { sandbox: Object.assign({}, prev.sandbox, { mode: sbMode, input: $('demoInput') ? $('demoInput').value : prev.sandbox.input }) };
        });
        return;
      }

      var presetBtn = e.target.closest('[data-analyzer-preset]');
      if (presetBtn) {
        var preset = presetBtn.getAttribute('data-analyzer-preset') === 'deep' ? 'deep' : 'fast';
        global.AppState.setState(function (prev) {
          return { analyzer: Object.assign({}, prev.analyzer, { preset: preset, query: $('analyzerInput') ? $('analyzerInput').value : prev.analyzer.query }) };
        });
        return;
      }

      var filterPill = e.target.closest('[data-feed-filter]');
      if (filterPill) {
        var nextStatus = filterPill.getAttribute('data-feed-filter') || 'All';
        global.AppState.setState(function (prev) {
          return { filters: Object.assign({}, prev.filters, { status: nextStatus }) };
        });
        return;
      }

      var quickChip = e.target.closest('[data-quick-prompt]');
      if (quickChip) {
        var promptText = quickChip.getAttribute('data-quick-prompt');
        if (promptText) sendChatPrompt(promptText);
        return;
      }

      var cmdRow = e.target.closest('[data-cmd-action]');
      if (cmdRow) {
        var cmdAction = cmdRow.getAttribute('data-cmd-action');
        closeModal('command-palette-modal');
        if (cmdAction === 'load-demo') {
          var sample = 'Evaluate onboarding funnel latency and generate 3 optimization steps.';
          global.AppEngine.runSandbox(sample, 'fast');
          navigate('home');
          setTimeout(function () {
            var target = $('live-demo');
            if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
          }, 80);
          showToast('success', 'Sandbox Executed', 'Demo payload processed.');
        } else if (cmdAction === 'new-record') {
          openModal('record-modal', null);
        } else if (cmdAction === 'ask-mascot') {
          toggleMascotDrawer(true);
        } else if (cmdAction === 'export-summary') {
          triggerReportDownload('json');
        } else if (cmdAction === 'export-csv') {
          triggerReportDownload('csv');
        } else if (cmdAction === 'open-settings') {
          navigate('settings');
        } else if (cmdAction === 'reset-all') {
          openConfirm(
            'Reset Demo Data?',
            'This restores the initial 6 seeded pipeline records and clears custom edits.',
            function () {
              global.AppState.resetDemoData();
              showToast('success', 'Demo Restored', 'Initial seeded workspace restored.');
            }
          );
        }
        return;
      }

      // Mascot Toggle
      if (e.target.closest('#ai-mascot-btn') || e.target.closest('#mascot-quote-bubble')) {
        toggleMascotDrawer();
        return;
      }

      // Detail Edit Button
      if (e.target.closest('#detailEditBtn')) {
        var recId = e.target.closest('#detailEditBtn').getAttribute('data-record-id');
        closeModal('detail-modal');
        if (recId) openModal('record-modal', global.AppEngine.getById(recId));
        return;
      }

      // Confirm Modal Accept
      if (e.target.closest('#confirmModalAcceptBtn')) {
        closeModal('confirm-modal');
        if (typeof pendingConfirmAction === 'function') {
          var fn = pendingConfirmAction;
          pendingConfirmAction = null;
          fn();
        }
        return;
      }

      // Close modal on backdrop click
      if (
        e.target.id === 'command-palette-modal' ||
        e.target.id === 'record-modal' ||
        e.target.id === 'detail-modal' ||
        e.target.id === 'confirm-modal'
      ) {
        closeModal(e.target.id);
        return;
      }

      // General data-action handlers
      var actionEl = e.target.closest('[data-action]');
      if (!actionEl) return;
      var action = actionEl.getAttribute('data-action');
      var recordId = actionEl.getAttribute('data-record-id');

      switch (action) {
        case 'toggle-theme': {
          var nextTheme = document.documentElement.classList.contains('dark') ? 'light' : 'dark';
          global.AppState.setState({ theme: nextTheme }, { type: 'theme-change' });
          break;
        }
        case 'toggle-mobile-nav': {
          var mob = $('mobile-nav-drawer');
          if (mob) {
            var isHidden = mob.classList.toggle('hidden');
            actionEl.setAttribute('aria-expanded', String(!isHidden));
          }
          break;
        }
        case 'launch-sandbox': {
          e.preventDefault();
          if (global.AppState.getState().activeView !== 'home') {
            navigate('home');
          }
          setTimeout(function () {
            var sec = $('live-demo');
            if (sec) sec.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
          }, 80);
          break;
        }
        case 'jump-architecture': {
          e.preventDefault();
          if (global.AppState.getState().activeView !== 'home') {
            navigate('home');
          }
          setTimeout(function () {
            var arch = $('architecture');
            if (arch) arch.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
          }, 80);
          break;
        }
        case 'open-cmd':
          openModal('command-palette-modal');
          break;
        case 'close-modal':
          closeModal();
          break;
        case 'open-new-record':
          openModal('record-modal', null);
          break;
        case 'inspect-record':
          if (recordId) openModal('detail-modal', recordId);
          break;
        case 'edit-record':
          if (recordId) openModal('record-modal', global.AppEngine.getById(recordId));
          break;
        case 'delete-record': {
          var rec = global.AppEngine.getById(recordId);
          if (!rec) break;
          openConfirm(
            'Delete Record?',
            'Remove "' + rec.title + '" from the workspace? This action updates live metrics immediately.',
            function () {
              global.AppEngine.remove(rec.id);
              showToast('warning', 'Record Deleted', rec.title + ' was removed.');
            }
          );
          break;
        }
        case 'reset-filters':
          global.AppState.setState({
            filters: { search: '', status: 'All', category: 'All', sortBy: 'updatedAt', sortDir: 'desc' }
          });
          showToast('success', 'Filters Reset', 'Showing all workspace records.');
          break;
        case 'copy-output': {
          var out = $('demoOutput');
          var copyLbl = $('copyOutputLabel');
          if (out && navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard
              .writeText(out.textContent)
              .then(function () {
                if (copyLbl) {
                  copyLbl.textContent = 'Copied!';
                  setTimeout(function () { copyLbl.textContent = 'Copy JSON'; }, 1600);
                }
                showToast('success', 'Copied JSON', 'Sandbox output copied to clipboard.');
              })
              .catch(function () {
                showToast('warning', 'Copy Unavailable', 'Clipboard access was denied. Select and copy the output manually.');
              });
          } else {
            showToast('warning', 'Copy Unavailable', 'Select and copy the output manually in this browser.');
          }
          break;
        }
        case 'export-json':
          document.querySelectorAll('[data-export-label="1"]').forEach(function (el) {
            el.textContent = 'Report Copied!';
            setTimeout(function () { el.textContent = 'Export Report'; }, 1800);
          });
          triggerReportDownload('json');
          break;
        case 'export-csv':
          triggerReportDownload('csv');
          break;
        case 'sync-metrics': {
          var statusText = $('syncStatusText');
          if (statusText) statusText.textContent = 'SYNCED · ' + new Date().toLocaleTimeString();
          renderDashboard();
          if (global.AppState.getState().activeView === 'metrics') renderCharts();
          showToast('info', 'Metrics Synced', 'Dashboard telemetry refreshed from AppEngine.');
          break;
        }
        case 'simulate-event': {
          var count = global.AppState.getState().records.length + 1;
          global.AppEngine.create({
            title: 'Live Stream Node #' + count,
            category: 'Analytics',
            status: count % 3 === 0 ? 'Flagged' : 'In Progress',
            score: Number((88 + (count % 11)).toFixed(1)),
            latencyMs: 22 + ((count * 9) % 45),
            owner: 'Stream Worker',
            summary: 'Simulated live telemetry event triggered from Feature 3 Monitor.'
          });
          showToast('success', 'Event Streamed', 'Created Live Stream Node #' + count);
          break;
        }
        case 'toggle-auto-stream': {
          var btn = $('autoStreamBtn');
          var dot = $('autoStreamDot');
          var lbl = $('autoStreamLabel');
          if (autoStreamTimer) {
            clearInterval(autoStreamTimer);
            autoStreamTimer = null;
            if (btn) btn.setAttribute('aria-pressed', 'false');
            if (lbl) lbl.textContent = 'Auto-Stream (3s): Off';
            if (dot) dot.className = 'w-2 h-2 rounded-full bg-light-outline dark:bg-dark-outline';
            showToast('info', 'Auto-Stream Paused', 'Live 3-second polling stopped.');
          } else {
            if (btn) btn.setAttribute('aria-pressed', 'true');
            if (lbl) lbl.textContent = 'Auto-Stream (3s): On';
            if (dot) dot.className = 'w-2 h-2 rounded-full bg-lime-accent animate-pulse';
            autoStreamTimer = setInterval(function () {
              var recs = global.AppState.getState().records || [];
              if (!recs.length) return;
              var pick = recs[Math.floor(Math.random() * recs.length)];
              var jitter = Math.max(8, pick.latencyMs + Math.floor(Math.random() * 7 - 3));
              global.AppEngine.update(pick.id, { latencyMs: jitter });
            }, 3000);
            showToast('success', 'Auto-Stream Active', 'Polling live telemetry every 3 seconds.');
          }
          break;
        }
        case 'ask-from-sandbox': {
          toggleMascotDrawer(true);
          var sbInput = ($('demoInput') && $('demoInput').value.trim()) || 'Summarize current workspace';
          sendChatPrompt('Analyze current metrics and this sandbox input: ' + sbInput.slice(0, 120));
          break;
        }
        case 'close-chat':
          toggleMascotDrawer(false);
          break;
        case 'clear-chat':
          global.AppEngine.clearChatHistory();
          showToast('info', 'Chat Cleared', 'Started a fresh Bloom AI thread.');
          break;
        case 'confirm-reset-demo':
          openConfirm(
            'Reset Demo Data?',
            'Restore the original seeded demonstration records, analyzer baseline, and chat history?',
            function () {
              global.AppState.resetDemoData();
              showToast('success', 'Demo Reset Complete', 'All seeded demo data restored.');
            }
          );
          break;
      }
    });

    // Inputs & Selects
    var feedSearch = $('feed-search');
    if (feedSearch) {
      feedSearch.addEventListener('input', function () {
        var q = feedSearch.value;
        global.AppState.setState(function (prev) {
          return { filters: Object.assign({}, prev.filters, { search: q }) };
        });
      });
    }

    var sortSelect = $('feed-sort-select');
    if (sortSelect) {
      sortSelect.addEventListener('change', function () {
        var parts = sortSelect.value.split(':');
        global.AppState.setState(function (prev) {
          return {
            filters: Object.assign({}, prev.filters, {
              sortBy: parts[0] || 'updatedAt',
              sortDir: parts[1] || 'desc'
            })
          };
        });
      });
    }

    var cmdInput = $('command-palette-input');
    if (cmdInput) {
      cmdInput.addEventListener('input', function () {
        var q = cmdInput.value.trim().toLowerCase();
        document.querySelectorAll('[data-cmd-action]').forEach(function (row) {
          var label = (row.getAttribute('data-cmd-label') || '').toLowerCase();
          row.classList.toggle('hidden', q !== '' && label.indexOf(q) === -1);
        });
      });
    }

    var providerSelect = $('mascot-provider-select');
    if (providerSelect) {
      providerSelect.addEventListener('change', function () {
        var p = providerSelect.value;
        global.AppState.setState(function (prev) {
          return { settings: Object.assign({}, prev.settings, { aiProvider: p }) };
        });
      });
    }

    // Forms
    var demoForm = $('demoForm');
    if (demoForm) {
      demoForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = ($('demoInput') && $('demoInput').value) || '';
        var state = global.AppState.getState();
        var mode = (state.sandbox && state.sandbox.mode) || 'fast';
        var res = global.AppEngine.runSandbox(input, mode);
        if (!res.ok) {
          showToast('warning', 'Input Required', res.error);
          return;
        }
        showToast('success', 'Sandbox Complete', 'Processed in ' + res.latencyMs + 'ms.');
      });
    }

    var analyzerForm = $('analyzerForm');
    if (analyzerForm) {
      analyzerForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var query = ($('analyzerInput') && $('analyzerInput').value) || '';
        var state = global.AppState.getState();
        var preset = (state.analyzer && state.analyzer.preset) || 'fast';
        var res = global.AppEngine.runAnalyzer(query, preset);
        if (!res.ok) {
          showToast('warning', 'Invalid Target', res.error);
          return;
        }
        showToast('success', 'Analysis Complete', res.data.badge);
      });
    }

    var recordForm = $('recordForm');
    if (recordForm) {
      recordForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var id = $('recordFormId').value.trim();
        var payload = {
          title: $('recordFormTitle').value,
          category: $('recordFormCategory').value,
          status: $('recordFormStatus').value,
          score: $('recordFormScore').value,
          latencyMs: $('recordFormLatency').value,
          owner: $('recordFormOwner').value,
          summary: $('recordFormSummary').value,
          tags: $('recordFormTags').value
        };

        var result = id
          ? global.AppEngine.update(id, payload)
          : global.AppEngine.create(payload);

        if (!result.ok) {
          var errEl = $('recordFormError');
          if (errEl) {
            errEl.textContent = result.error || 'Please verify form inputs.';
            errEl.classList.remove('hidden');
          }
          return;
        }

        closeModal('record-modal');
        showToast(
          'success',
          id ? 'Record Updated' : 'Record Created',
          result.data.title + ' saved to workspace.'
        );
      });
    }

    var mascotForm = $('mascot-form');
    if (mascotForm) {
      mascotForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = $('mascot-input');
        var val = (input && input.value.trim()) || '';
        if (!val) return;
        input.value = '';
        sendChatPrompt(val);
      });
    }

    var settingsForm = $('settingsForm');
    if (settingsForm) {
      settingsForm.addEventListener('submit', function (e) {
        e.preventDefault();
        var appName = ($('settingAppName').value || '').trim() || 'BloomPulse';
        var aiProvider = $('settingAiProvider').value || 'local';
        var supabaseUrl = ($('settingSupabaseUrl').value || '').trim();
        var supabaseAnonKey = ($('settingSupabaseKey').value || '').trim();

        global.AppState.setState(function (prev) {
          return {
            settings: Object.assign({}, prev.settings, {
              appName: appName,
              aiProvider: aiProvider,
              supabaseUrl: supabaseUrl,
              supabaseAnonKey: supabaseAnonKey
            })
          };
        });
        showToast('success', 'Settings Saved', 'Configuration persisted locally.');
      });
    }

    // Keyboard Accessibility
    document.addEventListener('keydown', function (e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        var cmd = $('command-palette-modal');
        if (cmd && cmd.classList.contains('hidden')) openModal('command-palette-modal');
        else closeModal('command-palette-modal');
      } else if (e.key === 'Escape') {
        closeModal();
        if (mascotState.drawerOpen) toggleMascotDrawer(false);
      }
    });

    var quoteBubble = $('mascot-quote-bubble');
    if (quoteBubble) {
      quoteBubble.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          toggleMascotDrawer();
        }
      });
    }

    global.addEventListener('hashchange', function () {
      var hashView = (global.location.hash || '#home').replace('#', '');
      var valid = ['home', 'metrics', 'analyzer', 'monitor', 'settings'];
      if (valid.indexOf(hashView) !== -1) {
        navigate(hashView, false);
      }
    });
  }

  function init() {
    if (!global.AppState || !global.AppEngine) return;

    var hashView = (global.location.hash || '').replace('#', '');
    var valid = ['home', 'metrics', 'analyzer', 'monitor', 'settings'];
    if (valid.indexOf(hashView) !== -1) {
      global.AppState.setState({ activeView: hashView }, { type: 'init-route' });
    }

    initStickyHeader();
    render();
    initBloomMotion();
    initMascot();
    bindEvents();

    global.AppState.subscribe(function (_nextState, _prevState, meta) {
      render();
      if (meta && (meta.type === 'navigate' || meta.type === 'reset')) {
        setTimeout(refreshMascotTargets, 80);
      }
    });

    showToast('success', 'Prototype Ready', 'Dark-first UI & offline-safe data engine loaded.');
  }

  global.AppUI = {
    init: init,
    render: render,
    renderDashboard: renderDashboard,
    renderRecords: renderRecords,
    renderCharts: renderCharts,
    showToast: showToast,
    openModal: openModal,
    closeModal: closeModal,
    navigate: navigate,
    initMascot: initMascot
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
