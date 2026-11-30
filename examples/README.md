# Examples

Seven finished shorts. `close-the-lid`, `voice-note-bug` and `five-stages` are the **bright ASCII** house style (the default), cut from the raw A-roll of the Mastra Factory long-form (Nov 2026); their real screenshots are in `assets/screens/` (copy them to `public/screens/` to re-run). `streaming` and `agent` are cut from the same long-form video about building an AI education app with Mastra; `token-pricing` is a pre-cut clip about why price per token is the wrong comparison; `research-subagents` is a pre-cut clip about using subagents for research. Each folder has:

- `Short.tsx`: the full composition, written as if it lived at `src/shorts/<name>/Short.tsx`. Import paths assume that location; this folder isn't compiled.
- `clips.json`: the verified source cut points, with notes on what each seam removes.
- `words.json`: word timings of the cut.
- `preview.mp4`: the final render.

| | style | what to learn from it |
|---|---|---|
| `close-the-lid/` | **bright** (`theme.bright`, `lib/bright.tsx`) | an open World on a flat laptop whose lid shuts on the word, BehindType statements between Worlds, a locked thread with teammates, a shared board that swaps into a thread a teammate steers, a two-line payoff behind his head |
| `voice-note-bug/` | **bright** | real artefacts: his Slack voice note with a playhead, `Step` rows ticking as he lists them, the real bug screenshot with a `Ring`, the agent's own screenshot, before/after rows from the PR |
| `five-stages/` | **bright** | one stage rail carried through two Worlds and lit per beat, headline swaps (`Heads`), a task card filling the beat before the steps arrive, a code diff streaming in a sandbox window, a builder vs reviewer agent, the real app in a preview window |
| `streaming/` | **light reference** (`theme.light`) | grid-paper backdrops, stacked heavy+serif type built word by word, chips + hand-drawn connectors, UI mockups (spinner card, code card typing in sync, scene list), red marker circles, packets travelling along a path, a split/full rhythm with emphasis titles |
| `agent/` | **dark worlds** (`theme.dark`) | one continuous 3D camera through six SVG worlds: title fly-through, wireframe "agent" sphere + tool burst, chaos → straight line, narration/animation timeline, grid floor with rising steps, pipeline whip-pans, pull-back reveal |
| `token-pricing/` | **pastel worlds** (`theme.pastel`, `lib/pastel.tsx`) | the dark-worlds camera on Cursor-like pastel paper: wireframe model orbs, app-window price cards with a whip between them, a crane down to a benchmark floor, receipts that print and count up, token towers stacking with a crane up the tall one, a 180° camera roll into a balance scale, a fly-through of a struck-out title into three cards. Uses the FASTEDITOR SFX (`fe-*.mp3`) |
| `research-subagents/` | **cursor** (`theme.cursor`, `lib/cursor.tsx`) | the WebMCP B-roll look: a hand-painted lake parallaxing behind one floating panel, a 2D camera gliding between five worlds (teleports hidden under full-screen titles). Bare Geist type on the painting with a struck-through "a task.", an agent chat that spawns a subagent whose file reads fold into one orange summary, a context meter flooded by search noise, a large → small model switch and race, a big Newsreader payoff. Uses the broll-engine UI foley (`sfx/cursor/*.wav`) |

To re-run one, copy its folder into `src/shorts/<name>/`, register it in `src/shorts/index.ts` (or scaffold with `new_short.py` and paste over `Short.tsx`), put the source video in `input/`, and run `python3 scripts/prep_short.py <name>`.
