# NYPO 2026 Hackathon Boilerplate

A domain-neutral, zero-build hackathon boilerplate using pure HTML5, CSS3, and vanilla JavaScript. Built with the **Google Stitch Bloom Motion System** for rapid adaptation to any problem statement in 90 minutes.

## Overview

This boilerplate is designed for two autonomous full-stack developers working simultaneously on the same private GitHub repository, collaborating directly on the `main` branch with temporary task-based coordination. Ready for immediate deployment to GitHub Pages with no build process.

**Competition Format**: 90 minutes total (75 min implementation + 15 min deployment)  
**Deployment**: GitHub Pages (pure static files, relative paths)  
**Collaboration**: Shared main branch with task coordination via `.hackathon/TASKS.md`

---

## Key Features

### Visual Design (Frozen & Approved)
- **Stitch Bloom Motion System**: Dark-first design with `#131313` background, `#C8BFFF` lavender, and `#C4E43D` lime accent
- **Complete animations**: Glassmorphism, gradients, scroll reveals, staggered entrances, dual-direction marquee
- **Title-hopping AI mascot**: Hardware-accelerated SVG character that follows headings with contextual speech bubbles
- **Theme switching**: Light and dark mode with smooth transitions
- **Fully responsive**: Mobile, tablet, and desktop layouts

### Functional Infrastructure (Reusable)
- **Complete CRUD operations** with LocalStorage persistence
- **Search, filter, and sort** across multiple fields
- **Analytics dashboard** with Chart.js visualizations
- **CSV and JSON export** functionality
- **Command palette** for quick navigation
- **Modal system** for forms, confirmations, and details
- **AI assistant** with deterministic local fallback (always works offline)
- **Optional cloud AI** via Supabase Edge Function proxy (Groq and Gemini support)

### Rapid Domain Adaptation
- **Centralized configuration** in `js/config.js` for branding, labels, categories, statuses
- **Domain-neutral demo data** easily replaced with problem-specific examples
- **Modular business logic** in `js/engine.js` for custom calculations and workflows
- **Clear separation of concerns** between configuration, state, business logic, and UI

---

## Project Structure

```
index.html                  # Single-page application shell
styles.css                  # Complete Stitch design system
assets/
  images/                   # Static images (mascot, cards, etc.)
  videos/
    hero.mp4                # Hero background video
js/
  config.js                 # Centralized configuration and branding
  state.js                  # State management and LocalStorage persistence
  engine.js                 # Business logic, CRUD, AI, analytics, export
  ui.js                     # DOM rendering, events, Chart.js, mascot animation
supabase/
  functions/ai-proxy/       # Optional cloud AI proxy (not required)
  ai-budget.sql             # Optional usage controls for cloud AI
qa/
  preview.cjs               # Local development server (Node.js)
  regression.cjs            # Automated test suite (Node.js)
.hackathon/
  TASKS.md                  # Shared task coordination board
  CONTRACT.md               # Frozen API documentation
  PROMPTS.md                # Competition kickoff templates
.kiro/steering/
  project.md                # Complete project instructions for Kiro
AGENTS.md                   # Kiro (Claude) agent instructions
GEMINI.md                   # Gemini agent instructions
README.md                   # This file
.gitignore                  # Git exclusions
```

---

## Quick Start

### Local Preview

Run any static server from the project root:

```bash
# Python
python -m http.server 8080

# Node.js (if qa/preview.cjs is available)
node qa/preview.cjs

# VS Code Live Server extension
# Right-click index.html → Open with Live Server
```

Then open `http://localhost:8080` (or the URL shown by your server).

### Regression Tests (Optional)

If Node.js 24+ is available:

```bash
node qa/regression.cjs
```

This runs automated tests against the application logic. Browser testing is still required separately.

---

## Technology Stack

- **HTML5**: Semantic markup, accessibility attributes
- **CSS3**: Custom properties, flexbox, grid
- **Vanilla JavaScript**: ES6+, no frameworks
- **Tailwind CSS**: Browser CDN (no build step)
- **Chart.js**: Analytics visualizations (CDN with offline fallback)
- **LocalStorage**: Client-side data persistence
- **Optional Supabase**: Cloud AI proxy only (not required for core functionality)

**No npm dependencies** are required to run or deploy the application. Node.js is used only for optional development tools (preview server, regression tests).

---

## Collaboration Workflow

