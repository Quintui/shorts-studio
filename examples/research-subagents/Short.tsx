/**
 * Short: research-subagents — "cursor" style (theme.cursor, lib/cursor.tsx).
 *
 * The look of the WebMCP B-rolls: warm near-black, a hand-painted lake at dusk
 * parallaxing behind crisp UI, Geist medium type, one orange accent. One panel on
 * screen at a time; a 2D camera glides between worlds, and the three full-screen
 * title windows hide the teleports.
 *
 *   W1 hook        "best use of subagents … isn't doing a task"
 *   FULL 1         "It's doing research."
 *   W2 agent chat  ask → spawn subagent → it reads files & imports → collapses to a summary
 *   FULL 2         "Two wins."
 *   W3 context     main agent stays smart: context meter, with vs. flooded by search noise
 *   W4 model       smaller model for search: switch large → small, race, small finishes first
 *   FULL 3         "Much lower cost."
 *   W5 payoff      "You don't need a smart model to search."
 */
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from "remotion";
import words from "../../../public/shorts/research-subagents/words.json";
import shot from "../../../public/shorts/research-subagents/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import { Speaker } from "../../lib/Speaker";
import { Captions } from "../../lib/Captions";
import {
  At,
  C,
  CSfx,
  Cam,
  CamMove,
  Dot,
  Grain,
  HALO,
  Panel,
  Rise,
  Stage,
  Status,
  Tag,
  Title,
  ToolRow,
  TypeOn,
  Wd,
  cameraAt,
  clamp,
  ed,
  interpolateHex,
  mono,
  prog,
  rise,
  sans,
  sp,
} from "../../lib/cursor";
import { ThemeProvider, cursor } from "../../theme";

const THEME = cursor;
/** Speech length + a short tail to land the last beat. */
export const DURATION = Math.round((words.duration + 0.8) * 10) / 10;
const END = Math.round(DURATION * FPS);

const T = makeTimeline(words.words);
/** Frame of a spoken phrase: A("spinning wheel"), A("workflow", 2) for the 3rd occurrence. */
const A = (phrase: string, nth = 0) => T.f(T.at(phrase, nth));

/* ------------------------------------------------------------------ edit plan */

const FULL_1: [number, number] = [A("it's doing"), A("and you've")];
const FULL_2: [number, number] = [A("and that's"), A("first")];
const FULL_3: [number, number] = [A("and also"), A("because", 1)];
const FULL = [FULL_1, FULL_2, FULL_3];
const isFull = (f: number) => FULL.some(([a, b]) => f >= a && f < b);

/** World origins (world px). Neighbours the camera flies between sit close; the rest teleport under a full window. */
const W1 = { x: 0, y: 0 };
const W2 = { x: 0, y: 2600 };
const W3 = { x: 0, y: 5200 };
const W4 = { x: 1500, y: 5200 };
const W5 = { x: 0, y: 7800 };

const CAM_START: Partial<Cam> = { x: W1.x, y: W1.y - 40, zoom: 0.97 };
const CAM: CamMove[] = [
  // W1: slow push while the hook builds
  { at: 0, dur: FULL_1[0], x: W1.x, y: W1.y - 10, zoom: 1.07, ease: "inOut" },
  // teleport under FULL 1 → agent panel, wide
  { at: FULL_1[0] + 2, dur: 1, x: W2.x, y: W2.y - 330, zoom: 1.02 },
  { at: FULL_1[1], dur: 70, x: W2.x, y: W2.y - 300, zoom: 1.06 },
  // push into the tool call as the subagent spawns, then follow the log down
  { at: A("spawn") - 4, dur: 34, x: W2.x, y: W2.y - 200, zoom: 1.1 },
  { at: A("go through") - 4, dur: 46, x: W2.x, y: W2.y - 30, zoom: 1.12 },
  // pull back as the log folds into the summary
  { at: A("only") - 2, dur: 30, x: W2.x, y: W2.y - 150, zoom: 1.06 },
  // teleport under FULL 2 → context world
  { at: FULL_2[0] + 2, dur: 1, x: W3.x, y: W3.y - 60, zoom: 1.0 },
  { at: FULL_2[1], dur: 90, x: W3.x, y: W3.y - 30, zoom: 1.05 },
  { at: A("flood") - 6, dur: 40, x: W3.x, y: W3.y + 40, zoom: 1.1 },
  // glide right to the model world
  { at: A("the second") - 2, dur: 26, x: W4.x, y: W4.y - 60, zoom: 1.03 },
  { at: A("search", 2), dur: 40, x: W4.x, y: W4.y + 20, zoom: 1.09 },
  // teleport under FULL 3 → payoff
  { at: FULL_3[0] + 2, dur: 1, x: W5.x, y: W5.y - 20, zoom: 1.0 },
  { at: FULL_3[1], dur: END - FULL_3[1], x: W5.x, y: W5.y - 20, zoom: 1.07, ease: "out" },
];

