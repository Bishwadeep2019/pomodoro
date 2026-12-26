# Focus Timer: Product Spec

The Pomodoro part of the app (`#/focus`). The rest of the app, the shared look and the state
contract are in [TRACKER.md](TRACKER.md).

## 1. Goal
The user types how long to work and how long to break (minutes and seconds), how many rounds, and
optionally a ladder step that shortens each work round (10 → 9 → … → 1 min). The clock counts down
to `00:00`, then switches to the other phase by itself. Each finished work session earns a coffee.

## 2. Timer behaviour
- Plan in seconds: `focusSec`, `breakSec`, `rounds` (1–12), `ladderStep` (0–30 min), `autoStart`.
- Work 5 s – 180 min; break 5 s – 120 min. Invalid input is clamped on save.
- Work end → coffee +1, toast, → break. Break end → next round or plan complete.
- The timer runs on every page; the time left shows in the navigation and the tab title.
- Keys on this page: Space start/pause, R reset, S skip, Ctrl+S save settings.
- A session can belong to a task (adds a pomodoro) or a `time` habit (adds its minutes).

## 3. Phase end
`00:00` → background sound stops → bell chime → clock holds "complete" for about 2.4 s → next phase.

## 4. Sounds
- For each phase: Off, Rain, Sea waves, Wind, Lofi beats, Brown noise, YouTube.
- Defaults: Work = Rain, Break = Lofi beats, volume 60 %, chime on.
- Built-in sounds are generated with WebAudio; there are no audio files.
- YouTube plays in a visible player that floats on every page, never as hidden audio.
- Background sound plays only while the timer runs, or for 6 s when previewed.

## 5. Look
- Dark on purpose, to lower the lights while working. `work`: espresso with ember orange and slow
  rising embers. `rest`: dark with warm cream, slow streams and a breathing guide.
- One quiet line and a flower that opens when a session is done.

## 6. Flow state (work only)
- Flow meter: Warming up → Getting focused → In flow, from uninterrupted work time (5 / 15 min,
  scaled down for short sessions). Pause, reset or skip resets it. Each stage shows a short tip.
- The embers get brighter as flow builds.
