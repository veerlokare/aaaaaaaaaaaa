/**
 * ReturnIt — Lost & Found screens (DOM rendering for the existing Bloom design).
 *
 * Reuses the approved class strings and components. All user text is written with
 * textContent (never innerHTML). Loaded BEFORE ui.js, which delegates to LFUI.*.
 * Business rules live in AppEngine; this file only renders and forwards clicks.
 */
(function (global) {
  'use strict';

  function $(id) {
    return document.getElementById(id);
  }
  function E() {
    return global.AppEngine;
  }
  function S() {
    return global.AppState;
  }
  function CFG() {
    return global.APP_CONFIG || {};
  }
  function STR() {
    return CFG().strings || {};
  }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined && text !== null) n.textContent = String(text);
    return n;
  }
  function toast(type, title, msg) {
    if (global.AppUI) global.AppUI.showToast(type, title, msg);
  }

  var C = {
    primary: 'px-gutter-lg min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg hover:scale-[1.03] transition-transform',
    lime: 'px-gutter-lg min-h-[48px] rounded-full bg-lime-accent text-on-lime-accent font-label text-label-lg hover:scale-[1.03] transition-transform',
    ghost: 'px-gutter-lg min-h-[48px] rounded-full border border-light-outline dark:border-dark-outline font-label text-label-lg hover:border-light-primary dark:hover:border-dark-primary transition-colors',
    danger: 'px-gutter-lg min-h-[48px] rounded-full border border-light-error/50 dark:border-dark-error/50 text-light-error dark:text-dark-error font-label text-label-lg hover:bg-light-error/10 transition-colors',
    card: 'bg-light-surface dark:bg-dark-surface-container rounded-xl border border-light-outline-variant dark:border-dark-outline-variant',
    soft: 'rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant/60 dark:border-dark-outline-variant/60',
    muted: 'text-light-on-surface-variant dark:text-dark-on-surface-variant',
    input: 'w-full rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-3.5 py-3 min-h-[48px] font-body text-body-md',
    pillOn: 'px-5 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-lg transition-all duration-200 hover:scale-[1.03] shrink-0',
    pillOff: 'px-5 min-h-[48px] rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-high text-light-on-surface-variant dark:text-dark-on-surface-variant font-label text-label-lg transition-all duration-200 hover:border-light-primary dark:hover:border-dark-primary hover:scale-[1.03] shrink-0',
    lost: 'bg-amber-warm/20 text-warning dark:text-amber-warm',
    found: 'bg-light-surface-container dark:bg-dark-surface-container-high text-success dark:text-dark-secondary',
    chip: 'px-2.5 py-0.5 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high font-label text-[13px]'
  };

  var state = { itemId: null, photo: null, suggestion: null, lastTopbar: '', lastPersona: '' };

  /* ---------- helpers ---------- */
  function emoji(cat) {
    return ((CFG().domain || {}).categoryEmoji || {})[cat] || '📦';
  }
  function typeBadge(type) {
    return el('span', 'px-3 py-1 rounded-full font-label text-label-sm uppercase ' + (type === 'lost' ? C.lost : C.found), type === 'lost' ? 'Lost' : 'Found');
  }
  function statusLabel(s) {
    var list = CFG().statuses || [];
    for (var i = 0; i < list.length; i++) if (list[i].id === s) return list[i].label;
    return s;
  }
  function statusBadge(status) {
    var cls =
      status === 'returned'
        ? 'bg-light-surface-container dark:bg-dark-surface-container-high text-success dark:text-dark-secondary'
        : status === 'in_conversation'
        ? 'bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container'
        : 'bg-light-primary-container/25 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary';
    return el('span', 'px-3 py-1 rounded-full font-label text-label-sm uppercase ' + cls, statusLabel(status));
  }
  function dateText(item) {
    var t = E().formatDate(item.when + 'T12:00:00', false);
    return item.time ? t + ', ' + item.time : t;
  }
  function photoOk(p) {
    return typeof p === 'string' && p.indexOf('data:image/jpeg;base64,') === 0;
  }
  function media(item, big) {
    var wrap = el('div', 'rounded-lg overflow-hidden bg-light-surface-container dark:bg-dark-surface-container-high flex items-center justify-center ' + (big ? 'h-44' : 'h-28'));
    if (item.photo && !item.hidePhoto && photoOk(item.photo)) {
      var img = document.createElement('img');
      img.src = item.photo;
      img.alt = item.title;
      img.className = 'w-full h-full object-cover';
      wrap.appendChild(img);
    } else {
      var em = el('span', big ? 'text-6xl' : 'text-4xl', emoji(item.category));
      em.setAttribute('aria-hidden', 'true');
      wrap.appendChild(em);
    }
    return wrap;
  }
  function btn(label, cls, attrs) {
    var b = el('button', cls, label);
    b.type = 'button';
    Object.keys(attrs || {}).forEach(function (k) {
      b.setAttribute(k, attrs[k]);
    });
    return b;
  }
  function openConfirm(title, message, fn) {
    if (global.AppUI && global.AppUI.openConfirm) global.AppUI.openConfirm(title, message, fn);
    else fn();
  }
  function fill(select, options, blankLabel, value) {
    select.textContent = '';
    if (blankLabel !== null) {
      var o0 = el('option', '', blankLabel);
      o0.value = '';
      select.appendChild(o0);
    }
    options.forEach(function (o) {
      var op = el('option', '', o);
      op.value = o;
      select.appendChild(op);
    });
    if (value !== undefined && value !== null) select.value = value;
  }
  function todayLocal() {
    var d = new Date();
    var p = function (n) {
      return n < 10 ? '0' + n : String(n);
    };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  }

  /* ---------- BOARD ---------- */
  function renderBoard() {
    var st = S().getState();
    var f = st.filters || {};
    var dom = CFG().domain || {};

    var pills = $('feed-filter-pills');
    if (pills) {
      pills.textContent = '';
      [['All', 'All'], ['lost', 'Lost'], ['found', 'Found']].forEach(function (p) {
        var b = btn(p[1], (f.type || 'All') === p[0] ? C.pillOn : C.pillOff, { 'data-lf-action': 'filter-type', 'data-lf-value': p[0] });
        b.setAttribute('aria-pressed', String((f.type || 'All') === p[0]));
        pills.appendChild(b);
      });
    }
    var chips = $('lf-category-chips');
    if (chips) {
      chips.textContent = '';
      ['All'].concat(dom.categories || []).forEach(function (c) {
        var on = (f.category || 'All') === c;
        var b = btn((c === 'All' ? 'All categories' : emoji(c) + ' ' + c), on ? C.pillOn : C.pillOff, { 'data-lf-action': 'filter-cat', 'data-lf-value': c });
        b.setAttribute('aria-pressed', String(on));
        chips.appendChild(b);
      });
    }
    if ($('feed-search') && document.activeElement !== $('feed-search')) $('feed-search').value = f.search || '';
    if ($('feed-sort-select')) $('feed-sort-select').value = (f.sortBy || 'createdAt') + ':' + (f.sortDir || 'desc');

    var items = E().list(f);
    var grid = $('feed-cards-grid');
    var empty = $('empty-state-card');
    var count = $('lf-result-count');
    if (count) count.textContent = items.length + (items.length === 1 ? ' item' : ' items');
    if (!grid) return;
    grid.textContent = '';
    if (!items.length) {
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');
    var meToken = E().me().token;

    items.forEach(function (it) {
      var card = el('article', C.card + ' p-gutter-lg hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between gap-gutter-md');
      var top = el('div', 'flex items-center justify-between gap-2 flex-wrap');
      var left = el('div', 'flex items-center gap-2 flex-wrap');
      left.appendChild(typeBadge(it.type));
      left.appendChild(el('span', 'font-label text-label-lg ' + C.muted, emoji(it.category) + ' ' + it.category));
      if (it.status === 'in_conversation') left.appendChild(statusBadge(it.status));
      top.appendChild(left);
      var best = E().bestMatchForViewer(it);
      if (best) top.appendChild(el('span', 'px-2.5 py-0.5 rounded-full bg-lime-accent text-on-lime-accent font-label text-[13px]', best.pct + '% match'));
      card.appendChild(top);

      var body = el('div', 'cursor-pointer flex flex-col gap-2');
      body.setAttribute('data-action', 'inspect-record');
      body.setAttribute('data-record-id', it.id);
      body.setAttribute('role', 'button');
      body.setAttribute('tabindex', '0');
      body.setAttribute('aria-label', 'Open ' + it.title);
      body.appendChild(media(it, false));
      body.appendChild(el('h4', 'font-headline text-title-lg text-light-on-surface dark:text-dark-on-surface', it.title));
      body.appendChild(el('p', 'font-body text-body-md ' + C.muted, it.where + ' · ' + dateText(it)));
      body.appendChild(el('p', 'font-body text-body-md line-clamp-2 ' + C.muted, it.summary));
      card.appendChild(body);

      card.appendChild(el('p', 'font-label text-label-sm ' + C.muted, 'Posted by ' + it.owner + ' · ' + E().relativeTime(it.createdAt)));
      var isMine = it.ownerToken === meToken;
      var canC = isMine ? { ok: false } : E().chatStatus(it.id);
      var hasClaim = !isMine && canC.reason === 'existing';
      var cardLabel = isMine ? 'View details' : hasClaim ? 'Open chat' : canC.ok ? (it.type === 'found' ? 'This is mine' : 'I found this') : 'View details';
      var cardCls = canC.ok || hasClaim
        ? 'w-full min-h-[48px] rounded-full bg-lime-accent text-on-lime-accent font-label text-label-lg hover:scale-[1.02] transition-transform'
        : 'w-full min-h-[48px] rounded-full border border-light-outline dark:border-dark-outline font-label text-label-lg hover:border-light-primary dark:hover:border-dark-primary transition-colors';
      card.appendChild(btn(cardLabel, cardCls, { 'data-action': 'inspect-record', 'data-record-id': it.id }));
      grid.appendChild(card);
    });
  }

  /* ---------- POST FORM ---------- */
  function setType(type) {
    if ($('recordFormType')) $('recordFormType').value = type;
    document.querySelectorAll('#lf-type-toggle [data-lf-type]').forEach(function (b) {
      var on = b.getAttribute('data-lf-type') === type;
      b.setAttribute('aria-pressed', String(on));
      b.className = on
        ? 'px-gutter-md py-2.5 rounded-lg border-2 border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container-high font-label text-label-lg'
        : 'px-gutter-md py-2.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg';
    });
    if ($('lf-found-hint')) $('lf-found-hint').classList.toggle('hidden', type !== 'found');
    if ($('recordFormSummary')) {
      $('recordFormSummary').placeholder = type === 'found' ? 'Describe it, but keep one detail secret for the question' : 'Mera blue bottle, lid pe stickers hain';
    }
  }

  function updateCategoryHints() {
    var isId = $('recordFormCategory') && $('recordFormCategory').value === 'ID Card';
    if ($('lf-id-notice')) $('lf-id-notice').classList.toggle('hidden', !isId);
    if (isId && $('recordFormHidePhoto')) $('recordFormHidePhoto').checked = true;
  }

  function renderPhotoPreview() {
    var box = $('lf-photo-preview');
    if (!box) return;
    box.textContent = '';
    if (!state.photo) {
      box.classList.add('hidden');
      return;
    }
    box.classList.remove('hidden');
    var img = document.createElement('img');
    img.src = state.photo;
    img.alt = 'Photo preview';
    img.className = 'w-20 h-20 rounded-lg object-cover';
    box.appendChild(img);
    box.appendChild(btn('Remove photo', C.ghost, { 'data-lf-action': 'remove-photo' }));
  }

  function showFormError(msg) {
    var errEl = $('recordFormError');
    if (!errEl) return;
    errEl.textContent = msg || '';
    errEl.classList.toggle('hidden', !msg);
  }

  function populatePostForm(payload) {
    var dom = CFG().domain || {};
    var editing = payload && payload.id && payload.ownerToken;
    var rec = editing ? payload : null;
    fill($('recordFormCategory'), dom.categories || [], null, rec ? rec.category : 'Water Bottle');
    fill($('recordFormColour'), dom.colours || [], 'Not sure', rec ? rec.colour || '' : '');
    fill($('recordFormZone'), dom.zones || [], 'Not sure', rec ? rec.zone || '' : '');

    $('recordModalTitle').textContent = rec ? 'Edit your post' : 'Post an item';
    $('recordFormId').value = rec ? rec.id : '';
    var type = rec ? rec.type : payload && payload.type ? payload.type : 'lost';
    setType(type);
    document.querySelectorAll('#lf-type-toggle [data-lf-type]').forEach(function (b) {
      b.disabled = !!rec;
    });
    $('recordFormTitle').value = rec ? rec.title : '';
    $('recordFormWhere').value = rec ? rec.where : '';
    $('recordFormWhen').value = rec ? rec.when : todayLocal();
    $('recordFormWhen').max = todayLocal();
    $('recordFormTime').value = rec && rec.time ? rec.time : '';
    $('recordFormSummary').value = rec ? rec.summary : '';
    $('recordFormTags').value = rec && rec.tags ? rec.tags.join(', ') : '';
    $('recordFormHidePhoto').checked = rec ? !!rec.hidePhoto : false;
    $('recordFormPhoto').value = '';
    state.photo = rec && rec.photo ? rec.photo : null;
    state.suggestion = null;
    renderPhotoPreview();
    if ($('lf-suggest')) {
      $('lf-suggest').textContent = '';
      $('lf-suggest').classList.add('hidden');
    }
    showFormError('');
    updateCategoryHints();
    renderPickers();
    var sub = $('recordFormSubmit');
    if (sub) {
      sub.textContent = rec ? 'Save changes' : 'Post';
      sub.disabled = false;
    }
  }

  function updateSuggest() {
    var box = $('lf-suggest');
    if (!box || $('recordFormId').value) return;
    var text = [$('recordFormTitle').value, $('recordFormWhere').value, $('recordFormSummary').value].join(' ');
    var s = E().suggest(text);
    var parts = [];
    if (s.category && s.category !== $('recordFormCategory').value) parts.push(s.category);
    if (s.colour && s.colour !== $('recordFormColour').value) parts.push(s.colour);
    if (s.zone && s.zone !== $('recordFormZone').value) parts.push(s.zone);
    box.textContent = '';
    if (!parts.length) {
      box.classList.add('hidden');
      state.suggestion = null;
      return;
    }
    state.suggestion = s;
    box.classList.remove('hidden');
    box.appendChild(btn('Suggested: ' + parts.join(', ') + '. Tap to use.', 'px-3 py-1.5 rounded-full bg-lime-accent text-on-lime-accent font-label text-label-sm', { 'data-lf-action': 'apply-suggestion' }));
  }

  function applySuggestion() {
    var s = state.suggestion;
    if (!s) return;
    if (s.category) $('recordFormCategory').value = s.category;
    if (s.colour) $('recordFormColour').value = s.colour;
    if (s.zone) $('recordFormZone').value = s.zone;
    if (!$('recordFormTags').value && s.tags && s.tags.length) $('recordFormTags').value = s.tags.slice(0, 3).join(', ');
    updateCategoryHints();
    renderPickers();
    updateSuggest();
  }

  function submitPostForm() {
    var id = $('recordFormId').value.trim();
    var payload = {
      type: $('recordFormType').value,
      title: $('recordFormTitle').value,
      category: $('recordFormCategory').value,
      colour: $('recordFormColour').value,
      zone: $('recordFormZone').value,
      where: $('recordFormWhere').value,
      when: $('recordFormWhen').value,
      time: $('recordFormTime').value,
      summary: $('recordFormSummary').value,
      tags: $('recordFormTags').value,
      photo: state.photo,
      hidePhoto: $('recordFormHidePhoto').checked
    };
    var res = id ? E().update(id, payload) : E().create(payload);
    if (!res.ok) {
      showFormError(res.error || 'Please check the form.');
      return;
    }
    if (S().storageSize && S().storageSize() > (CFG().limits || {}).storageWarnChars) toast('warning', 'Storage', STR().storageWarn);
    global.AppUI.closeModal('record-modal');
    if (id) {
      toast('success', 'Saved', res.data.title + ' was updated.');
      return;
    }
    toast('success', 'Posted', 'We will tell you if something matches.');
    if (res.matches && res.matches.length) {
      var m = res.matches[0];
      toast('info', m.pct + '% match', '"' + m.item.title + '" might be yours');
      global.AppUI.openModal('detail-modal', res.data.id);
    }
  }

  function handlePhotoChange(input) {
    var file = input.files && input.files[0];
    if (!file) return;
    showFormError('');
    if (!global.LFPhoto) return;
    global.LFPhoto.compress(file).then(
      function (url) {
        state.photo = url;
        renderPhotoPreview();
      },
      function (err) {
        input.value = '';
        showFormError(err && err.message ? err.message : 'That photo could not be used.');
      }
    );
  }

  /* ---------- ITEM DETAIL (matches, claim, chat) ---------- */
  function renderMatches(item, body) {
    var matches = E().findMatches(item.id);
    if (!matches.length) return;
    var box = el('div', C.soft + ' p-gutter-md flex flex-col gap-gutter-sm');
    box.appendChild(el('h4', 'font-headline text-title-md', 'Possible matches'));
    matches.forEach(function (m) {
      var row = el('div', 'flex flex-col gap-1 pb-2 border-b border-light-outline-variant/40 last:border-0');
      var head = el('div', 'flex items-center justify-between gap-2');
      head.appendChild(el('span', 'px-2.5 py-0.5 rounded-full bg-lime-accent text-on-lime-accent font-label text-[13px]', m.pct + '% match'));
      head.appendChild(btn('View', 'font-label text-label-sm text-light-primary dark:text-dark-primary hover:underline', { 'data-lf-action': 'open-item', 'data-lf-value': m.item.id }));
      row.appendChild(head);
      row.appendChild(el('p', 'font-body text-body-md', m.item.title + ' · ' + m.item.where));
      var chips = el('div', 'flex flex-wrap gap-1.5');
      m.reasons.forEach(function (r) {
        chips.appendChild(el('span', C.chip, r));
      });
      row.appendChild(chips);
      box.appendChild(row);
    });
    box.appendChild(el('p', 'font-label text-[13px] ' + C.muted, STR().matchFootnote));
    body.appendChild(box);
  }

  function nameOf(token) {
    return E().nicknameFor(token);
  }

  /** Safe-contact panel: one clear button that opens a chat with the poster. */
  function contactPanel(item) {
    var isFound = item.type === 'found';
    var status = E().chatStatus(item.id);
    var box = el('div', C.soft + ' p-gutter-md flex flex-col gap-gutter-sm');
    box.appendChild(el('h4', 'font-headline text-title-lg', isFound ? 'Is this yours?' : 'Did you find this?'));
    box.appendChild(el('p', 'font-body text-body-md', 'Send ' + item.owner + ' a message. Only nicknames are shown, never phone numbers or emails.'));
    if (status.thread) {
      box.appendChild(btn('Open chat', C.lime + ' w-full text-title-md', { 'data-lf-action': 'open-chat', 'data-lf-value': status.thread.id }));
    } else {
      box.appendChild(btn(isFound ? 'This is mine' : 'I found this', C.lime + ' w-full text-title-md', { 'data-lf-action': 'start-chat', 'data-lf-value': item.id }));
    }
    return box;
  }

  /** For the poster: who has messaged about this item. */
  function chatsPanel(item) {
    var chats = E().chatsForItem(item.id);
    var box = el('div', C.soft + ' p-gutter-md flex flex-col gap-gutter-sm');
    box.appendChild(el('h4', 'font-headline text-title-lg', 'Messages about this item'));
    if (!chats.length) {
      box.appendChild(el('p', 'font-body text-body-md ' + C.muted, 'Nobody has messaged you about this yet. We will show a number on Messages when someone does.'));
      return box;
    }
    chats.forEach(function (c) {
      var line = el('div', 'flex items-center justify-between gap-2');
      var info = el('div', 'min-w-0');
      info.appendChild(el('p', 'font-label text-label-lg truncate', c.otherName + (c.unread ? ' (' + c.unread + ' new)' : '')));
      info.appendChild(el('p', 'font-body text-body-md truncate ' + C.muted, c.last ? c.last.text : 'No messages yet'));
      line.appendChild(info);
      line.appendChild(btn('Open chat', C.ghost + ' shrink-0', { 'data-lf-action': 'open-chat', 'data-lf-value': c.thread.id }));
      box.appendChild(line);
    });
    return box;
  }

  function renderDetail() {
    var item = E().getById(state.itemId);
    var modal = $('detail-modal');
    if (!item || !modal) return;
    var me = E().me();
    var isPoster = item.ownerToken === me.token;
    $('detailModalCategory').textContent = (item.type === 'lost' ? 'LOST' : 'FOUND') + ' · ' + item.category.toUpperCase();
    $('detailModalTitle').textContent = item.title;

    // keep half-typed text and focus across re-renders
    var drafts = {};
    var focusKey = null;
    document.querySelectorAll('#detailModalBody [data-lf-draft]').forEach(function (n) {
      drafts[n.getAttribute('data-lf-draft')] = n.value;
      if (document.activeElement === n) focusKey = n.getAttribute('data-lf-draft');
    });

    var body = $('detailModalBody');
    body.textContent = '';
    var badges = el('div', 'flex items-center gap-2 flex-wrap');
    badges.appendChild(typeBadge(item.type));
    badges.appendChild(statusBadge(item.status));
    badges.appendChild(el('span', 'font-label text-label-sm ' + C.muted, 'Posted ' + E().relativeTime(item.createdAt) + ' by ' + item.owner));
    body.appendChild(badges);
    body.appendChild(media(item, true));

    var facts = el('div', 'grid grid-cols-2 gap-gutter-sm');
    [['Where', item.where + (item.zone ? ' (' + item.zone + ')' : '')], ['When', dateText(item)], ['Category', item.category], ['Colour', item.colour || 'Not given']].forEach(function (p) {
      var box = el('div', 'rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container-low p-3');
      box.appendChild(el('div', 'font-label text-[13px] ' + C.muted, p[0]));
      box.appendChild(el('div', 'font-body text-body-md mt-0.5', p[1]));
      facts.appendChild(box);
    });
    body.appendChild(facts);
    body.appendChild(el('p', 'font-body text-body-md', item.summary));
    if (item.tags && item.tags.length) {
      var tw = el('div', 'flex flex-wrap gap-1.5');
      item.tags.forEach(function (t) {
        tw.appendChild(el('span', C.chip, '#' + t));
      });
      body.appendChild(tw);
    }
    if (item.status !== 'returned') renderMatches(item, body);

    // contact
    if (item.status === 'returned') {
      body.appendChild(el('p', 'font-body text-body-md text-success dark:text-dark-secondary', 'This item was returned' + (item.returnedAt ? ' ' + E().relativeTime(item.returnedAt) : '') + '.'));
    } else if (isPoster) {
      body.appendChild(chatsPanel(item));
    } else if (E().chatStatus(item.id).ok) {
      body.appendChild(contactPanel(item));
    }

    // restore drafts
    body.querySelectorAll('[data-lf-draft]').forEach(function (n) {
      var k = n.getAttribute('data-lf-draft');
      if (drafts[k] !== undefined) n.value = drafts[k];
      if (k === focusKey) n.focus();
    });
    var chat = $('lf-chat-list');
    if (chat) chat.scrollTop = chat.scrollHeight;

    // footer actions
    var foot = $('detailModalFooter');
    foot.textContent = '';
    var left = el('div', 'flex items-center gap-2 flex-wrap');
    var right = el('div', 'flex items-center gap-2 flex-wrap');
    if (isPoster) {
      if (item.status !== 'returned') {
        left.appendChild(btn('Edit', C.ghost, { 'data-action': 'edit-record', 'data-record-id': item.id }));
        left.appendChild(btn('Delete', C.danger, { 'data-action': 'delete-record', 'data-record-id': item.id }));
      }
    } else if (item.status !== 'returned') {
      left.appendChild(btn('Report', C.ghost, { 'data-lf-action': 'report', 'data-lf-value': item.id }));
    }
    var hasRealChat = E().chatsForItem(item.id).some(function (c) {
      return !!c.last;
    });
    if (item.status !== 'returned' && (isPoster || hasRealChat)) {
      right.appendChild(btn('Mark returned', C.lime, { 'data-lf-action': 'mark-returned', 'data-lf-value': item.id }));
    }
    if (item.status === 'returned' && (isPoster || item.returnedBy === me.token)) {
      right.appendChild(btn('Reopen', C.ghost, { 'data-lf-action': 'reopen', 'data-lf-value': item.id }));
    }
    right.appendChild(btn('Done', C.ghost, { 'data-action': 'close-modal' }));
    foot.appendChild(left);
    foot.appendChild(right);
  }

  function populateDetail(id) {
    state.itemId = id;
    renderDetail();
    E().markNotificationsSeen();
  }

  function detailOpen() {
    var m = $('detail-modal');
    return m && !m.classList.contains('hidden');
  }

  /* ---------- ACTIVITY ---------- */
  function row(titleText, sub, badgeNodes, actions) {
    var r = el('article', C.card + ' p-gutter-md flex items-center justify-between gap-gutter-md flex-wrap');
    var info = el('div', 'flex flex-col gap-1 min-w-0');
    var line = el('div', 'flex items-center gap-2 flex-wrap');
    (badgeNodes || []).forEach(function (b) {
      line.appendChild(b);
    });
    info.appendChild(line);
    info.appendChild(el('h4', 'font-label text-label-lg', titleText));
    if (sub) info.appendChild(el('p', 'font-body text-body-md ' + C.muted, sub));
    r.appendChild(info);
    var act = el('div', 'flex items-center gap-2');
    (actions || []).forEach(function (a) {
      act.appendChild(a);
    });
    r.appendChild(act);
    return r;
  }
  function emptyBox(text) {
    var b = el('div', C.card + ' p-10 text-center');
    b.appendChild(el('p', 'font-body text-body-md ' + C.muted, text));
    return b;
  }
  function renderActivity() {
    var list = $('monitorActivityList');
    if (!list) return;
    var st = S().getState();
    var tab = st.activityTab === 'returned' ? 'returned' : 'items';
    var me = E().me();
    var unread = E().listNotifications().filter(function (n) {
      return !n.seen;
    }).length;

    var tabs = $('lf-activity-tabs');
    if (tabs) {
      tabs.textContent = '';
      [['items', 'My posts'], ['returned', 'Returned']].forEach(function (t) {
        var on = tab === t[0];
        var b = btn(t[1], on ? 'px-5 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm' : 'px-5 min-h-[48px] rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-lg', { 'data-lf-action': 'set-tab', 'data-lf-value': t[0], role: 'tab', 'aria-selected': String(on) });
        tabs.appendChild(b);
      });
    }

    list.textContent = '';
    var any = false;
    if (tab === 'items') {
      E().listNotifications().filter(function (n) {
        return n.kind === 'match';
      }).slice(0, 5).forEach(function (n) {
        var it = E().getById(n.itemId);
        var other = E().getById(n.refId);
        if (!it || !other) return;
        any = true;
        list.appendChild(row(n.score + '% match: "' + other.title + '" might be yours', 'Your item: ' + it.title, [el('span', 'px-2.5 py-0.5 rounded-full bg-lime-accent text-on-lime-accent font-label text-[13px]', 'MATCH')], [btn('View', C.ghost, { 'data-lf-action': 'open-item', 'data-lf-value': other.id })]));
      });
      E().list({ mine: true, type: 'All', category: 'All', search: '', sortBy: 'createdAt', sortDir: 'desc' }).forEach(function (it) {
        any = true;
        var chats = E().chatsForItem(it.id);
        var acts = [btn('View', C.ghost, { 'data-action': 'inspect-record', 'data-record-id': it.id })];
        if (chats.length) acts.push(btn('Chats (' + chats.length + ')', C.lime, { 'data-lf-action': 'open-chat', 'data-lf-value': chats[0].thread.id }));
        list.appendChild(row(it.title, it.category + ' · ' + it.where + ' · ' + E().relativeTime(it.createdAt), [typeBadge(it.type), statusBadge(it.status)], acts));
      });
      if (!any) list.appendChild(emptyBox('Nothing here yet. Tap Post item to add your first one.'));
    } else {
      var returned = E().list({ onlyReturned: true, type: 'All', category: 'All', search: '', sortBy: 'createdAt', sortDir: 'desc' });
      returned.forEach(function (it) {
        var mine = it.ownerToken === me.token || it.returnedBy === me.token;
        if (!mine) return;
        any = true;
        var acts = [btn('View', C.ghost, { 'data-action': 'inspect-record', 'data-record-id': it.id })];
        acts.push(btn('Reopen', C.ghost, { 'data-lf-action': 'reopen', 'data-lf-value': it.id }));
        list.appendChild(row(it.title, 'Returned ' + E().relativeTime(it.returnedAt), [typeBadge(it.type), statusBadge('returned')], acts));
      });
      if (!any) list.appendChild(emptyBox('Nothing here yet. Returned items will show up here.'));
    }
    if (st.activeView === 'monitor' && unread > 0 && tab === 'items') {
      // Showing the alerts counts as seeing them.
      setTimeout(function () {
        if (S().getState().activeView === 'monitor') E().markNotificationsSeen();
      }, 1500);
    }

    var feed = $('lf-event-feed');
    if (feed) {
      feed.textContent = '';
      (st.activity || []).slice(0, 8).forEach(function (a) {
        var r = el('article', C.card + ' p-gutter-md flex items-start justify-between gap-gutter-md');
        var info = el('div');
        info.appendChild(el('h4', 'font-label text-label-lg', a.title));
        info.appendChild(el('p', 'font-body text-body-md ' + C.muted, a.detail));
        r.appendChild(info);
        r.appendChild(el('span', 'font-label text-label-sm shrink-0 tabular-nums ' + C.muted, E().formatDate(a.timestamp, true)));
        feed.appendChild(r);
      });
    }
  }

  /* ---------- LEADERBOARD ---------- */
  function renderLeaderboards() {
    var rows = E().getLeaderboard();
    document.querySelectorAll('[data-lf-leaderboard]').forEach(function (box) {
      box.textContent = '';
      if (!rows.length) {
        box.appendChild(el('p', 'font-body text-body-md ' + C.muted, 'No helpers on the leaderboard yet. Turn it on in Settings.'));
        return;
      }
      rows.forEach(function (r, i) {
        var line = el('div', C.soft + ' px-3.5 py-2.5 flex items-center justify-between gap-2 flex-wrap');
        var left = el('div', 'flex items-center gap-3 flex-wrap');
        left.appendChild(el('span', 'font-label text-label-lg tabular-nums w-6', String(i + 1)));
        left.appendChild(el('span', 'font-label text-label-lg', r.nickname));
        if (r.demo) left.appendChild(el('span', C.chip, 'Demo'));
        r.badges.forEach(function (b) {
          left.appendChild(el('span', 'px-2 py-0.5 rounded-full bg-lime-accent text-on-lime-accent font-label text-[14px]', b.label));
        });
        line.appendChild(left);
        line.appendChild(el('span', 'font-label text-label-lg tabular-nums', r.points + ' pts'));
        box.appendChild(line);
      });
    });
  }

  /* ---------- DASHBOARD (home strip, stats, finder, settings, topbar) ---------- */
  function setText(id, v) {
    var n = $(id);
    if (n) n.textContent = String(v);
  }

  function renderTopbar() {
    var bar = $('lf-topbar');
    if (!bar) return;
    var me = E().me();
    var personas = E().listPersonas();
    var sig = JSON.stringify([me.token, me.nickname, me.consentAck, personas.map(function (p) { return p.token + p.nickname; })]);
    if (sig === state.lastTopbar) return;
    state.lastTopbar = sig;
    bar.textContent = '';
    var demo = el('div', C.card + ' px-gutter-md py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-sm');
    var wrap = el('label', 'flex flex-col sm:flex-row sm:items-center gap-2 w-full sm:w-auto font-label text-label-lg');
    wrap.appendChild(el('span', 'text-light-on-surface dark:text-dark-on-surface', 'Demo: who are you?'));
    var sel = el('select', 'min-h-[48px] rounded-full border border-light-outline dark:border-dark-outline bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest px-4 font-label text-label-lg w-full sm:w-auto');
    sel.setAttribute('data-lf-persona', '1');
    sel.setAttribute('aria-label', 'Switch student (demo only)');
    personas.forEach(function (p) {
      var o = el('option', '', p.nickname + (p.isSeed ? '' : ' (you)'));
      o.value = p.token;
      sel.appendChild(o);
    });
    sel.value = me.token;
    wrap.appendChild(sel);
    demo.appendChild(wrap);
    demo.appendChild(el('span', 'font-label text-label-sm ' + C.muted, 'Demo only: one browser plays every student.'));
    bar.appendChild(demo);
    if (!me.consentAck) {
      var note = el('div', C.card + ' px-gutter-md py-3 flex items-center justify-between gap-gutter-sm flex-wrap');
      note.appendChild(el('span', 'font-label text-label-lg', STR().consent));
      note.appendChild(btn('I have asked', C.lime, { 'data-lf-action': 'ack-consent' }));
      bar.appendChild(note);
    }
  }

  function renderDashboard() {
    var m = E().getMetrics();
    var st = S().getState();
    setText('metricLatency', m.openLost);
    setText('metricAccuracy', m.openFound);
    setText('metricRequests', m.returned);
    setText('metricRuntimeMode', m.returned ? m.avgHoursToReturn + ' hours' : 'No returns yet');
    setText('metricAVal', m.openTotal);
    setText('lf-open-split', m.openLost + ' lost · ' + m.openFound + ' found');
    setText('metricBVal', m.returned);
    setText('lf-returned-pct', m.returnedPct + '% of all posts are back with their owners');
    setText('metricCVal', m.activeClaims);
    setText('lf-reunited-count', m.reunited);
    setText('lf-reunited-label', m.reunited === 1 ? 'item reunited' : 'items reunited');

    var mode = st.bentoMode === 'insights' ? 'insights' : 'overview';
    document.querySelectorAll('[data-bento-mode]').forEach(function (b) {
      var active = b.getAttribute('data-bento-mode') === mode;
      b.setAttribute('aria-selected', String(active));
      b.className = active
        ? 'px-5 min-h-[48px] rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-label text-label-sm transition-all duration-300'
        : 'px-5 min-h-[48px] rounded-full text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm transition-all duration-300';
    });
    (m.bento[mode] || []).forEach(function (b, idx) {
      var i = idx + 1;
      setText('bento-tag-' + i, b.tag);
      setText('bento-title-' + i, b.title);
      setText('bento-desc-' + i, b.desc);
      setText('bento-pct-' + i, b.pct + '%');
      var ring = $('bento-ring-' + i);
      if (ring) ring.style.strokeDashoffset = String(Math.round(201 * (1 - b.pct / 100)));
    });

    // Match finder
    var az = st.analyzer || {};
    var pA = 'text-left p-gutter-md rounded-lg border-2 border-light-primary dark:border-dark-primary bg-light-surface-container dark:bg-dark-surface-container transition-colors duration-state-change';
    var pI = 'text-left p-gutter-md rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface dark:bg-dark-surface transition-colors duration-state-change';
    if ($('btnPresetA')) $('btnPresetA').className = az.preset === 'deep' ? pI : pA;
    if ($('btnPresetB')) $('btnPresetB').className = az.preset === 'deep' ? pA : pI;
    var sel = $('analyzerInput');
    if (sel) {
      var me = E().me();
      var all = E().list({ type: 'All', category: 'All', search: '', sortBy: 'createdAt', sortDir: 'desc' });
      all.sort(function (a, b) {
        return (b.ownerToken === me.token ? 1 : 0) - (a.ownerToken === me.token ? 1 : 0);
      });
      var sig = all.map(function (i) { return i.id; }).join('|') + me.token;
      if (sel.getAttribute('data-sig') !== sig) {
        sel.setAttribute('data-sig', sig);
        sel.textContent = '';
        var first = el('option', '', 'Choose an item...');
        first.value = '';
        sel.appendChild(first);
        all.forEach(function (i) {
          var o = el('option', '', (i.ownerToken === me.token ? 'Mine · ' : '') + (i.type === 'lost' ? 'Lost: ' : 'Found: ') + i.title);
          o.value = i.id;
          sel.appendChild(o);
        });
      }
      if (document.activeElement !== sel) sel.value = az.query || '';
    }
    setText('auditMeta', az.meta || 'MATCH FINDER');
    setText('targetTitle', az.targetTitle || 'Pick one of your items');
    setText('targetSub', az.targetSub || '');
    setText('scoreBadge', az.badge || 'READY');
    setText('scorePctText', Number(az.score || 0) + '%');
    if ($('scoreBar')) $('scoreBar').style.width = Math.min(100, Math.max(0, Number(az.score || 0))) + '%';
    if ($('scoreTrack')) $('scoreTrack').setAttribute('aria-valuenow', String(Number(az.score || 0)));
    setText('passedVal', az.passed || 0);
    setText('warnVal', az.warnings || 0);
    setText('latVal', az.latencyMs || 0);
    var bl = $('analyzerBreakdownList');
    if (bl) {
      bl.textContent = '';
      (az.breakdown || []).forEach(function (c) {
        var r = el('div', 'flex items-center justify-between gap-2 px-3.5 py-2.5 ' + C.soft);
        var left = el('div', 'flex items-center gap-2');
        var ic = el('span', 'material-symbols-outlined text-title-md ' + (c.status === 'warning' ? 'text-amber-warm' : 'text-success dark:text-dark-secondary'), c.status === 'warning' ? 'warning' : 'check_circle');
        ic.setAttribute('aria-hidden', 'true');
        left.appendChild(ic);
        left.appendChild(el('span', 'font-body text-body-md', c.check));
        r.appendChild(left);
        bl.appendChild(r);
      });
      if (!(az.breakdown || []).length && az.query) bl.appendChild(el('p', 'font-body text-body-md ' + C.muted, 'No matches yet. Try Loose, or check back when more items are posted.'));
    }

    // Settings / profile
    var settings = st.settings || {};
    if ($('settingAppName') && document.activeElement !== $('settingAppName')) $('settingAppName').value = settings.appName || CFG().appName || 'ReturnIt';
    if ($('settingAiProvider')) $('settingAiProvider').value = settings.aiProvider || 'local';
    if ($('settingSupabaseUrl') && document.activeElement !== $('settingSupabaseUrl')) $('settingSupabaseUrl').value = settings.supabaseUrl || '';
    if ($('settingSupabaseKey') && document.activeElement !== $('settingSupabaseKey')) $('settingSupabaseKey').value = settings.supabaseAnonKey || '';
    var meP = E().me();
    if ($('lf-nickname') && document.activeElement !== $('lf-nickname')) $('lf-nickname').value = meP.nickname;
    if ($('lf-showOnBoard')) $('lf-showOnBoard').checked = !!meP.showOnBoard;
    var ps = $('lf-persona-select');
    if (ps) {
      var psig = E().listPersonas().map(function (p) { return p.token + p.nickname; }).join('|');
      if (ps.getAttribute('data-sig') !== psig) {
        ps.setAttribute('data-sig', psig);
        ps.textContent = '';
        E().listPersonas().forEach(function (p) {
          var o = el('option', '', p.nickname + (p.isSeed ? ' (demo student)' : ' (you)'));
          o.value = p.token;
          ps.appendChild(o);
        });
      }
      ps.setAttribute('data-lf-persona', '1');
      ps.value = meP.token;
    }
    if ($('lf-storage-note') && S().storageSize) {
      var kb = Math.round(S().storageSize() / 1024);
      $('lf-storage-note').textContent = 'Storage used on this device: about ' + kb + ' KB of roughly 5 MB.';
    }

    // Nav badge for new alerts
    var chatUnread = E().unreadChats();
    var postAlerts = E().listNotifications().filter(function (x) {
      return !x.seen && x.kind === 'match';
    }).length;
    document.querySelectorAll('[data-lf-badge]').forEach(function (b) {
      var n = b.getAttribute('data-lf-badge') === 'chat' ? chatUnread : postAlerts;
      b.textContent = String(n);
      b.classList.toggle('hidden', n === 0);
      b.classList.toggle('inline-flex', n > 0);
    });
    renderTopbar();
    renderLeaderboards();
    renderMessages();
  }

  /* ---------- POST FORM PICKERS (category, colour, date) ---------- */
  var COLOUR_HEX = { Blue: '#2563eb', Red: '#dc2626', Green: '#16a34a', Black: '#111827', White: '#f8fafc', Grey: '#9ca3af', Yellow: '#facc15', Pink: '#ec4899', Purple: '#9333ea', Orange: '#f97316', Brown: '#92400e', Silver: '#cbd5e1', Golden: '#d4a017', Other: '#6b7280' };

  function renderPickers() {
    var dom = CFG().domain || {};
    var catSel = $('recordFormCategory');
    var catBox = $('lf-cat-picker');
    if (catSel && catBox) {
      catBox.textContent = '';
      (dom.categories || []).forEach(function (c) {
        var on = catSel.value === c;
        var b = btn(emoji(c) + ' ' + c, on ? C.pillOn : C.pillOff, { 'data-lf-action': 'pick-cat', 'data-lf-value': c, 'aria-pressed': String(on) });
        catBox.appendChild(b);
      });
    }
    var colSel = $('recordFormColour');
    var colBox = $('lf-colour-picker');
    if (colSel && colBox) {
      colBox.textContent = '';
      var none = btn('Not sure', !colSel.value ? C.pillOn : C.pillOff, { 'data-lf-action': 'pick-colour', 'data-lf-value': '', 'aria-pressed': String(!colSel.value) });
      colBox.appendChild(none);
      (dom.colours || []).forEach(function (c) {
        var on = colSel.value === c;
        var sw = btn('', 'w-11 h-11 rounded-full border-2 shrink-0 transition-transform hover:scale-110 ' + (on ? 'border-light-primary dark:border-lime-accent ring-2 ring-light-primary/40' : 'border-light-outline dark:border-dark-outline'), { 'data-lf-action': 'pick-colour', 'data-lf-value': c, 'aria-label': c, 'aria-pressed': String(on), title: c });
        sw.style.backgroundColor = COLOUR_HEX[c] || '#6b7280';
        colBox.appendChild(sw);
      });
    }
    var whenBox = $('lf-when-quick');
    var whenInp = $('recordFormWhen');
    if (whenBox && whenInp) {
      whenBox.textContent = '';
      [['Today', 0], ['Yesterday', 1], ['2 days ago', 2]].forEach(function (p) {
        var d = new Date(Date.now() - p[1] * 86400000);
        var pad = function (n) { return n < 10 ? '0' + n : String(n); };
        var val = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
        var on = whenInp.value === val;
        whenBox.appendChild(btn(p[0], on ? C.pillOn : C.pillOff, { 'data-lf-action': 'set-when', 'data-lf-value': val, 'aria-pressed': String(on) }));
      });
    }
  }

  /* ---------- MESSAGES (inbox + chat) ---------- */
  var dm = { active: null, shownFor: null, shownCount: 0 };
  var QUICK = ['Hi! I think this is mine.', 'Can we meet at the school office?', 'Thank you!'];

  function initial(name) {
    return String(name || '?').trim().charAt(0).toUpperCase() || '?';
  }
  function clock(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var now = new Date();
    return d.toDateString() === now.toDateString()
      ? d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      : d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  }
  function dayLabel(iso) {
    var d = new Date(iso);
    var now = new Date();
    if (d.toDateString() === now.toDateString()) return 'Today';
    var y = new Date(now.getTime() - 86400000);
    if (d.toDateString() === y.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { day: 'numeric', month: 'short' });
  }

  function openChat(threadId) {
    dm.active = threadId;
    dm.shownFor = null;
    if (S().getState().activeView === 'messages') renderMessages();
    else global.AppUI.navigate('messages');
  }

  function ensureQuickReplies() {
    var form = $('lf-composer');
    if (!form || $('lf-quick')) return;
    var row = el('div', 'flex gap-2 overflow-x-auto pb-1');
    row.id = 'lf-quick';
    QUICK.forEach(function (t) {
      row.appendChild(btn(t, C.pillOff, { 'data-lf-action': 'quick-reply', 'data-lf-value': t }));
    });
    form.insertBefore(row, form.firstChild);
  }

  function renderMessages() {
    var root = $('lf-dm');
    if (!root) return;
    var chats = E().listChats();
    if (dm.active && !chats.some(function (c) { return c.thread.id === dm.active; })) dm.active = null;

    // inbox
    var list = $('lf-conv-list');
    list.textContent = '';
    if (!chats.length) {
      var empty = el('div', 'p-gutter-xl flex flex-col items-center gap-gutter-md text-center');
      empty.appendChild(el('p', 'font-headline text-title-lg', 'No chats yet'));
      empty.appendChild(el('p', 'font-body text-body-md ' + C.muted, 'Find your item on the board and tap This is mine to start a chat.'));
      var go = el('a', C.lime, 'Browse the board');
      go.href = '#home';
      go.setAttribute('data-nav-view', 'home');
      empty.appendChild(go);
      list.appendChild(empty);
    }
    chats.forEach(function (c) {
      var on = c.thread.id === dm.active;
      var rowEl = el('button', 'w-full text-left flex items-center gap-3 px-gutter-md py-3 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 transition-colors ' + (on ? 'bg-light-surface-container dark:bg-dark-surface-container-high' : 'hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container-low'));
      rowEl.type = 'button';
      rowEl.setAttribute('role', 'listitem');
      rowEl.setAttribute('data-lf-action', 'open-chat');
      rowEl.setAttribute('data-lf-value', c.thread.id);
      var av = el('span', 'inline-flex items-center justify-center w-12 h-12 shrink-0 rounded-full bg-light-primary-container text-light-on-primary-container font-label text-title-md', initial(c.otherName));
      av.setAttribute('aria-hidden', 'true');
      rowEl.appendChild(av);
      var mid = el('div', 'min-w-0 flex-1');
      var top = el('div', 'flex items-center justify-between gap-2');
      top.appendChild(el('span', 'font-label text-label-lg truncate ' + (c.unread ? 'font-bold' : ''), c.otherName));
      top.appendChild(el('span', 'font-label text-label-sm shrink-0 ' + C.muted, clock(c.time)));
      mid.appendChild(top);
      mid.appendChild(el('p', 'font-label text-label-sm truncate ' + C.muted, emoji(c.item.category) + ' ' + c.item.title));
      var prev = el('div', 'flex items-center justify-between gap-2');
      prev.appendChild(el('span', 'font-body text-body-md truncate ' + (c.unread ? 'text-light-on-surface dark:text-dark-on-surface font-bold' : C.muted), c.last ? (c.last.senderToken === E().me().token ? 'You: ' : '') + c.last.text : 'Say hello'));
      if (c.unread) prev.appendChild(el('span', 'inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-full bg-lime-accent text-on-lime-accent font-label text-label-sm shrink-0', c.unread));
      mid.appendChild(prev);
      rowEl.appendChild(mid);
      list.appendChild(rowEl);
    });

    root.setAttribute('data-chat-open', dm.active ? 'true' : 'false');
    var empty2 = $('lf-chat-empty');
    var box = $('lf-chat-box');
    if (!dm.active) {
      empty2.classList.remove('hidden');
      box.classList.add('hidden');
      return;
    }
    empty2.classList.add('hidden');
    box.classList.remove('hidden');
    ensureQuickReplies();

    var c = chats.filter(function (x) { return x.thread.id === dm.active; })[0];
    var me = E().me();
    $('lf-chat-avatar').textContent = initial(c.otherName);
    $('lf-chat-name').textContent = c.otherName;
    $('lf-chat-item').textContent = emoji(c.item.category) + ' ' + c.item.title + ' · ' + (c.item.type === 'lost' ? 'Lost' : 'Found');

    var acts = $('lf-chat-actions');
    acts.textContent = '';
    acts.appendChild(btn('View item', C.ghost, { 'data-lf-action': 'open-item', 'data-lf-value': c.item.id }));
    var isPoster = c.item.ownerToken === me.token;
    if (c.item.status !== 'returned' && (isPoster || c.last)) {
      acts.appendChild(btn('Mark returned', C.lime, { 'data-lf-action': 'mark-returned', 'data-lf-value': c.item.id }));
    }

    // messages
    var msgs = E().listMessages(dm.active);
    var ml = $('lf-msg-list');
    ml.textContent = '';
    if (!msgs.length) ml.appendChild(el('p', 'font-body text-body-md text-center py-gutter-xl ' + C.muted, 'Say hello. Only your nickname is shown.'));
    var lastDay = '';
    msgs.forEach(function (m) {
      var day = dayLabel(m.createdAt);
      if (day !== lastDay) {
        lastDay = day;
        ml.appendChild(el('span', 'self-center font-label text-label-sm px-3 py-1 rounded-full bg-light-surface-container dark:bg-dark-surface-container-high ' + C.muted, day));
      }
      var mine = m.senderToken === me.token;
      var b = el('div', (mine
        ? 'self-end bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary rounded-2xl rounded-br-md'
        : 'self-start bg-light-surface-container dark:bg-dark-surface-container-high text-light-on-surface dark:text-dark-on-surface rounded-2xl rounded-bl-md') + ' max-w-[85%] px-4 py-2.5 flex flex-col gap-1');
      b.appendChild(el('span', 'font-body text-body-md whitespace-pre-wrap break-words', m.text));
      b.appendChild(el('span', 'font-label text-label-sm self-end opacity-75', clock(m.createdAt)));
      ml.appendChild(b);
    });
    if (dm.shownFor !== dm.active || dm.shownCount !== msgs.length) {
      ml.scrollTop = ml.scrollHeight;
      dm.shownFor = dm.active;
      dm.shownCount = msgs.length;
    }

    // composer state
    var closed = c.thread.status !== 'open';
    var inp = $('lf-composer-input');
    inp.disabled = closed;
    inp.placeholder = closed ? STR().chatClosed : 'Type a message';
    $('lf-send').disabled = closed;
    var quick = $('lf-quick');
    if (quick) quick.classList.toggle('hidden', closed || msgs.length > 0);

    // opening a chat marks it as read (only changes state when something is unread)
    if (S().getState().activeView === 'messages' && c.unread > 0) E().markThreadSeen(dm.active);
  }

  /* ---------- EVENTS ---------- */
  function onClick(e) {
    var t = e.target.closest('[data-lf-action]');
    if (!t) return;
    var a = t.getAttribute('data-lf-action');
    var v = t.getAttribute('data-lf-value');

    switch (a) {
      case 'post':
        global.AppUI.openModal('record-modal', { type: t.getAttribute('data-lf-type') || 'lost' });
        break;
      case 'set-type':
        if (!t.disabled) setType(t.getAttribute('data-lf-type'));
        break;
      case 'apply-suggestion':
        applySuggestion();
        break;
      case 'remove-photo':
        state.photo = null;
        $('recordFormPhoto').value = '';
        renderPhotoPreview();
        break;
      case 'filter-type':
        S().setState(function (p) {
          return { filters: Object.assign({}, p.filters, { type: v }) };
        });
        break;
      case 'filter-cat':
        S().setState(function (p) {
          return { filters: Object.assign({}, p.filters, { category: v }) };
        });
        break;
      case 'set-tab':
        S().setState({ activityTab: v });
        break;
      case 'open-item':
        global.AppUI.openModal('detail-modal', v);
        break;
      case 'ack-consent':
        E().acknowledgeConsent();
        break;
      case 'start-chat': {
        var sc = E().startChat(v);
        if (!sc.ok) {
          toast('warning', 'Cannot start chat', sc.error);
          break;
        }
        global.AppUI.closeModal('detail-modal');
        openChat(sc.data.id);
        break;
      }
      case 'open-chat':
        global.AppUI.closeModal('detail-modal');
        openChat(v);
        break;
      case 'chat-back':
        dm.active = null;
        renderMessages();
        break;
      case 'quick-reply': {
        var qi = $('lf-composer-input');
        if (qi && !qi.disabled) {
          qi.value = v;
          qi.focus();
        }
        break;
      }
      case 'pick-cat':
        $('recordFormCategory').value = v;
        updateCategoryHints();
        updateSuggest();
        renderPickers();
        break;
      case 'pick-colour':
        $('recordFormColour').value = v;
        renderPickers();
        break;
      case 'set-when':
        $('recordFormWhen').value = v;
        renderPickers();
        break;
      case 'mark-returned': {
        var it = E().getById(v);
        if (!it) break;
        openConfirm('Mark "' + it.title + '" as returned?', 'It will leave the Board. Chat will close.', function () {
          var res = E().markReturned(v);
          if (!res.ok) {
            toast('warning', 'Cannot mark returned', res.error);
            return;
          }
          toast('success', 'Marked returned', res.points > 0 ? '+' + res.points + ' points' : 'Thanks for helping.');
          (res.newBadges || []).forEach(function (b) {
            toast('success', 'New badge', b.label);
          });
          E().markBadgesSeen((res.newBadges || []).map(function (b) { return b.id; }));
          global.AppUI.closeModal('detail-modal');
          renderMessages();
        });
        break;
      }
      case 'reopen': {
        var ro = E().reopen(v);
        if (!ro.ok) toast('warning', 'Cannot reopen', ro.error);
        else toast('success', 'Reopened', 'Item is back on the Board.');
        break;
      }
      case 'report': {
        var reasons = E().reportReasons;
        var rp = E().reportItem(v, reasons[0]);
        if (!rp.ok) toast('warning', 'Report', rp.error);
        else toast('info', 'Thanks', rp.hidden ? 'Hidden from the board on this device.' : 'Thanks for telling us.');
        if (rp.hidden) global.AppUI.closeModal('detail-modal');
        break;
      }
    }
  }

  function onKeydown(e) {
    var t = e.target;
    if (t && t.id === 'lf-composer-input' && e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      $('lf-composer').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      return;
    }
    // Cards act like buttons for keyboard users.
    if ((e.key === 'Enter' || e.key === ' ') && t && t.getAttribute && t.getAttribute('data-action') === 'inspect-record' && t.tagName !== 'BUTTON') {
      e.preventDefault();
      t.click();
    }
  }

  function onChange(e) {
    var t = e.target;
    if (!t) return;
    if (t.hasAttribute && t.hasAttribute('data-lf-persona')) {
      dm.active = null;
      dm.shownFor = null;
      E().switchStudent(t.value);
      state.lastTopbar = '';
      if (detailOpen()) global.AppUI.closeModal('detail-modal');
      toast('info', 'Switched', 'You are now ' + E().me().nickname + '.');
    } else if (t.id === 'lf-showOnBoard') {
      E().setLeaderboardOptIn(t.checked);
    } else if (t.id === 'recordFormWhen') {
      renderPickers();
    } else if (t.id === 'recordFormPhoto') {
      handlePhotoChange(t);
    }
  }

  function onInput(e) {
    var id = e.target && e.target.id;
    if (id === 'recordFormTitle' || id === 'recordFormWhere' || id === 'recordFormSummary') updateSuggest();
    if (id === 'lf-composer-input') {
      e.target.style.height = 'auto';
      e.target.style.height = Math.min(e.target.scrollHeight, 128) + 'px';
    }
  }

  function onSubmit(e) {
    if (e.target && e.target.id === 'lf-composer') {
      e.preventDefault();
      if (!dm.active) return;
      var inp = $('lf-composer-input');
      var err = $('lf-composer-error');
      var res = E().sendMessage(dm.active, inp.value);
      if (!res.ok) {
        err.textContent = res.error;
        err.classList.remove('hidden');
        return;
      }
      err.classList.add('hidden');
      inp.value = '';
      inp.style.height = 'auto';
      dm.shownCount = -1;
      renderMessages();
      inp.focus();
      return;
    }
    if (e.target && e.target.id === 'lf-profile-form') {
      e.preventDefault();
      var errEl = $('lf-nickname-error');
      var res = E().setNickname($('lf-nickname').value);
      if (!res.ok) {
        errEl.textContent = res.error;
        errEl.classList.remove('hidden');
        return;
      }
      errEl.classList.add('hidden');
      E().setLeaderboardOptIn($('lf-showOnBoard').checked);
      state.lastTopbar = '';
      toast('success', 'Profile saved', 'Your nickname is ' + E().me().nickname + '.');
    }
  }

  var inited = false;
  function init() {
    if (inited) return;
    inited = true;
    document.addEventListener('click', onClick);
    document.addEventListener('keydown', onKeydown);
    document.addEventListener('change', onChange);
    document.addEventListener('input', onInput);
    document.addEventListener('submit', onSubmit);
    S().subscribe(function () {
      if (detailOpen()) renderDetail();
    });
  }

  global.LFUI = {
    init: init,
    renderBoard: renderBoard,
    renderActivity: renderActivity,
    renderDashboard: renderDashboard,
    populatePostForm: populatePostForm,
    submitPostForm: submitPostForm,
    populateDetail: populateDetail
  };
})(window);
