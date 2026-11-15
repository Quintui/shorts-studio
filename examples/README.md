# Examples

Five finished shorts. `cost-math` is the reference for the default style (the bright ASCII style). `streaming` and `agent` are cut from the same long-form video about building an AI education app with Mastra; `token-pricing` is a pre-cut clip about why price per token is the wrong comparison; `research-subagents` is a pre-cut clip about using subagents for research. Each folder has:

- `Short.tsx`: the full composition, written as if it lived at `src/shorts/<name>/Short.tsx`. Import paths assume that location; this folder isn't compiled.
- `clips.json`: the verified source cut points, with notes on what each seam removes.
- `words.json`: word timings of the cut.
- `preview.mp4`: the final render.

| | style | what to learn from it |
|---|---|---|
| `cost-math/` | **bright ASCII** (`theme.ascii`, `lib/ascii.tsx`, default) | Kristian's house look on a tall frame: a hook chart of solid bars (miss vs hit, 12.5× decoding in), a Tahoe chat window where the whole conversation is sent again, a face cut on a seam (the hills turn into paper type made of his face, the paper falls to a band under his chin holding "You pay for all of it. Again.", then flips into the next landscape), price-per-token bars, a no-face stretch (the card leaves, the landscape flips through type) with the math built line by line, and a $600 vs $60 payoff. AsciiCaptions throughout; no SFX; `qa.json` lists the frames the speaker is hidden on purpose |
| `streaming/` | **light reference** (`theme.light`) | grid-paper backdrops, stacked heavy+serif type built word by word, chips + hand-drawn connectors, UI mockups (spinner card, code card typing in sync, scene list), red marker circles, packets travelling along a path, a split/full rhythm with emphasis titles |
| `agent/` | **dark worlds** (`theme.dark`) | one continuous 3D camera through six SVG worlds: title fly-through, wireframe "agent" sphere + tool burst, chaos → straight line, narration/animation timeline, grid floor with rising steps, pipeline whip-pans, pull-back reveal |
| `token-pricing/` | **pastel worlds** (`theme.pastel`, `lib/pastel.tsx`) | the dark-worlds camera on Cursor-like pastel paper: wireframe model orbs, app-window price cards with a whip between them, a crane down to a benchmark floor, receipts that print and count up, token towers stacking with a crane up the tall one, a 180° camera roll into a balance scale, a fly-through of a struck-out title into three cards. Uses the FASTEDITOR SFX (`fe-*.mp3`) |
| `research-subagents/` | **cursor** (`theme.cursor`, `lib/cursor.tsx`) | the WebMCP B-roll look: a hand-painted lake parallaxing behind one floating panel, a 2D camera gliding between five worlds (teleports hidden under full-screen titles). Bare Geist type on the painting with a struck-through "a task.", an agent chat that spawns a subagent whose file reads fold into one orange summary, a context meter flooded by search noise, a large → small model switch and race, a big Newsreader payoff. Uses the broll-engine UI foley (`sfx/cursor/*.wav`) |

To re-run one, copy its folder into `src/shorts/<name>/`, register it in `src/shorts/index.ts` (or scaffold with `new_short.py` and paste over `Short.tsx`), put the source video in `input/`, and run `python3 scripts/prep_short.py <name>`.
