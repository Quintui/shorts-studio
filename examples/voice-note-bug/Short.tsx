/**
 * Short: voice-note-bug — "I sent my agent a voice note. It found a real bug." Bright ASCII style (lib/bright.tsx),
 * from the raw A-roll cut. Real artefacts from the run: his Slack voice note, the agent's own screenshot of the
 * sidebar bug, the before/after from PR #17.
 *
 *   W0 (open)  hills: the voice note → four steps tick as he says them (cloud, screenshot, issue, reported)
 *   FULL       "The bug:" / "in the sidebar." behind him
 *   W1         ridges: the real sidebar, the row ringed → (seam) the agent's zoomed screenshot → "@oompa build it"
 *   FULL       "Plan." / "Approve." / "Build." behind him, word by word
 *   W2         cloudsea (sweep on seam 4): before / after rows from the PR, review approved
 *   FULL       payoff "Voice note in." / "Pull request out."
 */
import React from "react";
import { AbsoluteFill, Audio, Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import rawWords from "../../../public/shorts/voice-note-bug/words.json";
import shot from "../../../public/shorts/voice-note-bug/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import { BACKDROP, BehindType, C, Captions, Haze, Rise, SHADOW, SF, Speaker, SpeakerCard, Win, World, head, label, makeZoom, mono, retext, seams, type Cut } from "../../lib/bright";
import { CSfx } from "../../lib/cursor";
import { Crop, Ring, Step } from "../../lib/bright-extra";
import { ThemeProvider, bright } from "../../theme";

const THEME = bright;
const WORDS = retext(rawWords.words, [
  [["MasterFactory."], "Mastra Factory"],
  [["You", "can", "actually", "see"], "I can actually see"],
  [["you", "can", "just", "ask"], "I can just ask"],
  [["Then", "I", "just", "fixed"], "Then it just fixed"],
]);
const words = { ...rawWords, words: WORDS };
export const DURATION = Math.round((words.duration + 0.8) * 10) / 10;
const END = Math.round(DURATION * FPS);
const T = makeTimeline(words.words);
/** Frame of a spoken phrase (0 until the cut exists, so the bundle still builds). */
const A = (phrase: string, nth = 0) => (words.clips.length ? T.f(T.at(phrase, nth)) : 0);
const CUT: Cut = { shot, words, zoom: makeZoom(words.clips) };
const SEAM = seams(words.clips).map((s) => Math.round(s * FPS));
const co = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out3 = Easing.out(Easing.cubic);

/* ------------------------------------------------------------------ edit plan */

const W0: [number, number] = [0, (SEAM[0] ?? 312) + 8];
const W1: [number, number] = [A("where the icon") - 8, (SEAM[2] ?? 870) + 8];
const W2: [number, number] = [(SEAM[3] ?? 1066) - 6, (SEAM[4] ?? 1219) + 8];
const WORLDS = [W0, W1, W2];

/* ------------------------------------------------------------------ pieces */

/** A Slack-style message from him or the bot. */
const Bubble: React.FC<{ at: number; text: React.ReactNode; bot?: boolean }> = ({ at, text, bot }) => (
  <Rise at={at} d={18}>
    <div style={{ display: "flex", gap: 22, alignItems: "center", padding: "22px 30px", borderRadius: 30, background: C.surface, boxShadow: SHADOW, width: 900 }}>
      {bot ? (
        <Img src={staticFile("screens/oompa-icon.png")} style={{ width: 70, height: 70, borderRadius: 16, flex: "none" }} />
      ) : (
        <div style={{ width: 70, height: 70, borderRadius: 16, background: "#3b4a5a", flex: "none", display: "flex", alignItems: "center", justifyContent: "center", ...head(32, "#fff") }}>K</div>
      )}
      <div>
        <div style={label(22, bot ? C.blue : C.ink2)}>{bot ? "oompa · agent" : "kristian"}</div>
        <div style={{ marginTop: 6, fontFamily: SF, fontSize: 42, letterSpacing: "-0.02em", color: C.ink, lineHeight: 1.2 }}>{text}</div>
      </div>
    </div>
  </Rise>
);

/* ------------------------------------------------------------------ W0: one voice note, four things happen */

const World0: React.FC = () => {
  const f = useCurrentFrame();
  const play = interpolate(f, [4, A("that's it")], [0, 1], co);
  return (
    <>
      <Haze boxes={[{ x0: 90, x1: 990, y0: 150, y1: 1220 }]} strength={0.8} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center" }}>
        <Rise at={0}>
          <span style={head(100)}>One voice note.</span>
        </Rise>
        <Rise at={A("found an actual issue") - 2}>
          <span style={head(100, C.blue)}>A real bug.</span>
        </Rise>
      </div>
      {/* his actual voice note in Slack, playing */}
      <Rise at={2} style={{ position: "absolute", left: 90, top: 410 }}>
        <div style={{ position: "relative", borderRadius: 26, overflow: "hidden", background: "#fff", boxShadow: SHADOW }}>
          <Crop src="screens/voice-note.png" srcW={1124} crop={{ x: 20, y: 18, w: 1000, h: 236 }} scale={0.9}>
            {/* playhead sweeping the waveform */}
            <div style={{ position: "absolute", left: (258 - 20) * 0.9, top: (140 - 18) * 0.9, width: (735 - 258) * 0.9 * play, height: 80 * 0.9, background: "rgba(18,100,163,.28)", mixBlendMode: "normal", borderRadius: 6 }} />
          </Crop>
        </div>
      </Rise>
      <div style={{ position: "absolute", left: 90, top: 680, display: "flex", flexDirection: "column", gap: 18 }}>
        <Step at={A("launched") - 2} text="Launched the app in the cloud" />
        <Step at={A("took a screenshot") - 2} text="Took a screenshot" />
        <Step at={A("found an actual issue") - 2} text="Found an actual issue" bad />
        <Step at={A("reported") - 2} text="Reported it back to me" />
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ W1: the real bug, then "build it" */

// sidebar card in sidebar-branch-overlap.png (1833×637): x 40–550, y 82–562; the hovered row y 422–494
const SB = { x: 40, y: 82, w: 510, h: 480 };
const SBS = 1.62;
// the agent's own zoomed view: x 600–1792, y 84–300
const ZM = { x: 604, y: 88, w: 1184, h: 208 };
const ZMS = 0.76;

const World1: React.FC = () => {
  const f = useCurrentFrame();
  const t0 = W1[0] + 24;
  const swap = (SEAM[1] ?? 623) - 4;
  const toB = interpolate(f, [swap, swap + 14], [0, 1], { ...co, easing: Easing.out(Easing.poly(4)) });
  const ask = A("ask it to go") - 4;
  return (
    <>
      <Haze boxes={[{ x0: 70, x1: 1010, y0: 150, y1: 1220 }]} strength={0.8} />
      {/* A: the sidebar row */}
      <div style={{ position: "absolute", inset: 0, opacity: 1 - toB, transform: `translateY(${-40 * toB}px)`, filter: `blur(${(toB * 8).toFixed(2)}px)` }}>
        <Rise at={t0} style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center" }}>
          <span style={head(96)}>
            The icon sits
            <br />
            <span style={{ color: C.blue }}>on the title.</span>
          </span>
        </Rise>
        <Rise at={t0 + 6} style={{ position: "absolute", left: (1080 - SB.w * SBS) / 2, top: 400 }}>
          <Win w={SB.w * SBS} title="openchat · sidebar">
            <Crop src="screens/sidebar-branch-overlap.png" srcW={1833} crop={SB} scale={SBS}>
              <Ring at={A("overlapping") - 2} x={(440 - SB.x) * SBS} y={(436 - SB.y) * SBS} w={48 * SBS} h={44 * SBS} color={C.bad} r={22} />
            </Crop>
          </Win>
        </Rise>
      </div>
      {/* B: what the agent sent back */}
      <div style={{ position: "absolute", inset: 0, opacity: toB, transform: `translateY(${(1 - toB) * 40}px)`, filter: `blur(${toB < 0.999 ? ((1 - toB) * 8).toFixed(2) : 0}px)` }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center" }}>
          <span style={head(96)}>
            The agent
            <br />
            <span style={{ color: C.blue }}>saw it too.</span>
          </span>
        </div>
        <div style={{ position: "absolute", left: 90, top: 420 }}>
          <Bubble at={swap + 4} bot text="Found it. Screenshot attached:" />
        </div>
        <Rise at={swap + 12} style={{ position: "absolute", left: (1080 - ZM.w * ZMS) / 2, top: 600 }}>
          <div style={{ borderRadius: 22, overflow: "hidden", boxShadow: SHADOW, background: "#fff" }}>
            <Crop src="screens/sidebar-branch-overlap.png" srcW={1833} crop={ZM} scale={ZMS} />
          </div>
        </Rise>
        <div style={{ position: "absolute", left: 90, top: 860 }}>
          <Bubble at={ask} text={<>@oompa go and <b>build it</b></>} />
        </div>
      </div>
      <CSfx name="click" at={A("overlapping") - 2} volume={0.32} />
      <CSfx name="whoosh" at={swap} volume={0.26} />
      <CSfx name="popLight" at={swap + 4} volume={0.24} />
      <CSfx name="typing" at={ask} dur={14} />
      <CSfx name="pop" at={ask + 12} volume={0.22} />
    </>
  );
};

/* ------------------------------------------------------------------ W2: before / after from the PR */

// fix-sidebar-before-after.png (928×527): before row x 58–780, y 158–254; after row y 372–468
const ROW = { w: 722, h: 96 };
const RS = 1.24;

const World2: React.FC = () => {
  const t0 = W2[0] + 24;
  const review = A("review stage") - 2;
  return (
    <>
      <Haze boxes={[{ x0: 70, x1: 1010, y0: 150, y1: 1220 }]} strength={0.8} />
      <Rise at={t0} style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center" }}>
        <span style={head(100)}>
          Fixed.
          <br />
          <span style={{ color: C.blue }}>Reviewed.</span>
        </span>
      </Rise>
      {[
        { y: 158, tag: "Before", color: C.bad, top: 430, at: t0 + 4 },
        { y: 372, tag: "After", color: C.good, top: 690, at: A("fixed an actual issue") + 4 },
      ].map((r) => (
        <Rise key={r.tag} at={r.at} style={{ position: "absolute", left: (1080 - ROW.w * RS) / 2, top: r.top }}>
          <div style={{ ...label(26, r.color), marginBottom: 14 }}>{r.tag}</div>
          <div style={{ borderRadius: 24, overflow: "hidden", boxShadow: `${SHADOW}, 0 0 0 5px ${r.color}` }}>
            <Crop src="screens/fix-sidebar-before-after.png" srcW={928} crop={{ x: 58, y: r.y, w: ROW.w, h: ROW.h }} scale={RS} />
          </div>
        </Rise>
      ))}
      <Rise at={review} style={{ position: "absolute", left: 0, right: 0, top: 960, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18, height: 92, padding: "0 36px", borderRadius: 46, background: C.surface, boxShadow: SHADOW }}>
          <div style={{ width: 46, height: 46, borderRadius: 23, background: C.good, display: "flex", alignItems: "center", justifyContent: "center", ...head(28, "#fff") }}>✓</div>
          <span style={mono(34, C.ink)}>PR #17</span>
          <span style={mono(34, C.ink3)}>review passed</span>
        </div>
      </Rise>
      <CSfx name="popLight" at={A("fixed an actual issue") + 4} volume={0.26} />
      <CSfx name="pop" at={review} volume={0.24} />
    </>
  );
};

/* ------------------------------------------------------------------ composition */

export const ShortVoiceNoteBug: React.FC = () => (
  <ThemeProvider value={THEME}>
    <AbsoluteFill style={{ background: "#000" }}>
      <Speaker cut={CUT} worlds={WORLDS} end={END} />
      <BehindType cut={CUT} lines={[{ text: "The bug:", at: A("we had an issue") - 2, size: 150 }, { text: "in the sidebar.", at: A("sidebar") - 2, size: 130, blue: true }]} out={W1[0] + 6} top={130} />
      <BehindType cut={CUT} lines={[{ text: "Plan.", at: A("planning stage") - 2, size: 120 }, { text: "Approve.", at: A("approved") - 2, size: 120 }, { text: "Build.", at: A("into the building") - 2, size: 120, blue: true }]} out={W2[0] + 6} top={110} />
      <BehindType cut={CUT} lines={[{ text: "Voice note in.", at: A("and that's the idea") - 2, size: 140 }, { text: "Pull request out.", at: A("and that's the idea") + 8, size: 120, blue: true }]} out={END + 30} top={130} />

      <World cut={CUT} from={W0[0]} to={W0[1]} backdrop={BACKDROP("hills")} enter="open" calm={[{ x0: 60, x1: 1020, y0: 140, y1: 1220 }]}>
        <World0 />
      </World>
      <World cut={CUT} from={W1[0]} to={W1[1]} backdrop={BACKDROP("ridges")} seed={3} calm={[{ x0: 40, x1: 1040, y0: 140, y1: 1220 }]}>
        <World1 />
      </World>
      <World cut={CUT} from={W2[0]} to={W2[1]} backdrop={BACKDROP("cloudsea")} seed={5} calm={[{ x0: 40, x1: 1040, y0: 140, y1: 1220 }]}>
        <World2 />
      </World>
      <SpeakerCard cut={CUT} worlds={WORLDS} />

      <Captions words={words.words} worlds={[[-40, W0[1]], W1, W2]} keys={["bug", "screenshot"]} />

      <Audio src={staticFile("shorts/voice-note-bug/music.mp3")} volume={THEME.musicVolume} />
      <CSfx name="whooshAir" at={W0[1] - 16} />
      <CSfx name="whooshAir" at={W1[0] - 2} />
      <CSfx name="whooshAir" at={W1[1] - 16} />
      <CSfx name="whooshAir" at={W2[0] - 2} />
      <CSfx name="whooshAir" at={W2[1] - 16} />
      {SEAM.filter((s) => !WORLDS.some(([a, b]) => s >= a - 10 && s < b + 10)).map((s, i) => (
        <CSfx key={`s${i}`} name="whoosh" at={s - 3} volume={0.18} />
      ))}
      <CSfx name="popLight" at={2} volume={0.24} />
      {["launched", "took a screenshot", "found an actual issue", "reported"].map((p, i) => (
        <CSfx key={p} name={i === 1 ? "shutter" : "popLight"} at={A(p) - 2} variant={i} volume={0.24} />
      ))}
      <CSfx name="pop" at={A("Mastra Factory") - 2} volume={0.22} />
    </AbsoluteFill>
  </ThemeProvider>
);
