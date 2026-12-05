# GEMINI.md — Persistent Agent Instructions (NYPO 2026)

## Mandatory Session Startup
Before editing any file, read:
1. `CONTRACT.md` (frozen shared APIs and file ownership)
2. `STATE.md` (shared architecture and agreed hackathon decisions)
3. Your assigned progress file: `STATE-A.md` (Person A) or `STATE-B.md` (Person B)
4. Partner changes inside `.partner-code/` if a partner worktree is present

## Competition Constraints
- **Pure HTML5, CSS3, Vanilla JS only.** No React, Next.js, Vue, Vite, npm, `node_modules`, or build step.
- **GitHub Pages Static Root:** `index.html` must remain at repo root; use strictly relative paths (`./styles.css`, `./js/...`, `./assets/...`).
- **No Auth / No Secrets:** Never add login gates or embed `GROQ_API_KEY`, `GEMINI_API_KEY`, or `service_role` keys in frontend files.
- **Offline-First:** Every core workflow, chart, CRUD action, export, and the `Local Assistant` AI fallback must work without internet or Supabase credentials.
- **Approved Design Freeze:** No redesign, navbar removal, layout/spacing/color/font changes,
  new components, icon replacements, asset replacement or animation simplification. Only
  verified technical defects justify minimal HTML/CSS changes. The supplied hero GIF repair
  is approved; preserve its original bytes. Keep SVG mascot artwork and transform motion.
- **60 minutes:** 45 minutes building, 15 integrating/deploying/verifying. Follow PROMPTS.md.
- Synthetic analyzer/monitor/uptime/cache outputs must never be described as production telemetry.
- Offline means core logic continues once loaded. CDN layout degradation and fresh offline
  Pages visits are separate test gates; do not claim a service worker or full offline loading.

## File Ownership Rules
- **Person A owns:** `index.html`, `styles.css`, `js/ui.js`, approved `assets/`, `STATE-A.md`
- **Person B owns:** `js/config.js`, `js/state.js`, `js/engine.js`, `supabase/functions/ai-proxy/`, `supabase/ai-budget.sql`, `STATE-B.md`
- Respect ownership boundaries strictly. Never duplicate business logic in `js/ui.js` and never touch UI files from Person B tasks.
- Preserve existing Stitch visual design, color tokens, and Bloom / Mascot animations; avoid unnecessary architectural rewrites.

## Git Synchronization Rules
- Work only on `dev-a` (Person A) or `dev-b` (Person B).
- Never use `git add -A`, never force-push, and never edit files inside `.partner-code/`.
- Update `STATE-A.md` or `STATE-B.md` after every meaningful milestone.
- Stop live-sync before manual Git staging, branch changes, merges or rebases. Each developer
  uses a separate clone; `.partner-code/` is inspection-only. Shared docs/QA are coordinator-owned.
- Keep all five window globals and CONTRACT signatures intact; UI calls the engine for business logic.
- Provider keys and model IDs stay in server secrets. Cloud AI stays disabled until persistent
  usage controls are deployed and tested. Local Assistant must always remain available.
- Read QA_REPORT.txt for current evidence and blockers; never infer success from mocked tests.
- No cloud deployment, repository creation/publication, visibility changes, pushes or integration
  merges without explicit authorization. Local reversible QA fixes are authorized.
- Use Context Mode and Superpowers in Antigravity if installed. Neither is required; no custom
  workspace skills were found in this handoff. Do not install tools or hold heavy planning ceremonies.
