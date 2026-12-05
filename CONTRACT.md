# CONTRACT.md — Shared Interface & Ownership Contract

This file freezes all shared module interfaces and file ownership boundaries so **Person A** and **Person B** can build simultaneously in a 60-minute hackathon without merge conflicts.

## 1. File Ownership

### Person A (UI, Motion, Layout & Mascot)
- `index.html`
- `styles.css`
- `js/ui.js`
- `assets/` (only approved assets; preserve the design freeze)
- `STATE-A.md`

### Person B (Data, Business Logic, State & AI)
- `js/config.js`
- `js/state.js`
- `js/engine.js`
- `supabase/functions/ai-proxy/index.ts`
- `supabase/ai-budget.sql` (optional server-side usage controls)
- `STATE-B.md`

**Hard Rule:** Person A must not duplicate business logic or persistence inside `js/ui.js`. Person B must not edit `index.html`, `styles.css`, or `js/ui.js`.

---

## 2. Script Load Order (`index.html`)

```html
<script defer src="./js/config.js"></script>
<script defer src="./js/state.js"></script>
<script defer src="./js/engine.js"></script>
<script defer src="./js/ui.js"></script>
```

---

## 3. Shared Data Schema (`Record`)

```js
{
  id: "rec-101",
  title: "Edge Auth Gateway",
  category: "Gateway",
  status: "High Priority", // must match APP_CONFIG.statuses[].id
  score: 97.4,             // number 0..100
  latencyMs: 12,           // integer >= 1
  throughput: 420,         // integer >= 0
  owner: "Person B",
  summary: "Short description",
  tags: ["edge", "security"],
  createdAt: "ISO-8601",
  updatedAt: "ISO-8601"
}
```

---

## 4. Frozen Global APIs

### `window.APP_CONFIG` (`js/config.js`)
- `appName`, `appTagline`, `appDescription`, `version`, `schemaVersion`, `storageKey`
- `features`: `{ analytics, charts, search, filters, sorting, crud, export, aiAssistant, mascot, notifications, commandPalette }`
- `supabase`: `{ url, anonKey, proxyFunction }`
- `ai`: `{ provider, timeout, availableProviders }`
- `navigation`: array of `{ id, label, icon, subtitle }`
- `domain`: `{ trackBadge, heroHeadline, heroSubtitle, recordSingular, recordPlural, categories, mascotName, mascotDefaultTip, quickPrompts, marqueeRowA, marqueeRowB }`
- `statuses`: array of `{ id, label, tone, description }`

### `window.AppState` / `window.APP_STATE` (`js/state.js`)
- `AppState.loadState()` -> `State`
- `AppState.saveState(state?)` -> `boolean`
- `AppState.getState()` -> `State` (deep-cloned snapshot)
- `AppState.setState(patchOrUpdater, meta?)` -> `State`
- `AppState.subscribe(listener)` -> `unsubscribe()`
- `AppState.resetDemoData()` -> `State`

### `window.AppEngine` (`js/engine.js`)
- `AppEngine.list(options)` -> `Record[]` (`{ search, status, category, sortBy, sortDir }`)
- `AppEngine.getById(id)` -> `Record | null`
- `AppEngine.create(record)` -> `{ ok, data?, error? }`
- `AppEngine.update(id, changes)` -> `{ ok, data?, error? }`
- `AppEngine.remove(id)` -> `{ ok, data?, error? }`
- `AppEngine.getMetrics()` -> `{ totalRecords, avgLatencyMs, avgScore, totalThroughput, completionRate, uptimePct, cacheHitPct, statusCounts, categoryCounts, highestScoreRecord, lowestScoreRecord, fastestRecord, slowestRecord, bento }`
- `AppEngine.search(query, records?)` -> `Record[]`
- `AppEngine.filter(criteria, records?)` -> `Record[]`
- `AppEngine.sort(records, field, direction)` -> `Record[]`
- `AppEngine.exportReport(format)` -> `{ ok, format, filename, mimeType, content, blob }`
- `AppEngine.askAI(prompt, provider?)` -> `Promise<{ reply, source, fallbackUsed }>`
- `AppEngine.clearChatHistory()` -> `ChatMessage[]`
- `AppEngine.runSandbox(payload, mode)` -> `{ ok, output?, latencyMs?, error? }`
- `AppEngine.runAnalyzer(query, preset)` -> `{ ok, data?, error? }`
- `AppEngine.getChartData()` -> `{ statusDistribution, recordScores }`
- `AppEngine.formatDate(iso, includeTime?)` -> `string`

### `window.AppUI` (`js/ui.js`)
- `AppUI.init()`
- `AppUI.render()`
- `AppUI.renderDashboard()`
- `AppUI.renderRecords()`
- `AppUI.renderCharts()`
- `AppUI.showToast(type, title, message)`
- `AppUI.openModal(modalId, payload?)`
- `AppUI.closeModal(modalId?)`
- `AppUI.navigate(viewId)`
- `AppUI.initMascot()`
