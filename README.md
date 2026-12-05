# BloomPulse — NYPO 2026 Hackathon Boilerplate

A zero-build, dark-first HTML5/CSS3/Vanilla JS hackathon boilerplate built directly from the Stitch **Bloom Motion** visual system. Designed for two developers to adapt to any problem statement in under 60 minutes and deploy directly via GitHub Pages.

## Key Features
- **Preserved Stitch Visual Identity**: Dark-first Lavender & Lime Neon theme with Light Mode toggle, Bloom split-text animations, scroll reveals, dual-direction marquee, smart scroll-up sticky header, and glassmorphic surfaces.
- **Title-Hopping Animated AI Mascot (`#ai-mascot-widget`)**: Hardware-accelerated (`translate3d`) inline SVG cyber-companion that tracks `h1, h2, [data-mascot-title]` headings via `IntersectionObserver`, updates contextual tips, and opens `#mascot-chat-drawer`.
- **Full Offline-Safe Engine**: CRUD records, multi-field search/filter/sort, live KPI metrics, Chart.js analytics, Diagnostic Analyzer (Feature 2), Live Event Monitor (Feature 3), `localStorage` persistence, and CSV/JSON Blob exports.
- **Optional Supabase AI Proxy + Deterministic Local Assistant**: Routes to Groq or Gemini via `supabase/functions/ai-proxy/index.ts` when configured, and falls back automatically to `Local Assistant` analyzing live `AppState`.

## Project Structure
- `index.html` — Root semantic application shell (Home + Feature 1, 2, 3 + Settings)
- `styles.css` — Tokenized design system + Bloom & Mascot keyframes + `prefers-reduced-motion`
- `js/config.js` — `window.APP_CONFIG` (branding, domain labels, statuses, feature flags)
- `js/state.js` — `window.AppState` (seeded demo data, versioned `localStorage`, subscriptions)
- `js/engine.js` — `window.AppEngine` (CRUD, analytics, exports, AI proxy + Local Assistant)
- `js/ui.js` — `window.AppUI` (DOM rendering, charts, modals, event delegation, mascot)
- `supabase/functions/ai-proxy/index.ts` — Optional Deno Edge Function for Groq & Gemini
- `CONTRACT.md`, `STATE.md`, `STATE-A.md`, `STATE-B.md`, `GEMINI.md`, `PROMPTS.md`, `live-sync.sh`

## Local Preview
Run any static server from the project root:

```bash
python -m http.server 8080
```

Then open `http://localhost:8080`.

## Two-Developer Git & Worktree Setup

```bash
# Create branches
# Requires a real repository with a committed baseline and configured origin.
# Create any missing branches once; do not recreate existing branches.
git branch dev-a
git branch dev-b
git switch dev-a   # Person B uses: git switch dev-b
git push -u origin dev-a
git push -u origin dev-b
git fetch origin

# Person A inspects Person B's live branch in .partner-code/
git worktree add --detach .partner-code origin/dev-b

# Start 20s ownership-safe sync (on dev-a or dev-b)
chmod +x live-sync.sh
./live-sync.sh a   # or ./live-sync.sh b
```

## GitHub Pages Deployment
1. Push your clean runtime branch to `main`.
2. In GitHub: **Settings → Pages → Deploy from a branch → `main` → `/ (root)`**.
3. Verify all paths are relative (`./styles.css`, `./js/...`, `./assets/...`). No build step required.

### Clean Public Submission Checklist
Before pushing a public submission repo, verify `.gitignore` excludes `.agents/`, `.partner-code/`, `SRC/`, `stitch_tokyotokens_discord_community_website/`, `TAILORING PROMPT.txt`, and `.env*` so only clean runtime files and public documentation are published.

## QA handoff (2026-12-05)

Read `AGENTS.md` and `QA_REPORT.txt`. Run `node qa/regression.cjs` with an
already-installed Node 24+ for dependency-free regression tests; Node is not
required to run or deploy the website. Tests use mocked storage and cloud calls.
The actual browser and hosted deployment smoke tests remain required.

