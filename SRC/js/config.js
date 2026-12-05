/**
 * NYPO 2026 Hackathon Boilerplate — Central Configuration
 * Owner: Person B (Data, State, Engine & AI)
 *
 * Rapidly adapt the entire application to any problem statement by editing
 * APP_CONFIG branding, domain labels, status definitions, and feature flags.
 * SECURITY: Never place secret API keys (GROQ_API_KEY, GEMINI_API_KEY,
 * service_role keys) inside this file.
 */
(function (global) {
  'use strict';

  var APP_CONFIG = {
    appName: 'ProjectName',
    appTagline: 'Hackathon 2026 Starter Template',
    appDescription:
      'Modular dark-first operational command center with live metrics, diagnostic scoring, stream monitoring, and an offline-safe AI copilot.',
    version: '1.0.0',
    schemaVersion: 1,
    storageKey: 'nypo-boilerplate-v1',
    themeStorageKey: 'hack_theme',
    defaultCurrency: 'USD',
    locale: 'en-US',

    features: {
      analytics: true,
      charts: true,
      search: true,
      filters: true,
      sorting: true,
      crud: true,
      export: true,
      aiAssistant: true,
      mascot: true,
      notifications: true,
      commandPalette: true,
      liveMonitorPolling: true
    },

    supabase: {
      // Optional public Supabase project URL and anon/publishable key.
      // Leave empty to run 100% client-side with the deterministic Local Assistant.
      url: '',
      anonKey: '',
      proxyFunction: 'ai-proxy'
    },

    ai: {
      provider: 'local', // 'local' | 'groq' | 'gemini'
      timeout: 8000,
      availableProviders: [
        { id: 'local', label: 'Local Assistant (Offline-Safe)' },
        { id: 'groq', label: 'Groq (via Supabase Proxy)' },
        { id: 'gemini', label: 'Gemini (via Supabase Proxy)' }
      ]
    },

    navigation: [
      { id: 'home', label: 'Home', icon: 'home', subtitle: 'Overview & Sandbox' },
      { id: 'metrics', label: 'Feature 1', icon: 'monitoring', subtitle: 'Live Metrics' },
      { id: 'analyzer', label: 'Feature 2', icon: 'troubleshoot', subtitle: 'Analyzer Tool' },
      { id: 'monitor', label: 'Feature 3', icon: 'sensors', subtitle: 'Live Monitor' },
      { id: 'settings', label: 'Settings', icon: 'tune', subtitle: 'Config & Export' }
    ],

    domain: {
      trackBadge: 'Hackathon 2026 · Track Name',
      heroHeadline: 'Your bold one-line hackathon pitch goes here',
      heroSubtitle:
        'Describe the problem you solve and the core magic of your prototype in two crisp sentences for judges and live testers.',
      recordSingular: 'Pipeline Item',
      recordPlural: 'Pipeline Items',
      metricLabel: 'Confidence Score',
      latencyLabel: 'Latency (ms)',
      categoryLabel: 'Workflow Layer',
      categories: ['Gateway', 'Inference', 'Analytics', 'Automation', 'Security'],
      mascotName: 'Bloom AI',
      mascotRole: 'Context-aware hackathon copilot',
      mascotDefaultTip:
        'Hi! Scroll down to explore features, or click me to ask AI anything!',
      quickPrompts: [
        'Explain this page',
        'Analyze data',
        'Give tips',
        'Top & lowest metrics'
      ],
      marqueeRowA: [
        'Real-Time Inference',
        'Zero-Config API',
        'Edge Caching',
        'Type-Safe Pipeline',
        'Open Source Core'
      ],
      marqueeRowB: [
        'FastAPI / Node Backend',
        'Sub-100ms Latency',
        'REST + WebSocket Ready',
        'Automated Scoring',
        'Dark & Light Mode'
      ]
    },

    statuses: [
      {
        id: 'High Priority',
        label: 'High Priority',
        tone: 'primary',
        description: 'Critical path items prioritized for immediate execution'
      },
      {
        id: 'In Progress',
        label: 'In Progress',
        tone: 'secondary',
        description: 'Active workflows currently executing or under review'
      },
      {
        id: 'Done',
        label: 'Done',
        tone: 'success',
        description: 'Verified and completed items ready for demo'
      },
      {
        id: 'Flagged',
        label: 'Flagged',
        tone: 'warning',
        description: 'Items requiring attention, tuning, or anomaly inspection'
      }
    ],

    presets: {
      fast: {
        id: 'fast',
        label: 'Preset A · Fast Mode',
        tag: 'FAST',
        description: 'Quick heuristic pass for live stage demos.'
      },
      deep: {
        id: 'deep',
        label: 'Preset B · Deep Analysis',
        tag: 'DEEP',
        description: 'Full multi-step model evaluation and verification.'
      }
    }
  };

  global.APP_CONFIG = APP_CONFIG;
})(window);
