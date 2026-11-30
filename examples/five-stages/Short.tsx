/**
 * Short: five-stages — "How a software factory actually works". Bright ASCII style (lib/bright.tsx), from the raw
 * A-roll cut. One stage rail carries through: every beat lights the stage he's talking about.
 *
 *   FULL       hook: "Agents in the cloud?" / "On a shared board." behind him
 *   W0         hills (sweep on seam 1): the repo → five stage rows arrive on their words → (seam 2) the rows fold into
 *              the rail, Planning lit: reads the code base, asks questions, writes a plan, stops
 *   FULL       "0 lines" / "of code." → "Approve" / "or decline." behind him
 *   W1         cloudsea (sweep on seam 3): Building (a sandbox clones the repo, code streams, PR opens) → Review (a
 *              second agent) → the preview link opens the real app. Holds to the end.
 */
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import rawWords from "../../../public/shorts/five-stages/words.json";
import shot from "../../../public/shorts/five-stages/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import { BACKDROP, BehindType, C, Captions, Haze, MONO, Rise, SHADOW, SF, Speaker, SpeakerCard, Win, World, head, label, makeZoom, mono, retext, seams, type Cut } from "../../lib/bright";
import { Crop, Step } from "../../lib/bright-extra";
import { CSfx } from "../../lib/cursor";
import { ThemeProvider, bright } from "../../theme";

const THEME = bright;
const WORDS = retext(rawWords.words, [[["it", "asks", "his"], "the task is"]]);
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
const snap = Easing.out(Easing.poly(4));

/* ------------------------------------------------------------------ edit plan */

const W0: [number, number] = [(SEAM[0] ?? 172) - 6, A("it won't write") + 2];
const W1: [number, number] = [(SEAM[2] ?? 872) - 6, END + 40];
const WORLDS = [W0, W1];

/* ------------------------------------------------------------------ the stages */

const STAGES = [
  { name: "Intake", word: "intake", note: "issues land here" },
  { name: "Planning", word: "planning", note: "the agent writes a plan" },
  { name: "Building", word: "building", note: "it writes the code" },
  { name: "Review", word: "reviewing", note: "a second agent checks it" },
  { name: "Done", word: "done", note: "ready to merge" },
];

/** The five stages as a slim rail; `active` lights one (fractional values crossfade). */
const Rail: React.FC<{ active: number; at: number }> = ({ active, at }) => (
  <Rise at={at} d={16} style={{ position: "absolute", left: 70, top: 380, width: 940 }}>
    <div style={{ display: "flex", gap: 8 }}>
      {STAGES.map((s, i) => {
        const on = Math.max(0, 1 - Math.abs(active - i));
        const past = i < active ? 1 : 0;
        return (
          <div key={s.name} style={{ flex: 1 }}>
            <div style={{ height: 10, borderRadius: 5, background: on > 0.5 ? C.blue : past ? "rgba(10,132,255,.35)" : "rgba(0,0,0,.12)" }} />
            <div style={{ marginTop: 14, textAlign: "center", ...label(22, on > 0.5 ? C.blue : C.ink2) }}>{s.name}</div>
          </div>
        );
      })}
    </div>
  </Rise>
);

/** A headline that swaps between states on frames (crossfade + lift). */
const Heads: React.FC<{ items: { at: number; node: React.ReactNode }[]; top?: number }> = ({ items, top = 160 }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, height: 220 }}>
      {items.map((it, i) => {
        const next = items[i + 1]?.at ?? 1e9;
        const e = interpolate(f, [it.at, it.at + 12], [0, 1], { ...co, easing: out3 });
        const x = interpolate(f, [next - 6, next + 2], [1, 0], co);
        const v = e * x;
        return (
          <div key={i} style={{ position: "absolute", left: 0, right: 0, top: 0, textAlign: "center", opacity: v, transform: `translateY(${(1 - e) * 30 - (1 - x) * 24}px)`, filter: `blur(${v < 0.999 ? ((1 - v) * 8).toFixed(2) : 0}px)` }}>
            {it.node}
          </div>
        );
      })}
    </div>
  );
};

/* ------------------------------------------------------------------ W0: five stages, then planning */