/** Render a world only around its frames. */
const live = (f: number, a: number, b: number) => f >= a - 2 && f < b + 2;

/* ------------------------------------------------------------------ W1 · hook */

/** Main agent (orange) branching into three subagents: the one diagram in the hook. */
const Branches: React.FC<{ at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const kids = [-300, 0, 300];
  return (
    <svg width={760} height={250} viewBox="-380 -30 760 250" style={{ overflow: "visible", display: "block" }}>
      {kids.map((x, i) => {
        const p = prog(frame, at + 4 + i * 3, 16, "out");
        const d = `M0 0 C 0 90, ${x} 90, ${x} 170`;
        return <path key={i} d={d} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - p} fill="none" stroke={C.borderStrong} strokeWidth={3} />;
      })}
      {kids.map((x, i) => {
        const t = sp(frame, at + 14 + i * 3, "snappy");
        return <circle key={i} cx={x} cy={170} r={22 * t} fill={C.raisedHi} stroke={C.pastels.sage} strokeWidth={4} opacity={Math.min(1, t * 1.5)} />;
      })}
      <circle cx={0} cy={0} r={26 * sp(frame, at, "snappy")} fill={C.orange} />
    </svg>
  );
};

const World1: React.FC = () => {
  const frame = useCurrentFrame();
  const strike = prog(frame, A("task") + 8, 12, "inOut");
  const lead: [string, number][] = [
    ["one", A("one")],
    ["of", A("of")],
    ["the", A("the")],
    ["best", A("best")],
    ["use", A("use")],
    ["cases", A("cases")],
    ["of", A("of", 1)],
  ];
  return (
    <>
      <At x={W1.x} y={W1.y - 400}>
        <div style={{ display: "flex", gap: 18, textShadow: HALO }}>
          {lead.map(([w, at], i) => (
            <Wd key={i} at={at} style={sans(60)} ink={C.muted}>
              {w}
            </Wd>
          ))}
        </div>
      </At>
      <At x={W1.x} y={W1.y - 240}>
        <Wd at={A("subagents")} style={{ ...sans(176), textShadow: HALO }}>
          subagents
        </Wd>
      </At>
      <At x={W1.x} y={W1.y + 30}>
        <Branches at={A("subagents") + 6} />
      </At>
      <At x={W1.x} y={W1.y + 300}>
        <div style={{ display: "flex", gap: 22, alignItems: "baseline", textShadow: HALO }}>
          <Wd at={A("isn't")} style={sans(84)} ink={C.muted}>
            isn't
          </Wd>
          <Wd at={A("doing")} style={sans(84)} ink={C.muted}>
            doing
          </Wd>
          <span style={{ position: "relative", display: "inline-block" }}>
            <Wd at={A("a task")} style={sans(84)}>
              a task.
            </Wd>
            <span
              style={{
                position: "absolute",
                left: -8,
                top: "56%",
                height: 7,
                borderRadius: 4,
                width: `calc(${(strike * 100).toFixed(1)}% + 16px)`,
                background: C.orange,
                opacity: strike > 0 ? 1 : 0,
              }}
            />
          </span>
        </div>
      </At>
    </>
  );
};

/* ------------------------------------------------------------------ W2 · agent chat */

const LOG: { tool: string; arg: string; at: number }[] = [
  { tool: "Read", arg: "auth/session.ts", at: A("go through") },
  { tool: "Read", arg: "auth/jwt.ts", at: A("files") },
  { tool: "Grep", arg: '"verifyToken"', at: A("files") + 8 },
  { tool: "Read", arg: "middleware.ts", at: A("follow") },
  { tool: "Read", arg: "lib/crypto.ts", at: A("imports") },
  { tool: "Read", arg: "db/users.ts", at: A("imports") + 8 },
];
const ROW_H = 70;

