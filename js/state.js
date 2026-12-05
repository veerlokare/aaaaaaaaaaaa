/**
 * ReturnIt — Centralized State Management
 *
 * Versioned localStorage persistence (schema v2), seeded demo data, schema
 * validation with v1 -> v2 migration, reactive subscriptions and safe demo reset.
 *
 * Rule W1: a new top-level state key is NOT done until (a) it is whitelisted in
 * validateAndMigrate(), (b) it has a default in createSeedState(), and (c) a
 * regression check writes it, reloads and reads it back (qa/regression.cjs).
 */
(function (global) {
  'use strict';

  var CONFIG = global.APP_CONFIG || {
    appName: 'ReturnIt',
    schemaVersion: 2,
    storageKey: 'returnit-state',
    ai: { provider: 'local' }
  };

  var STORAGE_KEY = CONFIG.storageKey || 'returnit-state';
  var SCHEMA_VERSION = Number(CONFIG.schemaVersion || 2);
  var VALID_VIEWS = ['home', 'metrics', 'messages', 'monitor', 'settings'];
  var VALID_STATUS = ['open', 'in_conversation', 'returned'];
  var JPEG_PREFIX = 'data:image/jpeg;base64,';
  var PHOTO_MAX = (CONFIG.limits && CONFIG.limits.photoMaxChars) || 150000;

  function randomToken() {
    return 'anon-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-3);
  }

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function localDate(daysAgo) {
    var d = new Date(Date.now() - daysAgo * 86400000);
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function seedPersonas(user) {
    var list = [
      { token: 'anon-aarav', nickname: 'Aarav', isSeed: true, showOnBoard: true, badgesSeen: [], consentAck: true },
      { token: 'anon-meera', nickname: 'Meera', isSeed: true, showOnBoard: true, badgesSeen: [], consentAck: true },
      { token: 'anon-ishaan', nickname: 'Ishaan', isSeed: true, showOnBoard: true, badgesSeen: [], consentAck: true },
      { token: 'anon-kabir', nickname: 'Kabir', isSeed: true, showOnBoard: true, badgesSeen: [], consentAck: true },
      { token: 'anon-tara', nickname: 'Tara', isSeed: true, showOnBoard: true, badgesSeen: [], consentAck: true }
    ];
    list.push({
      token: (user && user.token) || randomToken(),
      nickname: (user && user.nickname) || 'Student',
      isSeed: false,
      showOnBoard: !!(user && user.showOnBoard),
      badgesSeen: (user && user.badgesSeen) || [],
      consentAck: !!(user && user.consentAck)
    });
    return list;
  }

  function createSeedState(user, keepActiveToken) {
    var now = Date.now();
    function isoAgo(mins) {
      return new Date(now - mins * 60000).toISOString();
    }
    var DAY = 1440;
    var personas = seedPersonas(user);
    var you = personas[personas.length - 1];

    function item(id, type, title, category, colour, where, zone, daysAgo, time, summary, tags, ownerToken, owner, mins) {
      return {
        id: id,
        type: type,
        title: title,
        category: category,
        colour: colour,
        where: where,
        zone: zone,
        when: localDate(daysAgo),
        time: time,
        summary: summary,
        tags: tags,
        photo: null,
        hidePhoto: category === 'ID Card',
        status: 'open',
        owner: owner,
        ownerToken: ownerToken,
        createdAt: isoAgo(mins),
        updatedAt: isoAgo(mins),
        returnedAt: null,
        returnedBy: null,
        hidden: false,
        score: 0,
        latencyMs: 0,
        throughput: 0
      };
    }

    var records = [
      item('item-seed-1', 'lost', 'Red insulated tiffin box', 'Bags & Tiffin', 'Red', 'Canteen, near the water cooler', 'Canteen', 2, '13:15', 'Lid has a small dent. Left after lunch break.', ['tiffin', 'insulated'], 'anon-tara', 'Tara', 2 * DAY - 40),
      item('item-seed-2', 'found', 'Set of keys with green tag', 'Keys', 'Green', 'Gate 2, near the guard desk', 'Gate 2', 1, '16:05', 'Three keys on one ring. Still with me.', ['keys', 'green'], 'anon-kabir', 'Kabir', DAY - 90),
      item('item-seed-3', 'lost', 'Maths notebook, blue cover', 'Books & Notebooks', 'Blue', 'Library, back shelf', 'Library', 3, null, 'Class 9. Pages have pencil margins.', ['notebook', 'maths'], 'anon-ishaan', 'Ishaan', 3 * DAY - 25),
      item('item-seed-4', 'found', 'Black scientific calculator', 'Calculator', 'Black', 'Computer lab, row 3', 'Computer Lab', 1, '11:30', 'Scratched on the back. Left near a keyboard.', ['calculator', 'scientific'], 'anon-kabir', 'Kabir', DAY - 300),
      item('item-seed-5', 'found', 'Grey sports hoodie', 'Clothing', 'Grey', 'Playground, near the benches', 'Playground', 4, null, 'Size M. Looks like a school sports hoodie.', ['hoodie', 'sports'], 'anon-ishaan', 'Ishaan', 4 * DAY - 15)
    ];

    function seedPoints(token, pts) {
      return { id: 'pt-seed-' + token, token: token, points: pts, reason: 'demo_seed', refId: 'seed-' + token, createdAt: isoAgo(10 * DAY), demo: true };
    }

    var activeToken = keepActiveToken && personas.some(function (p) { return p.token === keepActiveToken; })
      ? keepActiveToken
      : you.token;

    return {
      schemaVersion: SCHEMA_VERSION,
      activeView: 'home',
      theme: 'dark',
      selectedRecordId: null,
      bentoMode: 'overview',
      activityTab: 'items',
      analyzer: {
        preset: 'fast',
        query: '',
        targetTitle: 'Pick one of your items',
        targetSub: 'We compare it with open items of the other type',
        score: 0,
        passed: 0,
        warnings: 0,
        latencyMs: 0,
        badge: 'READY',
        meta: 'MATCH FINDER · STRICT',
        breakdown: []
      },
      filters: { search: '', type: 'All', category: 'All', sortBy: 'createdAt', sortDir: 'desc' },
      records: records,
      claims: [],
      threads: [],
      messages: [],
      ledger: [
        seedPoints('anon-ishaan', 65),
        seedPoints('anon-kabir', 50),
        seedPoints('anon-meera', 40),
        seedPoints('anon-tara', 30)
      ],
      notifications: [],
      reports: [],
      personas: personas,
      activeToken: activeToken,
      activity: [
        {
          id: 'act-1',
          type: 'system',
          title: 'Board ready',
          detail: 'Loaded 5 demo items. Posts are saved on this device only.',
          timestamp: isoAgo(1)
        }
      ],
      chatHistory: [
        {
          id: 'msg-welcome',
          role: 'assistant',
          source: 'local',
          text: "Hi! I'm Bloom, your lost-and-found helper. Ask me how claims work, how many items are open, or how points are earned.",
          timestamp: isoAgo(1)
        }
      ],
      settings: {
        appName: CONFIG.appName || 'ReturnIt',
        aiProvider: (CONFIG.ai && CONFIG.ai.provider) || 'local',
        supabaseUrl: (CONFIG.supabase && CONFIG.supabase.url) || '',
        supabaseAnonKey: (CONFIG.supabase && CONFIG.supabase.anonKey) || '',
        reducedMotionOverride: false
      }
    };
  }

  var memoryState = null;
  var listeners = [];

  function clone(obj) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (_) {
      return obj;
    }
  }

  function storageAvailable() {
    try {
      if (!global.localStorage) return false;
      var probe = '__returnit_probe__';
      global.localStorage.setItem(probe, '1');
      global.localStorage.removeItem(probe);
      return true;
    } catch (_) {
      return false;
    }
  }

  function deduplicateById(items) {
    if (!Array.isArray(items)) return [];
    var seen = Object.create(null);
    var out = [];
    for (var i = 0; i < items.length; i++) {
      var item = items[i];
      if (!item || typeof item !== 'object' || !item.id) continue;
      var key = String(item.id);
      if (seen[key]) continue;
      seen[key] = true;
      out.push(item);
    }
    return out;
  }

  function str(v, fallback) {
    return typeof v === 'string' ? v : fallback;
  }

  /** Only a compressed JPEG data URL under the size cap is ever kept. */
  function cleanPhoto(p) {
    if (typeof p !== 'string') return null;
    if (p.indexOf(JPEG_PREFIX) !== 0) return null;
    if (p.length > PHOTO_MAX * 1.2) return null;
    return p;
  }

  /** Bring any stored row (v1 or v2) to the v2 item shape. Returns null for unusable rows. */
  function migrateItem(r, fallbackToken, fallbackOwner) {
    if (!r || typeof r !== 'object' || !r.id) return null;
    var isV2 = r.type === 'lost' || r.type === 'found';
    var createdAt = str(r.createdAt, new Date().toISOString());
    var status = VALID_STATUS.indexOf(r.status) !== -1 ? r.status : 'open';
    return {
      id: String(r.id),
      type: isV2 ? r.type : 'lost',
      title: str(r.title, 'Untitled item').slice(0, 60) || 'Untitled item',
      category: str(r.category, 'Other'),
      colour: r.colour ? str(r.colour, null) : null,
      where: str(r.where, '') || 'Not given',
      zone: r.zone ? str(r.zone, null) : null,
      when: str(r.when, '') || createdAt.slice(0, 10),
      time: r.time ? str(r.time, null) : null,
      summary: str(r.summary, '').slice(0, 300),
      tags: Array.isArray(r.tags) ? r.tags.map(String).slice(0, 6) : [],
      photo: cleanPhoto(r.photo),
      hidePhoto: !!r.hidePhoto,
      status: status,
      owner: str(r.owner, fallbackOwner),
      ownerToken: str(r.ownerToken, fallbackToken),
      createdAt: createdAt,
      updatedAt: str(r.updatedAt, createdAt),
      returnedAt: r.returnedAt ? str(r.returnedAt, null) : null,
      returnedBy: r.returnedBy ? str(r.returnedBy, null) : null,
      hidden: !!r.hidden,
      // Legacy v1 numeric fields: kept so old data loads, never read by the UI.
      score: Number(r.score) || 0,
      latencyMs: Number(r.latencyMs) || 0,
      throughput: Number(r.throughput) || 0
    };
  }

  function validPersona(p) {
    return p && typeof p === 'object' && typeof p.token === 'string' && typeof p.nickname === 'string';
  }

  function validateAndMigrate(raw) {
    var seed = createSeedState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return seed;
    }

    var version = Number(raw.schemaVersion) || 1;
    var merged = clone(seed);

    // Personas first, because migration needs a fallback owner token.
    var keepUser = null;
    if (Array.isArray(raw.personas)) {
      var good = raw.personas.filter(validPersona).map(function (p) {
        return {
          token: p.token,
          nickname: String(p.nickname).slice(0, 20) || 'Student',
          isSeed: !!p.isSeed,
          showOnBoard: !!p.showOnBoard,
          badgesSeen: Array.isArray(p.badgesSeen) ? p.badgesSeen.map(String) : [],
          consentAck: !!p.consentAck
        };
      });
      if (good.length) {
        // Re-attach the seed personas the demo relies on if storage dropped them.
        seed.personas.forEach(function (sp) {
          if (sp.isSeed && !good.some(function (g) { return g.token === sp.token; })) good.push(sp);
        });
        merged.personas = good;
      }
    }
    var userPersona = null;
    for (var pi = 0; pi < merged.personas.length; pi++) {
      if (!merged.personas[pi].isSeed) {
        userPersona = merged.personas[pi];
        break;
      }
    }
    if (!userPersona) {
      userPersona = seedPersonas(keepUser)[5];
      merged.personas.push(userPersona);
    }
    merged.activeToken =
      typeof raw.activeToken === 'string' &&
      merged.personas.some(function (p) { return p.token === raw.activeToken; })
        ? raw.activeToken
        : userPersona.token;

    if (typeof raw.activeView === 'string' && VALID_VIEWS.indexOf(raw.activeView) !== -1) {
      merged.activeView = raw.activeView;
    }
    if (raw.theme === 'light' || raw.theme === 'dark') merged.theme = raw.theme;
    if (typeof raw.selectedRecordId === 'string') merged.selectedRecordId = raw.selectedRecordId;
    if (raw.bentoMode === 'overview' || raw.bentoMode === 'insights') merged.bentoMode = raw.bentoMode;
    if (raw.activityTab === 'items' || raw.activityTab === 'claims' || raw.activityTab === 'returned') {
      merged.activityTab = raw.activityTab;
    }

    if (raw.filters && typeof raw.filters === 'object') {
      var f = Object.assign({}, seed.filters, raw.filters);
      if (['All', 'lost', 'found'].indexOf(f.type) === -1) f.type = 'All';
      if (typeof f.search !== 'string') f.search = '';
      if (typeof f.category !== 'string') f.category = 'All';
      if (['createdAt', 'title'].indexOf(f.sortBy) === -1) {
        f.sortBy = 'createdAt';
        f.sortDir = 'desc';
      }
      delete f.status;
      merged.filters = f;
    }
    if (version >= 2 && raw.analyzer && typeof raw.analyzer === 'object') {
      merged.analyzer = Object.assign({}, seed.analyzer, raw.analyzer);
    }

    // Items: drop only the broken row, never the whole list.
    if (Array.isArray(raw.records)) {
      var rows = [];
      raw.records.forEach(function (r) {
        try {
          var m = migrateItem(r, userPersona.token, userPersona.nickname);
          if (m) rows.push(m);
          else if (global.console && global.console.warn) global.console.warn('[ReturnIt] dropped an unreadable item');
        } catch (_) {
          /* drop row */
        }
      });
      merged.records = deduplicateById(rows);
    }

    // Rule W1: every new key is listed here.
    if (Array.isArray(raw.claims)) merged.claims = deduplicateById(raw.claims);
    if (Array.isArray(raw.threads)) merged.threads = deduplicateById(raw.threads);
    if (Array.isArray(raw.messages)) merged.messages = deduplicateById(raw.messages).slice(-2000);
    if (Array.isArray(raw.ledger)) merged.ledger = deduplicateById(raw.ledger).slice(-500);
    else if (version >= 2) merged.ledger = [];
    if (Array.isArray(raw.notifications)) merged.notifications = deduplicateById(raw.notifications).slice(0, 80);
    if (Array.isArray(raw.reports)) merged.reports = deduplicateById(raw.reports).slice(-200);
    if (Array.isArray(raw.activity)) merged.activity = deduplicateById(raw.activity).slice(0, 60);
    if (Array.isArray(raw.chatHistory)) merged.chatHistory = deduplicateById(raw.chatHistory).slice(-30);
    if (raw.settings && typeof raw.settings === 'object') {
      merged.settings = Object.assign({}, seed.settings, raw.settings);
    }

    merged.schemaVersion = SCHEMA_VERSION;
    return merged;
  }

  function saveState(stateToSave) {
    var target = stateToSave || memoryState;
    if (!target) return false;
    memoryState = validateAndMigrate(target);
    global.APP_STATE = clone(memoryState);
    if (!storageAvailable()) return false;
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(memoryState));
      return true;
    } catch (_) {
      return false;
    }
  }

  function loadState() {
    if (storageAvailable()) {
      try {
        var rawText = global.localStorage.getItem(STORAGE_KEY);
        if (rawText) {
          var parsed = JSON.parse(rawText);
          memoryState = validateAndMigrate(parsed);
          global.APP_STATE = clone(memoryState);
          return clone(memoryState);
        }
      } catch (_) {
        // Recover safely from corrupted JSON
      }
    }
    memoryState = createSeedState();
    saveState(memoryState);
    return clone(memoryState);
  }

  function getState() {
    if (!memoryState) {
      loadState();
    }
    return clone(memoryState);
  }

  function notify(nextState, prevState, meta) {
    var snapshot = clone(nextState);
    global.APP_STATE = snapshot;
    for (var i = 0; i < listeners.length; i++) {
      try {
        listeners[i](snapshot, prevState, meta || {});
      } catch (err) {
        if (global.console && typeof global.console.error === 'function') {
          global.console.error('[AppState subscriber error]', err);
        }
      }
    }
  }

  function setState(updater, meta) {
    var prevState = getState();
    var patch = typeof updater === 'function' ? updater(clone(prevState)) : updater;
    if (!patch || typeof patch !== 'object') {
      return prevState;
    }

    var nextState = Object.assign({}, prevState, patch);
    var prevJson = JSON.stringify(prevState);
    var validated = validateAndMigrate(nextState);
    var nextJson = JSON.stringify(validated);

    if (prevJson === nextJson) {
      return clone(memoryState);
    }

    var saved = saveState(validated);
    var info = Object.assign({ saved: saved }, meta || { type: 'update' });
    notify(memoryState, prevState, info);
    return clone(memoryState);
  }

  function subscribe(listener) {
    if (typeof listener !== 'function') {
      return function () {};
    }
    listeners.push(listener);
    return function unsubscribe() {
      listeners = listeners.filter(function (fn) {
        return fn !== listener;
      });
    };
  }

  /** Restore the five seed listings. Keeps the theme, the student's own token and nickname. */
  function resetDemoData() {
    var prevState = getState();
    var prevUser = null;
    (prevState.personas || []).forEach(function (p) {
      if (!p.isSeed) prevUser = p;
    });
    var fresh = createSeedState(prevUser, prevState.activeToken);
    fresh.theme = prevState.theme || 'dark';
    saveState(fresh);
    notify(memoryState, prevState, { type: 'reset' });
    return clone(memoryState);
  }

  /** Size of the serialized state in characters (used for the storage warning). */
  function storageSize() {
    try {
      return JSON.stringify(memoryState || {}).length;
    } catch (_) {
      return 0;
    }
  }

  // Initialize immediately
  var initial = loadState();

  var AppState = {
    loadState: loadState,
    saveState: saveState,
    getState: getState,
    setState: setState,
    subscribe: subscribe,
    resetDemoData: resetDemoData,
    storageSize: storageSize
  };

  global.AppState = AppState;
  global.APP_STATE = initial;
})(window);
