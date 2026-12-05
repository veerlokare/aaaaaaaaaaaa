# AGENTS.md — Kiro (Claude) Agent Instructions

**Last Updated**: 2026-12-05  
**Agent**: Kiro (Claude Sonnet)  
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

Do not duplicate instructions here. This file exists only to point Kiro agents to the canonical source.

---

## Quick Reference

### Pre-Competition Checklist
1. Read `.kiro/steering/project.md` completely
2. Verify local environment (Node.js for QA tools optional)
3. Run `node qa/regression.cjs` to establish baseline
4. Test local preview with `node qa/preview.cjs` or Live Server
5. Confirm hero video loads correctly at `assets/videos/hero.mp4`
6. Verify all 62+ regression checks pass
7. Review `.hackathon/TASKS.md` structure
8. Understand shared-main Git workflow

### Competition Start Protocol (Minute 0–3)
1. Receive official problem statement
2. Use prompt from `.hackathon/PROMPTS.md` section 1
3. Independently analyze problem and propose solution architecture
4. Compare proposals with Agent B (Gemini)
5. Agree on unified plan (app name, users, workflows, schema, statuses, KPIs)
6. Document agreement in `.hackathon/TASKS.md`
7. Use universal agent prompt from `.hackathon/PROMPTS.md` section 2

### During Competition (Minute 3–75)
1. Follow task selection protocol from `.kiro/steering/project.md`
2. Claim specific tasks in `.hackathon/TASKS.md` before starting
3. Push task claims before implementation
4. Work autonomously on complete end-to-end features
5. Push frequently to share progress
6. Coordinate if overlapping work discovered
7. Prioritize judge-visible functionality
8. Respect minute 75 feature freeze

### Deployment Phase (Minute 75–90)
1. Use deployment prompt from `.hackathon/PROMPTS.md` section 3
2. Run final integration verification
3. Deploy to GitHub Pages
4. Verify deployment in private browser window
5. Complete submission before minute 90

---

## Key Architectural Reminders

### Visual Design
- ✅ Stitch Bloom Motion System is approved and frozen
- ✅ Update text content and labels for domain adaptation
- ✅ Preserve all animations, glassmorphism, gradients
- ❌ Do not redesign, replace assets, or modify UI structure

### Collaboration Model
- ✅ Both agents are full-stack (can edit any file)
- ✅ Work directly on `main` branch
- ✅ Temporary task-based coordination
- ✅ Push frequently, resolve conflicts carefully
- ❌ No permanent file ownership restrictions
- ❌ No separate dev-a/dev-b branches (obsolete)

### Code Quality
- Preserve frozen global APIs: `APP_CONFIG`, `AppState`, `AppEngine`, `AppUI`
- Maintain existing module boundaries
- Keep functions focused and testable
- Add comments for domain-specific logic
- Avoid entire-file rewrites

### Git Safety
- ✅ Normal commits and pushes to main
- ✅ `git pull --rebase origin main` before every push
- ✅ Careful conflict resolution
- ❌ Never force push
- ❌ Never discard uncommitted changes
- ❌ Never push conflict markers

---

## Common Tasks Reference

### Adapt Configuration
Edit `js/config.js`:
- `appName`, `appTagline`, `appDescription`
- `domain.heroHeadline`, `domain.heroSubtitle`
- `domain.categories` (array of relevant categories)
- `statuses` (four meaningful states)
- `domain.recordSingular`, `domain.recordPlural`
- `domain.mascotName`, `domain.quickPrompts`
- Navigation labels if needed

### Update Demo Data
Edit `js/state.js`:
- Replace `seedRecords` with 6–10 realistic examples
- Update `seedActivity` entries
- Ensure data showcases all statuses and categories
- Use representative summaries and tags

### Customize Business Logic
Edit `js/engine.js`:
- `AppEngine.runSandbox()` for domain calculations
- `AppEngine.runAnalyzer()` for diagnostic workflows
- `AppEngine.getMetrics()` for dashboard KPIs
- `AppEngine.askAI()` for contextual responses
- Keep CRUD operations compatible with schema changes

### Update User Interface
Edit `index.html` and `js/ui.js`:
- Form field labels and placeholders
- Dashboard card titles and descriptions
- Chart labels and axis titles
- Modal confirmation messages
- Mascot contextual tips (`data-mascot-tip` attributes)

---

## Anti-Patterns

❌ Assuming a specific problem domain before statement released  
❌ Redesigning the approved visual system  
❌ Adding React/Vue or build dependencies  
❌ Waiting for Agent B to complete their work  
❌ Claiming overlapping tasks without coordination  
❌ Starting work before claiming in TASKS.md  
❌ Force pushing or destructive Git operations  
❌ Exposing API keys in frontend code  
❌ Breaking frozen API contracts  
❌ Adding features after minute 75 feature freeze  

---

## Success Criteria

By competition end:
- [ ] All three core workflows demonstrable end-to-end
- [ ] Domain-appropriate demo data and labels
- [ ] Meaningful metrics and analytics
- [ ] Responsive design (mobile, tablet, desktop)
- [ ] No console errors
- [ ] AI assistant functional (Local fallback minimum)
- [ ] Charts render correctly
- [ ] Export functionality works
- [ ] Deployed successfully to GitHub Pages
- [ ] Submission completed on time

---

## Related Documentation

- **Authoritative Project Instructions**: `.kiro/steering/project.md`
- **Task Coordination**: `.hackathon/TASKS.md`
- **Competition Prompts**: `.hackathon/PROMPTS.md`
- **Architecture Reference**: `.hackathon/CONTRACT.md`
- **Gemini Agent Instructions**: `GEMINI.md`
- **Project Overview**: `README.md`

---

## Notes

This file is intentionally brief. All detailed instructions are centralized in `.kiro/steering/project.md` to avoid contradictions and duplication.

If anything in this file conflicts with `.kiro/steering/project.md`, the steering file takes precedence.

Both Kiro (Claude) and Antigravity (Gemini) agents follow the same architecture and collaboration model with unified task coordination on the shared main branch.
