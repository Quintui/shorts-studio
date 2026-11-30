/**
 * Short: close-the-lid — "The moment I close the lid, everything stops". Bright ASCII style (lib/bright.tsx), from the
 * raw A-roll cut (not the finished edit).
 *
 *   W0 (open)  hills: a flat laptop running two agents (Claude Code, T3 Code) → the lid shuts → "Everything stops."
 *   FULL       "With a team?" / "Even trickier." behind him
 *   W1         ridges (sweep on seam 1): the agent's thread, locked on his laptop; teammates ask "why?" and try to steer
 *   FULL       "In the cloud," / "on a shared board?" behind him
 *   W2         cloudsea (sweep on seam 3): one shared board, a teammate on every card → a thread opens, a teammate
 *              steers, the agent answers
 *   FULL       "Not on your laptop." → payoff "Mastra Factory / is open source."
 */
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import rawWords from "../../../public/shorts/close-the-lid/words.json";
import shot from "../../../public/shorts/close-the-lid/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import { BACKDROP, BehindType, C, Captions, Haze, MONO, Rise, SHADOW, SF, Speaker, SpeakerCard, Strike, Win, World, head, label, makeZoom, mono, retext, seams, type Cut } from "../../lib/bright";
import { CSfx } from "../../lib/cursor";
import { ThemeProvider, bright } from "../../theme";

const THEME = bright;
const WORDS = retext(rawWords.words, [
  [["Cloud", "Code."], "Claude Code"],
  [["threat"], "thread"],
  [["Master", "Factory"], "Mastra Factory"],
  [["Or,", "for", "example,"], "or"],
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

const W0: [number, number] = [0, A("and if you're") + 6];
const W1: [number, number] = [(SEAM[0] ?? 400) - 6, (SEAM[1] ?? 640) + 8];
const W2: [number, number] = [(SEAM[2] ?? 800) - 6, A("and it's not just") + 4];
const WORLDS = [W0, W1, W2];

/* ------------------------------------------------------------------ shared bits */

/** A status dot: pulsing blue while running, grey once stopped. */
const Dot: React.FC<{ stopAt?: number; size?: number }> = ({ stopAt = 1e9, size = 22 }) => {
  const f = useCurrentFrame();
  const stopped = interpolate(f, [stopAt, stopAt + 6], [0, 1], co);
  const pulse = 0.55 + 0.45 * Math.sin(f / 5);
  return (
    <span style={{ position: "relative", display: "inline-block", width: size, height: size, flex: "none" }}>
      <span style={{ position: "absolute", inset: 0, borderRadius: size, background: C.blue, opacity: (1 - stopped) * pulse }} />
      <span style={{ position: "absolute", inset: 0, borderRadius: size, background: "#b9b9be", opacity: stopped }} />
    </span>
  );
};

/** A teammate: a flat avatar disc with initials. */
const Avatar: React.FC<{ who: string; color: string; size?: number; ring?: boolean }> = ({ who, color, size = 110, ring }) => (
  <div style={{ width: size, height: size, borderRadius: size, background: color, display: "flex", alignItems: "center", justifyContent: "center", boxShadow: ring ? `0 0 0 6px ${C.surface}, 0 0 0 10px ${C.blue}` : `0 0 0 5px ${C.surface}, ${SHADOW}`, fontFamily: SF, fontWeight: 600, fontSize: size * 0.38, color: "#fff", letterSpacing: "-0.02em" }}>
    {who}
  </div>
);
const TEAM = [
  { who: "AM", color: "#7a35e6" },
  { who: "JD", color: "#28a55f" },
  { who: "SK", color: "#c99536" },
];

/** A two-state headline: `a` until `swap`, then `b` (crossfade + lift). */
const Swap: React.FC<{ at: number; swap: number; a: React.ReactNode; b: React.ReactNode; top: number }> = ({ at, swap, a, b, top }) => {
  const f = useCurrentFrame();
  const x = interpolate(f, [swap - 6, swap + 2], [1, 0], co);
  const y = interpolate(f, [swap, swap + 12], [0, 1], { ...co, easing: out3 });
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top, textAlign: "center" }}>
      <Rise at={at}>
        <div style={{ opacity: x, transform: `translateY(${-24 * (1 - x)}px)`, filter: `blur(${((1 - x) * 8).toFixed(2)}px)` }}>{a}</div>
      </Rise>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, opacity: y, transform: `translateY(${(1 - y) * 30}px)`, filter: `blur(${y < 0.999 ? ((1 - y) * 8).toFixed(2) : 0}px)` }}>{b}</div>
    </div>
  );
};

