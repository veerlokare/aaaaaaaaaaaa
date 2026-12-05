/**
 * ReturnIt — Business Logic & Local Helper Engine
 *
 * Pure business logic, separated from DOM code:
 *  - Items: create / update / remove / list with ownership guard and limits
 *  - Matching: opposite-type suggestions with reasons (js/match.js)
 *  - Claims: finder asks, owner answers, finder approves or rejects
 *  - Threads and messages: chat exists only for an approved claim
 *  - Returns: mark returned, reopen within 24 h, points ledger, badges, leaderboard
 *  - Reports, notifications, metrics, chart data, contact-free export
 *  - Local helper (always works offline) with optional cloud proxy
 *
 * Rules: this file never touches the DOM. Every private value (answers, messages,
 * tokens) is only returned to the students who are parties to the claim.
 */
(function (global) {
  'use strict';

  var MATCH = global.LFMatch;

  function getConfig() {
    return global.APP_CONFIG || {};
  }
  function getStateApi() {
    return global.AppState;
  }
  function limits() {
    return getConfig().limits || {};
  }
  function strings() {
    return getConfig().strings || {};
  }
  function points() {
    return getConfig().points || {};
  }

  function generateId(prefix) {
    var cleanPrefix = String(prefix || 'item').replace(/[^a-zA-Z0-9_-]/g, '');
    var rand = Math.random().toString(36).slice(2, 8);
    var ts = Date.now().toString(36).slice(-4);
    return cleanPrefix + '-' + ts + rand;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function todayLocal() {
    var d = new Date();
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function localDayOf(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function formatDate(isoString, includeTime) {
    if (!isoString) return 'Just now';
    var date = new Date(isoString);
    if (isNaN(date.getTime())) return 'Unknown';
    var locale = getConfig().locale || 'en-IN';
    var opts = includeTime
      ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { month: 'short', day: 'numeric', year: 'numeric' };
    try {
      return date.toLocaleString(locale, opts);
    } catch (_) {
      return date.toISOString().slice(0, 16).replace('T', ' ');
    }
  }

  /** "3 hours ago", "2 days ago". */
  function relativeTime(iso) {
    var t = new Date(iso).getTime();
    if (isNaN(t)) return '';
    var diff = Math.max(0, Date.now() - t);
    var mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return mins + (mins === 1 ? ' minute ago' : ' minutes ago');
    var hrs = Math.floor(mins / 60);
    if (hrs < 24) return hrs + (hrs === 1 ? ' hour ago' : ' hours ago');
    var days = Math.floor(hrs / 24);
    return days + (days === 1 ? ' day ago' : ' days ago');
  }

  function clampNumber(val, min, max, fallback) {
    var num = Number(val);
    if (!isFinite(num)) return fallback;
    return Math.min(max, Math.max(min, num));
  }

  function getValidStatuses() {
    var statuses = getConfig().statuses || [];
    if (!statuses.length) return ['open', 'in_conversation', 'returned'];
    return statuses.map(function (s) {
      return s.id;
    });
  }

  function fail(message, extra) {
    return Object.assign({ ok: false, error: message, errors: [message] }, extra || {});
  }

  /* ------------------------------------------------------------------------
     IDENTITY (device-local students)
     ------------------------------------------------------------------------ */
  function me() {
    var st = getStateApi().getState();
    var list = st.personas || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].token === st.activeToken) return list[i];
    }
    return list[0] || { token: 'anon-unknown', nickname: 'Student', isSeed: false, showOnBoard: false, badgesSeen: [], consentAck: false };
  }

  function nicknameFor(token) {
    var list = getStateApi().getState().personas || [];
    for (var i = 0; i < list.length; i++) {
      if (list[i].token === token) return list[i].nickname;
    }
    return 'Student';
  }

  function listPersonas() {
    return (getStateApi().getState().personas || []).slice();
  }

  function patchPersona(token, patch) {
    getStateApi().setState(function (prev) {
      return {
        personas: (prev.personas || []).map(function (p) {
          return p.token === token ? Object.assign({}, p, patch) : p;
        })
      };
    }, { type: 'persona-update' });
  }

  function switchStudent(token) {
    var found = listPersonas().some(function (p) {
      return p.token === token;
    });
    if (!found) return fail('That student was not found.');
    getStateApi().setState({ activeToken: token }, { type: 'switch-student' });
    return { ok: true, data: me() };
  }

  function setNickname(name) {
    var clean = String(name == null ? '' : name).trim();
    if (!/^[A-Za-z0-9 _]{2,20}$/.test(clean) || MATCH.looksLikeContact(clean)) {
      return fail('Use 2-20 letters or numbers. No phone numbers or emails.');
    }
    patchPersona(me().token, { nickname: clean });
    // Keep the poster nickname on this student's own items in step.
    var token = me().token;
    getStateApi().setState(function (prev) {
      return {
        records: (prev.records || []).map(function (r) {
          return r.ownerToken === token ? Object.assign({}, r, { owner: clean }) : r;
        })
      };
    }, { type: 'nickname' });
    return { ok: true, data: me() };
  }

  function setLeaderboardOptIn(flag) {
    patchPersona(me().token, { showOnBoard: !!flag });
    return { ok: true, data: me() };
  }

  function acknowledgeConsent() {
    patchPersona(me().token, { consentAck: true });
    return { ok: true, data: me() };
  }

  function markBadgesSeen(ids) {
    var cur = me().badgesSeen || [];
    var next = cur.slice();
    (ids || []).forEach(function (id) {
      if (next.indexOf(id) === -1) next.push(id);
    });
    if (next.length !== cur.length) patchPersona(me().token, { badgesSeen: next });
  }

  /* ------------------------------------------------------------------------
     ACTIVITY & NOTIFICATIONS
     ------------------------------------------------------------------------ */
  function appendActivity(state, type, title, detail) {
    var entry = {
      id: generateId('act'),
      type: type || 'info',
      title: String(title || 'Activity'),
      detail: String(detail || ''),
      timestamp: nowIso()
    };
    var list = Array.isArray(state.activity) ? state.activity.slice() : [];
    list.unshift(entry);
    return list.slice(0, 60);
  }

  /** Adds a notification once per (student, kind, item, ref). Returns the new list. */
  function pushNotification(list, n) {
    var arr = Array.isArray(list) ? list.slice() : [];
    for (var i = 0; i < arr.length; i++) {
      var x = arr[i];
      if (x.forToken === n.forToken && x.kind === n.kind && x.itemId === n.itemId && x.refId === n.refId) {
        return arr;
      }
    }
    arr.unshift({
      id: generateId('ntf'),
      forToken: n.forToken,
      kind: n.kind,
      itemId: n.itemId,
      refId: n.refId || null,
      score: n.score || null,
      seen: false,
      createdAt: nowIso()
    });
    return arr.slice(0, 80);
  }

  function listNotifications() {
    var token = me().token;
    return (getStateApi().getState().notifications || []).filter(function (n) {
      return n.forToken === token;
    });
  }

  function unreadCount() {
    return listNotifications().filter(function (n) {
      return !n.seen;
    }).length;
  }

  function markNotificationsSeen() {
    var token = me().token;
    var has = listNotifications().some(function (n) {
      return !n.seen;
    });
    if (!has) return;
    getStateApi().setState(function (prev) {
      return {
        notifications: (prev.notifications || []).map(function (n) {
          return n.forToken === token && !n.seen ? Object.assign({}, n, { seen: true }) : n;
        })
      };
    }, { type: 'notifications-seen' });
  }

  /* ------------------------------------------------------------------------
     ITEM VALIDATION
     ------------------------------------------------------------------------ */
  function parseTags(raw) {
    var list = Array.isArray(raw)
      ? raw
      : String(raw == null ? '' : raw)
          .split(/[,\n]/);
    var seen = {};
    var out = [];
    list.forEach(function (t) {
      var v = String(t).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      if (v.length >= 2 && v.length <= 20 && !seen[v] && out.length < 6) {
        seen[v] = true;
        out.push(v);
      }
    });
    return out;
  }

  function guardText(value, label, max) {
    var g = MATCH.guard(value, { max: max });
    if (g.ok) return { ok: true, text: g.text };
    if (g.code === 'length') return { ok: false, error: label + ' is too long.' };
    return { ok: false, error: strings().guardError };
  }

  /**
   * Validate and normalise item input. `existing` (optional) supplies values for edits.
   * Returns { errors: [], clean: {...} }.
   */
  function prepareItem(input, existing) {
    var cfg = getConfig();
    var dom = cfg.domain || {};
    var lim = limits();
    var errors = [];
    var src = Object.assign({}, existing || {}, input || {});
    var clean = {};

    clean.type = existing ? existing.type : src.type;
    if (clean.type !== 'lost' && clean.type !== 'found') errors.push('Choose lost or found.');

    var title = String(src.title == null ? '' : src.title).trim();
    if (title.length < 3 || title.length > 60) errors.push('Name: use 3-60 characters.');
    else {
      var gt = guardText(title, 'Name', 60);
      if (!gt.ok) errors.push(gt.error);
    }
    clean.title = title;

    var categories = dom.categories || ['Other'];
    clean.category = categories.indexOf(src.category) !== -1 ? src.category : null;
    if (!clean.category) errors.push('Choose a category.');

    var colours = dom.colours || [];
    clean.colour = colours.indexOf(src.colour) !== -1 ? src.colour : null;
    var zones = dom.zones || [];
    clean.zone = zones.indexOf(src.zone) !== -1 ? src.zone : null;

    var where = String(src.where == null ? '' : src.where).trim();
    if (where.length < 3 || where.length > 80) errors.push('Where: use 3-80 characters.');
    else {
      var gw = guardText(where, 'Where', 80);
      if (!gw.ok) errors.push(gw.error);
    }
    clean.where = MATCH.maskDigits(where);

    var when = String(src.when == null ? '' : src.when).slice(0, 10);
    var today = todayLocal();
    var minDay = localDayOf(Date.now() - 365 * 86400000);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(when) || isNaN(Date.parse(when))) errors.push('Pick the date.');
    else if (when > today) errors.push("The date can't be in the future.");
    else if (when < minDay) errors.push('The date is too old. Pick a date from the last year.');
    clean.when = when;

    var time = src.time ? String(src.time).trim() : '';
    clean.time = /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : null;

    var summary = String(src.summary == null ? '' : src.summary).trim();
    if (summary.length < 10 || summary.length > 300) errors.push('Description: use 10-300 characters.');
    else {
      var g = MATCH.guard(summary, { max: 300 });
      // Digit runs are masked (not rejected) in public descriptions.
      if (!g.ok && g.code !== 'digits') errors.push(strings().guardError);
    }
    clean.summary = MATCH.maskDigits(summary);

    clean.tags = parseTags(src.tags);

    var photo = src.photo;
    if (photo) {
      if (typeof photo !== 'string' || photo.indexOf('data:image/jpeg;base64,') !== 0) {
        errors.push('Please choose a JPG, PNG or WebP image.');
        clean.photo = null;
      } else if (photo.length > (lim.photoMaxChars || 150000) * 1.2) {
        errors.push('That photo is too big. Choose a smaller one.');
        clean.photo = null;
      } else {
        clean.photo = photo;
      }
    } else {
      clean.photo = null;
    }
    clean.hidePhoto = src.hidePhoto === undefined ? clean.category === 'ID Card' : !!src.hidePhoto;

    return { errors: errors, clean: clean };
  }

  /* ------------------------------------------------------------------------
     SORT / FILTER / SEARCH / LIST
     ------------------------------------------------------------------------ */
  function sort(records, field, direction) {
    var list = Array.isArray(records) ? records.slice() : [];
    var sortField = field || 'createdAt';
    var dir = direction === 'asc' ? 1 : -1;

    list.sort(function (a, b) {
      var va = a[sortField];
      var vb = b[sortField];
      if (sortField === 'updatedAt' || sortField === 'createdAt' || sortField === 'when') {
        var ta = new Date(va || 0).getTime();
        var tb = new Date(vb || 0).getTime();
        return (ta - tb) * dir;
      }
      if (typeof va === 'number' && typeof vb === 'number') {
        return (va - vb) * dir;
      }
      return String(va || '').localeCompare(String(vb || '')) * dir;
    });
    return list;
  }

  function filter(criteria, recordsInput) {
    var state = getStateApi().getState();
    var records = Array.isArray(recordsInput) ? recordsInput : state.records || [];
    var opts = criteria || {};
    return records.filter(function (rec) {
      if (opts.type && opts.type !== 'All' && rec.type !== opts.type) return false;
      if (opts.category && opts.category !== 'All' && rec.category !== opts.category) return false;
      if (opts.zone && opts.zone !== 'All' && rec.zone !== opts.zone) return false;
      if (opts.status && opts.status !== 'All' && rec.status !== opts.status) return false;
      return true;
    });
  }

  function search(query, recordsInput) {
    var state = getStateApi().getState();
    var records = Array.isArray(recordsInput) ? recordsInput : state.records || [];
    var q = String(query || '').trim().toLowerCase();
    if (!q) return records.slice();
    return records.filter(function (rec) {
      var haystack = [
        rec.title,
        rec.category,
        rec.colour,
        rec.where,
        rec.zone,
        rec.summary,
        Array.isArray(rec.tags) ? rec.tags.join(' ') : ''
      ]
        .join(' ')
        .toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  /**
   * Board listing. By default only active (not returned, not hidden) items are returned.
   * options: type, category, zone, search, sortBy, sortDir, includeReturned, onlyReturned, mine
   */
  function list(options) {
    var state = getStateApi().getState();
    var opts = Object.assign({}, state.filters || {}, options || {});
    var records = (state.records || []).filter(function (r) {
      if (opts.onlyReturned) return r.status === 'returned';
      if (r.status === 'returned' && !opts.includeReturned) return false;
      if (r.hidden && !opts.includeHidden) return false;
      return true;
    });
    if (opts.mine) {
      var token = me().token;
      records = records.filter(function (r) {
        return r.ownerToken === token;
      });
    }
    var filtered = filter({ type: opts.type, category: opts.category, zone: opts.zone }, records);
    var searched = search(opts.search, filtered);
    return sort(searched, opts.sortBy || 'createdAt', opts.sortDir || 'desc');
  }

  function getById(id) {
    if (!id) return null;
    var records = getStateApi().getState().records || [];
    for (var i = 0; i < records.length; i++) {
      if (records[i].id === id) return records[i];
    }
    return null;
  }

  /* ------------------------------------------------------------------------
     MATCHING
     ------------------------------------------------------------------------ */
  function matchRows(item, records, threshold, limit) {
    var cap = (getConfig().match || {}).displayCap || 99;
    var rows = [];
    (records || []).forEach(function (c) {
      if (c.id === item.id || c.type === item.type) return;
      if (c.status === 'returned' || c.hidden) return;
      if (c.ownerToken === item.ownerToken) return;
      var res = MATCH.score(item, c);
      if (res.score >= threshold) {
        rows.push({
          item: c,
          score: res.score,
          pct: Math.min(res.score, cap),
          reasons: res.reasons,
          breakdown: res.breakdown
        });
      }
    });
    rows.sort(function (a, b) {
      return b.score - a.score || new Date(b.item.createdAt) - new Date(a.item.createdAt);
    });
    return limit ? rows.slice(0, limit) : rows;
  }

  /** Opposite-type suggestions for one item. */
  function findMatches(itemOrId, opts) {
    var cfgm = getConfig().match || {};
    var item = typeof itemOrId === 'string' ? getById(itemOrId) : itemOrId;
    if (!item) return [];
    var o = opts || {};
    return matchRows(
      item,
      getStateApi().getState().records || [],
      o.threshold !== undefined ? o.threshold : cfgm.threshold || 60,
      o.limit !== undefined ? o.limit : cfgm.maxResults || 3
    );
  }

  /** Best match percentage between this item and the viewer's own open items (or null). */
  function bestMatchForViewer(item) {
    var token = me().token;
    if (!item || item.ownerToken === token) return null;
    var cfgm = getConfig().match || {};
    var mine = (getStateApi().getState().records || []).filter(function (r) {
      return r.ownerToken === token && r.status !== 'returned' && !r.hidden && r.type !== item.type;
    });
    var best = null;
    mine.forEach(function (m) {
      var res = MATCH.score(m, item);
      if (res.score >= (cfgm.threshold || 60) && (!best || res.score > best.score)) {
        best = { score: res.score, pct: Math.min(res.score, cfgm.displayCap || 99), mine: m, reasons: res.reasons };
      }
    });
    return best;
  }

  /* ------------------------------------------------------------------------
     ITEM CRUD
     ------------------------------------------------------------------------ */
  function postsInLastHour(token) {
    var cutoff = Date.now() - 3600000;
    return (getStateApi().getState().records || []).filter(function (r) {
      return r.ownerToken === token && new Date(r.createdAt).getTime() > cutoff;
    }).length;
  }

  function create(input) {
    var student = me();
    if (postsInLastHour(student.token) >= (limits().postsPerHour || 5)) {
      return fail(strings().postRate || 'Too many posts. Try again soon.');
    }
    var prepared = prepareItem(input, null);
    if (prepared.errors.length) return fail(prepared.errors.join(' '), { errors: prepared.errors });

    var id = input && typeof input.id === 'string' && input.id ? input.id : generateId('item');
    if (getById(id)) return fail('An item with this ID already exists.');

    var now = nowIso();
    var item = Object.assign({}, prepared.clean, {
      id: id,
      status: 'open',
      owner: student.nickname,
      ownerToken: student.token,
      createdAt: now,
      updatedAt: now,
      returnedAt: null,
      returnedBy: null,
      hidden: false,
      score: 0,
      latencyMs: 0,
      throughput: 0
    });

    var matches = [];
    getStateApi().setState(function (prev) {
      var records = [item].concat(prev.records || []);
      matches = matchRows(item, records, (getConfig().match || {}).threshold || 60, (getConfig().match || {}).maxResults || 3);
      var notes = prev.notifications || [];
      matches.forEach(function (m) {
        notes = pushNotification(notes, {
          forToken: m.item.ownerToken,
          kind: 'match',
          itemId: m.item.id,
          refId: item.id,
          score: m.pct
        });
      });
      return {
        records: records,
        selectedRecordId: item.id,
        notifications: notes,
        activity: appendActivity(
          prev,
          'create',
          (item.type === 'lost' ? 'Lost: ' : 'Found: ') + item.title,
          item.category + ' · ' + item.where
        )
      };
    }, { type: 'item-create', id: item.id });

    return { ok: true, data: item, matches: matches };
  }

  function isOwner(item) {
    return !!item && item.ownerToken === me().token;
  }

  function update(id, changes) {
    var existing = getById(id);
    if (!existing) return fail('Item not found.');
    if (!isOwner(existing)) return fail('Only the student who posted this can change it.');
    var safe = Object.assign({}, changes || {});
    delete safe.status;
    delete safe.ownerToken;
    delete safe.type;
    var prepared = prepareItem(safe, existing);
    if (prepared.errors.length) return fail(prepared.errors.join(' '), { errors: prepared.errors });

    var next = Object.assign({}, existing, prepared.clean, { updatedAt: nowIso() });
    getStateApi().setState(function (prev) {
      return {
        records: (prev.records || []).map(function (r) {
          return r.id === id ? next : r;
        }),
        activity: appendActivity(prev, 'update', 'Updated ' + next.title, next.category + ' · ' + next.where)
      };
    }, { type: 'item-update', id: id });
    return { ok: true, data: next };
  }

  function remove(id) {
    var existing = getById(id);
    if (!existing) return fail('Item not found.');
    if (!isOwner(existing)) return fail('Only the student who posted this can remove it.');
    getStateApi().setState(function (prev) {
      var claimIds = (prev.claims || [])
        .filter(function (c) {
          return c.itemId === id;
        })
        .map(function (c) {
          return c.id;
        });
      var threadIds = (prev.threads || [])
        .filter(function (t) {
          return t.itemId === id;
        })
        .map(function (t) {
          return t.id;
        });
      return {
        records: (prev.records || []).filter(function (r) {
          return r.id !== id;
        }),
        claims: (prev.claims || []).filter(function (c) {
          return claimIds.indexOf(c.id) === -1;
        }),
        threads: (prev.threads || []).filter(function (t) {
          return threadIds.indexOf(t.id) === -1;
        }),
        messages: (prev.messages || []).filter(function (m) {
          return threadIds.indexOf(m.threadId) === -1;
        }),
        notifications: (prev.notifications || []).filter(function (n) {
          return n.itemId !== id && n.refId !== id;
        }),
        selectedRecordId: prev.selectedRecordId === id ? null : prev.selectedRecordId,
        activity: appendActivity(prev, 'delete', 'Removed ' + existing.title, 'The post was removed by the student who made it.')
      };
    }, { type: 'item-delete', id: id });
    return { ok: true, data: existing };
  }

  /* ------------------------------------------------------------------------
     CLAIMS: finder asks, owner answers, finder approves or rejects
     ------------------------------------------------------------------------ */
  function getClaim(id) {
    var claims = getStateApi().getState().claims || [];
    for (var i = 0; i < claims.length; i++) {
      if (claims[i].id === id) return claims[i];
    }
    return null;
  }

  function roleIn(claim, token) {
    if (!claim) return null;
    if (claim.finderToken === token) return 'finder';
    if (claim.ownerToken === token) return 'owner';
    return null;
  }

  /** Claims on one item that the active student is a party to. */
  function claimsForItem(itemId) {
    var token = me().token;
    return (getStateApi().getState().claims || [])
      .filter(function (c) {
        return c.itemId === itemId && roleIn(c, token);
      })
      .sort(function (a, b) {
        return new Date(a.createdAt) - new Date(b.createdAt);
      });
  }

  function listClaims() {
    var token = me().token;
    return (getStateApi().getState().claims || [])
      .filter(function (c) {
        return roleIn(c, token);
      })
      .sort(function (a, b) {
        return new Date(b.createdAt) - new Date(a.createdAt);
      });
  }

  function rejectedAttempts(claims, token, itemId) {
    return claims.filter(function (c) {
      return (
        c.itemId === itemId &&
        c.claimantToken === token &&
        c.status === 'rejected' &&
        c.rejectReason !== 'Another claim was approved'
      );
    }).length;
  }

  function canClaim(itemId) {
    var item = getById(itemId);
    var token = me().token;
    if (!item || item.status === 'returned' || item.hidden) return { ok: false, reason: 'unavailable' };
    if (item.ownerToken === token) return { ok: false, reason: 'own' };
    var claims = getStateApi().getState().claims || [];
    var mine = claims.filter(function (c) {
      return c.itemId === itemId && c.claimantToken === token;
    });
    var active = mine.filter(function (c) {
      return c.status === 'pending' || c.status === 'approved';
    })[0];
    if (active) return { ok: false, reason: 'existing', claim: active };
    if (rejectedAttempts(claims, token, itemId) >= (limits().attemptsPerItem || 2)) {
      return { ok: false, reason: 'blocked' };
    }
    var open = claims.filter(function (c) {
      return c.claimantToken === token && c.status === 'pending';
    }).length;
    if (open >= (limits().openClaims || 3)) return { ok: false, reason: 'limit' };
    return { ok: true, attempt: rejectedAttempts(claims, token, itemId) + 1 };
  }

  function startClaim(itemId) {
    var item = getById(itemId);
    var token = me().token;
    var check = canClaim(itemId);
    if (!check.ok) {
      var msg =
        check.reason === 'own'
          ? strings().ownItem
          : check.reason === 'blocked'
          ? strings().claimBlocked
          : check.reason === 'limit'
          ? strings().claimLimit
          : check.reason === 'existing'
          ? 'You already have a claim on this item.'
          : 'This item is not available.';
      return fail(msg, { reason: check.reason, claim: check.claim || null });
    }

    var best = bestMatchForViewer(item);
    var isFoundPost = item.type === 'found';
    var claim = {
      id: generateId('claim'),
      itemId: itemId,
      claimantToken: token,
      finderToken: isFoundPost ? item.ownerToken : token,
      ownerToken: isFoundPost ? token : item.ownerToken,
      status: 'pending',
      stage: 'awaiting_question',
      question: null,
      answer: null,
      decision: null,
      rejectReason: null,
      attempt: check.attempt,
      matchScore: best ? best.score : null,
      createdAt: nowIso(),
      answeredAt: null,
      decidedAt: null
    };

    getStateApi().setState(function (prev) {
      return {
        claims: (prev.claims || []).concat([claim]),
        notifications: pushNotification(prev.notifications, {
          forToken: item.ownerToken,
          kind: 'claim_new',
          itemId: itemId,
          refId: claim.id
        }),
        activity: appendActivity(prev, 'claim', 'New claim on ' + item.title, 'A student started a claim. Details stay private.')
      };
    }, { type: 'claim-start', id: claim.id });
    return { ok: true, data: claim };
  }

  function looksYesNo(text) {
    return /^(is|are|do|does|did|was|were|can|has|have)\b/i.test(String(text).trim());
  }

  function askQuestion(claimId, text) {
    var claim = getClaim(claimId);
    var token = me().token;
    if (!claim) return fail('Claim not found.');
    if (claim.finderToken !== token) return fail('Only the finder asks the question.');
    if (claim.status !== 'pending' || claim.stage !== 'awaiting_question') return fail('This claim is not waiting for a question.');
    var clean = String(text == null ? '' : text).trim();
    if (clean.length < 10 || clean.length > 120) return fail('Question: use 10-120 characters.');
    var g = guardText(clean, 'Question', 120);
    if (!g.ok) return fail(g.error);
    var item = getById(claim.itemId);
    getStateApi().setState(function (prev) {
      return {
        claims: (prev.claims || []).map(function (c) {
          return c.id === claimId ? Object.assign({}, c, { question: g.text, stage: 'awaiting_answer' }) : c;
        }),
        notifications: pushNotification(prev.notifications, {
          forToken: claim.ownerToken,
          kind: 'question',
          itemId: claim.itemId,
          refId: claim.id
        }),
        activity: appendActivity(prev, 'question', 'Question asked on ' + (item ? item.title : 'an item'), 'The finder asked a private question.')
      };
    }, { type: 'claim-question', id: claimId });
    return { ok: true, data: getClaim(claimId), warnYesNo: looksYesNo(clean) };
  }

  function answerQuestion(claimId, text) {
    var claim = getClaim(claimId);
    var token = me().token;
    if (!claim) return fail('Claim not found.');
    if (claim.ownerToken !== token) return fail('Only the owner answers the question.');
    if (claim.status !== 'pending' || claim.stage !== 'awaiting_answer') return fail('This claim is not waiting for an answer.');
    var clean = String(text == null ? '' : text).trim();
    if (clean.length < 3 || clean.length > 200) return fail('Answer: use 3-200 characters.');
    var g = guardText(clean, 'Answer', 200);
    if (!g.ok) return fail(g.error);
    var item = getById(claim.itemId);
    getStateApi().setState(function (prev) {
      return {
        claims: (prev.claims || []).map(function (c) {
          return c.id === claimId ? Object.assign({}, c, { answer: g.text, stage: 'awaiting_decision', answeredAt: nowIso() }) : c;
        }),
        notifications: pushNotification(prev.notifications, {
          forToken: claim.finderToken,
          kind: 'answer',
          itemId: claim.itemId,
          refId: claim.id
        }),
        activity: appendActivity(prev, 'answer', 'Answer given on ' + (item ? item.title : 'an item'), 'The owner answered. The finder will decide.')
      };
    }, { type: 'claim-answer', id: claimId });
    return { ok: true, data: getClaim(claimId) };
  }

  /* ---------- Points ledger (defined before claims decide uses it) ---------- */
  function isReversed(ledger, row) {
    return ledger.some(function (x) {
      return x.reverses === row.id;
    });
  }

  /** Returns { ledger, awarded } after adding one row (cap and duplicate rules applied). */
  function awardPoints(ledger, token, pts, reason, refId) {
    var arr = Array.isArray(ledger) ? ledger.slice() : [];
    var dup = arr.some(function (r) {
      return r.token === token && r.reason === reason && r.refId === refId && !isReversed(arr, r);
    });
    if (dup) return { ledger: arr, awarded: 0 };

    var cap = points().dailyCap || 100;
    var today = localDayOf(Date.now());
    var earnedToday = arr.reduce(function (sum, r) {
      if (r.token !== token || r.points <= 0 || r.reason === 'demo_seed' || r.reason === 'reversal') return sum;
      return localDayOf(r.createdAt) === today ? sum + r.points : sum;
    }, 0);
    var give = Math.max(0, Math.min(pts, cap - earnedToday));
    var row = {
      id: generateId('pt'),
      token: token,
      points: give,
      reason: reason,
      refId: refId,
      createdAt: nowIso()
    };
    if (give < pts) row.capped = true;
    arr.push(row);
    return { ledger: arr, awarded: give };
  }

  function decideClaim(claimId, decision, reason) {
    var claim = getClaim(claimId);
    var token = me().token;
    if (!claim) return fail('Claim not found.');
    if (claim.finderToken !== token) return fail('Only the finder can decide.');
    if (claim.status !== 'pending' || claim.stage !== 'awaiting_decision') return fail('This claim is not waiting for a decision.');
    var item = getById(claim.itemId);
    if (!item || item.status === 'returned') return fail('This item is no longer on the board.');
    var approve = decision === 'approve';
    var reasons = strings().rejectReasons || [];
    var why = approve ? null : reasons.indexOf(reason) !== -1 ? reason : reasons[0] || 'Rejected';
    var thread = null;

    getStateApi().setState(function (prev) {
      var stamp = nowIso();
      var claims = (prev.claims || []).map(function (c) {
        if (c.id === claimId) {
          return Object.assign({}, c, {
            status: approve ? 'approved' : 'rejected',
            stage: null,
            decision: approve ? 'approve' : 'reject',
            rejectReason: why,
            decidedAt: stamp
          });
        }
        // Approving one claim closes the other pending claims on the same item.
        if (approve && c.itemId === claim.itemId && c.status === 'pending') {
          return Object.assign({}, c, { status: 'rejected', stage: null, decision: 'reject', rejectReason: 'Another claim was approved', decidedAt: stamp });
        }
        return c;
      });
      var patch = { claims: claims };
      var notes = prev.notifications || [];
      notes = pushNotification(notes, {
        forToken: claim.claimantToken,
        kind: 'decision',
        itemId: claim.itemId,
        refId: claim.id
      });
      if (approve) {
        thread = {
          id: generateId('thread'),
          claimId: claimId,
          itemId: claim.itemId,
          finderToken: claim.finderToken,
          ownerToken: claim.ownerToken,
          status: 'open',
          lastSeen: {},
          createdAt: stamp
        };
        patch.threads = (prev.threads || []).concat([thread]);
        patch.records = (prev.records || []).map(function (r) {
          return r.id === claim.itemId ? Object.assign({}, r, { status: 'in_conversation', updatedAt: stamp }) : r;
        });
        var awarded = awardPoints(prev.ledger, claim.finderToken, points().claimApproved || 10, 'claim_approved', claim.id);
        patch.ledger = awarded.ledger;
      }
      patch.notifications = notes;
      patch.activity = appendActivity(
        prev,
        'decision',
        (approve ? 'Claim approved: ' : 'Claim rejected: ') + item.title,
        approve ? 'Chat is open for the two students.' : 'The claimant may try once more.'
      );
      return patch;
    }, { type: approve ? 'claim-approve' : 'claim-reject', id: claimId });

    return { ok: true, data: getClaim(claimId), thread: thread };
  }

  /* ------------------------------------------------------------------------
     THREADS AND MESSAGES (only for approved claims)
     ------------------------------------------------------------------------ */
  function getThreadForClaim(claimId) {
    var token = me().token;
    var threads = getStateApi().getState().threads || [];
    for (var i = 0; i < threads.length; i++) {
      var t = threads[i];
      if (t.claimId === claimId && (t.finderToken === token || t.ownerToken === token)) return t;
    }
    return null;
  }

  function getThread(threadId) {
    var token = me().token;
    var threads = getStateApi().getState().threads || [];
    for (var i = 0; i < threads.length; i++) {
      var t = threads[i];
      if (t.id === threadId && (t.finderToken === token || t.ownerToken === token)) return t;
    }
    return null;
  }

  function listMessages(threadId) {
    if (!getThread(threadId)) return [];
    return (getStateApi().getState().messages || [])
      .filter(function (m) {
        return m.threadId === threadId;
      })
      .sort(function (a, b) {
        return new Date(a.createdAt) - new Date(b.createdAt);
      });
  }

  function sendMessage(threadId, text) {
    var thread = getThread(threadId);
    var token = me().token;
    if (!thread) return fail('Chat not found.');
    if (thread.status !== 'open') return fail(strings().chatClosed);
    var clean = String(text == null ? '' : text).trim();
    if (!clean) return fail('Type a message first.');
    var g = MATCH.guard(clean, { max: 500, profanity: (getConfig().guard || {}).badWords });
    if (!g.ok) {
      if (g.code === 'length') return fail('Messages can be up to 500 characters.');
      return fail(g.code === 'profanity' ? strings().guardProfanity : strings().guardError);
    }
    var msgs = (getStateApi().getState().messages || []).filter(function (m) {
      return m.threadId === threadId;
    });
    if (msgs.length >= (limits().messagesPerThread || 200)) return fail('This chat is full.');
    var last = null;
    msgs.forEach(function (m) {
      if (m.senderToken === token && (!last || m.createdAt > last)) last = m.createdAt;
    });
    if (last && Date.now() - new Date(last).getTime() < (limits().messageGapMs || 1000)) {
      return fail(strings().slowDown);
    }
    var other = thread.finderToken === token ? thread.ownerToken : thread.finderToken;
    var msg = { id: generateId('msg'), threadId: threadId, senderToken: token, text: g.text, createdAt: nowIso() };
    getStateApi().setState(function (prev) {
      var item = null;
      (prev.records || []).forEach(function (r) {
        if (r.id === thread.itemId) item = r;
      });
      return {
        messages: (prev.messages || []).concat([msg]),
        notifications: pushNotification(
          (prev.notifications || []).filter(function (n) {
            // keep one unread message ping per thread and student
            return !(n.kind === 'message' && n.refId === threadId && n.forToken === other && !n.seen);
          }),
          { forToken: other, kind: 'message', itemId: thread.itemId, refId: threadId }
        ),
        activity: appendActivity(prev, 'message', 'New message about ' + (item ? item.title : 'an item'), 'Chat message sent.')
      };
    }, { type: 'message-send', id: msg.id });
    return { ok: true, data: msg };
  }

  function markThreadSeen(threadId) {
    var token = me().token;
    var t = getThread(threadId);
    if (!t) return;
    getStateApi().setState(function (prev) {
      return {
        threads: (prev.threads || []).map(function (x) {
          if (x.id !== threadId) return x;
          var seen = Object.assign({}, x.lastSeen || {});
          seen[token] = nowIso();
          return Object.assign({}, x, { lastSeen: seen });
        }),
        notifications: (prev.notifications || []).map(function (n) {
          return n.kind === 'message' && n.refId === threadId && n.forToken === token && !n.seen
            ? Object.assign({}, n, { seen: true })
            : n;
        })
      };
    }, { type: 'thread-seen' });
  }

  function unreadForThread(threadId) {
    var token = me().token;
    var t = getThread(threadId);
    if (!t) return 0;
    var seen = (t.lastSeen && t.lastSeen[token]) || '';
    return listMessages(threadId).filter(function (m) {
      return m.senderToken !== token && m.createdAt > seen;
    }).length;
  }

  /* ------------------------------------------------------------------------
     DIRECT MESSAGES (OLX-style chats about an item; only nicknames are ever shown)
     ------------------------------------------------------------------------ */
  function threadParties(item, otherToken) {
    // Roles are kept so points still work: the finder is whoever has the found item.
    return item.type === 'found'
      ? { finderToken: item.ownerToken, ownerToken: otherToken }
      : { finderToken: otherToken, ownerToken: item.ownerToken };
  }

  function threadsForItem(itemId) {
    var token = me().token;
    return (getStateApi().getState().threads || []).filter(function (t) {
      return t.itemId === itemId && (t.finderToken === token || t.ownerToken === token);
    });
  }

  /** Can the active student message the poster of this item? */
  function chatStatus(itemId) {
    var item = getById(itemId);
    var token = me().token;
    if (!item || item.hidden || item.status === 'returned') return { ok: false, reason: 'unavailable' };
    if (item.ownerToken === token) return { ok: false, reason: 'own' };
    var existing = threadsForItem(itemId)[0];
    if (existing) return { ok: true, reason: 'existing', thread: existing };
    return { ok: true, reason: 'new' };
  }

  /** Open (or reuse) the chat between the active student and the poster. */
  function startChat(itemId) {
    var st = chatStatus(itemId);
    if (!st.ok) return fail(st.reason === 'own' ? 'This is your own post.' : 'This item is not available.', { reason: st.reason });
    if (st.thread) return { ok: true, data: st.thread, existing: true };
    var item = getById(itemId);
    var parties = threadParties(item, me().token);
    var thread = {
      id: generateId('thread'),
      claimId: null,
      itemId: itemId,
      finderToken: parties.finderToken,
      ownerToken: parties.ownerToken,
      posterToken: item.ownerToken,
      otherToken: me().token,
      status: 'open',
      lastSeen: {},
      createdAt: nowIso()
    };
    getStateApi().setState(function (prev) {
      return {
        threads: (prev.threads || []).concat([thread]),
        activity: appendActivity(prev, 'message', 'New chat about ' + item.title, 'A student started a chat. Only nicknames are shown.')
      };
    }, { type: 'chat-start', id: thread.id });
    return { ok: true, data: thread, existing: false };
  }

  /** Inbox: every chat the active student is part of, newest activity first. */
  function listChats() {
    var token = me().token;
    var st = getStateApi().getState();
    return (st.threads || [])
      .filter(function (t) {
        return t.finderToken === token || t.ownerToken === token;
      })
      .map(function (t) {
        var item = getById(t.itemId);
        if (!item) return null;
        var msgs = listMessages(t.id);
        var last = msgs.length ? msgs[msgs.length - 1] : null;
        var otherToken = t.finderToken === token ? t.ownerToken : t.finderToken;
        return {
          thread: t,
          item: item,
          otherToken: otherToken,
          otherName: nicknameFor(otherToken),
          last: last,
          unread: unreadForThread(t.id),
          time: last ? last.createdAt : t.createdAt
        };
      })
      .filter(Boolean)
      .sort(function (a, b) {
        return new Date(b.time) - new Date(a.time);
      });
  }

  function chatsForItem(itemId) {
    return listChats().filter(function (c) {
      return c.item.id === itemId;
    });
  }

  function unreadChats() {
    return listChats().reduce(function (sum, c) {
      return sum + c.unread;
    }, 0);
  }

  /** Who earns points when this item is returned: parties of a chat that has real messages. */
  function chatPartiesFor(itemId, token) {
    var best = null;
    var bestAt = '';
    (getStateApi().getState().threads || []).forEach(function (t) {
      if (t.itemId !== itemId) return;
      if (t.finderToken !== token && t.ownerToken !== token && (getById(itemId) || {}).ownerToken !== token) return;
      var msgs = (getStateApi().getState().messages || []).filter(function (m) {
        return m.threadId === t.id;
      });
      if (!msgs.length) return;
      var at = msgs[msgs.length - 1].createdAt;
      if (at > bestAt) {
        bestAt = at;
        best = { finderToken: t.finderToken, ownerToken: t.ownerToken };
      }
    });
    return best;
  }

  /* ------------------------------------------------------------------------
     RETURN / REOPEN
     ------------------------------------------------------------------------ */
  function approvedClaimFor(itemId) {
    var claims = getStateApi().getState().claims || [];
    for (var i = 0; i < claims.length; i++) {
      if (claims[i].itemId === itemId && claims[i].status === 'approved') return claims[i];
    }
    return null;
  }

  function pointsFor(token, ledger) {
    var rows = ledger || getStateApi().getState().ledger || [];
    var total = rows.reduce(function (sum, r) {
      return r.token === token ? sum + (Number(r.points) || 0) : sum;
    }, 0);
    return Math.max(0, total);
  }

  function badgeDefs() {
    return [
      { id: 'first-return', label: 'First Return', icon: 'redeem', description: 'Helped return an item' },
      { id: 'sharp-eye', label: 'Sharp Eye', icon: 'visibility', description: 'Returned an item that matched at 80% or more' },
      { id: 'community-hero', label: 'Community Hero', icon: 'workspace_premium', description: '3 returns or 100 points' }
    ];
  }

  function getBadges(token) {
    var st = getStateApi().getState();
    var ledger = st.ledger || [];
    var finderRows = ledger.filter(function (r) {
      return r.token === token && r.reason === 'returned_finder' && !isReversed(ledger, r);
    });
    var earned = {};
    if (finderRows.length >= 1) earned['first-return'] = true;
    finderRows.forEach(function (r) {
      (st.claims || []).forEach(function (c) {
        if (c.itemId === r.refId && c.status === 'approved' && c.finderToken === token && (c.matchScore || 0) >= 80) {
          earned['sharp-eye'] = true;
        }
      });
    });
    if (finderRows.length >= 3 || pointsFor(token, ledger) >= (points().heroThreshold || 100)) {
      earned['community-hero'] = true;
    }
    return badgeDefs().filter(function (b) {
      return earned[b.id];
    });
  }

  function getLeaderboard() {
    var st = getStateApi().getState();
    return (st.personas || [])
      .filter(function (p) {
        return p.showOnBoard;
      })
      .map(function (p) {
        return {
          token: p.token,
          nickname: p.nickname,
          points: pointsFor(p.token, st.ledger),
          badges: getBadges(p.token),
          demo: !!p.isSeed
        };
      })
      .sort(function (a, b) {
        return b.points - a.points || a.nickname.localeCompare(b.nickname);
      })
      .slice(0, 5);
  }

  function markReturned(itemId) {
    var item = getById(itemId);
    var token = me().token;
    if (!item) return fail('Item not found.');
    if (item.status === 'returned') return fail('This item is already marked returned.');
    var claim = approvedClaimFor(itemId) || chatPartiesFor(itemId, token);
    var isParty = claim && (claim.finderToken === token || claim.ownerToken === token);
    if (item.ownerToken !== token && !isParty) return fail('Only the poster or the student chatting about it can mark it returned.');

    var before = pointsFor(token);
    var badgesBefore = getBadges(token).map(function (b) {
      return b.id;
    });

    getStateApi().setState(function (prev) {
      var stamp = nowIso();
      var ledger = prev.ledger || [];
      if (claim) {
        ledger = awardPoints(ledger, claim.finderToken, points().returnedFinder || 25, 'returned_finder', itemId).ledger;
        ledger = awardPoints(ledger, claim.ownerToken, points().returnedOwner || 5, 'returned_owner', itemId).ledger;
      }
      return {
        records: (prev.records || []).map(function (r) {
          return r.id === itemId ? Object.assign({}, r, { status: 'returned', returnedAt: stamp, returnedBy: token, updatedAt: stamp }) : r;
        }),
        threads: (prev.threads || []).map(function (t) {
          return t.itemId === itemId ? Object.assign({}, t, { status: 'closed' }) : t;
        }),
        claims: (prev.claims || []).map(function (c) {
          // Open claims on a returned item are closed.
          return c.itemId === itemId && c.status === 'pending'
            ? Object.assign({}, c, { status: 'rejected', stage: null, decision: 'reject', rejectReason: 'Item was returned', decidedAt: stamp })
            : c;
        }),
        ledger: ledger,
        notifications: (function () {
          var notes = prev.notifications || [];
          if (claim) {
            var other = claim.finderToken === token ? claim.ownerToken : claim.finderToken;
            notes = pushNotification(notes, { forToken: other, kind: 'returned', itemId: itemId, refId: itemId });
          }
          return notes;
        })(),
        activity: appendActivity(prev, 'return', 'Returned: ' + item.title, 'The item left the board.')
      };
    }, { type: 'item-return', id: itemId });

    var gained = pointsFor(token) - before;
    var newBadges = getBadges(token).filter(function (b) {
      return badgesBefore.indexOf(b.id) === -1;
    });
    return { ok: true, data: getById(itemId), points: gained, newBadges: newBadges };
  }

  function reopen(itemId) {
    var item = getById(itemId);
    var token = me().token;
    if (!item || item.status !== 'returned') return fail('This item is not marked returned.');
    if (item.ownerToken !== token && item.returnedBy !== token) return fail('Only the poster or the student who marked it can reopen it.');
    var hrs = (Date.now() - new Date(item.returnedAt).getTime()) / 3600000;
    if (hrs > (limits().reopenHours || 24)) return fail('It has been more than 24 hours, so it cannot be reopened.');
    var claim = approvedClaimFor(itemId);

    getStateApi().setState(function (prev) {
      var stamp = nowIso();
      var ledger = (prev.ledger || []).slice();
      (prev.ledger || []).forEach(function (r) {
        if (r.refId === itemId && (r.reason === 'returned_finder' || r.reason === 'returned_owner') && !isReversed(ledger, r)) {
          ledger.push({
            id: generateId('pt'),
            token: r.token,
            points: -r.points,
            reason: 'reversal',
            refId: r.id + '-rev',
            reverses: r.id,
            createdAt: stamp
          });
        }
      });
      return {
        records: (prev.records || []).map(function (r) {
          return r.id === itemId
            ? Object.assign({}, r, { status: claim ? 'in_conversation' : 'open', returnedAt: null, returnedBy: null, updatedAt: stamp })
            : r;
        }),
        threads: (prev.threads || []).map(function (t) {
          return t.itemId === itemId ? Object.assign({}, t, { status: 'open' }) : t;
        }),
        ledger: ledger,
        activity: appendActivity(prev, 'update', 'Reopened: ' + item.title, 'The item is back on the board.')
      };
    }, { type: 'item-reopen', id: itemId });
    return { ok: true, data: getById(itemId) };
  }

  /* ------------------------------------------------------------------------
     REPORTS
     ------------------------------------------------------------------------ */
  var REPORT_REASONS = ['Not a real item', 'Rude or unsafe', 'Shows personal info', 'Other'];

  function reportItem(itemId, reason) {
    var item = getById(itemId);
    var token = me().token;
    if (!item) return fail('Item not found.');
    if (item.ownerToken === token) return fail("You can't report your own post.");
    var why = REPORT_REASONS.indexOf(reason) !== -1 ? reason : 'Other';
    var st = getStateApi().getState();
    var today = localDayOf(Date.now());
    var todays = (st.reports || []).filter(function (r) {
      return r.reporterToken === token && localDayOf(r.createdAt) === today;
    }).length;
    if (todays >= (limits().reportsPerDay || 5)) return fail("Thanks. You have reached today's report limit.");
    var dup = (st.reports || []).some(function (r) {
      return r.reporterToken === token && r.targetId === itemId;
    });
    if (dup) return { ok: true, data: null, hidden: !!item.hidden, duplicate: true };

    var hidden = false;
    getStateApi().setState(function (prev) {
      var reports = (prev.reports || []).concat([
        { id: generateId('rep'), targetType: 'item', targetId: itemId, reporterToken: token, reason: why, createdAt: nowIso() }
      ]);
      var distinct = {};
      reports.forEach(function (r) {
        if (r.targetId === itemId) distinct[r.reporterToken] = true;
      });
      hidden = Object.keys(distinct).length >= (limits().reportsToHide || 2);
      return {
        reports: reports,
        records: hidden
          ? (prev.records || []).map(function (r) {
              return r.id === itemId ? Object.assign({}, r, { hidden: true }) : r;
            })
          : prev.records,
        activity: appendActivity(prev, 'report', 'Item reported', hidden ? 'Hidden from the board on this device.' : 'Thanks for telling us.')
      };
    }, { type: 'item-report', id: itemId });
    return { ok: true, data: null, hidden: hidden };
  }

  /* ------------------------------------------------------------------------
     METRICS, CHARTS, EXPORT
     ------------------------------------------------------------------------ */
  function getMetrics() {
    var st = getStateApi().getState();
    var records = st.records || [];
    var claims = st.claims || [];
    var active = records.filter(function (r) {
      return r.status !== 'returned' && !r.hidden;
    });
    var returned = records.filter(function (r) {
      return r.status === 'returned';
    });
    var openLost = active.filter(function (r) {
      return r.type === 'lost';
    }).length;
    var openFound = active.filter(function (r) {
      return r.type === 'found';
    }).length;
    var inConv = active.filter(function (r) {
      return r.status === 'in_conversation';
    }).length;
    var total = records.length;
    var hours = returned
      .map(function (r) {
        return (new Date(r.returnedAt) - new Date(r.createdAt)) / 3600000;
      })
      .filter(function (h) {
        return isFinite(h) && h >= 0;
      });
    var avgHours = hours.length
      ? Number((hours.reduce(function (a, b) { return a + b; }, 0) / hours.length).toFixed(1))
      : 0;
    var quick = hours.filter(function (h) {
      return h <= 48;
    }).length;
    var pending = claims.filter(function (c) {
      return c.status === 'pending';
    }).length;
    var approved = claims.filter(function (c) {
      return c.status === 'approved';
    }).length;
    var decided = claims.filter(function (c) {
      return c.status === 'approved' || (c.status === 'rejected' && c.rejectReason !== 'Another claim was approved' && c.rejectReason !== 'Item was returned');
    }).length;
    var returnedPct = total ? Math.round((returned.length / total) * 100) : 0;

    var statusCounts = { open: 0, in_conversation: 0, returned: returned.length };
    active.forEach(function (r) {
      statusCounts[r.status] = (statusCounts[r.status] || 0) + 1;
    });
    var categoryCounts = {};
    active.forEach(function (r) {
      categoryCounts[r.category] = (categoryCounts[r.category] || 0) + 1;
    });

    var withMatch = active.filter(function (r) {
      return findMatches(r, { limit: 1 }).length > 0;
    }).length;
    var helpers = (st.personas || []).filter(function (p) {
      return pointsFor(p.token, st.ledger) > 0;
    }).length;
    var totalPersonas = Math.max(1, (st.personas || []).length);
    var matchShare = active.length ? Math.round((withMatch / active.length) * 100) : 0;
    var decidedClaims = Math.max(1, decided);

    return {
      totalRecords: total,
      openLost: openLost,
      openFound: openFound,
      openTotal: active.length,
      returned: returned.length,
      returnedPct: returnedPct,
      reunited: returned.length,
      inConversation: inConv,
      activeClaims: pending,
      approvedClaims: approved,
      avgHoursToReturn: avgHours,
      statusCounts: statusCounts,
      categoryCounts: categoryCounts,
      bento: {
        overview: [
          { tag: 'RETURNED · ' + returned.length, title: 'Return rate', desc: returned.length + ' of ' + total + ' items reunited', pct: returnedPct },
          { tag: 'OPEN · ' + active.length, title: 'On the board', desc: openLost + ' lost · ' + openFound + ' found', pct: total ? Math.round((active.length / total) * 100) : 0 },
          { tag: 'CLAIMS · ' + approved, title: 'Claims approved', desc: approved + ' approved of ' + decided + ' decided', pct: decided ? Math.round((approved / decidedClaims) * 100) : 0 }
        ],
        insights: [
          { tag: 'FAST · ' + quick, title: 'Quick returns', desc: 'Returned within 48 hours of posting', pct: hours.length ? Math.round((quick / hours.length) * 100) : 0 },
          { tag: 'MATCH · ' + withMatch, title: 'Match coverage', desc: 'Open items with a possible match', pct: matchShare },
          { tag: 'HELPERS · ' + helpers, title: 'Active helpers', desc: 'Students who earned points', pct: Math.round((helpers / totalPersonas) * 100) }
        ]
      }
    };
  }

  function getChartData() {
    var metrics = getMetrics();
    var catLabels = Object.keys(metrics.categoryCounts).sort(function (a, b) {
      return metrics.categoryCounts[b] - metrics.categoryCounts[a];
    });
    return {
      statusDistribution: {
        labels: ['Open', 'In conversation', 'Returned'],
        values: [metrics.statusCounts.open || 0, metrics.statusCounts.in_conversation || 0, metrics.statusCounts.returned || 0]
      },
      categoryCounts: {
        labels: catLabels.slice(0, 8),
        values: catLabels.slice(0, 8).map(function (c) {
          return metrics.categoryCounts[c];
        })
      }
    };
  }

  /** Contact-free export: public item fields only. No claims, answers, messages, tokens or photos. */
  function exportReport(format) {
    var fmt = String(format || 'json').toLowerCase() === 'csv' ? 'csv' : 'json';
    var state = getStateApi().getState();
    var metrics = getMetrics();
    var stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
    var appSlug = String(getConfig().appName || 'returnit').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    var items = (state.records || []).map(function (r) {
      return {
        id: r.id,
        type: r.type,
        title: r.title,
        category: r.category,
        colour: r.colour,
        where: r.where,
        zone: r.zone,
        when: r.when,
        status: r.status,
        postedBy: r.owner,
        createdAt: r.createdAt,
        returnedAt: r.returnedAt,
        summary: r.summary
      };
    });

    var content = '';
    var mimeType = 'application/json;charset=utf-8';
    var filename = appSlug + '-report-' + stamp + '.' + fmt;

    if (fmt === 'csv') {
      mimeType = 'text/csv;charset=utf-8';
      var headers = ['id', 'type', 'title', 'category', 'colour', 'where', 'zone', 'when', 'status', 'postedBy', 'createdAt', 'returnedAt', 'summary'];
      var rows = [headers.join(',')];
      items.forEach(function (rec) {
        var vals = headers.map(function (h) {
          var raw = rec[h] !== undefined && rec[h] !== null ? String(rec[h]) : '';
          // Quoting alone does not stop spreadsheet formula execution.
          if (/^[\s]*[=+@-]/.test(raw)) raw = "'" + raw;
          return '"' + raw.replace(/"/g, '""') + '"';
        });
        rows.push(vals.join(','));
      });
      content = rows.join('\n');
    } else {
      content = JSON.stringify(
        {
          app: getConfig().appName || 'ReturnIt',
          version: getConfig().version || '2.0.0',
          exportedAt: new Date().toISOString(),
          summary: {
            openLost: metrics.openLost,
            openFound: metrics.openFound,
            returned: metrics.returned,
            returnedPct: metrics.returnedPct
          },
          items: items
        },
        null,
        2
      );
    }
    var blob = typeof Blob !== 'undefined' ? new Blob([content], { type: mimeType }) : null;
    return { ok: true, format: fmt, filename: filename, mimeType: mimeType, content: content, blob: blob };
  }

  /* ------------------------------------------------------------------------
     MATCH FINDER (reuses the analyzer view)
     ------------------------------------------------------------------------ */
  function runAnalyzer(query, preset) {
    var item = getById(String(query || ''));
    if (!item) return fail('Pick one of your items first.');
    var cfgm = getConfig().match || {};
    var selected = preset === 'deep' ? 'deep' : 'fast';
    var threshold = selected === 'deep' ? cfgm.loose || 50 : cfgm.strict || 75;
    var started = Date.now();
    var records = getStateApi().getState().records || [];
    var all = matchRows(item, records, 0, 0);
    var strong = all.filter(function (m) {
      return m.score >= threshold;
    });
    var near = all.filter(function (m) {
      return m.score < threshold && m.score >= threshold - 15;
    });
    var best = strong[0] || null;
    var compared = records.filter(function (r) {
      return r.id !== item.id && r.type !== item.type && r.status !== 'returned' && !r.hidden && r.ownerToken !== item.ownerToken;
    }).length;
    var result = {
      preset: selected,
      query: item.id,
      targetTitle: item.title,
      targetSub: (item.type === 'lost' ? 'Lost' : 'Found') + ' · ' + item.category + ' · ' + item.where,
      score: best ? best.pct : 0,
      passed: strong.length,
      warnings: near.length,
      latencyMs: compared,
      badge: best ? 'STRONG MATCH (' + best.pct + '%)' : 'NO MATCH YET',
      meta: 'MATCH FINDER · ' + (selected === 'deep' ? 'LOOSE (' + threshold + '+)' : 'STRICT (' + threshold + '+)'),
      breakdown: strong.concat(near).slice(0, 5).map(function (m) {
        return {
          check: m.pct + '% · ' + m.item.title + ' (' + m.item.where + ') — ' + (m.reasons.join(', ') || 'weak signals'),
          status: m.score >= threshold ? 'passed' : 'warning',
          score: m.pct
        };
      })
    };
    getStateApi().setState({ analyzer: result }, { type: 'analyzer-run', ms: Date.now() - started });
    return { ok: true, data: result };
  }

  /* ------------------------------------------------------------------------
     LOCAL HELPER + OPTIONAL CLOUD PROXY
     ------------------------------------------------------------------------ */
  function buildCompactAIContext() {
    var m = getMetrics();
    return {
      appName: getConfig().appName || 'ReturnIt',
      openLost: m.openLost,
      openFound: m.openFound,
      returned: m.returned,
      activeClaims: m.activeClaims
    };
  }

  function localAssistant(prompt) {
    var q = String(prompt || '').trim().toLowerCase();
    var m = getMetrics();
    var cats = ((getConfig().domain || {}).categories || []).join(', ');
    if (!q) {
      return 'Ask me how claims work, how many items are open, what you can post, or how points work.';
    }
    if (/(claim|mine|prove|proof|verify|owner|question)/.test(q)) {
      return 'To claim an item, press "This is mine" (or "I found this" on a lost item). The finder asks a question only the owner can answer. The owner answers, and the finder approves or rejects. Chat opens only after approval.';
    }
    if (/(phone|number|email|contact|safe|privacy|private)/.test(q)) {
      return 'There are no phone or email fields anywhere in ReturnIt, and chat blocks them. Use the app to arrange the handover, and hand items over at the school office or with a teacher.';
    }
    if (/(point|badge|leader|reward|hero)/.test(q)) {
      return 'Finders earn 10 points when a claim is approved and 25 more when the item is marked returned. Owners earn 5 points on return. Badges: First Return, Sharp Eye and Community Hero. Turn on the leaderboard in Settings if you want your nickname listed.';
    }
    if (/(match|similar|suggest)/.test(q)) {
      return 'When you post, I compare category, colour, words, place and date with items of the other type. A match is a guess, so always ask the question to be sure.';
    }
    if (/(return|returned|handover|hand over)/.test(q)) {
      return 'After the finder approves a claim, you chat and agree on a handover at the school office. Then the poster or the approved student presses "Mark returned" and the item leaves the board.';
    }
    if (/(post|lost|found|add|report|new)/.test(q) && !/(how many|count)/.test(q)) {
      return 'Press "Post item", choose lost or found, and fill in the name, category, where and when. Photos are optional. Categories: ' + cats + '. For found items, keep one detail out of the post so you can check the owner.';
    }
    if (/(how many|count|open|total|status|summary|stats|statistics)/.test(q)) {
      return 'On the board now: ' + m.openLost + ' lost and ' + m.openFound + ' found items open, ' + m.activeClaims + ' claims waiting, and ' + m.returned + ' items returned so far.';
    }
    if (/(categor|type|kind)/.test(q)) {
      return 'Categories: ' + cats + '.';
    }
    return 'ReturnIt summary: ' + m.openLost + ' lost and ' + m.openFound + ' found items are open, and ' + m.returned + ' have been returned. Ask me how to claim an item, how points work, or what you can post.';
  }

  async function askAI(prompt, providerOverride) {
    var cleanPrompt = String(prompt || '').trim();
    if (!cleanPrompt) {
      return { reply: 'Please enter a question or prompt.', source: 'local', fallbackUsed: true };
    }

    var cfg = getConfig();
    var state = getStateApi().getState();
    var settings = state.settings || {};
    var selectedProvider = providerOverride || settings.aiProvider || (cfg.ai && cfg.ai.provider) || 'local';
    var supabaseUrl = String(settings.supabaseUrl || (cfg.supabase && cfg.supabase.url) || '').trim().replace(/\/+$/, '');
    var supabaseAnonKey = String(settings.supabaseAnonKey || (cfg.supabase && cfg.supabase.anonKey) || '').trim();
    var timeoutMs = Number((cfg.ai && cfg.ai.timeout) || 8000);

    var reply = '';
    var source = 'local';
    var fallbackUsed = false;

    if (selectedProvider !== 'local' && supabaseUrl && supabaseAnonKey) {
      var fnName = (cfg.supabase && cfg.supabase.proxyFunction) || 'ai-proxy';
      var endpoint = supabaseUrl + '/functions/v1/' + fnName;
      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timer = controller ? setTimeout(function () { controller.abort(); }, timeoutMs) : null;

      try {
        var requestHeaders = { 'Content-Type': 'application/json', apikey: supabaseAnonKey };
        // Publishable keys are not JWTs. Legacy anon JWTs retain Bearer compatibility.
        if (supabaseAnonKey.indexOf('sb_publishable_') !== 0) {
          requestHeaders.Authorization = 'Bearer ' + supabaseAnonKey;
        }
        var res = await global.fetch(endpoint, {
          method: 'POST',
          headers: requestHeaders,
          body: JSON.stringify({
            prompt: cleanPrompt.slice(0, 1200),
            provider: selectedProvider,
            context: buildCompactAIContext()
          }),
          signal: controller ? controller.signal : undefined
        });
        if (res.ok) {
          var data = await res.json();
          if (data && typeof data.reply === 'string' && data.reply.trim()) {
            reply = data.reply.trim();
            source = data.source === 'groq' || data.source === 'gemini' ? data.source : selectedProvider;
          }
        }
      } catch (_) {
        // Network, response parsing and abort failures all use the local helper.
      } finally {
        if (timer) clearTimeout(timer);
      }
    }

    if (!reply) {
      reply = localAssistant(cleanPrompt);
      source = 'local';
      fallbackUsed = true;
    }

    var userMsg = { id: generateId('msg'), role: 'user', source: 'user', text: cleanPrompt, timestamp: nowIso() };
    var aiMsg = { id: generateId('msg'), role: 'assistant', source: source, text: reply, timestamp: nowIso() };

    getStateApi().setState(function (prev) {
      var nextChat = (prev.chatHistory || []).concat([userMsg, aiMsg]).slice(-30);
      return { chatHistory: nextChat };
    }, { type: 'chat-message', source: source });

    return { reply: reply, source: source, fallbackUsed: fallbackUsed };
  }

  function clearChatHistory() {
    var welcome = {
      id: generateId('msg'),
      role: 'assistant',
      source: 'local',
      text: 'Conversation cleared. Ask me how claims work, how points work, or what you can post.',
      timestamp: nowIso()
    };
    getStateApi().setState({ chatHistory: [welcome] }, { type: 'chat-clear' });
    return [welcome];
  }

  global.AppEngine = {
    // Frozen contract (items)
    list: list,
    getById: getById,
    create: create,
    update: update,
    remove: remove,
    getMetrics: getMetrics,
    search: search,
    filter: filter,
    sort: sort,
    exportReport: exportReport,
    askAI: askAI,
    clearChatHistory: clearChatHistory,
    runAnalyzer: runAnalyzer,
    getChartData: getChartData,
    formatDate: formatDate,
    generateId: generateId,
    // Students
    me: me,
    nicknameFor: nicknameFor,
    listPersonas: listPersonas,
    switchStudent: switchStudent,
    setNickname: setNickname,
    setLeaderboardOptIn: setLeaderboardOptIn,
    acknowledgeConsent: acknowledgeConsent,
    markBadgesSeen: markBadgesSeen,
    // Matching
    findMatches: findMatches,
    bestMatchForViewer: bestMatchForViewer,
    suggest: function (text) {
      return MATCH.suggest(text);
    },
    // Claims
    canClaim: canClaim,
    startClaim: startClaim,
    askQuestion: askQuestion,
    answerQuestion: answerQuestion,
    decideClaim: decideClaim,
    claimsForItem: claimsForItem,
    listClaims: listClaims,
    getClaim: getClaim,
    // Chat
    chatStatus: chatStatus,
    startChat: startChat,
    listChats: listChats,
    chatsForItem: chatsForItem,
    unreadChats: unreadChats,
    getThreadForClaim: getThreadForClaim,
    getThread: getThread,
    listMessages: listMessages,
    sendMessage: sendMessage,
    markThreadSeen: markThreadSeen,
    unreadForThread: unreadForThread,
    // Returns and rewards
    markReturned: markReturned,
    reopen: reopen,
    getPoints: pointsFor,
    getBadges: getBadges,
    getLeaderboard: getLeaderboard,
    // Safety
    reportItem: reportItem,
    reportReasons: REPORT_REASONS,
    // Notifications
    listNotifications: listNotifications,
    unreadCount: unreadCount,
    markNotificationsSeen: markNotificationsSeen,
    // Helpers
    relativeTime: relativeTime
  };
})(window);