const World2: React.FC = () => {
  const frame = useCurrentFrame();
  const panelIn = sp(frame, FULL_1[1] - 6, "soft");
  const fold = prog(frame, A("only") - 2, 18, "inOut");
  const summaryT = sp(frame, A("gets"), "smooth");
  const hot = interpolate(frame, [A("spawn"), A("spawn") + 8, A("only"), A("only") + 16], [0, 1, 1, 0.25], clamp);
  const files = LOG.filter((l) => frame >= l.at).length;
  // the log grows as rows arrive (no reserved empty space), then folds into the summary
  const grown = sp(frame, A("subagents", 1) - 2, "smooth") * 50 + LOG.reduce((h, l) => h + sp(frame, l.at - 2, "smooth") * ROW_H, 0);
  const doneAt = A("only") + 6;
  return (
    <At x={W2.x} y={W2.y - 570} anchor="top">
      <div style={{ opacity: Math.min(1, panelIn * 1.6), transform: `translateY(${((1 - panelIn) * 60).toFixed(2)}px) scale(${(0.96 + 0.04 * panelIn).toFixed(4)})` }}>
        <Panel w={880} title="Agent" bodyStyle={{ padding: "34px 36px 40px", display: "flex", flexDirection: "column", gap: 26 }}>
          {/* the question */}
          <div style={{ alignSelf: "flex-end", maxWidth: 720, padding: "20px 28px", borderRadius: 20, background: C.raised, boxShadow: `inset 0 0 0 1px ${C.hairline}`, ...sans(44), minHeight: 52 }}>
            <TypeOn text="How does auth work in this repo?" start={FULL_1[1] + 8} cps={22} />
          </div>
          {/* the main agent declines to dig itself */}
          <Rise at={A("instead")} style={{ display: "flex", alignItems: "center", gap: 16, ...sans(40, { color: C.muted }) }}>
            <Dot c={C.orange} size={18} />
            <span>
              Main agent <span style={{ color: C.faint }}>· not reading the code itself</span>
            </span>
          </Rise>
          {/* the subagent */}
          <Rise at={A("spawn") - 2} preset="soft">
            <ToolRow name="Task" args="spawn subagent" start={A("spawn")} doneAt={doneAt} size={42} hot={hot} style={{ padding: "18px 22px" }} />
          </Rise>
          {/* its search log, which folds away into the summary */}
          <div style={{ marginLeft: 34, paddingLeft: 30, borderLeft: `2px solid ${C.hairline}`, display: "flex", flexDirection: "column", height: grown * (1 - fold), overflow: "hidden", opacity: 1 - fold * 0.9 }}>
            <Rise at={A("subagents", 1) - 2} style={{ ...mono(32, { color: C.faint }), height: 50, display: "flex", alignItems: "center", gap: 14 }}>
              <Dot c={C.pastels.sage} size={14} />
              subagent · explore
              <span style={{ marginLeft: "auto", color: C.muted }}>{files} files</span>
            </Rise>
            {LOG.map((l, i) => (
              <Rise key={i} at={l.at} distance={18} style={{ height: ROW_H, display: "flex", alignItems: "center", gap: 18 }}>
                <Status start={l.at} doneAt={l.at + 9} size={40} />
                <span style={mono(40, { color: C.muted, width: 104 })}>{l.tool}</span>
                <span style={mono(40)}>{l.arg}</span>
              </Rise>
            ))}
          </div>
          {/* what the main agent actually gets */}
          {frame >= A("gets") - 1 && (
            <div
              style={{
                ...rise(summaryT, 30, 10),
                padding: "26px 30px",
                borderRadius: 18,
                background: "rgba(240,137,76,0.08)",
                boxShadow: "inset 0 0 0 1px rgba(240,137,76,0.4)",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 14, ...sans(40, { color: C.orange }) }}>
                <Dot c={C.orange} size={16} />
                Summary
              </div>
              <div style={{ ...sans(44), marginTop: 14, lineHeight: 1.22 }}>
                JWTs, verified in <span style={mono(40, { color: C.ink })}>middleware.ts</span>
              </div>
            </div>
          )}
        </Panel>
      </div>
    </At>
  );
};

