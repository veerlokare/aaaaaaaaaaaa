# NYPO 2026 Hackathon — Kiro Workspace Instructions

## Competition Context

**Event**: NYPO 2026 Senior Track  
**Duration**: 90 minutes total (75 min implementation, 15 min deployment/submission)  
**Team**: Two autonomous full-stack agents working independently  
**Repository**: Private GitHub (`veerlokare/aaaaaaaaaaaa`)  
**Branch**: Both agents work directly on `main`  
**Deployment**: GitHub Pages (pure HTML/CSS/vanilla JS, no build step)

## Approved Visual Design

This project uses the **Google Stitch Bloom Motion System** with:
- Dark-first design (`#131313` background, `#C8BFFF` lavender, `#C4E43D` lime accent)
- Complete glassmorphism, gradients, and animations
- Hardware-accelerated title-hopping SVG mascot
- Light/dark theme switching
- Original navbar, hero layout, bento cards, charts, modals

**CRITICAL**: The visual design is frozen and approved. Do not redesign, replace assets, modify animations, or simplify the UI. You may change text content and configuration to adapt to the problem statement, but the component structure and visual system remain intact.

## Hero Background Asset

The correct hero background is:
- **Video file**: `assets/videos/hero.mp4` (moved from `assets/images/video-intro-bloom-compressed-updated.mp4`)
- **Element**: HTML5 `<video>` with `autoplay muted loop playsinline`
- **ID**: `heroBackdropImg` (preserved for JavaScript compatibility)

Do not replace this with static images or placeholders.

## Project Architecture

### Technology Stack
- Pure HTML5, CSS3, vanilla JavaScript
- Tailwind CSS (browser CDN)
- Chart.js (CDN with offline fallback)
- No React, no Vite, no npm runtime dependencies
- No backend requirement for basic functionality
- LocalStorage for client-side persistence

### File Structure
```
index.html              # Main single-page application
styles.css              # Complete Stitch design system
assets/
  images/               # Static images (mascot, cards, etc.)
  videos/               # Hero video and motion assets
js/
  config.js             # Centralized configuration and branding
  state.js              # Application state management
  engine.js             # Business logic, CRUD, AI, analytics
  ui.js                 # DOM rendering and event handling
supabase/               # Optional cloud AI proxy (not required)
qa/                     # Development regression tests
.hackathon/             # Shared task coordination
  TASKS.md              # Active task reservations
  CONTRACT.md           # Architecture documentation
  PROMPTS.md            # Competition kickoff templates
.kiro/steering/         # Kiro workspace instructions
```

### Module Responsibilities

**js/config.js**: Application branding, domain labels, navigation, statuses, feature flags, AI configuration  
**js/state.js**: State management, LocalStorage persistence, demo data seeding  
**js/engine.js**: CRUD operations, search/filter/sort, charts, AI assistant, analytics, export  
**js/ui.js**: DOM manipulation, event delegation, Chart.js rendering, mascot animation

All modules expose frozen global APIs (`window.APP_CONFIG`, `window.AppState`, `window.AppEngine`, `window.AppUI`). Do not duplicate business logic across modules.

## Rapid Domain Adaptation

The official problem statement is **not yet released**. The current implementation is domain-neutral.

### Configuration-Driven Customization

Edit `js/config.js` to adapt branding and content:
- Application name, tagline, description
- Hero headline, subtitle, track badge
- Navigation labels and feature names
- Record terminology (singular/plural)
- Categories and status definitions
- KPI labels and chart labels
- Mascot name and contextual tips
- Marquee tag content

### Data Schema Adaptation

The base `Record` schema includes:
```javascript
{
  id, title, category, status, score, latencyMs, 
  throughput, owner, summary, tags, createdAt, updatedAt
}
```

Adapt this schema in `js/state.js` and `js/engine.js` to match the actual problem. Update form fields in `index.html` and rendering logic in `js/ui.js` accordingly.

### Functional Adaptation

Preserve reusable components:
- CRUD operations with LocalStorage persistence
- Search, filter, sort functionality
- Chart.js analytics dashboard
- CSV/JSON export
- Modal dialogs and notifications
- Command palette
- Theme switching
- AI assistant (deterministic local fallback + optional cloud)

Customize domain-specific logic in `js/engine.js`:
- `AppEngine.runSandbox()` for problem-specific calculations
- `AppEngine.runAnalyzer()` for diagnostic workflows
- `AppEngine.getMetrics()` for dashboard KPIs
- `AppEngine.askAI()` contextual responses

## Two-Agent Collaboration Model

### Previous Architecture (OBSOLETE)
❌ Person A owns only frontend files  
❌ Person B owns only backend files  
❌ Separate `dev-a` and `dev-b` branches  
❌ Partner worktrees and `live-sync.sh`  
❌ Permanent file ownership restrictions

### Current Architecture (ACTIVE)
✅ Both agents are full-stack developers  
✅ Both agents work directly on `main`  
✅ Both agents may edit any application file  
✅ Both agents implement complete end-to-end features  
✅ Temporary task-based coordination instead of permanent file ownership

### Task Coordination Workflow

1. **Before starting work**:
   - Run `git fetch origin main`
   - Check `git status` (ensure clean working tree)
   - Pull latest changes: `git pull --rebase origin main`
   - Read `.hackathon/TASKS.md` for active reservations
   - Claim an available task by updating TASKS.md
   - Commit and push the claim: `git add .hackathon/TASKS.md && git commit -m "task: claim [task name]" && git push origin main`

