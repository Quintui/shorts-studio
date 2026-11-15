# The bright ASCII style (default)

Kristian's house look since 15 Nov 2026, the same as his long-form videos (longform-studio `STYLE.md`), made for a
tall frame watched on a phone. Kit: `src/lib/ascii.tsx`. Theme: `theme.ascii`. Reference edit:
`examples/cost-math/` (read its `Short.tsx` before building; its `preview.mp4` shows the motion).
Quotes are his.

## The look in one paragraph

Subtle, near-photographic film-look landscapes (`BACKDROPS.*`, tall, pale sky in the top two thirds) with
type gathered in drifting patches, densest high in the sky. His face turns into ink-on-paper type and back
(`AsciiCut`). Words are SF Pro, numbers and labels SF Mono. ONE accent, Apple blue `#0A84FF`
(`accent(...)`). UI is built the way Apple builds it (macOS Tahoe / iOS 26 Liquid Glass). Data is solid and
readable. Everything moves cleanly; the ASCII is the accent, never the content.

## Layout (1080 × 1920)

| zone | y | what |
|---|---|---|
| content | 120–1120 | windows, charts, statements (split layout) |
| caption | centre 1205 | `AsciiCaptions`, between the content and the card |
| speaker card | 1410–1970 | `SpeakerCard`: card 72→1008 wide, his head pops ~120 px above it |
| no-face stretches | 120–1500 content, caption at ~1660 | when he reads off a script, the card leaves and graphics take the frame |

## The pieces and how a short is put together

1. **Sections.** Each split stretch is a `<Section from to backdrop seed calm drift>`: one landscape per
   section, a different backdrop per section (never the same picture twice in a row). Content components sit
   above the sections and use absolute frames (`A("word")`).
2. **Face windows: `AsciiCut`.** `cut = { in, out }`. From `in`, the section's landscape gathers into full type and
   flips into paper type made of his face (16 f); the paper falls away top first (14 f) to show his face. At `out`
   the paper covers him again (14 f), flips into the NEXT section's landscape (10 f) and settles (18 f).
   - `statement={{ lines, accentWord }}`: the paper stops as a band under his chin (`band`, default y 1330) holding
     one thesis line (SF Pro 700, 84 px, the accent word in blue). Hide captions while it's up.
   - Put cuts on **clip seams**: the paper covers the jump cut. On the way in, a seam anywhere in
     `[in, in + 16)` is hidden (the card has left by `in`, and the type is opaque until `in + 16`). On the way out,
     time `out` so the paper fully covers his face before the seam (`out` ≤ seam − 14).
   - The next section's content can start coming in during the settle (from `cutEnd(cut) − 12`), so the landscape
     isn't bare for long.
   - Pass `fromScale={landscapeScale(cut.in − section.from, drift, section length)}` so the hand-over doesn't jump.
   - Speaker `full` windows come from `faceRange(cut)`; the next section's content comes in from `cutEnd(cut)`.
   - 1–2 cuts per 30–45 s short, each 1.5–3 s of face. The cut itself is the signature move: don't stack effects on it.
3. **`SpeakerCard`** wraps the Speaker: the card rises in and sinks out (never pops), hides under a cut's type, and
   leaves for `noFace` stretches. `seams` punches the card on a seam inside a split stretch (a small jump-cut cover).
4. **`BackdropFlip at`**: one landscape flips into another through type (34 f). Use it on a seam when his face isn't
   on screen, or to change world between two split stretches. Its canvas covers the whole frame, so when the card is
   on screen put it in the tree BELOW `SpeakerCard` (with the sections); above the card only when the card is hidden
   (as in cost-math's no-face stretch).
5. **`AsciiCaptions words surface y hidden`**: one or two words at a time, SF Pro 700 66 px, fading in and rising;
   numbers decode in SF Mono in the accent. `surface(f)` = `"face"` inside face windows (white on a soft dim) and
   `"light"` elsewhere (ink on a soft light glow). `y(f)` = 1205 in split, ~1660 in no-face stretches.
6. **Content** (split or no-face), one idea per 1.5–4 s, anchored to words:
   - `Win` (a macOS Tahoe window): solid `#fbfbfc` content, glass capsule toolbar (`title`, `right`), radius 44.
     Text inside ≥ 36 px. Chats, terminals, editors, settings, docs all go in a `Win`.
   - `SolidBar` (horizontal or vertical, true scale) + labels in `READ` colours + a `Glow` behind the chart.
   - Bare type on the landscape (statements, an equation, a big number) with `Glow` behind and a `calm` box on the
     section so the ASCII thins out under it.
   - `Decode` for ONE key value per beat (a number, a ratio). `Stream` for answers and code. `Typed` for input.
   - `GlassPane`, `Capsule`, `Sym` for any other control (composer, buttons, status, chips).
7. **Sound:** voice + the music bed (`<Audio src=…music.mp3 volume={THEME.musicVolume}/>`). **No sound effects**:
   "let's not use any sound effects becuase I don't like sound of it".

## Rules (his words)

- **Everything comes in and goes out.** "another important thing is to have transitions of everything in and out ..
  it shouldnt just appear from nowhere". Every element enters with `io(f, at, out)` / `useIO` (fade + 8–30 px rise,
  soft blur, 8–12 f) and leaves before its section ends. Swaps crossfade. Lines and bars draw on. Lists arrive one item
  at a time. Nothing is cut off by a section or cut starting.