/* ------------------------------------------------------------------ W3 · context stays clean */

const Bar: React.FC<{ label: string; pct: number; noise: number; bad?: boolean; labelAt: number }> = ({ label, pct, noise, bad, labelAt }) => {
  const frame = useCurrentFrame();
  const w = 828;
  const noiseCol = bad ? interpolateHex("#4d483f", "#e0806f", interpolate(noise, [0.4, 0.92], [0, 1], clamp)) : C.raisedHi;
  return (
    <Rise at={labelAt} style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={sans(40, { color: C.muted })}>{label}</span>
        <span style={mono(44, { color: bad && noise > 0.6 ? C.bad : C.ink })}>{Math.round(pct * 100)}%</span>
      </div>
      <div style={{ position: "relative", width: w, height: 64, borderRadius: 14, background: C.inset, boxShadow: `inset 0 0 0 1px ${C.hairline}`, overflow: "hidden" }}>
        {/* system + prompt */}
        <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: w * 0.07, background: C.raisedHi }} />
        <div style={{ position: "absolute", left: w * 0.07, top: 0, bottom: 0, width: w * 0.04, background: "rgba(181,169,216,0.55)" }} />
        {/* search noise or the summary */}
        {bad ? (
          <div
            style={{
              position: "absolute",
              left: w * 0.11,
              top: 0,
              bottom: 0,
              width: w * Math.max(0, noise - 0.11),
              background: `repeating-linear-gradient(-45deg, ${noiseCol} 0 10px, rgba(20,18,14,0.35) 10px 16px)`,
            }}
          />
        ) : (
          <div style={{ position: "absolute", left: w * 0.11, top: 0, bottom: 0, width: w * Math.max(0, noise - 0.11), background: C.orange }} />
        )}
      </div>
    </Rise>
  );
};

const World3: React.FC = () => {
  const frame = useCurrentFrame();
  const panelIn = sp(frame, FULL_2[1] - 4, "soft");
  const good = interpolate(frame, [A("stays"), A("stays") + 20], [0.11, 0.15], clamp);
  const flood = interpolate(frame, [A("flood"), A("noise") + 6], [0.11, 0.94], { ...clamp, easing: (t) => 1 - Math.pow(1 - t, 2) });
  const leave = prog(frame, A("the second") - 2, 16, "in");
  return (
    <div style={{ opacity: 1 - leave }}>
      <At x={W3.x} y={W3.y - 420}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26, textShadow: HALO, whiteSpace: "nowrap" }}>
          <Wd at={A("first")} style={mono(64, { color: C.orange })}>
            1
          </Wd>
          <Wd at={A("main agent", 1)} style={sans(96)}>
            main agent
          </Wd>
        </div>
      </At>
      <At x={W3.x} y={W3.y - 290}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 22, textShadow: HALO }}>
          <Wd at={A("stays")} style={sans(96)} ink={C.muted}>
            stays
          </Wd>
          <Wd at={A("smarter")} style={ed(116)}>
            smarter
          </Wd>
        </div>
      </At>
      <At x={W3.x} y={W3.y - 160} anchor="top">
        <div style={{ opacity: Math.min(1, panelIn * 1.6), transform: `translateY(${((1 - panelIn) * 60).toFixed(2)}px) scale(${(0.96 + 0.04 * panelIn).toFixed(4)})` }}>
          <Panel w={900} title="Main agent · context" bodyStyle={{ padding: "40px 36px 46px", display: "flex", flexDirection: "column", gap: 44 }}>
            <Bar label="with a subagent" pct={good} noise={good} labelAt={FULL_2[1] + 4} />
            <Bar label="doing the search itself" pct={flood} noise={flood} bad labelAt={A("because") } />
            <Rise at={A("search", 1)} style={{ display: "flex", gap: 18, flexWrap: "wrap" }}>
              <Tag tone={C.pastels.lavender}>prompt</Tag>
              <Tag tone={C.orange}>summary</Tag>
              <Tag tone={C.bad}>search noise</Tag>
            </Rise>
          </Panel>
        </div>
      </At>
    </div>
  );
};

