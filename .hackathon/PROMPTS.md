# NYPO 2026 — Competition Kickoff Prompts

Use these prompts within 60 seconds of receiving the official problem statement.

**IMPORTANT**: Read `.kiro/steering/project.md` for complete architecture and collaboration rules before using these prompts.

---

## Timeline Reference (90 minutes total)

| Minutes | Phase | Focus |
|---------|-------|-------|
| 0–3 | Problem Analysis & Agreement | Shared MVP definition, schema design, workflow prioritization |
| 3–25 | Core Implementation | Primary workflows and essential functionality |
| 25–50 | Differentiators | Domain-specific features, algorithms, enhanced UX |
| 50–65 | Completion & Polish | Complete remaining features, responsive design, accessibility |
| 65–75 | Testing & Bug Fixes | Integrated testing, cross-browser verification, edge cases |
| 75 | **Feature Freeze** | Stop adding features, focus on stability |
| 75–90 | Deployment & Submission | GitHub Pages deployment, final verification, submission |

---

## 1. Universal Problem Definition & Agreement (Both Agents, Minute 0–3)

```
NYPO 2026 Official Problem Statement:
[PASTE EXACT PROBLEM STATEMENT HERE]

We are competing in the 90-minute senior track (75 min implementation + 15 min deployment).

Read `.kiro/steering/project.md` and `.hackathon/TASKS.md`.

Your role: [Agent A or Agent B] — both are autonomous full-stack developers working independently on the same main branch.

IMMEDIATE TASK: Independently analyze the problem and propose:

1. **Application Name**: One memorable name that clearly communicates the solution
2. **One-Line Pitch**: Concise value proposition for judges
3. **Target Users**: Primary beneficiaries of this solution
4. **Three Core Workflows** (prioritized by judge impact):
   - Workflow 1: [Most critical user journey]
   - Workflow 2: [Secondary high-value feature]
   - Workflow 3: [Differentiating capability]
5. **Data Schema Mapping**: How the base Record schema maps to this domain
   - What does "title" represent?
   - What categories make sense?
   - What do score/latency/throughput represent in this context?
   - What additional fields are needed?
6. **Four Status Definitions**: Meaningful states for this problem domain
7. **Dashboard KPI Metrics**: Four key numbers that matter most
8. **3-Minute Demo Scenario**: Concrete story showing all three workflows

After independent analysis, compare proposals and agree on a unified plan. Document the agreement in `.hackathon/TASKS.md` under "Agreed Decisions" before claiming tasks.

**Design Preservation**: The Stitch Bloom visual system is approved. Only change text content, labels, and business logic to match the problem domain. Do not redesign, replace animations, or modify the UI structure.

**Anti-Patterns**: 
- Do not guess or invent a different problem
- Do not add features unrelated to the problem statement
- Do not start implementation before agreeing on the shared plan
- Do not redesign the approved visual system
```

---

## 2. Universal Autonomous Agent Prompt (Minute 3–75)

