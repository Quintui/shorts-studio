# Kit reference

Everything here is imported from `src/lib/*` and `src/theme.ts`. Frames are 1080×1920 @ 30 fps. Coordinates are in px of that frame.

## The bright ASCII style kit (`lib/ascii.tsx`, default style)

The style, its layout and Kristian's rules: `ascii.md`. Reference edit: `examples/cost-math/Short.tsx`.

| | |
|---|---|
| `<Section from to backdrop seed calm drift/>` | one landscape (`BACKDROPS.hills/skyline/cloudsea/dawnhill/ridges/meadow`) for a split stretch; `calm` boxes thin the type under content |
| `AsciiCut cut={{in,out}} shot from to statement? band? fromScale` | a face window: landscape → paper type of his face → face (→ optional statement band) → paper → next landscape. `faceRange(cut)`, `cutEnd(cut)`, `CUT` timings |
| `<BackdropFlip at from to/>` | one landscape flips into another through type (34 f) |
| `<SpeakerCard shot cuts noFace? seams?/>` | the Speaker whose card comes in and goes out; hidden in cuts and `noFace` stretches |
| `<AsciiCaptions words surface y hidden?/>` | captions in the style (`surface(f)`: `"light"` / `"face"`; `y(f)`) |
| `<Win x y w h title right/>`, `GlassPane`, `Capsule`, `Sym`, `glass()` | Apple's Liquid Glass, Apple's way (Tahoe window, capsules, SVG icons) |
| `<SolidBar x y length thickness progress color vertical?/>`, `<Glow cx cy rx ry/>` | readable data: solid bars at true scale; a soft light ellipse behind data |
| `io(f, at, out, rise)` / `useIO`, `<Stream/>`, `<Typed/>`, `<Decode/>` | everything in and out; clean word streaming; typing; the ASCII accent for one key value |
| `LABEL`, `READ`, `accent()`, `SF`, `MONO`, `GRADE` | label colours, readable colours over a picture, the one accent, fonts, footage grade |

## Timing (`lib/timing.ts`)

```ts
const T = makeTimeline(words.words);       // from public/shorts/<name>/words.json
const A = (p: string, nth = 0) => T.f(T.at(p, nth));   // frame where the phrase starts
T.end("phrase")                            // seconds where the phrase ends
FPS                                        // 30
```

## Theme (`theme.ts`)

`light` (reference look), `dark` (worlds look), `pastel` (pastel worlds look; adds `pastel.soft.*` fill tints, `pastel.orange`, `pastel.paper`, `pastel.panel`) and `cursor` (warm near-black + painted landscape; adds `cursor.orange`, `cursor.base`, `cursor.panel`, `cursor.raised`, `cursor.pastels.*`, `cursor.good`/`bad`). Wrap the short in `<ThemeProvider value={THEME}>` and read it with `useTheme()`:
- `ink`, `muted`, `revealFrom`, `hairline`, `marker`
- `accents.{violet, red, cyan, green, blue, amber}`
- `chip`, `node`, `caption.{pill, full, y}`, `card`, `grade`, `grain`, `musicVolume`

## Layout pieces

| | |
|---|---|
| `<Backdrop variant?/>` | split-layout background from the theme: `GreyGrid`, `CreamGrid` or `BlackStage` (render it only when `!isFull(frame)`) |
| `<Speaker shot fps full=[[a,b],…]/>` | speaker card + head cut-out in split mode, punched-in face in the `full` windows, a 5-frame punch on each cut, and a freeze after the clip ends. `shot` comes from `public/shorts/<name>/shot.json` |
| `<Captions words isFull hidden=[[a,b]]/>` | one word / glued phrase at a time: theme pill in split, white text in full. `hidden` = windows where an Emphasis replaces it |
| `<Emphasis from to lines={["WRONG","SHAPE"]}/>` | big white ALL-CAPS title over the face (full windows only) |
| `<Grain opacity/>` | static grain overlay (`public/grain.png`) |

## Type

| | |
|---|---|
| `heavy(size, extra?)` | style object: Inter Tight 900, −0.055em, lh 0.88 |
| `serif(size, extra?)` | style object: Instrument Serif italic |
| `<W at={frame} style ink? from?>word</W>` | word reveal: blur + rise + colour settles `from → ink` (theme defaults). Use one per spoken word so lines build as they're said |
| `SANS`, `SERIF`, `MONO` | font families (`lib/fonts.ts`) |

## Graphics (`lib/kit.tsx`)

