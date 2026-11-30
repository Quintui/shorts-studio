/**
 * Short: __NAME__ (bright ASCII style, the house style: lib/bright.tsx + lib/bright-extra.tsx)
 *
 * Built by scripts/new_short.py. Media + timings come from public/shorts/__NAME__/ (scripts/prep_short.py).
 * Read .claude/skills/edit-short/SKILL.md first, then the bright examples: examples/close-the-lid,
 * examples/voice-note-bug, examples/five-stages.
 *
 * The shape: him full-frame (punch-in zoom alternates per clip), white SF type behind his head (BehindType), and 2–3
 * Worlds: his frame turns to type, flips into a pale portrait landscape, flat Bright UI content sits on it, and he drops
 * into the wide card at the bottom with his head popping out over its top edge. Put World in/outs on clip seams.
 */
import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import rawWords from "../../../public/shorts/__NAME__/words.json";
import shot from "../../../public/shorts/__NAME__/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import { BACKDROP, BehindType, C, Captions, Haze, Rise, Speaker, SpeakerCard, World, head, makeZoom, retext, seams, type Cut } from "../../lib/bright";
import { CSfx } from "../../lib/cursor";
import { ThemeProvider, bright } from "../../theme";

const THEME = bright;
/** Fix Whisper's spelling of names here: [[tokens], "replacement"]. */
const WORDS = retext(rawWords.words, []);
const words = { ...rawWords, words: WORDS };
/** Speech length + a short tail to land the last beat (render.py assumes exactly this formula). */
export const DURATION = Math.round((words.duration + 0.8) * 10) / 10;
const END = Math.round(DURATION * FPS);
const T = makeTimeline(words.words);
/** Frame of a spoken phrase (0 until the cut exists, so the bundle still builds). A("workflow", 1) = 2nd occurrence. */
const A = (phrase: string, nth = 0) => (words.clips.length ? T.f(T.at(phrase, nth)) : 0);
const CUT: Cut = { shot, words, zoom: makeZoom(words.clips) };
const SEAM = seams(words.clips).map((s) => Math.round(s * FPS));

/* ------------------------------------------------------------------ edit plan */

/** World beats [from, to) in frames. A sweep in/out over a seam hides the jump cut: [SEAM[i] - 6, SEAM[j] + 8]. */
const W1: [number, number] = [(SEAM[0] ?? 60) - 6, (SEAM[1] ?? 150) + 8];
const WORLDS = [W1];

const World1: React.FC = () => (
  <>
    <Haze boxes={[{ x0: 80, x1: 1000, y0: 150, y1: 1150 }]} strength={0.8} />
    <Rise at={W1[0] + 24} style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center" }}>
      <span style={head(100)}>
        Headline.
        <br />
        <span style={{ color: C.blue }}>Second line.</span>
      </span>
    </Rise>
  </>
);

export const ShortTemplate: React.FC = () => (
  <ThemeProvider value={THEME}>
    <AbsoluteFill style={{ background: "#000" }}>
      <Speaker cut={CUT} worlds={WORLDS} end={END} />
      {/* text behind his head; never start a line before frame 4 (the head layer can't start before 0) */}
      <BehindType cut={CUT} lines={[{ text: "Hook line", at: 6, size: 150 }, { text: "in blue.", at: 20, size: 150, blue: true }]} out={W1[0] + 6} top={130} />
      <World cut={CUT} from={W1[0]} to={W1[1]} backdrop={BACKDROP("hills")} calm={[{ x0: 60, x1: 1020, y0: 140, y1: 1200 }]}>
        <World1 />
      </World>
      <SpeakerCard cut={CUT} worlds={WORLDS} />
      <Captions words={words.words} worlds={WORLDS} keys={[]} />
      <Audio src={staticFile("shorts/__NAME__/music.mp3")} volume={THEME.musicVolume} />
      <CSfx name="whooshAir" at={W1[0] - 2} />
      <CSfx name="whooshAir" at={W1[1] - 16} />
      {SEAM.filter((s) => !WORLDS.some(([a, b]) => s >= a - 10 && s < b + 10)).map((s, i) => (
        <CSfx key={`s${i}`} name="whoosh" at={s - 3} volume={0.18} />
      ))}
      {void A}
    </AbsoluteFill>
  </ThemeProvider>
);