The pre-QA checkpoint is commit `11f4ca8` in the local, ignored bare repository
`.qa-checkpoint`, tagged `qa-approved-design-baseline`. This is separate from the
workspace `.git`, whose writes were restricted in the managed QA session.
There was no pre-existing repository or origin; remote synchronization is not set up.

For optional cloud AI, deploy `supabase/functions/ai-proxy/index.ts` to your
Supabase project, set `GROQ_API_KEY` and/or `GEMINI_API_KEY` as server secrets,
and explicitly set `GEMINI_MODEL` to a currently supported model tested with your
account. `GROQ_MODEL` is also required. Only the project URL and public anon/publishable key belong
in Settings. Test the function gateway configuration with that public key; the
frontend has no login flow. Publishable keys are sent on apikey only; legacy anon
JWTs are also sent as Bearer. The function checks AI_PUBLIC_KEY itself; see setup below.
Never enter a service-role key or provider secret into the browser.

Supabase provides the optional AI proxy only; records persist locally and are not
synchronized to a Supabase database. Analyzer scores and monitor events are demo
heuristics/simulations, not measurements of a remote target or service.

## Final local verification

Run from this workspace in a normal terminal:

```powershell
Set-Location E:\HACKATHON\SRC
node qa/regression.cjs
node qa/preview.cjs
```

Open `http://127.0.0.1:8080/project/` (simulated Pages subpath). The optional Node
server serves only runtime files. Alternatively: `python -m http.server 8080 --bind
127.0.0.1` from the root, then open `http://127.0.0.1:8080/`. Neither server is a
deployment dependency. See QA_REPORT.txt for the 1440/1366/768/390/320px checklist.

## Recover Git and prepare the private development repository

These are manual commands, not operations already performed. Do not change ACLs,
delete locks, or run destructive resets to get around managed restrictions. Use
your normal Git Bash outside the managed agent; if writes are still denied, have
the workspace owner restore ordinary write access or use a new user-owned clone.
Do not delete `.git` or `.qa-checkpoint`. The current root is an unborn `dev-a`;
its history does not include the checkpoint. Stop if that has changed.

```bash
cd /e/HACKATHON/SRC
git status --short
git branch --show-current
git log -1 --oneline   # currently reports no commits; expected only for this recovery
git --git-dir=.qa-checkpoint show --stat qa-approved-design-baseline
git --git-dir=.qa-checkpoint fsck --full
# Explicit private-development baseline. No archives, caches or secrets.
git add -- .gitignore AGENTS.md GEMINI.md CONTRACT.md STATE.md STATE-A.md STATE-B.md PROMPTS.md README.md QA_REPORT.txt index.html styles.css js assets supabase qa live-sync.sh
git diff --cached --stat
git diff --cached --check
git commit -m "Checkpoint completed NYPO boilerplate"
git tag nypo-ready-local
# Import the old checkpoint as a separate recovery tag, without merging histories.
git fetch ./.qa-checkpoint refs/tags/qa-approved-design-baseline:refs/tags/qa-approved-design-baseline
git branch main
git branch dev-b
```

On GitHub, manually create an **empty private** development repository (no auto
README), then Settings → Collaborators → invite your teammate. Substitute its URL:

```bash
git remote add origin https://github.com/OWNER/PRIVATE-DEV-REPO.git
git push -u origin main dev-a dev-b
# Do not push recovery tags or publish this private preparation history.
```

Person A, in a separate clone on their computer:

```bash
git clone --branch dev-a https://github.com/OWNER/PRIVATE-DEV-REPO.git nypo-a
cd nypo-a
git worktree add --detach .partner-code origin/dev-b
bash -n live-sync.sh
bash live-sync.sh a
```

Person B, in a separate clone on their computer:

