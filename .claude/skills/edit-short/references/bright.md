# Bright ASCII style (the default)

The long-form house style (bright ASCII, Bright UI v2) rebuilt for 1080×1920. Kit: `src/lib/bright.tsx`,
`src/lib/bright-extra.tsx`, `src/lib/ascii/` (the type engine). Theme: `theme.bright`. Examples: `examples/close-the-lid`,
`examples/voice-note-bug`, `examples/five-stages` (Mastra Factory, Nov 2026, approved and published).

## The shape of a short
- **On him:** `Speaker` shows him full-frame; `makeZoom(clips)` alternates a punch-in per clip, so every jump cut reads as a punch.
- **Text behind him:** `BehindType` puts big white SF type high on the wall, decoding letter by letter, with his head (head_alpha) in front.
  Use it for the hook, for statements ("0 lines / of code."), and for the payoff. The last line is blue.
- **Worlds (2–3 per short):** `World` sweeps his frame into type rising from the bottom, then flips it cell by cell into a pale portrait
  landscape (`BACKDROP("hills" | "ridges" | "cloudsea" | "dawnhill" | "skyline" | "meadow")`). The content sits on a `Haze`, and he drops
  into the card. Put the in and out sweeps on clip seams (`[SEAM[i] - 6, SEAM[j] + 8]`): the sweep hides the jump cut.
  Use `enter="open"` to open the short on a World. `to: END + 40` holds a World to the end.
- **Speaker card (in Worlds):** wide (`CARD` 1008 px), running off the bottom of the frame, chest-up with the room around him (chair,
  mic, curtain), and his head pops out over the card's top edge onto the landscape. Captions in a World sit above his head. Kristian
  asked for exactly this look (30 Nov 2026). Never go back to a tight face crop in the card.
- **Captions:** short lines that rise word by word. One or two `keys` per short land as a blue mono readout.

## Content on a World
- Flat Bright UI only: `Win` (a window with a mono path title), rows (radius = height / 2), chips, `Step` (a spinner that ticks to a check,
  or `bad` for a red mark), `Crop` + `Ring` for real screenshots with a ring drawn on, avatars, and message bubbles.
- Headlines: `head(96–110)`, two lines, the second in `C.blue`. Swap headlines on beats with a crossfade + lift (see `Heads` in five-stages).
- One accent: Apple blue. Red/green only when they carry meaning (a bug, before/after, stopped).
- Real artefacts beat mockups: the user's own screenshots, recordings and PR images (copy them into `public/screens/`).
- **No empty frames:** a window or headline must never sit empty for more than ~0.5 s waiting for its content. When the words that
  fill it come later, bring a related element in on entry (a task card, the first line) and let the rest arrive on the words.
- Keep content in y 140–1200. The card and his head take y ≥ 1290; the World caption sits around y 1225.

## Traps that cost a render
- A `BehindType` line `at` < 4 makes the head layer start before frame 0 (`trimBefore` must be ≥ 0), and the frame crashes.
- A payoff line decodes letter by letter (~1.6 frames per character + 9): start it early enough to land solid before `END`.
- `retext` merges tokens and keeps the last token's punctuation, so don't put the punctuation in the replacement too
  (`[["MasterFactory."], "Mastra Factory"]`, not `"Mastra Factory."`).
- A repeated phrase needs `A("shared board", 1)` for the second time it's said.
