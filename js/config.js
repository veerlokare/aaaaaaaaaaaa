/**
 * ReturnIt — Central Configuration
 *
 * Virtual Lost & Found Board for schools and colonies (Junior Track).
 * Everything a school could want to change lives here: branding, categories,
 * zones, colours, points, limits and the copy deck. Keep one string per concept.
 *
 * SECURITY: Never place secret API keys (GROQ_API_KEY, GEMINI_API_KEY,
 * service_role keys) inside this file. Only the publishable Supabase key may appear.
 */
(function (global) {
  'use strict';

  var APP_CONFIG = {
    appName: 'ReturnIt',
    appTagline: "Lost something at school? Let's get it back.",
    appDescription:
      'ReturnIt is a privacy-first lost and found board for schools and colonies. Post what you lost or found, get a match, prove it is yours, and hand it over. No phone numbers, ever.',
    version: '2.0.0',
    schemaVersion: 2,
    storageKey: 'returnit-state',
    themeStorageKey: 'hack_theme',
    defaultCurrency: 'USD',
    locale: 'en-IN',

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
      leaderboard: true,
      reports: true
    },

    supabase: {
      // Public Supabase project URL and publishable key (safe to expose in frontend).
      // Server-side secrets stay in the Edge Function environment.
      url: 'https://fvfzsgzijyczctkhowth.supabase.co',
      anonKey: 'sb_publishable_Xzeh0VkMhML8QYtu5KV4iw_6J2PwxY-',
      proxyFunction: 'ai-proxy',
      sync: true // share board posts via supabase/records.sql (off if the table is missing)
    },

    ai: {
      // Cloud AI is OFF by default. The local helper always works offline.
      provider: 'local', // 'local' | 'groq' | 'gemini'
      timeout: 8000,
      availableProviders: [
        { id: 'local', label: 'Local helper (offline, always works)' },
        { id: 'groq', label: 'Groq (via Supabase proxy, optional)' },
        { id: 'gemini', label: 'Gemini (via Supabase proxy, optional)' }
      ]
    },

    navigation: [
      { id: 'home', label: 'Board', icon: 'home', subtitle: 'Lost and found items' },
      { id: 'monitor', label: 'Activity', icon: 'sensors', subtitle: 'My items and claims' },
      { id: 'metrics', label: 'Stats', icon: 'monitoring', subtitle: 'Returns and top helpers' },
      { id: 'analyzer', label: 'Match finder', icon: 'troubleshoot', subtitle: 'Find likely matches' },
      { id: 'settings', label: 'Settings', icon: 'tune', subtitle: 'Profile and demo controls' }
    ],

    domain: {
      trackBadge: 'Lost and found',
      heroHeadline: "Lost something at school? Let's get it back.",
      heroSubtitle: 'Post what you lost or found. We look for matches, and you chat safely in the app. No phone numbers.',
      recordSingular: 'Item',
      recordPlural: 'Items',
      categoryLabel: 'Category',

      categories: [
        'Water Bottle',
        'ID Card',
        'Stationery',
        'Calculator',
        'Keys',
        'Electronics',
        'Clothing',
        'Bags & Tiffin',
        'Books & Notebooks',
        'Sports Gear',
        'Jewellery',
        'Other'
      ],
      categoryEmoji: {
        'Water Bottle': '💧',
        'ID Card': '🪪',
        Stationery: '✏️',
        Calculator: '🧮',
        Keys: '🔑',
        Electronics: '🎧',
        Clothing: '🧥',
        'Bags & Tiffin': '🎒',
        'Books & Notebooks': '📓',
        'Sports Gear': '⚽',
        Jewellery: '💍',
        Other: '📦'
      },
      colours: [
        'Blue',
        'Red',
        'Green',
        'Black',
        'White',
        'Grey',
        'Yellow',
        'Pink',
        'Purple',
        'Orange',
        'Brown',
        'Silver',
        'Golden',
        'Other'
      ],
      zones: [
        'Playground',
        'Canteen',
        'Library',
        'Gate 2',
        'Computer Lab',
        'Classroom',
        'Corridor',
        'Washroom',
        'Sports Hall',
        'Auditorium',
        'School Bus',
        'Other'
      ],

      mascotName: 'Bloom',
      mascotRole: 'Your lost-and-found helper',
      mascotDefaultTip: 'Hi! Lost or found something? Post it and I will look for matches.',
      quickPrompts: [
        'How do I claim an item?',
        'How many items are open?',
        'What can I post?',
        'How do points work?'
      ],
      marqueeRowA: [
        'No phone numbers',
        'Prove it’s yours',
        'Works on any phone',
        'Free for schools',
        'Smart match suggestions'
      ],
      marqueeRowB: [
        'Post in 30 seconds',
        'Hand over at the office',
        'Nickname only',
        'Earn helper badges',
        'Data stays on your device'
      ]
    },

    // Item lifecycle. Ids are stored in data; labels are shown to students.
    statuses: [
      { id: 'open', label: 'Open', tone: 'primary', description: 'Visible on the board' },
      {
        id: 'in_conversation',
        label: 'In conversation',
        tone: 'secondary',
        description: 'A claim was approved and the two students are arranging the handover'
      },
      { id: 'returned', label: 'Returned', tone: 'success', description: 'Handed back to its owner' }
    ],

    // Match finder presets (ids kept as fast/deep for the existing preset buttons).
    presets: {
      fast: { id: 'fast', label: 'Strict', tag: 'STRICT', description: 'Only strong matches (75% or more)' },
      deep: { id: 'deep', label: 'Loose', tag: 'LOOSE', description: 'Include weaker guesses (50% or more)' }
    },

    match: { threshold: 60, strict: 75, loose: 50, maxResults: 3, displayCap: 99 },

    points: {
      claimApproved: 10,
      returnedFinder: 25,
      returnedOwner: 5,
      dailyCap: 100,
      heroThreshold: 100
    },

    limits: {
      postsPerHour: 5,
      openClaims: 3,
      attemptsPerItem: 2,
      messageGapMs: 1000,
      messagesPerThread: 200,
      reportsPerDay: 5,
      reportsToHide: 2,
      reopenHours: 24,
      photoMaxBytes: 5 * 1024 * 1024,
      photoMaxChars: 150000,
      photoMaxSide: 800,
      storageWarnChars: 3000000
    },

    guard: {
      // Short, mild word list. Not exhaustive; reports cover the rest.
      badWords: ['idiot', 'stupid', 'shut up', 'loser', 'dumb', 'hate you']
    },

    strings: {
      guardError: 'Keep contact details out of the app. Use the app to arrange the handover.',
      guardProfanity: 'Please keep it kind. That message was not sent.',
      slowDown: 'Slow down a little.',
      postRate: 'That is a lot of posts. Try again in a few minutes.',
      claimLimit: 'Finish your open claims first.',
      claimBlocked: "You can't claim this item again.",
      ownItem: 'This is your item. You will see claims here.',
      yesNoWarning: 'Ask for a detail, not a yes or no.',
      questionPlaceholder: 'What sticker is on the lid?',
      answerPlaceholder: 'Type what only the owner would know',
      approved: 'Approved. You can chat now. Hand over at the school office or with a teacher.',
      rejectedRetry: 'The finder said no. You can try one more time with a better answer.',
      chatBanner: "Hand over at the school office or with a teacher. Don't meet alone.",
      chatEmpty: 'Say hello. Remember: no phone numbers.',
      chatClosed: 'This item was returned. Chat is closed.',
      matchFootnote: 'This is a guess based on words and place. Ask the question to be sure.',
      dataNote: 'Your posts are saved on this device only. Other phones will not see them.',
      consent: 'Ask a parent or teacher before using this app.',
      idCardNotice: "ID cards can have private details. Don't type ID numbers, and keep the photo hidden.",
      foundHint: 'Keep one detail out of the post. You will use it to check the owner.',
      emptyBoard: 'No items match. Try removing a filter, or post what you lost.',
      storageFull: 'Storage is full on this device. Remove a photo or old items.',
      storageWarn: 'Storage is almost full on this device. Remove a photo or old items.',
      rejectReasons: ['That answer is not correct', 'I need a different detail', 'I am not sure']
    }
  };

  global.APP_CONFIG = APP_CONFIG;
})(window);
