/**
 * Short: __NAME__ — the bright ASCII style (theme.ascii, lib/ascii.tsx).
 *
 * Built by scripts/new_short.py. Media + timings come from public/shorts/__NAME__/ (written by scripts/prep_short.py).
 * Before editing read .claude/skills/edit-short/SKILL.md, references/ascii.md, and examples/cost-math/Short.tsx
 * (the reference edit in this style).
 *
 * Storyboard (fill in): one visual idea per 1.5–4 s, anchored to words.
 *   S1 hook   (split, <backdrop>)   …
 *   CUT 1     (face)                … on a clip seam; optional statement on the paper band
 *   S2 …      (split, <backdrop>)   …
 */
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import words from "../../../public/shorts/__NAME__/words.json";
import shot from "../../../public/shorts/__NAME__/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import { AsciiCaptions, AsciiCut, BACKDROPS, CUT, Glow, MONO, READ, SF, Section, SpeakerCard, cutEnd, faceRange, io, landscapeScale, type Cut } from "../../lib/ascii";
import { ThemeProvider, ascii } from "../../theme";

const THEME = ascii;
/** Speech length + a short tail to land the last beat. */
export const DURATION = Math.round((words.duration + 0.8) * 10) / 10;
const END = Math.round(DURATION * FPS);

const T = makeTimeline(words.words);
/** Frame of a spoken phrase: A("spinning wheel"), A("workflow", 2) for the 3rd occurrence. */
const A = (phrase: string, nth = 0) => T.f(T.at(phrase, nth));

/* ------------------------------------------------------------------ edit plan
 * Face windows are AsciiCuts: { in: the landscape starts turning into type, out: the paper starts covering him again }.
 * Put them on clip seams (out ≤ seam − 14). Sections run between them, one backdrop each.
 */
const CUT_1: Cut = { in: Math.round(END * 0.4), out: Math.round(END * 0.4) + 75 };
const DRIFT = 0.03;
const S1: [number, number] = [0, CUT_1.in + 4];
const S2: [number, number] = [CUT_1.out + CUT.cover, END];

/* ------------------------------------------------------------------ beats (absolute frames; every element in AND out) */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const OUT = CUT_1.in - 10;
  return (
    <AbsoluteFill>
      <Glow cx={540} cy={520} rx={620} ry={460} style={io(f, 0, OUT, 0)} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 170, textAlign: "center", fontFamily: MONO, fontWeight: 600, fontSize: 32, letterSpacing: ".16em", color: READ.label, ...io(f, 0, OUT) }}>
        EYEBROW
      </div>
      <div style={{ position: "absolute", left: 80, right: 80, top: 320, textAlign: "center", fontFamily: SF, fontWeight: 700, fontSize: 96, letterSpacing: "-.035em", lineHeight: 1.04, color: READ.strong, ...io(f, 6, OUT) }}>
        replace me
      </div>
    </AbsoluteFill>
  );
};

const [FACE_A, FACE_B] = faceRange(CUT_1);
const surface = (f: number) => (f >= FACE_A && f < FACE_B ? "face" : "light") as "face" | "light";

export const ShortTemplate: React.FC = () => (
  <ThemeProvider value={THEME}>
    <AbsoluteFill style={{ background: "#e9ece9" }}>
      <Section from={S1[0]} to={S1[1]} backdrop={BACKDROPS.hills} seed={3} drift={DRIFT} calm={[{ x0: 60, x1: 1020, y0: 120, y1: 1000 }]} />
      <Section from={S2[0]} to={S2[1]} backdrop={BACKDROPS.skyline} seed={4} drift={DRIFT} calm={[{ x0: 60, x1: 1020, y0: 120, y1: 1000 }]} />

      <Hook />

      <SpeakerCard shot={shot} cuts={[CUT_1]} />
      <AsciiCut cut={CUT_1} shot={shot} from={BACKDROPS.hills} to={BACKDROPS.skyline} seedFrom={3} seedTo={4} fromScale={landscapeScale(CUT_1.in - S1[0], DRIFT, S1[1] - S1[0])} />

      <AsciiCaptions words={words.words} surface={surface} y={() => 1205} />
      <Audio src={staticFile("shorts/__NAME__/music.mp3")} volume={THEME.musicVolume} />
    </AbsoluteFill>
  </ThemeProvider>
);

// Keep linters quiet until these are used.
void A;
void cutEnd;
