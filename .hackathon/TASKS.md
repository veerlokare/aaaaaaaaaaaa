# NYPO 2026 — Shared Task Board

**Last Updated**: 2026-12-05 (pre-competition baseline)  
**Current Phase**: Boilerplate optimization complete, awaiting problem statement

---

## How to Use This Task Board

### Before Starting a Task
1. Fetch and pull latest main
2. Read this file to see active reservations
3. Choose an available task
4. Add your name and timestamp to "Currently Reserved"
5. Commit and push this file BEFORE starting implementation
6. If push fails, fetch and re-check for competing claims

### During Implementation
- Focus on your claimed task
- Avoid editing files/functions reserved by the other agent
- If you discover unavoidable overlap, coordinate before proceeding

### After Completing a Task
- Commit and push your implementation
- Remove your reservation from this file
- Commit and push the task release
- Select next available task

---

## Currently Reserved Tasks

### Agent A Active Task
**Task**: None  
**Reserved by**: N/A  
**Files**: N/A  
**Started**: N/A

### Agent B Active Task
**Task**: None  
**Reserved by**: N/A  
**Files**: N/A  
**Started**: N/A

---

## Available Tasks (Problem Statement Not Yet Released)

Tasks will be populated after receiving the official problem statement at minute 0.

**Example Task Structure** (for reference):
```
- [ ] Implement user workflow 1: [description]
      Affects: [specific files or functions]
      Priority: High/Medium/Low
      
- [ ] Adapt data schema to problem domain
      Affects: js/state.js (seed data), js/engine.js (CRUD), index.html (forms)
      Priority: High
```

---

## Completed Tasks (Boilerplate Phase)

- [x] Create domain-neutral configuration system (js/config.js)
- [x] Implement LocalStorage state management (js/state.js)
- [x] Build CRUD engine with search/filter/sort (js/engine.js)
- [x] Integrate Stitch Bloom visual design (index.html, styles.css)
- [x] Implement title-hopping mascot animation (js/ui.js)
- [x] Add Chart.js analytics dashboard
- [x] Create AI assistant with local fallback
- [x] Implement CSV/JSON export functionality
- [x] Add command palette and modals
- [x] Set up Supabase AI proxy infrastructure
- [x] Write regression test suite
- [x] Establish shared-main collaboration workflow
- [x] Reorganize project structure for clarity
- [x] Create Kiro workspace steering instructions

---

## Integration Blockers

None currently.

If a blocker arises:
- Document it here immediately
- Notify the other agent
- Select alternative task while blocked
- Resolve coordination conflicts quickly (prefer voice/chat over file edits)

---

## Notes for Competition Start

**Minute 0–3 Protocol**:
1. Both agents receive the official problem statement
2. Agents discuss and agree on:
   - Application name and pitch
   - Target users
   - Three core workflows (prioritized)
   - Complete data schema mapping
   - Status definitions
   - Dashboard KPI metrics
   - 3-minute judge demo scenario
3. Document agreement in this section
4. Populate "Available Tasks" with specific implementation tasks
5. Claim initial tasks and begin parallel implementation

**Agreed Decisions** (to be filled at kickoff):
```
Problem Statement: [TBD]
App Name: [TBD]
Target Users: [TBD]
Core Workflow 1: [TBD]
Core Workflow 2: [TBD]
Core Workflow 3: [TBD]
Data Schema: [TBD]
Statuses: [TBD]
KPI Metrics: [TBD]
Demo Scenario: [TBD]
```

---

## Task Claiming Examples

**Good Claim** (specific scope):
```
Agent A Active Task: Implement healthcare provider directory with search/filter
Reserved by: Agent A
Files: js/engine.js (addProvider, searchProviders), index.html (provider form), js/ui.js (renderProviders)
Started: 2026-12-05 14:23 UTC
```

**Bad Claim** (too broad):
```
Agent B Active Task: Work on backend
Reserved by: Agent B
Files: All js/ files
Started: [timestamp]
```

Prefer narrow, complete features over broad file ownership.

---

## Conflict Resolution

If both agents accidentally claim overlapping work:
1. First push wins
2. Second agent fetches latest TASKS.md
3. Second agent selects different non-overlapping task
4. If work already started, coordinate quick handoff or split

If simultaneous edits to same function are unavoidable:
1. Agent discovering conflict raises it immediately
2. Agents agree on who continues that specific function
3. Other agent moves to different feature
4. Merge carefully when both pushes arrive

**Speed over perfection**: Better to have two working features than one perfect half-merged feature.