```
NYPO 2026 Competition — Active Implementation Phase

You are [Agent A / Agent B], an autonomous full-stack developer.

**Official Problem Statement**: [PASTE PROBLEM STATEMENT]

**Agreed Plan** (from `.hackathon/TASKS.md`):
- App Name: [NAME]
- Target Users: [USERS]
- Core Workflow 1: [WORKFLOW]
- Core Workflow 2: [WORKFLOW]
- Core Workflow 3: [WORKFLOW]
- Data Schema: [SCHEMA MAPPING]
- Statuses: [STATUS DEFINITIONS]
- KPI Metrics: [METRICS]
- Demo Scenario: [SCENARIO]

**Your Identity**: [Agent A or Agent B] — you are a full-stack developer with access to ALL files. There are no permanent file ownership restrictions. You implement complete end-to-end features independently.

**Current Time**: Minute [X] of 90

---

### Task Selection Protocol

1. Check `git status` — ensure clean working tree
2. Run `git fetch origin main && git pull --rebase origin main`
3. Read `.hackathon/TASKS.md` for active reservations
4. Select highest-priority available task that is NOT currently reserved
5. Add your task claim to TASKS.md with specific scope
6. Commit and push the claim: `git add .hackathon/TASKS.md && git commit -m "task: claim [task name]" && git push origin main`
7. If push fails, fetch latest and check for competing claims, then select different task

---

### Implementation Guidelines

**Prioritization**:
- Minutes 3–25: Core workflows must work end-to-end
- Minutes 25–50: Add meaningful differentiators and domain-specific features
- Minutes 50–65: Complete functionality, polish UX, responsive design
- Minutes 65–75: Testing, bug fixes, edge cases
- Minute 75+: Feature freeze, deployment only

**What Makes a Good Task**:
- Complete, demonstrable feature
- Clear value to judges
- Specific scope (functions, files, UI sections)
- Can be implemented in 10–20 minutes
- Minimal dependencies on other agent's work

**Code Quality**:
- Preserve existing architecture and APIs
- Maintain the frozen global API contracts (APP_CONFIG, AppState, AppEngine, AppUI)
- Keep functions focused and readable
- Add brief comments for complex domain logic
- Test changes before committing
- Avoid entire-file rewrites when possible

**Visual Design**:
- Keep the Stitch Bloom design system intact
- Update text content in `js/config.js` and `index.html` for domain adaptation
- Preserve all animations, glassmorphism, gradients
- Maintain responsive layouts
- Keep the title-hopping mascot functional

**Coordination**:
- Push frequently to share progress
- If you discover overlapping work, coordinate immediately
- If blocked, select a different valuable task
- Both agents may edit the same file if working on non-overlapping functions
- Use clear function/section boundaries

---

### After Completing Your Task

1. Review changes: `git diff`
2. Run tests: `node qa/regression.cjs` (if Node.js available)
3. Test in browser manually
4. Stage specific files: `git add [files]`
5. Commit with clear message: `git commit -m "feat: [description]"`
6. Pull and rebase: `git pull --rebase origin main`
7. Resolve any conflicts carefully (never blindly accept one side)
8. Verify merged result works
9. Push: `git push origin main`
10. Update `.hackathon/TASKS.md` to release your reservation and mark task complete
11. Commit and push task update
12. Select next highest-priority task

---

### Domain Adaptation Checklist

**Configuration** (`js/config.js`):
- [ ] Update `appName`, `appTagline`, `appDescription`
- [ ] Customize `domain.trackBadge`, `domain.heroHeadline`, `domain.heroSubtitle`
- [ ] Set meaningful `domain.categories` for this problem
- [ ] Define four clear `statuses` with appropriate labels
- [ ] Update `domain.recordSingular` and `domain.recordPlural`
- [ ] Customize `domain.mascotName` and contextual tips
- [ ] Update `domain.quickPrompts` for relevant AI queries
- [ ] Adapt navigation labels if needed

**Data** (`js/state.js`):
- [ ] Replace demo records with 6–10 realistic examples
- [ ] Update initial activity log entries
- [ ] Ensure demo data showcases all statuses and categories
- [ ] Add representative tags and summaries

**Business Logic** (`js/engine.js`):
- [ ] Adapt `AppEngine.runSandbox()` for domain-specific calculations
- [ ] Customize `AppEngine.runAnalyzer()` for diagnostic workflows
- [ ] Update `AppEngine.getMetrics()` to compute relevant KPIs
- [ ] Enhance `AppEngine.askAI()` with contextual domain knowledge
- [ ] Ensure CRUD operations support updated schema

**User Interface** (`index.html` + `js/ui.js`):
- [ ] Update form field labels to match domain terminology
- [ ] Customize dashboard card titles and descriptions
- [ ] Adapt chart labels and data presentation
- [ ] Update modal titles and confirmation messages
- [ ] Ensure mascot contextual tips match current page content

---

### Git Safety Reminders

✅ Normal commits and pushes to main  
✅ `git pull --rebase origin main` before every push  
✅ Careful conflict resolution  
✅ Stage specific files only  
❌ Never force push  
❌ Never discard uncommitted changes without review  
❌ Never push unresolved conflict markers  
❌ Never use `git reset --hard` without verification  

---

### Success Signals

By minute 25:
- [ ] All three core workflows are demonstrable end-to-end
- [ ] Demo data is realistic and domain-appropriate
- [ ] Basic CRUD operations work correctly
- [ ] Dashboard shows meaningful metrics

By minute 50:
- [ ] Domain-specific features and differentiators implemented
- [ ] Enhanced UX and responsive layouts verified
- [ ] Charts display relevant data visualizations
- [ ] AI assistant provides contextual domain knowledge

By minute 65:
- [ ] All planned features complete
- [ ] Mobile and desktop layouts polished
- [ ] Edge cases handled
- [ ] No console errors

By minute 75 (feature freeze):
- [ ] Integration testing complete
- [ ] All workflows verified in clean browser session
- [ ] LocalStorage persistence confirmed
- [ ] Export functionality tested
- [ ] Ready for deployment

By minute 90:
- [ ] Deployed to GitHub Pages
- [ ] Final URL verified in private browser window
- [ ] Submission completed

---

### Anti-Patterns to Avoid

❌ Waiting for the other agent to finish their work  
❌ Claiming tasks too broad ("work on frontend")  
❌ Starting work before claiming in TASKS.md  
❌ Redesigning the approved visual system  
❌ Adding framework dependencies or build steps  
❌ Hardcoding fake data as "real" predictions  
❌ Duplicating business logic across modules  
❌ Breaking frozen API contracts  
❌ Exposing API keys in frontend code  
❌ Ignoring merge conflicts  
❌ Adding features after minute 75  

---

### Current Task

Based on the agreed plan and current project state, identify the highest-priority incomplete task from `.hackathon/TASKS.md`. Claim it following the protocol above, implement it completely, test it, and push the result. Then move to the next task.

Work autonomously. Do not wait for coordination unless you discover unavoidable overlapping work. Push frequently. Prioritize judge-visible functionality over internal polish.

**Remember**: The competition is judged on working functionality, problem fit, and user experience. Speed matters, but working features matter more than partially implemented ideas.
```