```bash
git clone --branch dev-b https://github.com/OWNER/PRIVATE-DEV-REPO.git nypo-b
cd nypo-b
git worktree add --detach .partner-code origin/dev-a
bash -n live-sync.sh
bash live-sync.sh b
```

Each developer changes only their own progress file to record setup; wait 20 seconds
and verify the partner copy updates. Do not edit the partner worktree. Stop sync
with Ctrl+C before manual staging, branch switching or integration. A sync lock
is intentionally not auto-deleted after a crash; first verify no process is running.
Concurrent Git operations fail safely on Git locks; they must not be run beside sync.

```bash
git log -1 --oneline
git ls-remote origin refs/heads/dev-a refs/heads/dev-b
git -C .partner-code status --short
git -C .partner-code log -1 --oneline
# After BOTH loops stop and with integration authorization, in the integrator clone:
git status --short   # must be clean; commit owned work first if needed
git fetch origin
git switch main
git pull --ff-only origin main
git merge --no-ff origin/dev-a
git merge --no-ff origin/dev-b
node qa/regression.cjs
git diff --check
git push origin main
```

If conflicts occur, stop and reconcile against CONTRACT.md; never use blanket
ours/theirs or force pushes. A branch does not automatically include the partner's
working changes: inspect `.partner-code/`, then integrate deliberately at checkpoints.

## Optional cloud AI: manual setup only

Local Assistant is the default. Do not enable cloud AI until the usage controls pass.
No live account or deployment was accessed during QA.

1. In Supabase Dashboard create/select your project. Copy its Project URL and public
   anon or publishable key from project API settings into the existing app Settings.
   The field named anon key also accepts a publishable key. Keep provider set to Local.
2. In SQL Editor run `supabase/ai-budget.sql`. It creates a disabled, singleton budget
   with 10 requests/minute and 100/day, shared across providers/isolates. Counts are
   requests, not money; failed provider calls also consume capacity. Set provider-side
   spending limits/alerts in your provider console as a second control.
3. Edge Functions → Secrets: set `AI_ENABLED=false`, `AI_PUBLIC_KEY` to the same public
   project key, `GROQ_API_KEY`, `GROQ_MODEL`, `GEMINI_API_KEY`, `GEMINI_MODEL`.
   Use the secret-entry UI, not source files or shell command arguments. Supabase's
   server environment supplies `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`; verify
   they exist without displaying their values. Never copy the service role key to the browser.
4. Select models available to your actual account in Groq Console and Google AI Studio.
   There are deliberately no provider model defaults. Model discovery endpoints are
   `GET https://api.groq.com/openai/v1/models` (Bearer provider key, server tools only)
   and `GET https://generativelanguage.googleapis.com/v1beta/models` (`x-goog-api-key`,
   server tools only). Choose a chat model / one supporting `generateContent`; use the
   Gemini ID without the `models/` prefix. Test the selected models with this payload.
5. With the separately installed Supabase CLI, deploy manually:

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy ai-proxy --project-ref YOUR_PROJECT_REF --no-verify-jwt
```

The gateway JWT check is disabled because this function accepts public project keys
without login. The function validates its configured `AI_PUBLIC_KEY`, but that key
is public and provides **no abuse protection**. The persistent global budget is mandatory;
the in-memory IP limiter is supplemental and forwarded IPs must not be trusted as identity.

6. Test the SQL budget in SQL Editor before enabling live calls (the test rolls back):

```sql
begin;
update public.ai_budget set enabled=true, minute_limit=2, daily_limit=3,
 minute_used=0, day_used=0, minute_start=now(), day_start=(now() at time zone 'UTC')::date;
do $$ begin
 if not public.consume_ai_budget() or not public.consume_ai_budget() then raise exception 'admission failed'; end if;
 if public.consume_ai_budget() then raise exception 'minute cap failed'; end if;
 update public.ai_budget set minute_start=now()-interval '2 minutes';
 if not public.consume_ai_budget() then raise exception 'window reset failed'; end if;
 if public.consume_ai_budget() then raise exception 'daily cap failed'; end if;
