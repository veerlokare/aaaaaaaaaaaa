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
    appTagline: 'Hackathon 2026 Starter',
    appDescription:
      'Domain-neutral hackathon boilerplate with analytics, data management, interactive UI, and AI assistant. Rapidly adaptable to any problem statement.',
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
      // Public Supabase project URL and publishable key (safe to expose in frontend)
      // Server-side secrets (GROQ_API_KEY, service_role) stored in Edge Function environment
      url: 'https://fvfzsgzijyczctkhowth.supabase.co',
      anonKey: 'sb_publishable_Xzeh0VkMhML8QYtu5KV4iw_6J2PwxY-',
      proxyFunction: 'ai-proxy'
    },

    ai: {
      provider: 'groq', // 'local' | 'groq' | 'gemini'
      timeout: 8000,
      availableProviders: [
        { id: 'local', label: 'Local Assistant (Offline-Safe)' },
        { id: 'groq', label: 'Groq (Lightning Fast LLM)' },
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
      recordSingular: 'Item',
      recordPlural: 'Items',
      metricLabel: 'Score',
      latencyLabel: 'Response Time (ms)',
      categoryLabel: 'Category',
      categories: ['Category A', 'Category B', 'Category C', 'Category D', 'Category E'],
      mascotName: 'Bloom',
      mascotRole: 'Your AI assistant',
      mascotDefaultTip:
        'Hi! Scroll down to explore features, or click me to ask AI anything!',
      quickPrompts: [
        'Explain this page',
        'Analyze data',
        'Give tips',
        'Show insights'
      ],
      marqueeRowA: [
        'Rapid Development',
        'Modern UI Design',
        'Data Analytics',
        'Offline Capable',
        'Mobile Responsive'
      ],
      marqueeRowB: [
        'Pure JavaScript',
        'No Build Step',
        'GitHub Pages Ready',
        'AI Assistant',
        'Dark & Light Mode'
      ]
    },

    statuses: [
      {
        id: 'High Priority',
        label: 'High Priority',
        tone: 'primary',
        description: 'Important items requiring immediate attention'
      },
      {
        id: 'In Progress',
        label: 'In Progress',
        tone: 'secondary',
        description: 'Currently active or under review'
      },
      {
        id: 'Completed',
        label: 'Completed',
        tone: 'success',
        description: 'Finished and verified items'
      },
      {
        id: 'Needs Review',
        label: 'Needs Review',
        tone: 'warning',
        description: 'Items requiring attention or further inspection'
      }
    ],

    presets: {
      fast: {
        id: 'fast',
        label: 'Mode A · Quick',
        tag: 'QUICK',
        description: 'Fast processing for quick results'
      },
      deep: {
        id: 'deep',
        label: 'Mode B · Detailed',
        tag: 'DETAILED',
        description: 'Comprehensive analysis with full details'
      }
    }
  };

  global.APP_CONFIG = APP_CONFIG;
})(window);