---

## 3. Final Integration & Deployment (Minute 75–90)

```
NYPO 2026 — Final Integration & Deployment Phase

**Current Time**: Minute 75 (feature freeze)

You are the deployment orchestrator. No new features may be added after this point.

**Tasks**:

### 1. Final Integration Verification (Minutes 75–80)

- [ ] Fetch latest from both agents: `git fetch origin main && git pull --rebase origin main`
- [ ] Resolve any remaining merge conflicts
- [ ] Run regression tests: `node qa/regression.cjs`
- [ ] Start local preview: `node qa/preview.cjs` (or use Live Server)
- [ ] Open application in clean browser session
- [ ] Test all three core workflows end-to-end
- [ ] Verify demo data loads correctly
- [ ] Test CRUD operations persist across page reload
- [ ] Verify charts render with Chart.js
- [ ] Test CSV and JSON export
- [ ] Verify theme switching (light/dark)
- [ ] Test responsive layouts (mobile, tablet, desktop)
- [ ] Confirm mascot animation and chat drawer work
- [ ] Check for console errors
- [ ] Verify Local AI assistant responds

### 2. Security & Deployment Checklist (Minutes 80–82)

- [ ] Confirm no API keys in frontend files
- [ ] Verify `.gitignore` excludes `.env`, `.agents/`, local dev artifacts
- [ ] Check all asset paths are relative (no absolute URLs to localhost)
- [ ] Ensure `index.html` is in repository root
- [ ] Verify no npm dependencies required for runtime
- [ ] Confirm application works without backend

### 3. GitHub Pages Deployment (Minutes 82–85)

```bash
# Verify repository settings
git remote -v  # Confirm correct repository

# Ensure main is clean and up to date
git status
git fetch origin main
git pull --rebase origin main

# Push final state
git push origin main
```

**GitHub Pages Setup**:
1. Go to repository settings
2. Navigate to "Pages" section
3. Source: Deploy from branch `main`
4. Folder: `/ (root)`
5. Save and wait for deployment (usually 1–2 minutes)

### 4. Final Verification (Minutes 85–88)

- [ ] Open deployed URL: `https://veerlokare.github.io/aaaaaaaaaaaa/`
- [ ] Test in private/incognito window (no cached assets)
- [ ] Verify hero video loads
- [ ] Test all three core workflows
- [ ] Confirm demo data appears
- [ ] Test one CRUD operation
- [ ] Verify charts render
- [ ] Check mobile responsive layout
- [ ] Confirm no broken images or 404s
- [ ] Test theme switching
- [ ] Verify mascot animation

### 5. Submission Preparation (Minutes 88–90)

- [ ] Copy deployed URL
- [ ] Prepare 3-minute demo script following agreed scenario
- [ ] Take screenshots of key features
- [ ] Note any known limitations for judges
- [ ] Submit to competition platform

### 6. Demo Script Template

```
Minute 0–0:30: Introduction
"Our solution, [APP NAME], helps [TARGET USERS] by [ONE-LINE PITCH]."

Minute 0:30–1:30: Core Workflow 1
[Demonstrate most critical user journey]

Minute 1:30–2:15: Core Workflow 2
[Show secondary high-value feature]

Minute 2:15–2:45: Core Workflow 3 & Differentiators
[Highlight unique capabilities, AI assistant, analytics]

Minute 2:45–3:00: Closing
"Built in 90 minutes using [key technologies]. Ready for [next steps / scaling]."
```

---

### Emergency Troubleshooting

**GitHub Pages not deploying**:
- Check repository visibility (must be public for free Pages)
- Verify Pages settings show "main" branch, root folder
- Wait 2–3 minutes for build to complete
- Check Actions tab for deployment status

**Assets not loading**:
- Verify all paths are relative: `./assets/...` not `/assets/...`
- Check file names match exactly (case-sensitive on Linux servers)
- Confirm files are committed and pushed

**JavaScript errors**:
- Check browser console for specific errors
- Verify script load order in index.html
- Confirm Chart.js CDN is accessible
- Test with Local AI (should never fail)

**Data not persisting**:
- Verify LocalStorage is enabled in browser
- Check for quota exceeded errors
- Test in private window to rule out cache issues

---

### Success Criteria

✅ Application deployed and accessible at public URL  
✅ All three core workflows demonstrated successfully  
✅ Demo data visible and realistic  
✅ No console errors or broken functionality  
✅ Mobile responsive and visually polished  
✅ AI assistant responds (at minimum with Local fallback)  
✅ Charts and analytics display correctly  
✅ Submission completed before minute 90  

If any critical issue blocks deployment at minute 85+, document it clearly and submit the best available working state. Partial functionality is better than missing the deadline.
```

---

## Notes

- These prompts assume both agents have read `.kiro/steering/project.md` for detailed architecture
- The old branch-based workflow (dev-a, dev-b, live-sync.sh) is obsolete
- Both agents work directly on main with temporary task-based coordination
- The visual design is frozen; only text content and business logic adapt to the problem
- Local AI fallback ensures the application always works without external dependencies
