# STATE.md — Shared Architecture & Decisions

- **Competition**: NYPO 2026 Senior Track (60-minute build: 45 min dev, 15 min integrate & deploy)
- **Visual System**: Preserved Stitch Bloom Motion System (dark-first `#131313` + `#C8BFFF` lavender + `#C4E43D` lime accent + light mode toggle).
- **Stack**: Pure HTML5, CSS3, Vanilla JS (Tailwind browser CDN + Chart.js CDN with offline fallbacks). Zero build step, zero npm, relative paths only.
- **Navigation**: Hash-routed single-page shell (`#home`, `#metrics`, `#analyzer`, `#monitor`, `#settings`) integrating the Stitch main template and all 3 feature pages cleanly.
- **Signature Feature**: Hardware-accelerated (`translate3d`) title-hopping SVG cyber-companion mascot (`#ai-mascot-widget`) observing `h1, h2, [data-mascot-title]`.
- **AI Strategy**: Optional Supabase Edge Proxy (`supabase/functions/ai-proxy/index.ts`) supporting Groq & Gemini, with automatic deterministic `Local Assistant` fallback in `AppEngine.askAI()`.

## Agreed Hackathon Decisions (Fill at Minute 0–2)
- **Problem Statement**: _TBD at kickoff_
- **App Name**: `BloomPulse` (update in `js/config.js`)
- **Primary Demo Flow**: Home Sandbox & Records CRUD -> Feature 1 Metrics & Charts -> Feature 2 Analyzer -> Feature 3 Live Monitor -> Bloom AI Mascot Q&A.

## Final baseline handoff
- Current APP_CONFIG name is `ProjectName`; BloomPulse is the working project label, not a decided domain.
- Official problem, target users, schema mapping, statuses, KPIs and judge scenario remain undecided.
- Supplied original hero GIF repaired without conversion. Design freeze remains in force.
- See QA_REPORT.txt for 62 executed checks and remaining browser/Git/cloud gates.
- Optional cloud usage controls are prepared but not deployed; Local Assistant remains the default.