/* ------------------------------------------------------------------ W4 · smaller model */

const Race: React.FC<{ label: string; tone: string; start: number; doneAt: number; speed: number }> = ({ label, tone, start, doneAt, speed }) => {
  const frame = useCurrentFrame();
  const p = Math.min(1, Math.max(0, (frame - start) / (doneAt - start))) * (speed >= 1 ? 1 : speed);
  const fill = speed >= 1 ? prog(frame, start, doneAt - start, "inOut") : p;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <Status start={start} doneAt={speed >= 1 ? doneAt : 1e9} size={40} />
        <span style={sans(42)}>{label}</span>
      </div>
      <div style={{ width: 828, height: 22, borderRadius: 99, background: C.inset, boxShadow: `inset 0 0 0 1px ${C.hairline}`, overflow: "hidden" }}>
        <div style={{ width: `${(fill * 100).toFixed(2)}%`, height: "100%", borderRadius: 99, background: tone }} />
      </div>
    </div>
  );
};

const World4: React.FC = () => {
  const frame = useCurrentFrame();
  const panelIn = sp(frame, A("the second") + 4, "soft");
  const small = frame >= A("smaller");
  const flip = sp(frame, A("smaller"), "snappy");
  const go = A("search", 2);
  return (
    <>
      <At x={W4.x} y={W4.y - 410}>
        <div style={{ display: "flex", alignItems: "baseline", gap: 26, textShadow: HALO, whiteSpace: "nowrap" }}>
          <Wd at={A("the second")} style={mono(64, { color: C.orange })}>
            2
          </Wd>
          <Wd at={A("smaller")} style={sans(96)}>
            smaller
          </Wd>
          <Wd at={A("model")} style={ed(116)}>
            model
          </Wd>
        </div>
      </At>
      <At x={W4.x} y={W4.y - 270} anchor="top">
        <div style={{ opacity: Math.min(1, panelIn * 1.6), transform: `translateY(${((1 - panelIn) * 60).toFixed(2)}px) scale(${(0.96 + 0.04 * panelIn).toFixed(4)})` }}>
          <Panel w={900} title="Subagent · explore" bodyStyle={{ padding: "36px 36px 46px", display: "flex", flexDirection: "column", gap: 40 }}>
            {/* model picker */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={sans(42, { color: C.muted })}>Model</span>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  padding: "14px 24px",
                  borderRadius: 14,
                  background: C.raised,
                  boxShadow: `inset 0 0 0 1px ${small ? `rgba(240,137,76,${(0.2 + 0.4 * flip).toFixed(3)})` : C.borderStrong}`,
                }}
              >
                <Dot c={small ? C.orange : C.faint} size={16} />
                <span style={{ ...mono(40), display: "inline-block", transform: `translateY(${((1 - flip) * (small ? 12 : 0)).toFixed(2)}px)` }}>
                  {small ? "small · fast" : "large · smart"}
                </span>
                <span style={mono(32, { color: C.faint })}>⌄</span>
              </div>
            </div>
            <div style={{ height: 1, background: C.hairline }} />
            {frame >= go - 2 && (
              <Rise at={go - 2} style={{ display: "flex", flexDirection: "column", gap: 34 }}>
                <Race label="small model" tone={C.orange} start={go + 4} doneAt={A("faster") + 4} speed={1} />
                <Race label="large model" tone={C.faint} start={go + 4} doneAt={A("faster") + 4} speed={0.38} />
              </Rise>
            )}
          </Panel>
        </div>
      </At>
    </>
  );
};

/* ------------------------------------------------------------------ W5 · payoff */

const World5: React.FC = () => (
  <>
    <At x={W5.x} y={W5.y - 300}>
      <div style={{ display: "flex", gap: 22, alignItems: "baseline", textShadow: HALO, whiteSpace: "nowrap" }}>
        <Wd at={A("you actually") - 2} style={sans(84)} ink={C.muted}>
          You
        </Wd>
        <Wd at={A("don't")} style={sans(84)}>
          don't need
        </Wd>
        <Wd at={A("need", 1)} style={sans(84)} ink={C.muted}>
          a
        </Wd>
      </div>
    </At>
    <At x={W5.x} y={W5.y - 110}>
      <Wd at={A("smart")} style={{ ...ed(172), color: C.orange, textShadow: HALO, whiteSpace: "nowrap" }} ink={C.orange}>
        smart model
      </Wd>
    </At>
    <At x={W5.x} y={W5.y + 80}>
      <div style={{ display: "flex", gap: 24, alignItems: "baseline", textShadow: HALO, whiteSpace: "nowrap" }}>
        <Wd at={A("to do the search", 1)} style={sans(96)} ink={C.muted}>
          to
        </Wd>
        <Wd at={A("search", 4)} style={sans(96)}>
          search.
        </Wd>
      </div>
    </At>
  </>
);

