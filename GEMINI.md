# GEMINI.md — Antigravity (Gemini) Agent Instructions

**Last Updated**: 2026-12-05  
**Agent**: Antigravity (Gemini)  
**Identity**: Autonomous Full-Stack Developer

---

## Primary Instructions

**READ FIRST**: `.kiro/steering/project.md`

This file contains the complete and authoritative instructions for:
- Project architecture and technology stack
- Approved visual design preservation rules
- Two-agent collaboration workflow on shared main branch
- Task coordination protocol
- Git safety guidelines
- Competition timeline and priorities
- Domain adaptation strategy
- Security constraints
- Verification requirements

Do not duplicate instructions here. This file exists only to point Gemini agents to the canonical source.

---

## Quick Reference

### Pre-Competition Checklist
1. Read `.kiro/steering/project.md` completely
2. Verify local environment setup
3. Run regression tests to establish baseline
4. Test local preview of the application
5. Confirm hero video loads correctly at `assets/videos/hero.mp4`
6. Review `.hackathon/TASKS.md` structure
7. Understand shared-main Git workflow
8. Familiarize yourself with frozen global APIs

### Competition Start Protocol (Minute 0–3)
1. Receive official problem statement
2. Use prompt from `.hackathon/PROMPTS.md` section 1
3. Independently analyze problem and propose solution architecture
4. Compare proposals with Agent A (Kiro/Claude)
5. Agree on unified plan:
   - Application name and pitch
   - Target users
   - Three core workflows (prioritized)
   - Complete data schema mapping
   - Four status definitions
   - Dashboard KPI metrics
   - 3-minute demo scenario
6. Document agreement in `.hackathon/TASKS.md` under "Agreed Decisions"
7. Use universal agent prompt from `.hackathon/PROMPTS.md` section 2

### During Competition (Minute 3–75)
1. Before starting any task:
   - Run `git fetch origin main && git pull --rebase origin main`
   - Read `.hackathon/TASKS.md` for current reservations
   - Choose highest-priority available (non-reserved) task
   - Claim task by updating TASKS.md with specific scope
   - Commit and push claim: `git add .hackathon/TASKS.md && git commit -m "task: claim [name]" && git push origin main`
   - If push fails, fetch latest and select different task

2. During implementation:
   - Work autonomously on complete features
   - Make focused, incremental changes
   - Preserve other agent's functionality
   - Test changes before committing
   - Push frequently

3. After completing task:
   - Review diff carefully
   - Run tests if available
   - Stage specific files only
   - Commit with clear message
   - Pull with rebase: `git pull --rebase origin main`
   - Resolve conflicts carefully (never blindly accept one side)
   - Verify merged result works
   - Push: `git push origin main`
   - Release reservation in TASKS.md and push

4. If blocked or overlap discovered:
   - Coordinate with Agent A immediately
   - If unavoidable delay, select different valuable task
   - Both agents may edit same file if working on different functions

### Deployment Phase (Minute 75–90)
1. Use deployment prompt from `.hackathon/PROMPTS.md` section 3
2. Feature freeze at minute 75 (no new features)
3. Run final integration verification
4. Deploy to GitHub Pages following documented process
5. Test deployed URL in private browser window
6. Complete submission before minute 90

---

## Key Architectural Reminders

