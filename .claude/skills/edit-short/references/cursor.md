# "cursor" style (`theme.cursor`, `src/lib/cursor.tsx`)

The look of Kristian's WebMCP B-rolls (`~/Programming/broll-engine`, see its CLAUDE.md), ported to vertical shorts. Inspired by Cursor's dark landing page; never copy their assets or branding.

## Look
- **Base** warm near-black `#14120e` (never pure black). Panels one or two steps lighter (`C.panel`, `C.raised`), thin warm hairlines (`C.hairline`, `C.borderStrong`), modest radii.
- **Stage:** the split-layout graphics area is ONE rounded card (`STAGE`, y 52–1370) holding a hand-painted landscape (`public/backdrops/lake-dusk/`, 5 parallax layers; more via `npm run paint` in broll-engine, copy the folder over). Crisp UI floating over painted art is the signature.
- **Type:** Geist **medium** (never bold) via `sans()`, Geist Mono via `mono()` for code/tool names, Newsreader italic via `ed()` for rare editorial accents ("research.", "smarter"). Light ink with `HALO` shadow when type sits on the painting.
- **Colour:** ONE orange accent (`C.orange`) for the key moment per beat. Pastels (`C.pastels`) only for tags. Green/red (`C.good`, `C.bad`) only carry meaning.
- **At most one panel on screen**, and it's a real thing (agent chat, editor, settings). Stats, labels and punchlines are bare type on the painting, never extra cards. Inside a panel: big type (≥40 px on screen), few words, one idea per beat.
- Captions: dark warm pill, Geist medium (from the theme). Full-screen titles: `<Title>` (Geist medium sentence case + orange Newsreader word), not the heavy ALL-CAPS `Emphasis`.

## Motion
- Calm and confident: critically damped springs (`sp(frame, at, "smooth"|"soft"|"snappy")`), `rise()` / `popIn()` entrances, expo-out easing. Nothing bouncy.
- `cameraAt(start, moves, frame)` → `<Stage cam anchor>`; place things with `<At x y>` in world px (zoom 1 = output px; on-screen size = font × zoom). Worlds sit apart in world space; the camera glides between neighbours and teleports under full-screen windows.
- Set `Stage anchor` to the current world's origin (ease it during long pans) so the painting never slides off its edges.
- Always `blur(0px)` at rest; never toggle `filter` to `undefined` mid-animation.

## Kit
`Stage`, `At`, `cameraAt`, `Panel` (title / url / tabs), `ToolRow`, `Status` (spinner → check), `Tag`, `Dot`, `TypeOn`, `Wd` (word reveal), `Rise`, `Title`, `Grain`, `CSfx`.

## Sound
`<CSfx name="whoosh|whooshAir|pop|popLight|click|shutter|typing|key" at variant? volume?/>` plays the level-matched broll-engine kit from `public/sfx/cursor/*.wav` (licensed, local only; `scripts/setup_assets.py` copies them from broll-engine via the `cursor/*.wav` entries in `assets.config.json`). Sound only on real events: whooshAir on layout cuts, whoosh on panel/camera moves, key on tools registering, click on real clicks, typing under typed text. Never risers, booms, glitches or memes.