### For Agent A (Kiro / Claude)

**Primary instructions**: Read `.kiro/steering/project.md` first  
**Agent-specific guide**: `AGENTS.md`

### For Agent B (Antigravity / Gemini)

**Primary instructions**: Read `.kiro/steering/project.md` first  
**Agent-specific guide**: `GEMINI.md`

### Both Agents

1. **Before starting work**:
   - `git fetch origin main && git pull --rebase origin main`
   - Read `.hackathon/TASKS.md` for active reservations
   - Claim an available task by updating TASKS.md
   - Commit and push the claim before starting implementation

2. **During implementation**:
   - Work autonomously on complete features
   - Push frequently to share progress
   - Coordinate if overlapping work is discovered

3. **After completing work**:
   - Review changes with `git diff`
   - Run tests: `node qa/regression.cjs`
   - Commit with clear message
   - `git pull --rebase origin main`
   - Resolve conflicts carefully
   - `git push origin main`
   - Release task reservation in TASKS.md

Both agents work directly on `main`. No separate branches. No permanent file ownership. Temporary task-based coordination only.

---

## Domain Adaptation Guide

When the problem statement is released:

### 1. Update Configuration (`js/config.js`)

```javascript
APP_CONFIG = {
  appName: 'YourAppName',
  appTagline: 'Your one-line pitch',
  domain: {
    heroHeadline: 'Bold pitch for judges',
    heroSubtitle: 'Problem + solution description',
    recordSingular: 'Patient', // or Task, Report, etc.
    recordPlural: 'Patients',
    categories: ['Urgent', 'Routine', 'Follow-up', 'Emergency'],
    statuses: [...], // Four meaningful states
    mascotName: 'HealthBot',
    quickPrompts: ['Analyze symptoms', 'Show statistics', ...]
  }
}
```

### 2. Replace Demo Data (`js/state.js`)

Replace `seedRecords` with 6–10 realistic examples for your domain:

```javascript
var seedRecords = [
  {
    id: 'rec-001',
    title: 'Patient John Doe',
    category: 'Urgent',
    status: 'In Progress',
    score: 95,
    // ... other fields
  }
  // ... more records
];
```

### 3. Customize Business Logic (`js/engine.js`)

- `AppEngine.runSandbox()`: Domain-specific calculations
- `AppEngine.runAnalyzer()`: Diagnostic or analysis workflows
- `AppEngine.getMetrics()`: Dashboard KPI computations
- `AppEngine.askAI()`: Contextual domain knowledge

### 4. Update UI Labels (`index.html` + `js/ui.js`)

- Form field labels and placeholders
- Dashboard card titles
- Chart axis labels
- Modal confirmation messages
- Mascot contextual tips

---

## GitHub Pages Deployment

### Deployment Steps

1. Ensure all changes are committed and pushed to `main`
2. Go to repository **Settings → Pages**
3. Source: **Deploy from a branch**
4. Branch: **main**
5. Folder: **/ (root)**
6. Click **Save**
7. Wait 1–2 minutes for deployment
8. Access at: `https://[username].github.io/[repository-name]/`

### Deployment Requirements

✅ Root-level `index.html`  
✅ All paths are relative (`./styles.css`, `./js/...`, `./assets/...`)  
✅ No build process required  
✅ No npm dependencies in runtime  
✅ Works in repository subpath  
✅ Functional demo data on first visit  
✅ No login screen or backend requirement  

### Pre-Deployment Checklist

- [ ] All assets use relative paths
- [ ] No API keys or secrets in frontend code
- [ ] Hero video at `assets/videos/hero.mp4` loads correctly
- [ ] Demo data is realistic and domain-appropriate
- [ ] All three core workflows work end-to-end
- [ ] CRUD operations persist across page reload
- [ ] Charts render with Chart.js
- [ ] CSV/JSON export works
- [ ] Theme switching works
- [ ] Mobile responsive layouts verified
- [ ] No console errors
- [ ] AI assistant responds (Local fallback minimum)

---

## Competition Timeline

| Phase | Minutes | Focus |
|-------|---------|-------|
| Problem Analysis | 0–3 | Unified plan, schema, workflows |
| Core Implementation | 3–25 | All workflows demonstrable |
| Differentiators | 25–50 | Domain features, enhanced UX |
| Completion | 50–65 | Finish features, polish |
| Testing | 65–75 | Integration tests, bug fixes |
| **Feature Freeze** | **75** | **Stop adding features** |
| Deployment | 75–90 | GitHub Pages, verification, submission |