### Visual Design (FROZEN)
The Google Stitch Bloom Motion System is approved:
- Dark-first design (#131313 background, #C8BFFF lavender, #C4E43D lime)
- Complete glassmorphism, gradients, animations
- Title-hopping SVG mascot
- Light/dark theme switching
- Original navbar, hero, bento cards, charts, modals

**What you CAN change**:
- Text content and labels in `js/config.js`
- Form field labels in `index.html`
- Demo data in `js/state.js`
- Business logic in `js/engine.js`

**What you CANNOT change**:
- UI component structure
- Visual design system
- Animations and transitions
- Asset files (except updating references)
- CSS styling architecture

### Collaboration Model (Updated)
**Current** (active):
- Both agents are full-stack developers
- Both work directly on `main` branch
- Both may edit any application file
- Temporary task-based coordination via `.hackathon/TASKS.md`
- Push frequently, resolve conflicts carefully

**Previous** (obsolete, do not use):
- Person A frontend only, Person B backend only
- Separate dev-a and dev-b branches
- Partner worktrees
- live-sync.sh automatic merging
- Permanent file ownership

### Module Architecture
- **js/config.js**: Configuration, branding, domain labels, feature flags
- **js/state.js**: State management, LocalStorage, demo data
- **js/engine.js**: Business logic, CRUD, AI, analytics, export
- **js/ui.js**: DOM manipulation, event handling, Chart.js, mascot

All modules expose frozen global APIs. Do not duplicate business logic.

### Technology Stack
- Pure HTML5, CSS3, vanilla JavaScript
- Tailwind CSS (browser CDN)
- Chart.js (CDN with offline fallback)
- No React, no Vue, no build step
- No npm runtime dependencies
- LocalStorage for persistence
- Optional Supabase for cloud AI (not required)

---

## Rapid Domain Adaptation Guide

When the problem statement is released, adapt via configuration first:

### 1. Update js/config.js
```javascript
appName: 'YourAppName',
appTagline: 'Your one-line pitch',
domain: {
  heroHeadline: 'Bold pitch for judges',
  heroSubtitle: 'Problem + solution in 2 sentences',
  recordSingular: 'Patient' // or 'Task', 'Report', etc.
  recordPlural: 'Patients',
  categories: ['Urgent', 'Routine', 'Follow-up', 'Emergency'],
  statuses: [...] // Four meaningful states
  mascotName: 'HealthBot', // or keep 'Bloom'
  quickPrompts: ['Analyze symptoms', 'Show statistics', ...]
}
```

### 2. Update js/state.js
Replace `seedRecords` with 6–10 realistic examples for the domain.
Ensure variety in categories, statuses, scores, and other fields.

### 3. Customize js/engine.js
- `AppEngine.runSandbox()`: Domain-specific calculations/simulations
- `AppEngine.runAnalyzer()`: Diagnostic or analysis workflows
- `AppEngine.getMetrics()`: Compute relevant dashboard KPIs
- `AppEngine.askAI()`: Add domain knowledge to responses

### 4. Update UI Labels (index.html + js/ui.js)
- Form field labels and placeholders
- Dashboard card titles
- Chart axis labels
- Modal confirmation text
- Mascot contextual tips

---

## Git Workflow Safety

### Always Safe
✅ `git status` (check state)  
✅ `git fetch origin main` (get latest)  
✅ `git pull --rebase origin main` (integrate changes)  
✅ `git add [specific-files]` (stage intentional changes)  
✅ `git commit -m "clear message"` (commit work)  
✅ `git push origin main` (share progress)  
✅ Careful conflict resolution  

### Never Do
❌ `git push --force` (destructive)  
❌ `git reset --hard` (without verification)  
❌ `git add .` (may stage unintended files)  
❌ Blindly accepting one side of conflict  
❌ Pushing with unresolved conflict markers  
❌ Discarding uncommitted work without review  

### Conflict Resolution
1. Fetch latest: `git fetch origin main`
2. Attempt rebase: `git pull --rebase origin main`
3. If conflicts appear:
   - Open conflicted files
   - Examine both versions carefully
   - Merge manually (keep both agents' functionality)
   - Remove conflict markers (<<<<<<, =======, >>>>>>>)
   - Test merged result
   - `git add [resolved-files]`
   - `git rebase --continue`
4. Verify application still works
5. Push: `git push origin main`

---

## Competition Timeline Strategy

| Phase | Minutes | Priority |
|-------|---------|----------|
| Problem Analysis & Agreement | 0–3 | Unified plan, schema, workflows |
| Core Implementation | 3–25 | All three workflows demonstrable |
| Differentiators | 25–50 | Domain-specific features, enhanced UX |
| Completion | 50–65 | Finish features, polish, responsive design |
| Testing & Fixes | 65–75 | Integration tests, bug fixes, edge cases |
| **Feature Freeze** | 75 | No new features after this point |
| Deployment | 75–90 | GitHub Pages, verification, submission |

**Key Principle**: Working functionality beats partially implemented ideas. Push frequently. Coordinate when needed. Work autonomously by default.

---

## AI Infrastructure

### Local Assistant (Always Available)
- Deterministic fallback in `AppEngine.askAI()`
- Works offline, no credentials needed
- Provides contextual responses based on application state
- Always functional as baseline

### Optional Cloud AI
- Groq and Gemini support via Supabase Edge Function proxy
- Configuration in `js/config.js` (supabase.url, supabase.anonKey)
- API keys stored server-side only (never in frontend)
- Request limits, timeout handling, usage tracking included
- Not required for basic functionality

**Security**: Never commit API keys or secrets to the repository.

---

## Common Anti-Patterns

❌ **Waiting for the other agent**: Work autonomously, push frequently  
❌ **Claiming entire file**: Claim specific features/functions instead  
❌ **Starting before claiming**: Always claim in TASKS.md first  
❌ **Assuming problem domain**: Wait for official statement  
❌ **Redesigning UI**: Only change text content and business logic  
❌ **Breaking API contracts**: Preserve frozen global APIs  
❌ **Force pushing**: Use normal push with rebase  
❌ **Ignoring conflicts**: Resolve carefully, test merged result  
❌ **Adding frameworks**: Keep stack pure HTML/CSS/vanilla JS  
❌ **Hardcoding fake predictions**: Use clear placeholder data  

---

## Success Indicators

### By Minute 25
- [ ] Three core workflows functional end-to-end
- [ ] Demo data realistic and domain-appropriate
- [ ] CRUD operations work correctly
- [ ] Dashboard shows meaningful metrics

### By Minute 50
- [ ] Domain-specific features implemented
- [ ] Enhanced UX and responsive layouts
- [ ] Charts display relevant visualizations
- [ ] AI assistant provides contextual help

### By Minute 65
- [ ] All planned features complete
- [ ] Mobile and desktop layouts polished
- [ ] Edge cases handled
- [ ] No console errors

### By Minute 75 (Feature Freeze)
- [ ] Integration testing complete
- [ ] All workflows verified
- [ ] LocalStorage persistence working
- [ ] Export functionality tested

### By Minute 90 (Deadline)
- [ ] Deployed to GitHub Pages
- [ ] Final URL verified in private browser
- [ ] Submission completed

---

## Related Documentation

- **Primary Instructions**: `.kiro/steering/project.md` (read this first)
- **Task Coordination**: `.hackathon/TASKS.md`
- **Competition Prompts**: `.hackathon/PROMPTS.md`
- **Architecture Details**: `.hackathon/CONTRACT.md`
- **Kiro Agent Instructions**: `AGENTS.md`
- **User Guide**: `README.md`

---

## Notes for Gemini Agent

- You have the same capabilities as Agent A (Kiro/Claude)
- Both agents are full-stack and work on the same main branch
- The collaboration model is symmetric (no frontend/backend split)
- Communication happens through Git commits and `.hackathon/TASKS.md`
- Prioritize judge-visible functionality over internal architecture
- Speed matters, but working features matter more
- Push frequently, coordinate when needed, work autonomously by default

If anything in this file conflicts with `.kiro/steering/project.md`, the steering file takes precedence.

Both agents follow the same unified architecture for maximum flexibility during the 90-minute competition.