| | |
|---|---|
| `<Chip at size mono?>text</Chip>` | label chip with a left→right wipe |
| `<NodeBox at size>text</NodeBox>` | outlined box, border/text settle grey→ink with a spring |
| `<svg><Draw d from dur stroke width/></svg>` | path that draws itself on (connectors, arrows, underlines) |
| `<RedCircle cx cy rx ry from dur rot width color?/>` | hand-drawn marker loop (theme `marker` colour) |
| `<Spinner size stroke color speed/>` | loading ring |
| `fly(frame, start, dur, fromPose, toPose, ease?)` | style object. Pose = `{x,y,s,r,rx,ry,o}`; blur derived from on-screen velocity |
| `flyIO(frame, [inStart,dur,fromPose] \| null, [outStart,dur,toPose] \| null, rest?)` | enter → rest → exit in one call |
| `<Sfx src="whoosh.mp3" at={frame} volume dur?/>` | sound effect from `public/sfx/` |
| `clamp` | `{extrapolateLeft/Right: "clamp"}` for `interpolate` |

Typical exit: `flyIO(frame, null, [out, 8, { y: -300, rx: 60, r: -5, s: 0.9, o: 0 }])`.
Typical card entrance: `fly(frame, t, 12, { y: 520, r: 9, rx: -35, s: 0.75, o: 0 }, {})`.

## SFX names (`public/sfx/`, filled by `scripts/setup_assets.py`)

`whoosh`, `whoosh-fast`, `whoosh-air`, `whoosh-cinematic`, `laser-swoosh`, `pop`, `pop-light`, `click`, `typing`, `impact-cinematic`, `riser-short`, `sparkle-whoosh` (all `.mp3`). Add more via `assets.config.json`.

FASTEDITOR picks (pastel example): `fe-cut` (layout cuts), `fe-fly` / `fe-future` (camera flights), `fe-whip` / `fe-swish` (snaps), `fe-pop` / `fe-pop2` / `fe-bubble` (reveals, stacking), `fe-click` / `fe-select` (markers, equals), `fe-type` (printing), `fe-kaching` (money), `fe-tick` (time), `fe-sparkle` (hook), `fe-subdrop` / `fe-boom` (one big moment), `fe-riser` (into a roll), `fe-confirm`, `fe-snap`.

## 3D worlds (`lib/world.tsx`)

See `worlds.md`.

## Pastel worlds kit (`lib/pastel.tsx`)

For `theme.pastel` shorts, on top of the world camera:

| | |
|---|---|
| `display(size)` / `mono(size)` | Inter Tight 600 headline style / muted mono label style |
| `<Win title w h? ghost?>` | Cursor-style app window; `ghost` = dashed placeholder before its word |
| `<Tag color?>` | rounded pill label |
| `<Glow view p color size>` | soft painted light (use `pastel.soft.*`) |
| `<Dust view frame zMax?>` | warm specks for parallax |
| `floor(o, x0, x1, z0, z1, step)` | faint grid segments for `<Lines>` |
| `loop(c, rx, ry)` | marker-loop points for `<Path3 color={pastel.orange} progress>` |
| `pop(frame, t0)`, `fadeOut`, `count(frame, t0, d, to)` | back-out pop-in, fade, count-up that lands on a spoken number |
| `SNAP`, `GLIDE`, `FLIGHT`, `HOLD`, `backOut` | camera / motion easings |
| `PastelStage` (in `kit.tsx`) | the painted-paper backdrop |

## Cursor kit (`lib/cursor.tsx`)

For `theme.cursor` shorts (full guide: `cursor.md`). 2D camera, not the 3D world engine.

| | |
|---|---|
| `cameraAt(start, moves, frame)` | `{x, y, zoom}` from sequential `{at, dur, x?, y?, zoom?, ease?}` moves; log-space zoom + a breath of drift |
| `<Stage cam anchor? dim? tint? tintO?>` | the rounded painted card (`STAGE`, y 52–1370) with parallax layers from `public/backdrops/<painting>/`; children live in world px. `anchor` = current world origin |
| `<At x y anchor?>` | place children at a world point (`center` / `top` / `top-left`) |
| `sans(size)` / `ed(size)` / `mono(size)` | Geist medium / Newsreader italic / Geist Mono styles; `HALO` text shadow for type on the painting |
| `<Wd at out? ink?>` | one spoken word: rises in, colour settles from the dim reveal ink |
| `<Rise at out? preset?>` | a block that rises in (and sinks away) |
| `<Panel w title? url? tabs? right?>` | the one window on screen: dark warm panel, dots, title / URL pill / file tabs |
| `<ToolRow name args start doneAt hot?>`, `<Status start doneAt>` | tool-call row with spinner → check; `hot` lights it orange |
| `<Tag tone>`, `<Dot c>`, `<TypeOn text start cps>` | pastel pill, dot, typed text with an orange caret |
| `<Title from to lines size?>` | full-screen title: Geist medium sentence case, `{serif, accent}` parts |
| `sp(frame, at, preset)`, `prog(frame, at, dur, ease)`, `rise(t)`, `popIn(t)` | springs (`smooth`, `soft`, `gentle`, `snappy`), eased progress, entrances |
| `<CSfx name at variant? volume? dur?>` | `whoosh`, `whooshAir`, `pop`, `popLight`, `click`, `shutter`, `typing`, `key` (3 variants) |