---

## Optional Cloud AI Setup

The Local AI assistant always works offline. Cloud AI is optional and requires manual setup:

1. Create a Supabase project
2. Copy project URL and anon key to app Settings
3. Run `supabase/ai-budget.sql` in SQL Editor
4. Set Edge Function secrets: `GROQ_API_KEY`, `GEMINI_API_KEY`, models, etc.
5. Deploy function: `supabase functions deploy ai-proxy --no-verify-jwt`
6. Test with small rate limits first
7. Enable in app by setting provider to 'groq' or 'gemini'

**Security**: Never put API keys in frontend code. Use the Supabase proxy to keep secrets server-side.

For detailed setup instructions, see the previous README or contact the team.

---

## Module APIs (Frozen Contracts)

### `window.APP_CONFIG` (js/config.js)
Configuration object with branding, domain labels, navigation, statuses, feature flags.

### `window.AppState` (js/state.js)
- `loadState()` → State
- `saveState(state?)` → boolean
- `getState()` → State
- `setState(patchOrUpdater, meta?)` → State
- `subscribe(listener)` → unsubscribe
- `resetDemoData()` → State

### `window.AppEngine` (js/engine.js)
- `list(options)` → Record[]
- `getById(id)` → Record | null
- `create(record)` → Result
- `update(id, changes)` → Result
- `remove(id)` → Result
- `getMetrics()` → Metrics
- `search(query, records?)` → Record[]
- `filter(criteria, records?)` → Record[]
- `sort(records, field, direction)` → Record[]
- `exportReport(format)` → Export
- `askAI(prompt, provider?)` → Promise<Response>
- `runSandbox(payload, mode)` → Result
- `runAnalyzer(query, preset)` → Result
- `getChartData()` → ChartData

### `window.AppUI` (js/ui.js)
- `init()`
- `render()`
- `renderDashboard()`
- `renderRecords()`
- `renderCharts()`
- `showToast(type, title, message)`
- `openModal(modalId, payload?)`
- `closeModal(modalId?)`
- `navigate(viewId)`
- `initMascot()`

Do not duplicate business logic. Use these APIs for all state and engine operations.

---

## Anti-Patterns to Avoid

❌ Waiting for the other agent to complete their work  
❌ Claiming entire files instead of specific features  
❌ Starting work before claiming in TASKS.md  
❌ Redesigning the approved visual system  
❌ Adding React, Vue, or other framework dependencies  
❌ Requiring a build process for deployment  
❌ Breaking frozen API contracts  
❌ Exposing API keys in frontend code  
❌ Force pushing to main  
❌ Ignoring merge conflicts  
❌ Adding features after minute 75 feature freeze  

---

## Success Criteria

### By Minute 25
- Three core workflows functional end-to-end
- Realistic demo data
- Working CRUD operations
- Dashboard with meaningful metrics

### By Minute 50
- Domain-specific features implemented
- Enhanced UX and responsive layouts
- Charts displaying relevant data
- AI assistant providing contextual help

### By Minute 65
- All planned features complete
- Polished mobile and desktop layouts
- Edge cases handled
- No console errors

### By Minute 75 (Feature Freeze)
- Integration testing complete
- All workflows verified
- Persistence working correctly
- Export functionality tested

### By Minute 90 (Deadline)
- Deployed to GitHub Pages
- Final URL verified in private browser
- Submission completed on time

---

## Additional Documentation

- **`.kiro/steering/project.md`**: Complete project instructions (PRIMARY)
- **`.hackathon/TASKS.md`**: Task coordination board
- **`.hackathon/PROMPTS.md`**: Competition kickoff templates
- **`.hackathon/CONTRACT.md`**: Detailed API documentation
- **`AGENTS.md`**: Kiro agent instructions
- **`GEMINI.md`**: Gemini agent instructions

---

## License

This is a hackathon boilerplate. Adapt freely for competition use.

---

## Notes

- The visual design is based on Google Stitch and is frozen
- Both agents work as full-stack developers on shared main
- No permanent file ownership restrictions
- Temporary task-based coordination
- Local AI always works; cloud AI is optional
- No build step required for deployment
- GitHub Pages compatible out of the box

**Last Updated**: 2026-12-05