2. **During implementation**:
   - Make focused, incremental changes
   - Avoid entire-file rewrites when possible
   - Preserve functionality from the other agent
   - Do not perform background pulls while actively editing

3. **After completing work**:
   - Review the diff: `git diff`
   - Run relevant tests: `node qa/regression.cjs`
   - Stage changes: `git add [specific files]`
   - Commit with descriptive message
   - Pull and rebase: `git pull --rebase origin main`
   - Resolve conflicts carefully (never blindly accept one side)
   - Verify merged result still works
   - Push: `git push origin main`
   - Release task reservation in TASKS.md

4. **If a push is rejected**:
   - Fetch latest: `git fetch origin main`
   - Review competing changes
   - Integrate safely: `git pull --rebase origin main`
   - Re-verify tests
   - Retry push

### Conflict Prevention
- Prefer claiming separate complete features over splitting files
- Both agents may edit the same file if working on non-overlapping functions
- Use clear function/section boundaries
- If overlapping work is discovered, coordinate before modifying shared code
- If blocked, immediately select another valuable task

### Git Safety Rules
- ✅ Normal commits and pushes to main
- ✅ Pull with rebase to maintain linear history
- ✅ Careful conflict resolution
- ❌ Never force push
- ❌ Never use `git reset --hard` without verification
- ❌ Never discard uncommitted changes without review
- ❌ Never push unresolved conflict markers

## Competition Timeline (90 minutes)

**Minutes 0–3**: Receive problem statement, agree on interpretation, target users, shared MVP, data schema  
**Minutes 3–25**: Implement core workflows (CRUD, primary feature functionality)  
**Minutes 25–50**: Add differentiators (domain-specific algorithms, enhanced UX, meaningful features)  
**Minutes 50–65**: Complete functionality, polish UI, improve responsiveness  
**Minutes 65–75**: Integrated testing, final polish, bug fixes  
**Minute 75**: Feature freeze (no new features after this point)  
**Minutes 75–90**: Final verification, GitHub Pages deployment, submission preparation

## AI Infrastructure

### Local Assistant (Always Available)
The application includes a deterministic local AI fallback in `AppEngine.askAI()`. This works offline and requires no credentials.

### Optional Cloud AI
- **Groq** and **Gemini** support via Supabase Edge Function proxy
- Configuration in `js/config.js`
- Server-side API keys stored securely (never in frontend)
- Request limits and timeout handling included
- Usage tracking prepared in `supabase/ai-budget.sql`

Do not expose API keys in frontend code. The Local Assistant must remain functional without external configuration.

## GitHub Pages Deployment Requirements

- ✅ Root-level `index.html`
- ✅ Relative resource paths
- ✅ No build process
- ✅ No npm dependencies in runtime
- ✅ Works in GitHub Pages repository subpath
- ✅ Functional demo data on first visit
- ✅ No credential login screen
- ❌ No exposed secrets

Development tools (Node.js regression tests, local preview server) are allowed but not required for deployment.

## Security Constraints

- Never commit API keys, tokens, or credentials
- Keep `.env` files in `.gitignore`
- Use Supabase proxy for cloud AI (keeps keys server-side)
- No sensitive data in LocalStorage
- Safe text rendering (`textContent`, not `innerHTML` for user input)

## Verification Before Competition

Before the problem statement is released:
1. Run regression tests: `node qa/regression.cjs`
2. Verify local preview works: `node qa/preview.cjs`
3. Check all asset paths are correct
4. Confirm hero video loads properly
5. Test CRUD operations persist across page reload
6. Verify theme switching works
7. Test mobile responsive layouts
8. Confirm Local AI assistant responds
9. Verify CSV/JSON export functionality
10. Check chart rendering with Chart.js

## Kiro-Specific Execution Guidance

### During Boilerplate Optimization
- Remove obsolete branch-based collaboration files
- Clean up redundant STATE files
- Reorganize assets into logical structure
- Make configuration more centralized
- Preserve all working functionality
- Maintain visual design integrity
- Update all documentation for shared-main workflow

### During Competition
- Read `.hackathon/TASKS.md` before claiming work
- Implement complete features end-to-end
- Work autonomously without waiting for the other agent
- Push frequently to share progress
- Coordinate when discovering overlapping work
- Prioritize judge-facing workflows over internal polish
- Maintain code quality under time pressure

### Code Quality Standards
- Keep functions focused and readable
- Use meaningful variable names
- Add brief comments for complex logic
- Maintain consistent formatting
- Preserve existing code style
- Write defensive code (handle edge cases)
- Test changes before committing

## Common Pitfalls to Avoid

❌ Redesigning the approved UI  
❌ Replacing working components unnecessarily  
❌ Adding framework dependencies (React, Vue, etc.)  
❌ Requiring a build process for deployment  
❌ Hardcoding new domain assumptions before the problem statement  
❌ Duplicating business logic across modules  
❌ Breaking the frozen global API contracts  
❌ Exposing API keys in frontend code  
❌ Force pushing to main  
❌ Waiting for the other agent to complete their work  
❌ Claiming overlapping tasks without coordination  
❌ Ignoring merge conflicts or blindly accepting one side  

## Success Criteria

✅ Clean, understandable project structure  
✅ Domain-neutral and rapidly adaptable  
✅ All original visual design preserved  
✅ Both agents can work simultaneously without conflicts  
✅ Complete end-to-end functionality demonstrable  
✅ Works perfectly on GitHub Pages  
✅ No secrets exposed  
✅ Regression tests passing  
✅ Local AI fallback always functional  
✅ Mobile responsive and accessible  
✅ Ready for 90-minute competition execution