/* ------------------------------------------------------------------ W0: two agents on a laptop, then the lid shuts */

const AGENTS = [
  { name: "Claude Code", task: "fix the sidebar icon", word: "Claude Code" },
  { name: "T3 Code", task: "add web search", word: "T3" },
];

const World0: React.FC = () => {
  const f = useCurrentFrame();
  const shut = A("close the lid") - 2;
  const stop = A("stops");
  // the lid: rotates down around its hinge, dimming as it goes
  const lid = interpolate(f, [shut, shut + 16], [0, 1], { ...co, easing: Easing.inOut(Easing.cubic) });
  const hinge = 960;
  const screenH = 520;
  return (
    <>
      <Haze boxes={[{ x0: 110, x1: 970, y0: 150, y1: 1220 }]} strength={0.8} />
      <Swap
        at={0}
        swap={A("everything just stops") - 2}
        top={170}
        a={
          <span style={head(96)}>
            My agents live
            <br />
            <span style={{ color: C.blue }}>on my laptop.</span>
          </span>
        }
        b={
          <span style={head(110)}>
            Everything
            <br />
            <span style={{ color: C.bad }}>stops.</span>
          </span>
        }
      />
      {/* laptop: screen (lid) + base */}
      <div style={{ position: "absolute", left: 120, top: hinge - screenH, width: 840, height: screenH, perspective: 1800 }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 100%", transform: `rotateX(${(lid * 86).toFixed(2)}deg)`, borderRadius: "30px 30px 6px 6px", background: "#2a2a2e", padding: 18, boxShadow: SHADOW }}>
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 16, overflow: "hidden", background: C.surface, filter: `brightness(${(1 - 0.75 * lid).toFixed(3)})` }}>
            <div style={{ height: 62, display: "flex", alignItems: "center", padding: "0 26px", background: C.header, borderBottom: `1px solid ${C.line}`, ...mono(24, C.ink2) }}>
              kristian-macbook · <span style={{ color: C.ink, marginLeft: 10 }}>2 agents</span>
            </div>
            {AGENTS.map((a, i) => {
              const at = i === 0 ? 4 : A(a.word) - 2;
              const v = interpolate(f, [at, at + 10], [0, 1], { ...co, easing: out3 });
              const typed = Math.max(0, Math.floor((f - at - 6) / 1.4));
              return (
                <div key={a.name} style={{ position: "absolute", left: 26, right: 26, top: 92 + i * 186, height: 160, borderRadius: 20, background: "#fff", boxShadow: `0 0 0 1.5px ${C.line2}`, padding: "24px 28px", opacity: v, transform: `translateY(${(1 - v) * 20}px)` }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
                    <Dot stopAt={shut + 8} />
                    <span style={head(48)}>{a.name}</span>
                  </div>
                  <div style={{ marginTop: 18, ...mono(30, C.ink2) }}>
                    {"› "}
                    {a.task.slice(0, typed)}
                    <span style={{ opacity: Math.floor(f / 8) % 2 ? 1 : 0, color: C.blue }}>▍</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div style={{ position: "absolute", left: 70, top: hinge, width: 940, height: 40, borderRadius: "6px 6px 26px 26px", background: "linear-gradient(#d9d9dc, #b9b9bf)", boxShadow: SHADOW }}>
        <div style={{ position: "absolute", left: 380, top: 0, width: 180, height: 12, borderRadius: "0 0 10px 10px", background: "#a9a9af" }} />
      </div>
      {/* what's left once it's shut */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1040, display: "flex", justifyContent: "center", gap: 24 }}>
        {AGENTS.map((a, i) => (
          <Rise key={a.name} at={stop - 2 + i * 4}>
            <div style={{ display: "flex", alignItems: "center", gap: 14, height: 78, padding: "0 30px", borderRadius: 39, background: C.surface, boxShadow: SHADOW }}>
              <span style={{ width: 20, height: 20, borderRadius: 4, background: C.bad }} />
              <span style={mono(30, C.ink)}>{a.name.toLowerCase()}</span>
              <span style={mono(30, C.ink3)}>stopped</span>
            </div>
          </Rise>
        ))}
      </div>
    </>
  );
};

/* ------------------------------------------------------------------ W1: the thread is locked on his laptop */

const World1: React.FC = () => {
  const f = useCurrentFrame();
  const t0 = W1[0] + 24;
  const why = A("why this agent") - 2;
  const steer = A("steer it") - 2;
  return (
    <>
      <Haze boxes={[{ x0: 80, x1: 1000, y0: 150, y1: 1220 }]} strength={0.8} />
      <Rise at={t0} style={{ position: "absolute", left: 0, right: 0, top: 160, textAlign: "center" }}>
        <span style={head(96)}>
          Nobody else
          <br />
          <span style={{ color: C.blue }}>can get in.</span>
        </span>
      </Rise>
      {/* the agent's thread, blurred behind a lock */}
      <Rise at={t0 + 6} style={{ position: "absolute", left: 90, top: 400 }}>
        <Win w={900} h={470} title="threads/fix-sidebar-icon" right="🔒 kristian's laptop">
          <div style={{ position: "relative", height: 394 }}>
            <div style={{ position: "absolute", inset: 0, padding: "34px 40px", filter: "blur(9px)", opacity: 0.8 }}>
              {[620, 760, 540, 700, 480].map((w, i) => (
                <div key={i} style={{ width: w, height: 30, borderRadius: 15, background: i % 2 ? "#d7d7db" : "#c3c6cf", marginBottom: 36 }} />
              ))}
            </div>
            <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
              <div style={{ width: 150, height: 150, borderRadius: 75, background: C.surface, boxShadow: SHADOW, display: "flex", alignItems: "center", justifyContent: "center" }}>
                <svg width="64" height="74" viewBox="0 0 64 74">
                  <rect x="4" y="32" width="56" height="40" rx="9" fill={C.ink} />
                  <path d="M16 33 V22 a16 16 0 0 1 32 0 V33" stroke={C.ink} strokeWidth="8" fill="none" />
                </svg>
              </div>
            </div>
          </div>
        </Win>
      </Rise>
      {/* teammates outside it */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 1000, display: "flex", justifyContent: "center", gap: 150 }}>
        {TEAM.map((m, i) => (
          <Rise key={m.who} at={t0 + 14 + i * 4}>
            <Avatar who={m.who} color={m.color} />
          </Rise>
        ))}
      </div>
      {/* "why?" from the first, "steer →" from the last (blocked) */}
      <Rise at={why} style={{ position: "absolute", left: 120, top: 900 }}>
        <div style={{ padding: "16px 28px", borderRadius: 30, background: C.surface, boxShadow: SHADOW, ...head(44) }}>why this call?</div>
      </Rise>
      <Rise at={steer} style={{ position: "absolute", left: 640, top: 900 }}>
        <div style={{ position: "relative", padding: "16px 28px", borderRadius: 30, background: C.surface, boxShadow: SHADOW, ...head(44, C.ink2) }}>
          steer it →
          <div style={{ position: "absolute", left: 28, right: 28, top: 0, bottom: 0 }}>
            <Strike at={steer + 12} w={220} color={C.bad} />
          </div>
        </div>
      </Rise>
      <CSfx name="pop" at={why} volume={0.22} />
      <CSfx name="pop" at={steer} volume={0.22} />
      <CSfx name="click" at={steer + 12} volume={0.3} />
      {void f}
    </>
  );
};

/* ------------------------------------------------------------------ W2: one shared board, then a teammate steers */

const CARDS = [
  { stage: "Planning", task: "Fix the sidebar icon", who: 0 },
  { stage: "Building", task: "Tighten chat spacing", who: 1 },
  { stage: "Review", task: "Built-in web search", who: 2 },
];

const World2: React.FC = () => {
  const f = useCurrentFrame();
  const t0 = W2[0] + 24;
  const open = A("jump in") - 4;
  const toThread = interpolate(f, [open, open + 14], [0, 1], { ...co, easing: Easing.out(Easing.poly(4)) });
  const ask = A("steer it", 1) - 4;
  const reply = A("change something") + 2;
  const msg = "can you also check it on mobile?";
  const typed = Math.max(0, Math.min(msg.length, Math.floor((f - ask) * 1.6)));
  return (
    <>
      <Haze boxes={[{ x0: 70, x1: 1010, y0: 150, y1: 1220 }]} strength={0.8} />
      <Swap
        at={t0}
        swap={open}
        top={160}
        a={
          <span style={head(96)}>
            Cloud agents.
            <br />
            <span style={{ color: C.blue }}>One shared board.</span>
          </span>
        }
        b={
          <span style={head(96)}>
            Anyone can
            <br />
            <span style={{ color: C.blue }}>jump in and steer.</span>
          </span>
        }
      />
      {/* the board */}
      <div style={{ position: "absolute", left: 70, top: 410, opacity: 1 - toThread, transform: `translateY(${-50 * toThread}px) scale(${1 - 0.04 * toThread})`, filter: `blur(${(toThread * 8).toFixed(2)}px)` }}>
        <Rise at={t0 + 6}>
          <Win w={940} title="openchat/work-board" right="cloud">
            <div style={{ padding: "18px 26px 26px" }}>
              {CARDS.map((c, i) => {
                const at = t0 + 10 + i * 5;
                const v = interpolate(f, [at, at + 10], [0, 1], { ...co, easing: out3 });
                const m = TEAM[c.who];
                return (
                  <div key={c.task} style={{ marginTop: 16, opacity: v, transform: `translateY(${(1 - v) * 18}px)` }}>
                    <div style={label(24)}>{c.stage}</div>
                    <div style={{ marginTop: 10, display: "flex", alignItems: "center", gap: 20, height: 108, padding: "0 26px", borderRadius: 20, background: "#fff", boxShadow: `0 0 0 1.5px ${C.line2}` }}>
                      <Dot />
                      <span style={{ ...head(42), flex: 1 }}>{c.task}</span>
                      <Avatar who={m.who} color={m.color} size={70} />
                    </div>
                  </div>
                );
              })}
            </div>
          </Win>
        </Rise>
      </div>
      {/* the thread a teammate jumps into */}
      <div style={{ position: "absolute", left: 70, top: 410, opacity: toThread, transform: `translateY(${(1 - toThread) * 50}px)`, filter: `blur(${toThread < 0.999 ? ((1 - toThread) * 8).toFixed(2) : 0}px)` }}>
        <Win w={940} title="threads/fix-sidebar-icon" right="cloud · live">
          <div style={{ padding: "30px 34px", display: "flex", flexDirection: "column", gap: 26 }}>
            <Msg who="oompa" agent text="Plan's ready: move the icon 8px right of the label." at={open + 8} />
            <Msg who="JD" color={TEAM[1].color} text={msg.slice(0, typed)} at={ask} />
            <Msg who="oompa" agent text="On it. Checking mobile too ✓" at={reply} />
          </div>
        </Win>
      </div>
      <CSfx name="whoosh" at={open} volume={0.28} />
      <CSfx name="typing" at={ask + 2} dur={20} />
      <CSfx name="popLight" at={reply} volume={0.25} />
      {CARDS.map((c, i) => (
        <CSfx key={c.task} name="popLight" at={W2[0] + 34 + i * 5} variant={i} volume={0.2} />
      ))}
    </>
  );
};

const Msg: React.FC<{ who: string; text: string; at: number; agent?: boolean; color?: string }> = ({ who, text, at, agent, color = C.blue }) => (
  <Rise at={at} d={18}>
    <div style={{ display: "flex", gap: 22, alignItems: "flex-start" }}>
      {agent ? (
        <div style={{ width: 70, height: 70, borderRadius: 18, background: C.ink, display: "flex", alignItems: "center", justifyContent: "center", ...mono(30, "#fff"), flex: "none" }}>◆</div>
      ) : (
        <Avatar who={who} color={color} size={70} />
      )}
      <div style={{ minHeight: 70 }}>
        <div style={{ display: "flex", gap: 14, alignItems: "baseline" }}>
          <span style={head(34)}>{who}</span>
          {agent && <span style={label(20, C.blue)}>agent</span>}
        </div>
        <div style={{ marginTop: 8, fontFamily: SF, fontSize: 38, lineHeight: 1.25, letterSpacing: "-0.02em", color: C.ink, width: 720 }}>{text}</div>
      </div>
    </div>
  </Rise>
);

/* ------------------------------------------------------------------ composition */

export const ShortCloseTheLid: React.FC = () => (
  <ThemeProvider value={THEME}>
    <AbsoluteFill style={{ background: "#000" }}>
      <Speaker cut={CUT} worlds={WORLDS} end={END} />
      <BehindType cut={CUT} lines={[{ text: "With a team?", at: A("with a team") - 2, size: 150 }, { text: "Even trickier.", at: A("trickier") - 2, size: 150, blue: true }]} out={W1[0] + 6} top={130} />
      <BehindType cut={CUT} lines={[{ text: "In the cloud,", at: A("in the cloud") - 2, size: 140 }, { text: "on a shared board?", at: A("shared board") - 2, size: 110, blue: true }]} out={W2[0] + 6} top={130} />
      <BehindType cut={CUT} lines={[{ text: "Not just", at: A("not just") - 2, size: 150 }, { text: "your laptop.", at: A("your laptop") - 2, size: 150, blue: true }]} out={(SEAM[3] ?? 1370) - 8} top={130} />
      <BehindType cut={CUT} lines={[{ text: "Mastra Factory", at: A("Mastra Factory") - 4, size: 150 }, { text: "is open source.", at: A("Mastra Factory") + 4, size: 150, blue: true }]} out={END + 30} top={130} />

      <World cut={CUT} from={W0[0]} to={W0[1]} backdrop={BACKDROP("hills")} enter="open" calm={[{ x0: 60, x1: 1020, y0: 140, y1: 1220 }]}>
        <World0 />
      </World>
      <World cut={CUT} from={W1[0]} to={W1[1]} backdrop={BACKDROP("ridges")} seed={3} calm={[{ x0: 40, x1: 1040, y0: 140, y1: 1220 }]}>
        <World1 />
      </World>
      <World cut={CUT} from={W2[0]} to={W2[1]} backdrop={BACKDROP("cloudsea")} seed={5} calm={[{ x0: 40, x1: 1040, y0: 140, y1: 1240 }]}>
        <World2 />
      </World>
      <SpeakerCard cut={CUT} worlds={WORLDS} />

      <Captions words={words.words} worlds={[[-40, W0[1]], W1, W2]} keys={["stops", "future"]} />

      <Audio src={staticFile("shorts/close-the-lid/music.mp3")} volume={THEME.musicVolume} />
      <CSfx name="whooshAir" at={W0[1] - 16} />
      <CSfx name="whooshAir" at={W1[0] - 2} />
      <CSfx name="whooshAir" at={W1[1] - 16} />
      <CSfx name="whooshAir" at={W2[0] - 2} />
      <CSfx name="whooshAir" at={W2[1] - 16} />
      {SEAM.filter((s) => !WORLDS.some(([a, b]) => s >= a - 10 && s < b + 10)).map((s, i) => (
        <CSfx key={`s${i}`} name="whoosh" at={s - 3} volume={0.18} />
      ))}
      {AGENTS.map((a, i) => (
        <CSfx key={a.name} name="popLight" at={i === 0 ? 4 : A(a.word) - 2} variant={i} volume={0.24} />
      ))}
      <CSfx name="whoosh" at={A("close the lid") - 2} volume={0.32} />
      <CSfx name="click" at={A("close the lid") + 13} volume={0.45} />
      <CSfx name="pop" at={A("stops")} volume={0.24} />
      <CSfx name="pop" at={A("Mastra Factory") - 4} volume={0.22} />
    </AbsoluteFill>
  </ThemeProvider>
);

void MONO;
