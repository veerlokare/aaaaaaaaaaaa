# STATE-B.md — Person B Progress (Config, State, Engine & AI)

**Owner**: Person B  
**Owned Files**: `js/config.js`, `js/state.js`, `js/engine.js`, `supabase/functions/ai-proxy/index.ts`, `STATE-B.md`

## Completed Baseline
- [x] Implemented `window.APP_CONFIG` in `js/config.js` with domain labels, feature flags, status definitions, and zero secret keys.
- [x] Implemented `window.AppState` / `window.APP_STATE` in `js/state.js` with 6 seeded records, activity stream, versioned `localStorage` persistence, and `resetDemoData()`.
- [x] Implemented `window.AppEngine` in `js/engine.js` with CRUD, validation, multi-field search, sorting, filtering, metrics/charts computation, JSON/CSV Blob export, and deterministic `Local Assistant` + optional Supabase proxy caller.
- [x] Implemented `supabase/functions/ai-proxy/index.ts` supporting Groq & Gemini with CORS, allowlisting, input caps, and rate-limit protection.

## Competition Adaptation Checklist
- [ ] Update `APP_CONFIG.appName`, `domain`, `statuses`, and `marqueeRowA/B` in `js/config.js`.
- [ ] Replace seeded `records` and `activity` in `js/state.js` with problem-specific synthetic demo data.
- [ ] Tailor `runSandbox()`, `runAnalyzer()`, and `localAssistant()` scoring/insights in `js/engine.js`.

## QA handoff — 2026-12-05
- Fixed duplicate-ID replacement, null selection/empty chat persistence, and stale APP_STATE after save/load.
- AI timeout now covers response body parsing; malformed proxy bodies return 400.
- CSV exports neutralize formula-prefixed cells.
- Removed the retired Gemini default: GEMINI_MODEL must be selected and tested at deployment.
- Dependency-free engine/proxy/static checks pass with mocked storage and upstream calls.
- Supabase credentials are blank; live Groq/Gemini and gateway authorization remain unverified.
- Sync script now limits commits to owned paths, includes deletions, and stops on branch/merge/rebase changes.
  Shell execution is blocked here; verify with Git Bash and real origin branches before enabling it.

## Final completion handoff
- 62 checks pass, including all previous 37; root and /project/ HTTP assets verified.
- Publishable keys use apikey only; no provider model defaults remain in the proxy.
- Cloud AI fails closed unless AI_ENABLED, AI_PUBLIC_KEY and persistent budget admission succeed.
- Prepared supabase/ai-budget.sql: disabled by default, shared minute/day caps, service-role RPC only.
  SQL deployment, concurrency testing and real provider tests remain manual; do not claim live enforcement.
- B owns ai-budget.sql; A owns approved assets. Sync handles both, tracked deletions,
  staging failures, duplicate loops and explicit partner remote refs. Git Bash execution remains blocked.
