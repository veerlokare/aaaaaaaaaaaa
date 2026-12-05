# PROMPTS.md — NYPO 2026 Competition Kickoff Prompts

Use these ready-to-paste prompts within 60 seconds of receiving the official problem statement.

For Codex, read `AGENTS.md` as well as the listed documents. The restored Stitch
design is approved: no redesign, navbar changes, asset replacement, animation
simplification, npm, or build tools. Tailor only required domain copy and logic.
Before the round, resolve the gates in `QA_REPORT.txt`; a passing engine test does
not certify browser layout, cloud credentials, remote sync, or deployment.
Run `node qa/regression.cjs` if Node 24+ is already available (QA only).
If changing seeds/statuses, update the regression expectations deliberately.

Timeline: minute 0–1 shared MVP agreement; 1–10 domain adaptation; 10–20 core
workflows; 20–25 early integration; 25–40 enhancement/polish; 40–45 feature freeze
and final commits; 45–52 integration/deployment; 52–58 private-window verification;
58–60 submission. Do not guess the official problem before kickoff.

Both developers copy the same agreed block from STATE.md: official problem,
application name, target users, three workflows, complete Record field mapping,
status IDs, KPI definitions and demo scenario. The schema includes throughput and
timestamps as well as the fields below. No independent changes to shared contracts.
Treat analyzer, uptime, cache and monitoring values as synthetic until deliberately
adapted; never present generated demo numbers as measured production telemetry.

---

## 1. Shared Problem Statement & MVP Agreement (Minute 0–1)

```text
We are competing in NYPO 2026 (60-minute track: 45 min build, 15 min integrate/verify/deploy).
Official Problem Statement:
[PASTE PROBLEM STATEMENT HERE]

Read CONTRACT.md and STATE.md. Propose a crisp 60-second MVP agreement defining:
1. Application Name & 1-line pitch
2. Target Users
3. Three complete end-to-end workflows (prioritized above all optional ideas):
   - Workflow 1: [Home Sandbox + Records CRUD]
   - Workflow 2: [Feature 1 Metrics & Charts + Feature 2 Diagnostic Analyzer]
   - Workflow 3: [Feature 3 Live Monitor + Bloom AI Copilot + JSON/CSV Export]
4. Shared Record schema fields (mapping title, category, status, score, latencyMs, owner, summary, tags)
5. Status definitions (4 concise statuses)
6. Dashboard KPI metrics (4 primary numbers)
7. 3-minute Judge Demonstration Scenario

Write the agreed decisions into STATE.md without modifying code yet.
```

---

## 2. Person A — UI, Motion & Mascot Prompt (Minute 1–45)

```text
You are Person A (UI, Motion & Mascot) for our NYPO 2026 project.
Read GEMINI.md, CONTRACT.md, STATE.md, and STATE-A.md. Inspect .partner-code/js/config.js if available.

Official Problem Statement: [PASTE PROBLEM STATEMENT]
Agreed App Name: [APP NAME]
Target Users: [USERS]
Three Core Workflows: [WORKFLOWS 1, 2, 3]
Shared schema/status IDs/KPIs/demo scenario: [COPY THE AGREED STATE.md BLOCK]

Your strict file ownership: index.html, styles.css, js/ui.js, approved assets/, STATE-A.md.
Do NOT modify js/config.js, js/state.js, or js/engine.js.

Tasks:
1. Tailor headings, section subtitles, form field labels, and data-mascot-tip contextual tips in index.html to match the problem statement while preserving the Stitch Bloom visual design and all animations.
2. Ensure the 3 core workflows work end-to-end through AppState and AppEngine contracts (zero duplicate business logic).
3. Keep the title-hopping SVG mascot (#ai-mascot-widget), Chart.js graphs, dark/light theme, and mobile responsiveness polished.
4. Integration checkpoint at minute 20-25; feature freeze at minute 45. Update STATE-A.md when done.
```

---

## 3. Person B — Business Logic, State & AI Prompt (Minute 1–45)

```text
You are Person B (Data, State, Engine & AI) for our NYPO 2026 project.
Read GEMINI.md, CONTRACT.md, STATE.md, and STATE-B.md.

Official Problem Statement: [PASTE PROBLEM STATEMENT]
Agreed App Name: [APP NAME]
Shared Schema & Statuses: [STATUSES & METRICS]
Target users/core workflows/demo scenario: [COPY THE AGREED STATE.md BLOCK]

Your strict file ownership: js/config.js, js/state.js, js/engine.js, supabase/functions/ai-proxy/, supabase/ai-budget.sql, STATE-B.md.
Do NOT modify index.html, styles.css, or js/ui.js.

Tasks:
1. Update window.APP_CONFIG in js/config.js with the agreed appName, domain labels, categories, statuses, marquee tags, and mascot quickPrompts.
2. Replace seeded records and activity in js/state.js with 6+ realistic, problem-specific synthetic demo records so judges immediately see rich data.
3. Tailor AppEngine.runSandbox(), AppEngine.runAnalyzer(), AppEngine.getMetrics(), and the deterministic Local Assistant in AppEngine.askAI() to provide domain-accurate scoring and live-data Q&A.
4. Keep all public signatures in CONTRACT.md intact and never expose secret API keys.
5. Integration checkpoint at minute 20-25; feature freeze at minute 45. Update STATE-B.md when done.
```

---

## 4. Orchestrator — Final Integration & Deployment Prompt (Minute 45–60)

```text
You are the Integration & Deployment Orchestrator at minute 45 (feature freeze).
Read CONTRACT.md, STATE.md, STATE-A.md, and STATE-B.md.

Tasks:
1. Stop both sync loops. With explicit integration authorization, merge dev-a and dev-b into main without breaking file contracts. Otherwise prepare and report the exact pending commands.
2. Run a local static server and verify all 3 end-to-end workflows, CRUD persistence across page reload, Chart.js rendering, JSON/CSV exports, title-hopping mascot, Local AI fallback, mobile/desktop viewports, and zero console errors.
3. Confirm no secret keys exist in frontend files, all local paths are relative, and .gitignore excludes .agents/, .partner-code/, SRC/, and .env files.
4. Summarize the clean submission checklist and 3-minute live demo script.
5. Follow README's clean-public-repository procedure; do not expose private preparation history.
   Publish only with explicit authorization. Verify the final URL in a private window by minute 58.
```