end $$;
rollback;
```

Also verify API roles `anon` and `authenticated` cannot call the RPC or read/write the
budget table. Test concurrent calls on a staging project and verify counts never exceed
the configured cap before claiming distributed enforcement. These live tests remain pending.

7. When the SQL/role tests pass, set `enabled=true` in the budget row and change the
   Edge secret `AI_ENABLED=true`. Use small caps initially. For a public-key-only smoke
   request in PowerShell (no provider secrets in this command):

```powershell
$projectUrl = Read-Host 'Supabase project URL'
$publicKey = Read-Host 'Public anon or publishable key (never service role)'
foreach ($provider in @('groq','gemini')) {
  $payload = @{prompt='Summarize these metrics';provider=$provider;context=@{totalRecords=6;avgScore=92.1}} | ConvertTo-Json -Depth 4
  Invoke-RestMethod -Method Post -Uri "$projectUrl/functions/v1/ai-proxy" -Headers @{apikey=$publicKey} -ContentType 'application/json' -Body $payload
}
```

Expect nonempty `reply` and matching `source`. Then test each provider in mascot chat.
Temporarily disable the budget row: calls must return 429 and the browser must show
Local Assistant. Set `AI_ENABLED=false`: expect 503 and Local Assistant. Restore only
after testing. Disconnect networking after the app loads and repeat local summary/CRUD.
Leave cloud disabled if quotas, model access or deployment are not ready for competition.

Provider reference checks: [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys),
[Supabase secrets](https://supabase.com/docs/guides/functions/secrets),
[Groq API](https://console.groq.com/docs/api-reference),
[Gemini API](https://ai.google.dev/api/generate-content).

## Clean public submission and GitHub Pages (manual, after authorization)

The private baseline includes preparation documents in Git history. `.gitignore`
does not erase history. Keep development private; create a NEW public submission
repository from a runtime allowlist. Do not copy `.git`, checkpoints, agent instructions,
QA files, prompts, source exports or secret files. No history rewriting is needed.

After integration, create an unused directory from PowerShell:

```powershell
$submission = 'E:\HACKATHON\NYPO-PUBLIC'
if (Test-Path -LiteralPath $submission) { throw 'Choose a new empty submission directory; do not overwrite.' }
New-Item -ItemType Directory -Path $submission | Out-Null
Copy-Item -LiteralPath index.html,styles.css -Destination $submission
Copy-Item -LiteralPath js -Destination $submission -Recurse
New-Item -ItemType Directory -Path "$submission\assets\images" -Force | Out-Null
Copy-Item -LiteralPath assets\images\hero-landscape.gif,assets\images\modular-card.png -Destination "$submission\assets\images"
'NYPO 2026: static HTML/CSS/JavaScript. Open index.html or serve statically. Demo data and Local Assistant require no account.' | Set-Content "$submission\README.md"
Set-Location $submission
git init -b main
git add -- index.html styles.css js assets README.md
git diff --cached --check
git ls-files
git commit -m 'NYPO 2026 submission'
```

Review the staged files and scan them for recognizable secrets before committing.
After explicitly approving publication, create an empty **public** GitHub repository:

```bash
git remote add origin https://github.com/OWNER/PUBLIC-SUBMISSION.git
git push -u origin main
```

Settings → Pages → Deploy from a branch → `main` → `/ (root)`. No build action,
npm install or backend is needed. Open the actual `https://OWNER.github.io/PUBLIC-SUBMISSION/`
URL in a private window. Check all views, hero, scripts, fresh demo data, CRUD/reload,
exports and Local Assistant before submission. Cloud proxy code stays in private
development; it is not a frontend requirement. Never claim a fresh offline visit
works: CDN resources and initial page delivery still require connectivity.
