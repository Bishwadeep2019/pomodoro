# Code-chan Pomodoro: Product Spec

A frontend-only Pomodoro timer in React with an anime developer mascot. The colours follow
the phase: **Work** is a black screen with orange accents and rising embers; **Break** is a
dark screen with warm cream accents and slow streams. English only, no visible code.

## 1. Goal
The user types how long to work and how long to break (minutes and seconds), how many
rounds, and optionally a ladder step that shortens each work round (10 → 9 → … → 1 min).
The clock counts down to `00:00`, then switches to the other phase automatically.
Each finished work session earns a coffee.

## 2. Layout (desktop; stacks below 900 px)

| Area | Content |
|------|---------|
| Top bar | "Code-chan Pomodoro", phase indicator (Work · Break), coffee counter, sound toggle, Clear data button |
| Timer (left) | Phase name, round x of y, progress ring + `MM:SS`, Start/Pause · Reset · Skip, flow meter (work only), minute ladder |
| Mascot (left) | Code-chan + speech bubble |
| Sounds (right) | Work sound, break sound, previews, volume, chime switch, YouTube link |
| Now playing (right) | Visible YouTube player, only when YouTube is a chosen sound |
| Settings (right) | Work time `[MM] : [SS]`, break time `[MM] : [SS]`, rounds, ladder step (min), auto-start switch, presets (Classic 25/5, Ladder 10 → 1, Deep 50/10), Save & restart (Ctrl+S), unsaved changes hint |
| Session plan (right) | One row per round: work bar + break bar sized by time |
| Status bar | Phase, flow stage, round, coffees, sound state |

## 3. Timer behaviour
- Plan in seconds: `focusSec`, `breakSec`, `rounds` (1–12), `ladderStep` (0–30 min), `autoStart`.
- Work 5 s – 180 min; break 5 s – 120 min. Invalid input is clamped on save.
- Work end → coffee +1, toast, → break. Break end → next round or plan complete.
- Keys: Space start/pause, R reset, S skip, Ctrl+S save settings.

## 4. Phase end
`00:00` → background sound stops → bell chime → clock holds "complete" for about 2.4 s → next phase.

## 5. Sounds
- Options for each phase: Off, Rain, Sea, Wind, Lofi beats, Brown noise, YouTube.
- Defaults: Work = Rain, Break = Lofi beats, volume 60 %, chime on.
- Built-in sounds and chimes are generated with WebAudio; there are no audio files.
- YouTube plays in a visible "Now playing" player, never as hidden audio.
- Background sound plays only while the timer runs, or for 6 s when previewed.

## 6. Themes

| Token | Work (black & orange, embers) | Break (dark cream, streams) |
|-------|-------------------------------|-----------------------------|
| `--bg` | `#0a0a0a` | `#0b0b0c` |
| `--surface` | `rgba(20,20,20,.86)` | `rgba(19,19,21,.86)` |
| `--text` | `#f4f4f4` | `#f4f1ec` |
| `--accent` | `#ff7a1a` orange | `#f2e6d8` cream |
| `--on-accent` | `#0a0a0a` | `#0a0a0a` |
| Status bar | Orange bar, black text | Dark bar, cream text, orange dot |

The page background is never orange.

## 7. Motion
- **Work**: glowing orange embers rise from the bottom, soft orange glows drift, and waves
  loop along the bottom edge. The effect gets brighter as the flow meter builds.
- **Break**: slow cream stream lines and particles glide left to right. A breathing circle
  sits behind the clock with "breathe in" / "breathe out".
- `prefers-reduced-motion` is respected.

## 8. Flow state (work only)
- Flow meter: Warming up → Getting focused → In flow, from uninterrupted work time
  (5 / 15 min, scaled down for short sessions). Pause, reset or skip resets it.
- Each stage shows a short study tip.

## 9. Clear all data
Top-bar **Clear data** → confirm dialog → removes every `pomodoro-*` key and resets the app.

## 10. Out of scope
Backend, accounts, push notifications, task lists, light/dark toggle.