/* ------------------------------------------------------------------ composition */

export const ShortResearchSubagents: React.FC = () => {
  const frame = useCurrentFrame();
  const full = isFull(frame);
  const cam = cameraAt(CAM_START, CAM, frame);
  // the painting re-centres on each world (teleports are hidden by the full windows)
  const pan = interpolate(frame, [A("the second") - 2, A("the second") + 24], [W3.x, W4.x - 380], clamp);
  const anchor =
    frame < FULL_1[0] ? W1 : frame < FULL_2[0] ? W2 : frame < FULL_3[0] ? { x: pan, y: W3.y } : W5;
  // a warm orange wash rises behind the payoff
  const wash = interpolate(frame, [A("smart"), A("smart") + 30], [0, 0.22], clamp);
  return (
    <ThemeProvider value={THEME}>
      <AbsoluteFill style={{ background: C.base }}>
        {!full && (
          <>
            <Stage cam={cam} anchor={anchor} tint="rgba(240,137,76,0.9)" tintO={frame >= FULL_3[1] ? wash : 0}>
              {live(frame, 0, FULL_1[0]) && <World1 />}
              {live(frame, FULL_1[1], FULL_2[0]) && <World2 />}
              {live(frame, FULL_2[1], A("the second") + 30) && <World3 />}
              {live(frame, A("the second") - 4, FULL_3[0]) && <World4 />}
              {live(frame, FULL_3[1], END) && <World5 />}
            </Stage>
            <Grain opacity={THEME.grain} />
          </>
        )}

        <Speaker shot={shot} fps={FPS} full={FULL} />

        <Title from={FULL_1[0] + 2} to={FULL_1[1]} lines={[[{ text: "It's doing" }], [{ text: "research.", serif: true, accent: true }]]} />
        <Title from={FULL_2[0] + 1} to={FULL_2[1]} lines={[[{ text: "Two" }, { text: "wins.", serif: true, accent: true }]]} size={140} />
        <Title from={FULL_3[0] + 4} to={FULL_3[1]} lines={[[{ text: "Much lower" }], [{ text: "cost.", serif: true, accent: true }]]} />
        <Captions
          words={words.words}
          isFull={isFull}
          hidden={FULL.map(([a, b]) => [a, b] as [number, number])}
        />

        <Audio src={staticFile("shorts/research-subagents/music.mp3")} volume={THEME.musicVolume} />

        {/* layout cuts */}
        {FULL.flatMap(([a, b]) => [a, b]).map((f, i) => (
          <CSfx key={`cut${i}`} name="whooshAir" at={f - 3} />
        ))}
        {/* W1 */}
        <CSfx name="popLight" at={A("subagents") + 6} />
        <CSfx name="key" at={A("task") + 8} variant={0} />
        {/* W2 */}
        <CSfx name="typing" at={FULL_1[1] + 8} dur={44} />
        <CSfx name="key" at={A("spawn")} variant={1} />
        {LOG.map((l, i) => (
          <CSfx key={`log${i}`} name="key" at={l.at + 9} variant={i} volume={0.14} />
        ))}
        <CSfx name="whoosh" at={A("only") - 4} volume={0.3} />
        <CSfx name="popLight" at={A("gets")} />
        {/* W3 */}
        <CSfx name="whoosh" at={A("flood") - 2} volume={0.22} />
        {/* W4 */}
        <CSfx name="whoosh" at={A("the second") - 4} />
        <CSfx name="click" at={A("smaller")} />
        <CSfx name="key" at={A("faster") + 4} variant={2} />
        {/* W5 */}
        <CSfx name="pop" at={A("smart")} volume={0.22} />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