const World0: React.FC = () => {
  const f = useCurrentFrame();
  const t0 = W0[0] + 24;
  const fold = (SEAM[1] ?? 445) - 4;
  const toB = interpolate(f, [fold, fold + 14], [0, 1], { ...co, easing: snap });
  return (
    <>
      <Haze boxes={[{ x0: 70, x1: 1010, y0: 150, y1: 1220 }]} strength={0.8} />
      <Heads
        items={[
          { at: t0, node: <span style={head(110)}>Five stages.</span> },
          { at: fold, node: <span style={head(110)}>1. <span style={{ color: C.blue }}>Plan first.</span></span> },
        ]}
      />
      {/* A: the repo, then the five rows */}
      <div style={{ position: "absolute", inset: 0, opacity: 1 - toB, transform: `translateY(${-40 * toB}px)`, filter: `blur(${(toB * 8).toFixed(2)}px)` }}>
        <Rise at={A("GitHub repo") - 2} style={{ position: "absolute", left: 0, right: 0, top: 330, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, height: 84, padding: "0 34px", borderRadius: 42, background: C.ink, boxShadow: SHADOW }}>
            <svg width="40" height="40" viewBox="0 0 16 16"><path fill="#fff" d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" /></svg>
            <span style={mono(34, "#fff")}>Quintui/openchat</span>
          </div>
        </Rise>
        <div style={{ position: "absolute", left: 90, top: 460, display: "flex", flexDirection: "column", gap: 16 }}>
          {STAGES.map((s, i) => {
            const at = A(s.word) - 3;
            const lit = interpolate(f, [at, at + 6], [1, 0], co) * 0 + interpolate(f, [at, at + 4, at + 22, at + 30], [0, 1, 1, 0], co);
            return (
              <Rise key={s.name} at={at} d={22}>
                <div style={{ display: "flex", alignItems: "center", gap: 28, width: 900, height: 112, padding: "0 34px", borderRadius: 26, background: C.surface, boxShadow: `${SHADOW}, 0 0 0 ${4 * lit}px ${C.blue}` }}>
                  <span style={mono(30, C.blue)}>{String(i + 1).padStart(2, "0")}</span>
                  <span style={{ ...head(54), width: 290 }}>{s.name}</span>
                  <span style={mono(27, C.ink2)}>{s.note}</span>
                </div>
              </Rise>
            );
          })}
        </div>
      </div>
      {/* B: planning, on the rail */}
      <div style={{ position: "absolute", inset: 0, opacity: toB, transform: `translateY(${(1 - toB) * 40}px)` }}>
        <Rail active={1} at={fold + 2} />
        {/* the task moving into Planning, as he says it */}
        <Rise at={fold + 8} d={20} style={{ position: "absolute", left: 90, top: 500 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 22, width: 900, height: 100, padding: "0 30px", borderRadius: 26, background: C.surface, boxShadow: `${SHADOW}, 0 0 0 4px ${C.blue}` }}>
            <span style={label(22, C.blue)}>task</span>
            <span style={{ ...head(44), flex: 1 }}>Fix the sidebar icon</span>
            <span style={mono(26, C.ink2)}>→ planning</span>
          </div>
        </Rise>
        <div style={{ position: "absolute", left: 90, top: 640, display: "flex", flexDirection: "column", gap: 20 }}>
          <Step at={A("reads your code base") - 2} text="Reads your code base" />
          <Step at={A("asks questions") - 2} text="Asks questions" />
          <Step at={A("writes out a plan") - 2} text="Writes a plan" />
          <Rise at={A("it just stops") - 2} d={20}>
            <div style={{ display: "flex", alignItems: "center", gap: 26, height: 96, padding: "0 34px", borderRadius: 48, background: C.ink, boxShadow: SHADOW, width: 900 }}>
              <div style={{ width: 52, height: 52, borderRadius: 10, background: C.bad, flex: "none" }} />
              <span style={head(44, "#fff")}>Then it stops. No code.</span>
            </div>
          </Rise>
        </div>
      </div>
      <CSfx name="pop" at={A("GitHub repo") - 2} volume={0.22} />
      {STAGES.map((s, i) => (
        <CSfx key={s.name} name="popLight" at={A(s.word) - 3} variant={i} volume={0.24} />
      ))}
      <CSfx name="whoosh" at={fold} volume={0.26} />
      <CSfx name="popLight" at={fold + 8} volume={0.22} />
      {["reads your code base", "asks questions", "writes out a plan"].map((p, i) => (
        <CSfx key={p} name="popLight" at={A(p) - 2} variant={i} volume={0.22} />
      ))}
      <CSfx name="click" at={A("it just stops") - 2} volume={0.36} />
    </>
  );
};