- **Balance: clean motion for content, ASCII for accents.** "when we are showing streaming .. it is better to show clean
  animation of streaming .. like fade in with slight slide in". Answers, code, results and bubbles stream word by
  word (`Stream`). ASCII only on: the landscapes, the cuts, one key value (`Decode`), the growing edge of a bar.
  Never a glyph scramble on code or reading content: "streaming of the code doesnt really look good with this ascii".
- **Visibility first.** "this is not really visible we need to make sure that visiblity is priority". Labels on a
  landscape use `READ` (strong / label, never faint tertiary), words ≥ 40 px, captions ≥ 60 px, key numbers ≥ 90 px.
  Data sits on a `Glow` (a soft ellipse that fades to nothing, never a box: a box-shaped haze reads as a white card)
  with a `calm` box on the section.
- **Charts are solid.** Bars are `SolidBar` at true scale: "the graph is not fully redable" (glyph-only bars were).
  Glyphs are texture only.
- **Apple's glass, Apple's way.** "it shouldnt be full glass but like in apple style and you can folow their
  guidelines .. every ui piece should be kind of like this". Content solid, controls glass capsules, concentric
  corners, SVG icons (`Sym`), never black text on see-through glass, never a big glass panel holding text.
- **Highlights: focus + underline, no boxes.** Everything else fades back and one blue stroke draws under the exact
  words (`FocusMarks` in `src/ascii/Focus.tsx`, or a `backgroundImage` underline on a span). "I dont like this
  selection of the ui I looks very ai .. not in our style" (on a filled box).
- **One accent.** Blue for the one thing that matters in a beat; ink for everything else. Green/red only for meaning
  (pass/fail). No orange, no serif, no pastel palettes, no ALL-CAPS emphasis titles, no text shadows, no chips/pills
  as decoration.
- **Never show past the edge** of a backdrop (no camera or scale move that reveals the plain background):
  "there is white spot like off the background".
- **Hook:** frames 0–60 busy and on-message (content arrives by frame ~10). **Ending:** the biggest type of the short
  on the payoff, held ~0.8 s after speech.

## Checklist before hand-over (look at the stills + motion strips)

- [ ] Every element enters and leaves (scrub the first and last 15 f of each beat and each cut).
- [ ] Every label reads at phone size; nothing faint over the picture; no box-shaped haze.
- [ ] Each cut covers its seam; the face appears only after the paper falls; captions hidden under a statement.
- [ ] One accent per beat; no ASCII scramble on content; bars solid at true scale.
- [ ] UI pieces are Tahoe/iOS 26: solid content, glass capsules, SVG icons.
- [ ] Different backdrop per section; no background edge visible.
- [ ] No SFX; music bed at `THEME.musicVolume`; QA passed. QA's "local flicker" list: frames where a small element
      vanished for a frame or two. `npm run render` re-renders those and keeps only what repeats (blinks, a decoding
      number); look at any frame it still lists.

**QA and the hidden speaker.** `scripts/qa.py` flags frames where the bottom speaker area isn't the speaker. In this
style that's often on purpose (a cut's type, the statement band, no-face stretches), so list those frames in
`src/shorts/<name>/qa.json`: `{"noSpeaker": [[from, to], …]}` (from = the card starts leaving, to = it's back;
see `examples/cost-math/qa.json`). Everything else QA flags is a real problem.
