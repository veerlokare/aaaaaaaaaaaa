/**
 * NYPO 2026 Hackathon Boilerplate — Centralized State Management
 * Owner: Person B (Data, State, Engine & AI)
 *
 * Provides versioned localStorage persistence, realistic seeded demo data,
 * schema validation/migration, reactive subscriptions, and safe demo reset.
 */
(function (global) {
  'use strict';

  var CONFIG = global.APP_CONFIG || {
    appName: 'BloomPulse',
    schemaVersion: 1,
    storageKey: 'nypo-boilerplate-v1',
    ai: { provider: 'local' }
  };

  var STORAGE_KEY = CONFIG.storageKey || 'nypo-boilerplate-v1';
  var SCHEMA_VERSION = Number(CONFIG.schemaVersion || 1);

  function createSeedState() {
    var now = Date.now();
    function isoAgo(mins) {
      return new Date(now - mins * 60000).toISOString();
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      activeView: 'home',
      theme: 'dark',
      selectedRecordId: 'rec-101',
      bentoMode: 'overview',
      sandbox: {
        mode: 'fast',
        input: 'Analyze sample data and provide insights for demonstration purposes.',
        lastRunAt: isoAgo(8),
        lastLatencyMs: 38,
        lastSource: 'Local Assistant',
        lastOutput: {
          status: 'success',
          mode: 'fast',
          confidence: 0.98,
          summary:
            'Demo-ready interface with theme switching and local persistence.',
          highlights: [
            '01. Fast UI with dark-first design and light mode',
            '02. Automatic offline fallback for reliable demos',
            '03. Sub-50ms state transitions with smooth animations'
          ]
        }
      },
      analyzer: {
        preset: 'fast',
        query: 'https://example.com/sample-target',
        targetTitle: 'Sample Analysis Target',
        targetSub: 'Target: sample-target · 18 checks passed',
        score: 94.2,
        passed: 18,
        warnings: 1,
        latencyMs: 42,
        badge: 'OPTIMAL (94.2%)',
        meta: 'ANALYSIS READY · MODE A',
        breakdown: [
          { check: 'Data Structure Validation', status: 'passed', score: 99 },
          { check: 'Performance Budget (<100ms)', status: 'passed', score: 96 },
          { check: 'Offline Capability Check', status: 'passed', score: 95 },
          { check: 'Rate Limit Advisory', status: 'warning', score: 87 }
        ]
      },
      filters: {
        search: '',
        status: 'All',
        category: 'All',
        sortBy: 'updatedAt',
        sortDir: 'desc'
      },
      records: [
        {
          id: 'rec-101',
          title: 'Sample Item Alpha',
          category: 'Category A',
          status: 'High Priority',
          score: 97.4,
          latencyMs: 12,
          throughput: 420,
          owner: 'Team Member 1',
          summary: 'Demonstrates high-priority workflow with excellent performance metrics.',
          tags: ['demo', 'sample', 'high-score'],
          createdAt: isoAgo(180),
          updatedAt: isoAgo(6)
        },
        {
          id: 'rec-102',
          title: 'Sample Item Beta',
          category: 'Category B',
          status: 'In Progress',
          score: 93.8,
          latencyMs: 38,
          throughput: 315,
          owner: 'Team Member 2',
          summary: 'Currently active workflow showing solid performance indicators.',
          tags: ['active', 'processing', 'workflow'],
          createdAt: isoAgo(150),
          updatedAt: isoAgo(14)
        },
        {
          id: 'rec-103',
          title: 'Sample Item Gamma',
          category: 'Category C',
          status: 'Completed',
          score: 99.1,
          latencyMs: 19,
          throughput: 280,
          owner: 'Team Member 1',
          summary: 'Successfully completed workflow with optimal results.',
          tags: ['completed', 'verified', 'success'],
          createdAt: isoAgo(140),
          updatedAt: isoAgo(25)
        },
        {
          id: 'rec-104',
          title: 'Sample Item Delta',
          category: 'Category D',
          status: 'Needs Review',
          score: 76.5,
          latencyMs: 84,
          throughput: 110,
          owner: 'Team Member 2',
          summary: 'Requires attention due to performance below threshold.',
          tags: ['review', 'attention', 'monitoring'],
          createdAt: isoAgo(110),
          updatedAt: isoAgo(34)
        },
        {
          id: 'rec-105',
          title: 'Sample Item Epsilon',
          category: 'Category E',
          status: 'Completed',
          score: 96.2,
          latencyMs: 16,
          throughput: 390,
          owner: 'Team Member 1',
          summary: 'High-quality completed workflow with excellent metrics.',
          tags: ['completed', 'optimized', 'quality'],
          createdAt: isoAgo(95),
          updatedAt: isoAgo(42)
        },
        {
          id: 'rec-106',
          title: 'Sample Item Zeta',
          category: 'Category A',
          status: 'In Progress',
          score: 89.4,
          latencyMs: 47,
          throughput: 245,
          owner: 'Team Member 2',
          summary: 'Active workflow demonstrating domain adaptability.',
          tags: ['adaptable', 'flexible', 'demo'],
          createdAt: isoAgo(70),
          updatedAt: isoAgo(55)
        }
      ],
      activity: [
        {
          id: 'act-1',
          type: 'system',
          title: 'Application Initialized',
          detail: 'Loaded 6 demonstration records with local persistence enabled.',
          timestamp: isoAgo(2)
        },
        {
          id: 'act-2',
          type: 'analyze',
          title: 'Analysis Completed',
          detail: 'Quick mode completed with 94.2% score across 18 checks (42ms).',
          timestamp: isoAgo(9)
        },
        {
          id: 'act-3',
          type: 'update',
          title: 'Sample Item Alpha Updated',
          detail: 'Performance verified at 12ms with 97.4% score.',
          timestamp: isoAgo(19)
        },
        {
          id: 'act-4',
          type: 'alert',
          title: 'Performance Alert',
          detail: 'Sample Item Delta response time exceeded threshold (84ms).',
          timestamp: isoAgo(34)
        }
      ],
      notifications: [
        {
          id: 'notif-1',
          type: 'success',
          title: 'Application Ready',
          message: 'Interface loaded with demo data and local persistence.',
          read: false,
          timestamp: isoAgo(1)
        }
      ],
      chatHistory: [
        {
          id: 'msg-welcome',
          role: 'assistant',
          source: 'local',
          text: "Hey! I'm Bloom AI, your context-aware hackathon copilot. Ask me to summarize live metrics, inspect records, or suggest demo talking points.",
          timestamp: isoAgo(1)
        }
      ],
      settings: {
        appName: CONFIG.appName || 'BloomPulse',
        aiProvider: (CONFIG.ai && CONFIG.ai.provider) || 'local',
        supabaseUrl: (CONFIG.supabase && CONFIG.supabase.url) || '',
        supabaseAnonKey: (CONFIG.supabase && CONFIG.supabase.anonKey) || '',
        reducedMotionOverride: false,
        liveMonitorEnabled: true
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
      var probe = '__nypo_probe__';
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

  function validateAndMigrate(raw) {
    var seed = createSeedState();
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return seed;
    }

    var merged = clone(seed);
    if (typeof raw.activeView === 'string') merged.activeView = raw.activeView;
    if (raw.theme === 'light' || raw.theme === 'dark') merged.theme = raw.theme;
    if (typeof raw.selectedRecordId === 'string') merged.selectedRecordId = raw.selectedRecordId;
    if (raw.selectedRecordId === null) merged.selectedRecordId = null;
    if (raw.bentoMode === 'overview' || raw.bentoMode === 'insights') merged.bentoMode = raw.bentoMode;

    if (raw.sandbox && typeof raw.sandbox === 'object') {
      merged.sandbox = Object.assign({}, seed.sandbox, raw.sandbox);
    }
    if (raw.analyzer && typeof raw.analyzer === 'object') {
      merged.analyzer = Object.assign({}, seed.analyzer, raw.analyzer);
    }
    if (raw.filters && typeof raw.filters === 'object') {
      merged.filters = Object.assign({}, seed.filters, raw.filters);
    }
    if (Array.isArray(raw.records)) {
      merged.records = deduplicateById(raw.records);
    }
    if (Array.isArray(raw.activity)) {
      merged.activity = deduplicateById(raw.activity).slice(0, 40);
    }
    if (Array.isArray(raw.notifications)) {
      merged.notifications = deduplicateById(raw.notifications).slice(0, 20);
    }
    if (Array.isArray(raw.chatHistory)) {
      merged.chatHistory = deduplicateById(raw.chatHistory).slice(-30);
    }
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
    if (Array.isArray(nextState.records)) {
      nextState.records = deduplicateById(nextState.records);
    }
    if (Array.isArray(nextState.activity)) {
      nextState.activity = deduplicateById(nextState.activity).slice(0, 40);
    }
    if (Array.isArray(nextState.chatHistory)) {
      nextState.chatHistory = deduplicateById(nextState.chatHistory).slice(-30);
    }

    var prevJson = JSON.stringify(prevState);
    var validated = validateAndMigrate(nextState);
    var nextJson = JSON.stringify(validated);

    if (prevJson === nextJson) {
      return clone(memoryState);
    }

    saveState(validated);
    notify(memoryState, prevState, meta || { type: 'update' });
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

  function resetDemoData() {
    var prevState = getState();
    var fresh = createSeedState();
    fresh.theme = prevState.theme || 'dark';
    saveState(fresh);
    notify(memoryState, prevState, { type: 'reset' });
    return clone(memoryState);
  }

  // Initialize immediately
  var initial = loadState();

  var AppState = {
    loadState: loadState,
    saveState: saveState,
    getState: getState,
    setState: setState,
    subscribe: subscribe,
    resetDemoData: resetDemoData
  };

  global.AppState = AppState;
  global.APP_STATE = initial;
})(window);