/* ------------------------------------------------------------------ W1: build → review → preview */

const CODE = [
  "  <ChatRow>",
  "-   <span className=\"truncate\">",
  "+   <span className=\"truncate pr-16\">",
  "      {chat.title}",
  "    </span>",
  "    <BranchButton />",
  "  </ChatRow>",
];

const World1: React.FC = () => {
  const f = useCurrentFrame();
  const t0 = W1[0] + 24;
  const rev = A("review stage") - 4;
  const prev = A("boot up") - 4;
  const stage = interpolate(f, [rev, rev + 10], [2, 3], co);
  const toRev = interpolate(f, [rev, rev + 14], [0, 1], { ...co, easing: snap });
  const toPrev = interpolate(f, [prev, prev + 14], [0, 1], { ...co, easing: snap });
  const code = A("writes code") - 2;
  return (
    <>
      <Haze boxes={[{ x0: 70, x1: 1010, y0: 150, y1: 1220 }]} strength={0.8} />
      <Heads
        items={[
          { at: t0, node: <span style={head(110)}>2. <span style={{ color: C.blue }}>Build.</span></span> },
          { at: rev, node: <span style={head(110)}>3. <span style={{ color: C.blue }}>Review.</span></span> },
          { at: prev, node: <span style={head(110)}>+ a <span style={{ color: C.blue }}>preview link.</span></span> },
        ]}
      />
      <Rail active={stage} at={t0 + 2} />
      {/* building: the sandbox */}
      <div style={{ position: "absolute", left: 70, top: 520, opacity: 1 - toRev, transform: `translateY(${-40 * toRev}px)`, filter: `blur(${(toRev * 8).toFixed(2)}px)` }}>
        <Rise at={t0 + 6}>
          <Win w={940} title="cloud sandbox/openchat" right="1 of many">
            <div style={{ padding: "28px 32px", fontFamily: MONO, fontSize: 32, lineHeight: 1.75 }}>
              <Rise at={t0 + 10} d={10}>
                <div style={{ color: C.ink2 }}>$ git clone Quintui/openchat <span style={{ color: C.good }}>✓</span></div>
              </Rise>
              {CODE.map((l, i) => (
                <Rise key={i} at={code + i * 4} d={8}>
                  <div style={{ whiteSpace: "pre", color: l.startsWith("-") ? C.bad : l.startsWith("+") ? C.good : C.ink, background: l.startsWith("-") ? "rgba(229,72,77,.08)" : l.startsWith("+") ? "rgba(40,165,95,.1)" : "transparent", borderRadius: 6, padding: "0 8px" }}>{l}</div>
                </Rise>
              ))}
            </div>
          </Win>
        </Rise>
        <Rise at={A("pull request") - 2} style={{ marginTop: 30, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 18, height: 92, padding: "0 36px", borderRadius: 46, background: C.surface, boxShadow: SHADOW }}>
            <div style={{ width: 46, height: 46, borderRadius: 23, background: C.good, display: "flex", alignItems: "center", justifyContent: "center", ...head(26, "#fff") }}>↑</div>
            <span style={head(42)}>Pull request opened</span>
          </div>
        </Rise>
      </div>
      {/* review: a different agent */}
      <div style={{ position: "absolute", left: 90, top: 540, opacity: toRev * (1 - toPrev), transform: `translateY(${(1 - toRev) * 40 - 40 * toPrev}px)`, filter: `blur(${(toPrev * 8).toFixed(2)}px)` }}>
        <div style={{ display: "flex", gap: 30, alignItems: "center" }}>
          {[
            { who: "Builder", color: C.ink2, at: rev + 4, dim: true },
            { who: "Reviewer", color: C.blue, at: A("completely different") - 2, dim: false },
          ].map((a) => (
            <Rise key={a.who} at={a.at}>
              <div style={{ width: 435, height: 330, borderRadius: 30, background: C.surface, boxShadow: a.dim ? SHADOW : `${SHADOW}, 0 0 0 5px ${C.blue}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 18, opacity: a.dim ? 0.75 : 1 }}>
                <div style={{ width: 96, height: 96, borderRadius: 24, background: a.dim ? "#3b3b40" : C.blue, display: "flex", alignItems: "center", justifyContent: "center", ...mono(44, "#fff") }}>◆</div>
                <span style={head(46)}>{a.who} agent</span>
              </div>
            </Rise>
          ))}
        </div>
        <div style={{ marginTop: 30 }}>
          <Step at={A("reviews the code") - 2} text="Reads the diff" />
          <div style={{ height: 18 }} />
          <Step at={A("reviews the code") + 10} text="Checks the fix" />
        </div>
      </div>
      {/* preview: the real app */}
      <div style={{ position: "absolute", left: 70, top: 540, opacity: toPrev, transform: `translateY(${(1 - toPrev) * 40}px)` }}>
        <Win w={940} title="pr-17.preview/openchat" right="live">
          <Crop src="screens/app-home.png" srcW={1522} crop={{ x: 90, y: 30, w: 1340, h: 470 }} scale={940 / 1340} />
        </Win>
        <Rise at={A("preview link") - 2} style={{ marginTop: 30, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16, height: 92, padding: "0 36px", borderRadius: 46, background: C.blue, boxShadow: SHADOW }}>
            <span style={{ fontFamily: SF, fontWeight: 600, fontSize: 40, color: "#fff", letterSpacing: "-0.02em" }}>Open preview ↗</span>
          </div>
        </Rise>
      </div>
      <CSfx name="popLight" at={t0 + 10} volume={0.22} />
      <CSfx name="typing" at={code} dur={22} />
      <CSfx name="pop" at={A("pull request") - 2} volume={0.24} />
      <CSfx name="whoosh" at={rev} volume={0.26} />
      <CSfx name="popLight" at={A("completely different") - 2} volume={0.24} />
      <CSfx name="whoosh" at={prev} volume={0.26} />
      <CSfx name="click" at={A("preview link") - 2} volume={0.36} />
    </>
  );
};

/* ------------------------------------------------------------------ composition */

export const ShortFiveStages: React.FC = () => (
  <ThemeProvider value={THEME}>
    <AbsoluteFill style={{ background: "#000" }}>
      <Speaker cut={CUT} worlds={WORLDS} end={END} />
      <BehindType cut={CUT} lines={[{ text: "Agents in the cloud,", at: 6, size: 110 }, { text: "on a shared board?", at: A("shared board") - 2, size: 110, blue: true }]} out={W0[0] + 6} top={130} />
      <BehindType cut={CUT} lines={[{ text: "0 lines", at: A("won't write") - 2, size: 170 }, { text: "of code.", at: A("line of code") - 2, size: 150, blue: true }]} out={A("then you just approve") - 6} top={130} />
      <BehindType cut={CUT} lines={[{ text: "You approve", at: A("then you just approve") - 2, size: 140 }, { text: "or decline.", at: A("decline") - 2, size: 140, blue: true }]} out={W1[0] + 6} top={130} />

      <World cut={CUT} from={W0[0]} to={W0[1]} backdrop={BACKDROP("hills")} seed={2} calm={[{ x0: 40, x1: 1040, y0: 140, y1: 1240 }]}>
        <World0 />
      </World>
      <World cut={CUT} from={W1[0]} to={W1[1]} backdrop={BACKDROP("cloudsea")} seed={5} calm={[{ x0: 40, x1: 1040, y0: 140, y1: 1240 }]}>
        <World1 />
      </World>
      <SpeakerCard cut={CUT} worlds={WORLDS} />

      <Captions words={words.words} worlds={WORLDS} keys={["five", "single"]} />

      <Audio src={staticFile("shorts/five-stages/music.mp3")} volume={THEME.musicVolume} />
      <CSfx name="whooshAir" at={W0[0] - 2} />
      <CSfx name="whooshAir" at={W0[1] - 16} />
      <CSfx name="whooshAir" at={W1[0] - 2} />
      {SEAM.filter((s) => !WORLDS.some(([a, b]) => s >= a - 10 && s < b + 10)).map((s, i) => (
        <CSfx key={`s${i}`} name="whoosh" at={s - 3} volume={0.18} />
      ))}
      <CSfx name="pop" at={A("won't write") - 2} volume={0.24} />
    </AbsoluteFill>
  </ThemeProvider>
);

void Crop;
