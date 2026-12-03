---
name: find-shorts
description: Transcribe a long-form talking-head video with Whisper and propose ranked vertical-short candidates with exact source cut points. Use when the user drops a video into input/ (or points at one) and asks for shorts, clips, highlights, or "what can we cut from this".
---

# Find shorts

Goal: a ranked list of shorts the user can say yes/no to, each with **exact in/out points** and a reason it will work, saved to `work/shorts-plan.md`.

## 1. Transcribe (skip if `work/transcript.json` exists for this video)

```bash
python3 scripts/transcribe.py              # the single video in input/
python3 scripts/transcribe.py path/to.mov  # or a specific file
```

Large-v3-turbo on an M-series Mac runs at about 3–4 min per 10 min of video. Run it in the background and look at the footage meanwhile:

```bash
ffmpeg -i <video> -vf "fps=1/20,scale=480:-1,tile=6x6" -frames:v 1 work/contact.jpg
```

Note whether it's a single talking-head shot (the template assumes landscape talking head and builds the 9:16 frame itself), where the speaker sits, and whether there are screen recordings you could use as B-roll.

Then read `work/transcript.md` end to end. Read the whole thing, not just a skim, because good shorts hide in asides.

## 2. What makes a good short here

The best candidates:
- **Say what it's about first.** The viewer has never seen the long-form. Within the first ~5 s the short names its subject in his own words: the product, the feature or the question ("Claude Code has this new setting called Code Mode…"). A number or a claim about an unnamed "it" ("without it, it costs $1.38") isn't a hook. It's a fact about nothing. If a segment never names its subject, borrow the line that does from elsewhere (usually the video's intro) and put it first, then the hook. The best opening does both at once ("Claude Code has this new setting called Code Mode, and the number I keep seeing is 70% fewer tokens").
- **Stand alone.** No "as I showed earlier". Every "it", "this" and "that" needs its subject named earlier in the short (or a visual on screen that carries it).
- **Hook right after (or inside) that context line:** a claim, a number, a contrarian take, a question, or a problem the viewer has ("most results take a while"). A strong line from later can be a **cold open**, but only once the subject has been named.
- **Have one idea and a payoff.** The last line should land (a takeaway, a reveal, a number).
- **Run 25–45 s** (max ~60).
- **Can be visualised.** Mechanisms, comparisons, numbers, before/after, lists and processes give the edit something to build. Pure opinion with nothing to draw makes a weaker short.

Rank by hook strength × standalone-ness × visual potential. Flag shorts that need B-roll the user may not have (screen recordings of their product).

**Stitching is allowed and often better.** Pull a cold open from one place, the body from another, and the payoff from the takeaways section. Trim stumbles, false starts, "like/I don't know" filler and redundant sentences. Check that the stitched text reads naturally.

## 3. Write `work/shorts-plan.md`

For each candidate:
- **Title.** The hook as a line of text.
- **Context.** The line that tells a new viewer what the short is about, with its time. If it comes from another part of the video, say so.
- **Length.**
- **Why it works.** One line.
- **A table of segments:** `In → Out` (mm:ss.ss of the source) plus the exact words.
- **Notes:** what to trim, what visual the beat wants, and any B-roll needed.
- **A visual idea per beat.** A sentence or two, so the user can picture the edit.

The `In → Out` points in the plan are *proposals* from Whisper timings. Say so. They get verified in `cut-short`.

## 4. Hand over

Summarise the top picks in chat (title, length, one-line why), link `work/shorts-plan.md`, and ask:
- which short(s) to make first
- the style: bright ASCII by default (the house style); dark worlds, light reference, pastel worlds or cursor only if they ask (see `examples/`)
- whether they have B-roll for the ones that need it

Then continue with the **cut-short** skill.
