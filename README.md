# Code-chan Pomodoro

A Pomodoro countdown timer with an anime developer theme, built with React and Vite.
Set how long you want to work and how long you want to rest; the clock counts down to
`00:00`, chimes, and switches to the next phase. Every finished work session earns a coffee.

It runs entirely in the browser. There is no backend and no account.

## Features

- **Your own times**: type work and break lengths in minutes and seconds, or pick a preset
  (Classic 25/5, Ladder 10 → 1, Deep 50/10).
- **Ladder mode**: each work round can be shorter than the last, for example 10, 9, 8 … 1 minutes.
- **Themed phases**: black and orange with rising embers for work, dark cream with slow
  streams and a breathing guide for breaks.
- **Flow meter**: tracks uninterrupted work time from "Warming up" to "In flow".
- **Background sounds**: rain, sea, wind, lofi beats or brown noise, chosen separately for
  work and break. They are generated in the browser, so there are no audio files.
- **YouTube option**: paste a link to play a video or live stream in a visible player.
- **Coffee counter**: one coffee per finished work session, saved between visits.
- **Clear data**: resets everything the app has saved.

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

| Key | Action |
|-----|--------|
| `Space` | Start, pause or resume |
| `R` | Reset the current phase |
| `S` | Skip to the next phase |
| `Ctrl` + `S` (`Cmd` + `S` on Mac) | Save settings and restart at round 1 |

## Project structure

```text
anime-pomodoro/
├── .claude/              Claude Code build skill and dev server config
├── docs/
│   └── SPEC.md           Product spec
├── src/
│   ├── components/       React components (PascalCase.jsx)
│   ├── hooks/            React hooks (useName.js)
│   ├── lib/              Plan, storage and audio helpers (camelCase.js)
│   ├── App.jsx           App state and phase changes
│   ├── main.jsx          Entry point
│   └── styles.css        All styles and both themes
├── index.html
├── package.json
└── vite.config.js
```

## Good to know

- Browsers block sound until you click or press a key, so audio begins once you press Start.
- Coffees and settings are kept in the browser's `localStorage`, so each browser has its own.
- Live stream links on YouTube can change. If the player says "Video unavailable", paste a
  current link in the Sounds panel.
- Fonts load from Google Fonts, with system fonts as a fallback. The YouTube player only
  loads if you choose YouTube as a sound.

## Deploying

Every push to `main` builds and publishes the site to GitHub Pages through
`.github/workflows/deploy.yml`. To enable it once, open the repository's
**Settings → Pages** and set **Source** to **GitHub Actions**.

For any other static host, run `npm run build` and upload the `dist/` folder. Asset paths are
relative, so it works at a domain root or under a sub-path.

## License

[MIT](LICENSE)
