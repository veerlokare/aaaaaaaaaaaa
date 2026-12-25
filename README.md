# ReturnIt

**Lost something at school? Let's get it back.**

ReturnIt is a lost and found board for schools and colonies. Students post the things they lost or found, browse the board, get match suggestions, and talk to the other person inside the app, without ever sharing a phone number or email address.

It was built for the **Junior Track: Virtual Lost & Found Board** (grades 8–10) and is written in plain HTML, CSS and JavaScript, so it runs in any modern browser with no install and no build step.

---

## Table of Contents

- [The Problem](#the-problem)
- [Features](#features)
- [How It Works](#how-it-works)
- [Quick Start](#quick-start)
- [Try the Demo](#try-the-demo)
- [Testing](#testing)
- [Project Structure](#project-structure)
- [Configuration](#configuration)
- [Optional Cloud AI](#optional-cloud-ai)
- [Deploying to GitHub Pages](#deploying-to-github-pages)
- [Privacy and Data](#privacy-and-data)
- [Limitations](#limitations)
- [Tech Stack](#tech-stack)
- [Contributing](#contributing)

---

## The Problem

Water bottles, ID cards, calculators and keys go missing every day. Owners do not know where to look, finders do not know who to return things to, and sharing phone numbers to fix this is not safe for students.

ReturnIt gives every school one shared board where:

1. Anyone can post a lost or found item in about 30 seconds.
2. The board suggests likely matches between lost and found items.
3. The finder and the owner talk in an in-app chat that shows only nicknames.
4. The item is marked **Returned** and leaves the active board.

---

## Features

### Required by the problem statement

| Requirement | Status | Where to find it |
| --- | --- | --- |
| Post a lost or found item (name, category, where, when, short description) | Done | **Post** button, or the type toggle on the post form |
| Browse all listings | Done | **Board** (home page) |
| Filter by Lost vs Found and by category | Done | Filter pills and category chips on the board |
| Connect finder and owner without showing phone numbers or emails | Done | **This is mine** / **I found this** button on each card opens an in-app chat |
| Mark an item as Returned so it leaves the active board | Done | Item details, **Mark as returned** (can be reopened within 24 hours) |

### Good to have

| Feature | Status | Notes |
| --- | --- | --- |
| Search bar | Done | Searches title, description, place, colour and keywords |
| Photo upload | Done | Images are resized and compressed in the browser before they are saved |
| Auto-suggest matches | Done | A lost "blue bottle" is matched with a found "blue bottle" nearby. Each suggestion shows a percentage and the reasons |
| Clean, mobile-friendly design | Done | Checked at phone width (375 px) and desktop width |

### Extra features

- **Messages inbox**: an OLX-style list of conversations with unread counts. Chats are closed once an item is returned.
- **Safe chat**: messages containing phone numbers, emails, links, social-media handles, app names such as WhatsApp, or unkind words are blocked before they are sent.
- **Report and hide**: a post that gets two reports is hidden from the board.
- **Points and badges**: finders and owners earn points when a return is completed, with a daily cap. A leaderboard shows the top helpers.
- **Stats page**: Chart.js charts plus totals for posts and returns.
- **Smart colour and category matching**: a colour conflict (for example blue vs red) lowers the match score.
- **Large, clear text and buttons** designed for younger students.

---

## How It Works

### Screens

| Screen | What students do there |
| --- | --- |
| **Board** | Browse, search and filter all active posts. Start a chat from any card. |
| **Post** | Choose Lost or Found, pick a category, colour and place, add a photo, and publish. |
| **Messages** | Read and reply to conversations. Only nicknames are shown. |
| **My posts** | See your own posts, returned items, and the status of each one. |
| **Stats** | See totals, returns, categories and the leaderboard. |
| **Settings** | Set your nickname and use the demo controls. |

### The return flow

1. **Post** a lost or found item.
2. **Match**: ReturnIt suggests likely matches on the board and in the item details.
3. **Connect**: the owner taps **This is mine** (or the finder taps **I found this**). An in-app chat opens.
4. **Arrange**: agree on a handover at the school office or with a teacher. Do not meet alone.
5. **Return**: mark the item as **Returned**. It leaves the active board and points are awarded.

### Match scoring

Each lost/found pair gets a score out of 100:

| Signal | Points |
| --- | --- |
| Same category | 40 (15 if both are "Other") |
| Same colour | +20 (a clear conflict subtracts 25) |
| Shared keywords and title words | up to 25 |
| Same or nearby place | up to 10 |
| Similar date | up to 5 |

Suggestions are shown from 60 points. The **Strict** preset shows only matches of 75 or more, and **Loose** shows matches of 50 or more.

---

## Quick Start

ReturnIt has no dependencies to install. You only need a static file server.

### Option 1: Python

```powershell
cd returnit
python -m http.server 8080
```

Open <http://localhost:8080>.

### Option 2: Node.js (included preview server)

```powershell
cd returnit
node qa/preview.cjs
```

Open <http://127.0.0.1:8080/>. The preview server only serves the files the app needs.

### Option 3: VS Code

Install the **Live Server** extension, then right-click `index.html` and choose **Open with Live Server**.

> Tip: if you change the code and the page looks old, press **Ctrl+Shift+R** to hard-refresh the browser.

---

## Try the Demo

The app starts with five example items and five demo students.

1. Open **Board** and browse the seed items.
2. Use the **Switch student** control in the top bar to act as a different student (for example Aarav, Meera, Ishaan, Kabir or Tara).
3. As one student, open an item posted by another student and tap **This is mine** or **I found this**.
4. Switch to the other student and reply in **Messages**.
5. Mark the item as **Returned** and check **Stats** for the points.

Switching students is a demo feature. In a real deployment, each device would have its own student.

---

## Testing

The automated checks cover the app logic and the files the server returns. They need Node.js 24 or later.

```powershell
node qa/regression.cjs
```

The current run reports **61 checks passed**.

Layout, photo upload and light-theme checks are done by hand in a browser. See the checklist in [Limitations](#limitations).

---

## Project Structure

```
returnit/
├── index.html              # The single-page app shell (all screens)
├── styles.css              # Visual design, responsive layout and component styles
├── js/
│   ├── config.js           # All branding, categories, colours, zones, points and copy
│   ├── state.js            # Data model, demo seed data, validation and migration
│   ├── sync.js             # Optional Supabase sync of board posts
│   ├── match.js            # Match scoring, search normalising and contact-detail guard
│   ├── engine.js           # Business logic: posts, chats, returns, points, reports, export
│   ├── photo.js            # Photo resizing and compression
│   ├── lf-ui.js            # Board, post form, item details, Messages and Stats screens
│   └── ui.js               # App shell: navigation, command palette, dialogs, events
├── assets/
│   ├── images/             # Hero image and card artwork
│   └── videos/
│       └── hero.mp4        # Hero background video
├── qa/
│   ├── preview.cjs         # Local preview server (Node.js)
│   └── regression.cjs      # Automated checks (Node.js)
├── supabase/
│   ├── ai-budget.sql       # Database table for the optional cloud AI usage budget
│   ├── records.sql         # Database table that shares board posts between devices
│   └── functions/ai-proxy/ # Optional cloud AI proxy (Supabase Edge Function)
├── test-groq-integration.js  # Optional console script to check the cloud AI proxy
├── GEMINI.md               # Notes for AI coding agents
├── README.md               # This file
└── .gitignore
```

Script load order matters. The scripts load in this order: `config` → `state` → `match` → `engine` → `photo` → `lf-ui` → `ui`. Each module exposes one global object: `APP_CONFIG`, `AppState`, `LFMatch`, `AppEngine`, `LFPhoto`, `LFUI` and `AppUI`.

---

## Configuration

Almost everything a school might want to change is in **`js/config.js`**:

| Setting | What it controls |
| --- | --- |
| `appName`, `appTagline`, `appDescription` | Name and copy used across the app |
| `domain.categories`, `categoryEmoji` | Item categories and their icons |
| `domain.colours` | Colour choices and the colour swatches |
| `domain.zones` | Places in the school (Playground, Canteen, Library, and so on) |
| `statuses` | Item lifecycle: Open, In conversation, Returned |
| `points` | Points for a completed return and the daily cap |
| `limits` | Posts per hour, message spacing, report thresholds, reopen window, photo size |
| `guard.badWords` | Words blocked in chat |
| `strings` | Every message students see, such as errors and hints |

Keep one string per concept, and keep secrets out of this file (see [Optional Cloud AI](#optional-cloud-ai)).

---

## Share the board with Supabase

Posts are saved in each browser by default. To share one board across phones:

1. Open your Supabase project, go to **SQL Editor**, and run `supabase/records.sql`.
2. Put your project URL and publishable key in `js/config.js` under `supabase` (`sync: true`).
3. Open the app on two devices. A post made on one appears on the other within about 8 seconds.

If the table is missing or you are offline, the app keeps working from local storage. Run `node qa/sync.cjs` to test the sync logic without a network.

---

## Optional Cloud AI

The app works fully offline with its built-in **Local helper**. Cloud AI is off by default (`ai.provider: 'local'` in `js/config.js`).

If you deploy the Supabase function in `supabase/functions/ai-proxy/`, you can switch the provider to `groq` or `gemini`. The API keys stay in the Supabase environment and never go into the frontend. Usage limits are stored in Postgres using `supabase/ai-budget.sql`. Cloud requests fail closed until the budget allows them, and the app falls back to the Local helper if the proxy is missing or fails.

Only the publishable Supabase project URL and key appear in the frontend, as stated in `js/config.js`. Never add service-role keys, `GROQ_API_KEY` or `GEMINI_API_KEY` to any frontend file.

---

## Deploying to GitHub Pages

ReturnIt is pure static files with relative paths, so it can be hosted on GitHub Pages without a build step.

1. Push the project to a GitHub repository.
2. Go to **Settings → Pages**.
3. Under **Build and deployment**, choose **Deploy from a branch**.
4. Select the `main` branch and the `/ (root)` folder, then save.
5. Wait for the site to publish, then open the Pages URL in a private window to check it.

---

## Privacy and Data

- **No phone numbers or emails are shown or stored in the public board.** Students are identified by nicknames only.
- **Chat is filtered.** Messages that contain contact details, links, social-media handles or unkind words are blocked before they are sent. Public descriptions also hide long number runs.
- **Data stays on the device.** Posts, chats and points are saved in the browser's local storage. Other phones cannot see them.
- **Photos are compressed in the browser** to about 800 px and kept small, so storage fills more slowly.
- **Consent reminder.** The app asks students to check with a parent or teacher before they use it.
- **ID cards need care.** The app warns students not to type ID numbers or post clear photos of ID cards.

The **Settings** page shows how much storage this device is using.

---

## Limitations

ReturnIt is a working prototype for a hackathon. Be clear about these limits:

- **Only posts are shared.** With Supabase sync on, everyone sees the same board, but claims and chats stay on each device because there is no login yet. Anyone with the public key can edit posts. Supabase Auth plus per-user policies is the next step.
- **No real sign-in.** Students are chosen with the demo switcher.
- **Not built yet:** image recognition for matching photos, a map of places, a printable QR poster, a return-photo confirmation, a reason picker for reports, and a teacher or admin mode.
- **Manual checks still needed:** real photo upload on a phone, the light theme, real phones, and hand-typed interaction across all screens.

---

## Tech Stack

- **HTML5** for semantic markup
- **CSS3** with custom properties, flexbox and grid
- **Vanilla JavaScript** (ES6+), no framework and no build step
- **Tailwind CSS** (browser CDN) for utility classes
- **Chart.js 4.4.3** (CDN) for the Stats charts
- **Google Fonts** (Material Symbols, Plus Jakarta Sans, DM Sans, Playfair Display)
- **localStorage** for saving data on the device
- **Optional:** Supabase Edge Function for cloud AI

No npm packages are needed to run the app. Node.js is used only for the optional preview server and checks.

---

## Contributing

1. Read this README first, especially Project Structure.
2. Keep the app framework-free and build-free.
3. Use `textContent` (not `innerHTML`) when you display user-provided text.
4. Keep the global module names and the script load order unchanged.
5. Add new top-level state keys to the allowed list in `validateAndMigrate()` in `js/state.js`, or they will be dropped when the app loads.
6. Run `node qa/regression.cjs` before you commit, and check the change in a browser at phone and desktop widths.
7. Never commit secrets or service keys.

---

## License

No license has been chosen yet. Add a `LICENSE` file before you publish the project publicly.
