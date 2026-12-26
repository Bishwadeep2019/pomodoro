# Stillpond Planner

A calm digital planner with habits, tasks and a focus timer, built with React and Vite. Koi swim
behind every page, the light changes with the time of day, and a lotus opens for everything you
finish.

It runs entirely in the browser. There is no backend and no account.

## Features

- **Today**: habits with streaks, water, mood and energy, your top 3 and the day's schedule.
- **Board**: a kanban board for each day. Drag cards, or use the buttons on a phone or keyboard.
- **Focus**: a Pomodoro timer with your own times, a ladder mode, a flow meter, a coffee counter,
  and rain, sea, wind, lofi, brown noise or YouTube in the background. Start any task or timed
  habit with it, and the time you put in is counted.
- **Vision board**: taped photos and words you can move, resize and tilt. Photos stay on your device.
- **Insights**: your week in habits, mood, water and focus time, and the year in pixels.
- **Quick add** (`Ctrl` + `K`): write `dentist tue 4pm` or `gym every mon wed fri 7am`, one per line.
- **Celebrations**: petals for a habit, firecrackers for a task, fireworks when the day is done.

Samples appear on the first visit. Remove them in Settings.

## Getting started

You need [Node.js](https://nodejs.org) 18, 20, or 22 and newer.

```bash
npm install
npm run dev
```

Open the address it prints, normally http://localhost:5173.

| Command | What it does |
|---------|--------------|
| `npm run dev` | Starts the development server |
| `npm run build` | Builds the production site into `dist/` |
| `npm run preview` | Serves the production build locally |

## Keyboard shortcuts

| Key | Where | Action |
|-----|-------|--------|
| `Ctrl` + `K` | Everywhere | Quick add |
| `Space` | Focus | Start, pause or resume |
| `R` | Focus | Reset the current phase |
| `S` | Focus | Skip to the next phase |
| `Ctrl` + `S` | Focus | Save settings and restart at round 1 |

On a Mac, use `Cmd` instead of `Ctrl`.

## Project structure

```text
pomodoro/
├── docs/
│   ├── TRACKER.md        Product spec, design system and state contract
│   └── SPEC.md           Focus timer spec
├── src/
│   ├── app/              App shell, navigation and routes
│   ├── state/            Shared state and data hooks
│   ├── features/         One folder per page or feature, with its own .scss
│   ├── ui/               Small shared React pieces
│   ├── lib/              Plain helpers: dates, habits, audio, parsing
│   └── styles/           The SCSS design system
├── index.html
├── package.json
└── vite.config.js
```

## Styling

All styles come from `src/styles`. Sizes, colours and the six themes live in SCSS maps in
`abstracts/`, and loops turn them into CSS variables and ready-made classes:

- `ui-` classes are components: `ui-card`, `ui-btn ui-btn--primary`, `ui-tile ui-tile--tinted`.
- `u-` classes are utilities: `u-flex u-gap-3`, `u-p-4`, `u-text-sm`, `u-tint-sky`.

To use the tools in a feature file, start it with `@use '../../styles/abstracts' as *;` and reach for
`space(4)`, `radius(lg)`, `@include surface` or `@include up(lg)`. Add a value to a map and its classes
appear by themselves. The prefixes are set in `abstracts/_config.scss`.

## Good to know

- Browsers block sound until you click or press a key.
- Everything is kept in this browser (`localStorage`, and IndexedDB for photos), so each browser has
  its own data. Settings has a button that clears it all.
- Live stream links on YouTube can change. If the player says "Video unavailable", paste a current
  link in the Sounds panel.
- Fonts load from Google Fonts, with system fonts as a fallback. The YouTube player only loads if
  you choose YouTube as a sound.

## Renaming the app

The name is set in `src/lib/brand.js`, `index.html` and `public/manifest.webmanifest`.

## Deploying

Every push to `main` builds and publishes the site to GitHub Pages through
`.github/workflows/deploy.yml`. To enable it once, open the repository's
**Settings → Pages** and set **Source** to **GitHub Actions**.

For any other static host, run `npm run build` and upload the `dist/` folder. Asset paths are
relative, so it works at a domain root or under a sub-path.

## License

[MIT](LICENSE)
