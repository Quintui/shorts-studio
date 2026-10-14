/**
 * Short: token-pricing — "pastel worlds" style.
 *
 * Cursor-like palette (warm off-white paper, warm ink, painted pastel light,
 * floating app windows) driven by the dark style's continuous 3D camera:
 * every beat is its own world, and the camera flies, whips, cranes and rolls
 * between them. Full-screen face windows hide the teleports.
 */
import React from "react";
import { AbsoluteFill, Audio, Easing, interpolate, staticFile, useCurrentFrame } from "remotion";
import words from "../../../public/shorts/token-pricing/words.json";
import shot from "../../../public/shorts/token-pricing/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import { Speaker } from "../../lib/Speaker";
import { Captions, Emphasis } from "../../lib/Captions";
import { Grain, PastelStage, Sfx, W, clamp, serif } from "../../lib/kit";
import { Dot, Dust, FLIGHT, GLIDE, Glow, HOLD, SHADOW, SNAP, Tag, Win, backOut, count, display, fadeOut, floor, loop, mono, pop } from "../../lib/pastel";
import { ThemeProvider, pastel } from "../../theme";
import {
  Billboard,
  CamKey,
  Faces,
  Lines,
  Path3,
  Seg3,
  V3,
  View,
  add,
  boxFaces,
  cameraAt,
  cameraBlur,
  clamp01,
  onRing,
  ring,
} from "../../lib/world";

const THEME = pastel;
/** Speech length + a short tail to land the last beat. */
export const DURATION = Math.round((words.duration + 0.8) * 10) / 10;
const END = Math.round(DURATION * FPS);

const T = makeTimeline(words.words);
/** Frame of a spoken phrase: A("spinning wheel"), A("workflow", 2) for the 3rd occurrence. */
const A = (phrase: string, nth = 0) => T.f(T.at(phrase, nth));

/* ------------------------------------------------------------------ palette */

const INK = THEME.ink;
const MUTED = THEME.muted;
const HAIR = THEME.hairline;
const PANEL = THEME.panel;
const ORANGE = THEME.orange;
const AC = THEME.accents;
const SOFT = THEME.soft;
/** Model identities stay fixed across worlds so the comparison reads at a glance. */
const GPT = { name: "GPT-6", c: AC.green, s: SOFT.green };
const FAB = { name: "Fable 5.1", c: AC.red, s: SOFT.red };

/* ------------------------------------------------------------------ edit plan */

const FULL_1: [number, number] = [A("but one model"), A("gpt6")];
const FULL_2: [number, number] = [A("but to finish"), A("costs")];
const FULL_3: [number, number] = [A("but you're"), A("and you can")];
const FULLS = [FULL_1, FULL_2, FULL_3];
const isFull = (f: number) => FULLS.some(([a, b]) => f >= a && f < b);

const O1: V3 = [0, 0, 3000];
const O2: V3 = [0, -700, 5200];
const O3: V3 = [0, 0, 8400];
const O4: V3 = [0, -500, 11200];
const O5: V3 = [0, 0, 15200];
const O6: V3 = [0, 0, 18600];
const at = (o: V3, d: V3) => add(o, d);

const CARD_Z = 1900;
const CARD_X = [-540, 0, 540];

const CAM: CamKey[] = [
  // W0 · hook: slow push on the two models
  { at: 0, pos: [0, 40, -1500], target: [0, 30, 0], fov: 50 },
  { at: A("token") + 10, pos: [0, 50, -1250], target: [0, 30, 0], ease: Easing.out(Easing.quad) },
  { at: FULL_1[0] + 2, pos: [0, 55, -1230], target: [0, 30, 0] },
  // W1 · price windows (teleport under the face)
  { at: FULL_1[0] + 3, pos: at(O1, [-250, 40, -980]), target: at(O1, [-250, 20, 0]), ease: HOLD },
  { at: FULL_1[1], pos: at(O1, [-250, 40, -920]), target: at(O1, [-250, 20, 0]) },
  { at: A("fable") + 2, pos: at(O1, [250, 40, -920]), target: at(O1, [250, 20, 0]), ease: SNAP },
  { at: A("charge") + 8, pos: at(O1, [0, 110, -1250]), target: at(O1, [0, 80, 0]), ease: GLIDE },
  { at: A("input"), pos: at(O1, [-60, 60, -1120]), target: at(O1, [0, 30, 0]), ease: GLIDE },
  { at: A("output") + 10, pos: at(O1, [60, 40, -1080]), target: at(O1, [0, 0, 0]), ease: GLIDE },
  { at: A("intelligence") - 4, pos: at(O1, [80, 40, -1060]), target: at(O1, [0, 0, 0]) },
  // W2 · benchmark floor (crane down + forward)
  { at: A("intelligence") + 14, pos: at(O2, [-460, 560, -1150]), target: at(O2, [0, 360, 300]), ease: FLIGHT },
  { at: FULL_2[0] + 2, pos: at(O2, [420, 620, -1100]), target: at(O2, [0, 380, 300]), ease: GLIDE },
  // W3 · receipts (teleport under the face)
  { at: FULL_2[0] + 3, pos: at(O3, [-230, 30, -1080]), target: at(O3, [-230, 10, 0]), ease: HOLD },
  { at: A("whereas"), pos: at(O3, [-215, 0, -1040]), target: at(O3, [-230, -30, 0]) },
  { at: A("whereas") + 9, pos: at(O3, [230, 0, -1080]), target: at(O3, [230, -20, 0]), ease: SNAP },
  { at: A("7 63") + 16, pos: at(O3, [245, -40, -1040]), target: at(O3, [230, -80, 0]) },
  { at: A("7 63") + 34, pos: at(O3, [0, 40, -1420]), target: at(O3, [0, 40, 0]), ease: GLIDE },
  { at: A("and the reason"), pos: at(O3, [0, 40, -1480]), target: at(O3, [0, 40, 0]) },
  // W4 · token towers
  { at: A("reason") + 6, pos: at(O4, [0, 520, -1900]), target: at(O4, [0, 420, 0]), ease: FLIGHT },
  { at: A("produced"), pos: at(O4, [300, 500, -1600]), target: at(O4, [260, 420, 0]), ease: GLIDE },
  { at: A("78 000") + 34, pos: at(O4, [760, 1700, -1500]), target: at(O4, [260, 1280, 0]), ease: Easing.bezier(0.4, 0, 0.2, 1) },
  { at: A("only") - 2, pos: at(O4, [700, 1750, -1450]), target: at(O4, [260, 1330, 0]) },
  { at: A("only") + 8, pos: at(O4, [-760, 540, -1300]), target: at(O4, [-260, 300, 0]), ease: SNAP },
  { at: A("27 000") + 10, pos: at(O4, [-700, 580, -1250]), target: at(O4, [-260, 320, 0]) },
  { at: A("so they have") + 14, pos: at(O4, [0, 950, -2350]), target: at(O4, [0, 760, 0]), ease: GLIDE },
  { at: FULL_3[0], pos: at(O4, [0, 970, -2420]), target: at(O4, [0, 760, 0]) },
  // W5 · flip → balance (teleport upside down, then roll upright)
  { at: FULL_3[0] + 1, pos: at(O5, [0, 60, -1300]), target: at(O5, [0, 60, 0]), roll: 180, ease: HOLD },
  { at: FULL_3[1], pos: at(O5, [0, 60, -1300]), target: at(O5, [0, 60, 0]), roll: 180 },
  { at: A("other way") + 10, pos: at(O5, [0, 60, -1380]), target: at(O5, [0, 40, 0]), roll: 0, ease: SNAP },
  { at: A("cheaper"), pos: at(O5, [-380, 120, -1380]), target: at(O5, [0, 0, 0]), ease: GLIDE },
  { at: A("produce"), pos: at(O5, [220, 100, -1360]), target: at(O5, [40, -20, 0]), ease: GLIDE },
  { at: A("so don't"), pos: at(O5, [260, 90, -1340]), target: at(O5, [50, -30, 0]) },
  // W6 · don't compare price per token → three cards
  { at: A("don't compare") + 8, pos: at(O6, [0, 40, -1150]), target: at(O6, [0, 40, 0]), ease: FLIGHT },
  { at: A("three things") - 2, pos: at(O6, [0, 30, -1020]), target: at(O6, [0, 30, 0]), ease: Easing.out(Easing.quad) },
  { at: A("three things") + 12, pos: at(O6, [0, 60, 150]), target: at(O6, [0, 0, CARD_Z]), ease: FLIGHT },
  { at: A("good") - 14, pos: at(O6, [0, 60, 230]), target: at(O6, [0, 0, CARD_Z]) },
  ...[A("good"), A("whole"), A("long")].flatMap((w, i, all): CamKey[] => [
    { at: w - 2, pos: at(O6, [CARD_X[i], 40, CARD_Z - 1000]), target: at(O6, [CARD_X[i], 0, CARD_Z]), ease: SNAP },
    { at: (all[i + 1] ?? A("and i have")) - 12, pos: at(O6, [CARD_X[i] + 20 * (i - 1), 30, CARD_Z - 940]), target: at(O6, [CARD_X[i], 0, CARD_Z]) },
  ]),
  { at: A("and i have") + 8, pos: at(O6, [0, 420, CARD_Z - 1900]), target: at(O6, [0, 380, CARD_Z]), ease: GLIDE },
  { at: END, pos: at(O6, [0, 440, CARD_Z - 2000]), target: at(O6, [0, 380, CARD_Z]), ease: Easing.out(Easing.quad) },
];

/* ------------------------------------------------------------------ W0 · two models, same price */

const Orb: React.FC<{ view: View; c: V3; r: number; color: string; prog: number; frame: number }> = ({ view, c, r, color, prog, frame }) => {
  const rings: { pts: V3[]; d: number; w: number }[] = [];
  [-60, -30, 0, 30, 60].forEach((lat, i) => {
    const rad = (lat * Math.PI) / 180;
    rings.push({ pts: ring(add(c, [0, r * Math.sin(rad), 0]), r * Math.cos(rad), 0, 0, 64, frame * 0.012), d: i, w: lat === 0 ? 2.6 : 1.6 });
  });
  for (let m = 0; m < 6; m++) rings.push({ pts: ring(c, r, 90, m * 30 + frame * 0.7, 64), d: 5 + m, w: 1.6 });
  return (
    <>
      {rings.map((rg, i) => (
        <Path3 key={i} view={view} pts={rg.pts} color={color} w={rg.w} o={0.85} closed progress={clamp01(prog * 1.7 - rg.d * 0.06)} />
      ))}
    </>
  );
};

const World0: React.FC<{ view: View; frame: number }> = ({ view, frame }) => {
  const L: V3 = [-280, -90, 0];
  const R: V3 = [280, -90, 0];
  const pL = interpolate(frame, [A("two") - 4, A("two") + 24], [0, 1], clamp);
  const pR = interpolate(frame, [A("models") - 10, A("models") + 18], [0, 1], clamp);
  const wall: Seg3[] = [];
  for (let x = -1500; x <= 1500; x += 150) wall.push({ a: [x, -1100, 600], b: [x, 1100, 600], color: INK, w: 1.2, o: 0.06 });
  for (let y = -1050; y <= 1050; y += 150) wall.push({ a: [-1500, y, 600], b: [1500, y, 600], color: INK, w: 1.2, o: 0.06 });
  return (
    <>
      <Lines view={view} segs={wall} />
      <Glow view={view} p={add(L, [0, 0, 300])} color={GPT.s} size={1100} o={pL} />
      <Glow view={view} p={add(R, [0, 0, 300])} color={FAB.s} size={1100} o={pR} />
      <Orb view={view} c={L} r={170} color={GPT.c} prog={pL} frame={frame} />
      <Orb view={view} c={R} r={170} color={FAB.c} prog={pR} frame={frame} />
      {/* token motes orbiting each model */}
      {[L, R].map((c, j) =>
        Array.from({ length: 8 }, (_, i) => {
          const t0 = (j === 0 ? A("two") : A("models")) + 6 + i * 2;
          if (frame < t0) return null;
          const p = onRing(c, 245, 72, j === 0 ? 18 : -18, (i / 8) * Math.PI * 2 + frame * 0.035);
          return (
            <Billboard key={`${j}-${i}`} view={view} p={p} dof={0.6} o={clamp01((frame - t0) / 5)}>
              <div style={{ width: 16, height: 16, borderRadius: 5, background: j === 0 ? GPT.c : FAB.c }} />
            </Billboard>
          );
        }),
      )}
      <Billboard view={view} p={[0, 470, 0]}>
        <div style={{ display: "flex", gap: 18 }}>
          <W at={A("two")} style={mono(40, { letterSpacing: "0.14em" })}>
            2 FRONTIER
          </W>
          <W at={A("ai")} style={mono(40, { letterSpacing: "0.14em" })}>
            AI MODELS
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={[0, 330, 0]}>
        <div style={{ display: "flex", gap: 26, alignItems: "baseline" }}>
          <W at={A("same")} style={serif(124)}>
            same
          </W>
          <W at={A("price")} style={display(124)}>
            price
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={[0, 195, 0]}>
        <div style={{ display: "flex", gap: 24, alignItems: "baseline" }}>
          <W at={A("per")} style={serif(110)}>
            per
          </W>
          <W at={A("token")} style={display(124)}>
            token.
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={[0, -90, -10]}>
        <div style={{ ...display(150, { color: ORANGE }), ...pop(frame, A("same")) }}>=</div>
      </Billboard>
      {[L, R].map((c, j) => (
        <Billboard key={j} view={view} p={add(c, [0, -250, 0])}>
          <div style={pop(frame, A("price") + j * 3)}>
            <Tag>
              <Dot color={j === 0 ? GPT.c : FAB.c} />$ / token
            </Tag>
          </div>
        </Billboard>
      ))}
    </>
  );
};

/* ------------------------------------------------------------------ W1 · price windows */

const PriceRow: React.FC<{ label: string; value: string; t0: number; frame: number }> = ({ label, value, t0, frame }) => (
  <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", padding: "18px 0 6px", borderTop: `1.5px solid ${HAIR}`, ...pop(frame, t0) }}>
    <span style={mono(26)}>{label}</span>
    <span style={display(78)}>
      {value}
      <span style={mono(24, { letterSpacing: "0.02em" })}> /1M</span>
    </span>
  </div>
);

const World1: React.FC<{ view: View; frame: number }> = ({ view, frame }) => {
  const models = [
    { m: GPT, x: -250, t0: FULL_1[1] - 8 },
    { m: FAB, x: 250, t0: A("fable") - 6 },
  ];
  return (
    <>
      <Glow view={view} p={at(O1, [-250, 0, 400])} color={GPT.s} size={1500} />
      <Glow view={view} p={at(O1, [250, 0, 400])} color={FAB.s} size={1500} />
      <Billboard view={view} p={at(O1, [0, 400, 0])}>
        <div style={{ display: "flex", gap: 24, alignItems: "baseline" }}>
          <W at={A("same", 1)} style={serif(104)}>
            same
          </W>
          <W at={A("price", 1)} style={display(104)}>
            price per token
          </W>
        </div>
      </Billboard>
      {models.map(({ m, x, t0 }) => (
        <Billboard key={m.name} view={view} p={at(O1, [x, 20, 0])}>
          <div style={pop(frame, t0, 10)}>
            <Win title={m.name.toLowerCase().replace(/\s/g, "-") + ".pricing"} w={440}>
              <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 18 }}>
                <Dot color={m.c} size={22} />
                <span style={display(66)}>{m.name}</span>
              </div>
              <PriceRow label="INPUT" value="$10" t0={A("10")} frame={frame} />
              <PriceRow label="OUTPUT" value="$50" t0={A("50")} frame={frame} />
            </Win>
          </div>
        </Billboard>
      ))}
      <Billboard view={view} p={at(O1, [0, 20, -60])}>
        <div
          style={{
            width: 104,
            height: 104,
            borderRadius: 99,
            background: PANEL,
            border: `1.5px solid ${HAIR}`,
            boxShadow: SHADOW,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            ...display(84, { color: ORANGE, lineHeight: 1 }),
            ...pop(frame, A("same", 1) + 2),
          }}
        >
          =
        </div>
      </Billboard>
    </>
  );
};

/* ------------------------------------------------------------------ W2 · same intelligence */

const World2: React.FC<{ view: View; frame: number }> = ({ view, frame }) => {
  const bars = [
    { m: GPT, x: -220, t0: A("intelligence") + 2 },
    { m: FAB, x: 220, t0: A("intelligence") + 6 },
  ];
  const H = 640;
  const faces = bars.flatMap(({ m, x, t0 }) => {
    const h = Math.max(2, H * interpolate(frame, [t0, t0 + 18], [0, 1], { ...clamp, easing: backOut }));
    return boxFaces(at(O2, [x, h / 2, 300]), [240, h, 240], m.s, m.c, "#fdfcf8");
  });
  const level = interpolate(frame, [A("score"), A("score") + 14], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <>
      <Glow view={view} p={at(O2, [0, 400, 900])} color={SOFT.cyan} size={2400} />
      <Lines view={view} segs={floor(O2, -1000, 1000, -500, 1500, 125)} />
      <Faces view={view} faces={faces} />
      <Path3 view={view} pts={[at(O2, [-520, H + 2, 300]), at(O2, [520, H + 2, 300])]} color={ORANGE} w={3.5} progress={level} dash="12 12" />
      {bars.map(({ m, x, t0 }) => (
        <Billboard key={m.name} view={view} p={at(O2, [x, -60, 120])}>
          <div style={pop(frame, t0)}>
            <Tag>
              <Dot color={m.c} />
              {m.name}
            </Tag>
          </div>
        </Billboard>
      ))}
      <Billboard view={view} p={at(O2, [520, H + 90, 300])}>
        <div style={pop(frame, A("score") + 8)}>
          <Tag color={ORANGE}>= same score</Tag>
        </div>
      </Billboard>
      <Billboard view={view} p={at(O2, [0, 1010, 300])}>
        <div style={{ display: "flex", gap: 24, alignItems: "baseline" }}>
          <W at={A("same", 2)} style={serif(118)}>
            same
          </W>
          <W at={A("intelligence")} style={display(118)}>
            intelligence
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={at(O2, [0, 870, 300])}>
        <div style={{ display: "flex", gap: 14 }}>
          <W at={A("artificial")} style={mono(30, { letterSpacing: "0.14em" })}>
            ARTIFICIAL ANALYSIS
          </W>
          <W at={A("benchmark")} style={mono(30, { letterSpacing: "0.14em" })}>
            · INDEX
          </W>
        </div>
      </Billboard>
    </>
  );
};

/* ------------------------------------------------------------------ W3 · receipts */

const Receipt: React.FC<{
  frame: number;
  m: typeof GPT;
  t0: number;
  dur: number;
  paperH: number;
  outTokens: string;
  outBar: number;
  total: number;
  countAt: number;
}> = ({ frame, m, t0, dur, paperH, outTokens, outBar, total, countAt }) => {
  const p = interpolate(frame, [t0, t0 + dur], [0, 1], { ...clamp, easing: Easing.out(Easing.quad) });
  const v = count(frame, countAt, 16, total);
  const teeth = Array.from({ length: 19 }, (_, i) => `${100 - (i / 18) * 100}% ${i % 2 ? 100 : 97}%`).join(", ");
  return (
    <div style={{ width: 440, height: 760, position: "relative" }}>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: 0,
          height: 50,
          borderRadius: 14,
          background: "#ebe8e0",
          border: `1.5px solid ${HAIR}`,
          boxShadow: "inset 0 -8px 12px rgba(60,50,30,0.08), 0 14px 30px rgba(70,60,40,0.12)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          zIndex: 2,
        }}
      >
        <Dot color={m.c} size={14} />
        <span style={mono(24, { color: INK })}>{m.name.toUpperCase()}</span>
      </div>
      <div style={{ position: "absolute", left: 26, right: 26, top: 36, height: paperH * p, overflow: "hidden" }}>
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: paperH,
            background: "#fffefa",
            boxShadow: "0 20px 40px rgba(70,60,40,0.12)",
            clipPath: `polygon(0 0, 100% 0, ${teeth})`,
            padding: "40px 30px 0",
            boxSizing: "border-box",
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          <div style={mono(22, { letterSpacing: "0.16em" })}>SAME TASK · RECEIPT</div>
          <div style={{ borderTop: `2px dashed ${HAIR}` }} />
          <div style={{ display: "flex", justifyContent: "space-between", ...mono(24, { color: INK }) }}>
            <span>input</span>
            <span>$10/M</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", ...mono(24, { color: INK }) }}>
            <span>output</span>
            <span>$50/M</span>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", ...mono(24, { color: INK }) }}>
            <span>out tokens</span>
            <span>{outTokens}</span>
          </div>
          <div style={{ height: 16, width: outBar, borderRadius: 4, background: m.s, border: `1.5px solid ${m.c}` }} />
          <div style={{ flex: 1 }} />
          <div style={{ borderTop: `2px dashed ${HAIR}` }} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", paddingBottom: 46 }}>
            <span style={mono(24)}>TOTAL</span>
            <span style={display(92)}>${v.toFixed(2)}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const World3: React.FC<{ view: View; frame: number }> = ({ view, frame }) => {
  const mark = interpolate(frame, [A("7 63") + 12, A("7 63") + 26], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  return (
    <>
      <Glow view={view} p={at(O3, [0, -100, 600])} color={SOFT.amber} size={2400} />
      <Billboard view={view} p={at(O3, [-230, 0, 0])}>
        <Receipt frame={frame} m={GPT} t0={A("costs") - 2} dur={22} paperH={500} outTokens="27k" outBar={95} total={3.26} countAt={A("3 26") - 4} />
      </Billboard>
      <Billboard view={view} p={at(O3, [230, 0, 0])}>
        <Receipt frame={frame} m={FAB} t0={A("whereas") + 4} dur={30} paperH={680} outTokens="78k" outBar={276} total={7.63} countAt={A("7 63") - 4} />
      </Billboard>
      {/* marker loop around Fable's total: paper top y≈344, total line ≈ paperH−95 below it */}
      <Path3 view={view} pts={loop(at(O3, [262, -244, -6]), 150, 64)} color={ORANGE} w={7} progress={mark} />
      <Billboard view={view} p={at(O3, [0, 480, 0])}>
        <div style={{ display: "flex", gap: 22, alignItems: "baseline", ...pop(frame, A("7 63") + 24, 10) }}>
          <span style={display(150, { color: ORANGE })}>2.3×</span>
          <span style={serif(100)}>the bill</span>
        </div>
      </Billboard>
    </>
  );
};

/* ------------------------------------------------------------------ W4 · token towers */

const SLAB: V3 = [280, 100, 280];
const PITCH = 112;
const towers = () => [
  { m: GPT, x: -260, n: 4, t: (i: number) => A("only") + 2 + i * 9, total: 27000, countAt: A("only") + 2, countDur: A("27 000") + 6 - (A("only") + 2) },
  { m: FAB, x: 260, n: 12, t: (i: number) => A("produced") + i * 4.5, total: 78000, countAt: A("produced"), countDur: A("78 000") + 8 - A("produced") },
];

const World4: React.FC<{ view: View; frame: number }> = ({ view, frame }) => {
  const TW = towers();
  const faces = TW.flatMap(({ m, x, n, t }) =>
    Array.from({ length: n }, (_, i) => {
      const t0 = t(i);
      if (frame < t0) return [];
      const e = interpolate(frame, [t0, t0 + 9], [0, 1], { ...clamp, easing: backOut });
      const y = 50 + i * PITCH + 420 * (1 - e);
      return boxFaces(at(O4, [x, y, 0]), SLAB, m.s, m.c, "#fdfcf8");
    }).flat(),
  );
  const reasonO = interpolate(frame, [A("reason"), A("reason") + 8], [0, 1], clamp) * fadeOut(frame, A("produced") + 4);
  const ratioAt = A("so they have");
  return (
    <>
      <Glow view={view} p={at(O4, [0, 600, 900])} color={SOFT.violet} size={2800} />
      <Lines view={view} segs={floor(O4, -1000, 1000, -700, 1300, 125)} />
      <Faces view={view} faces={faces} />
      <Billboard view={view} p={at(O4, [0, 760, -100])} o={reasonO}>
        <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
          <span style={serif(120)}>the</span>
          <span style={display(130)}>reason?</span>
        </div>
      </Billboard>
      {TW.map(({ m, x, n, t, total, countAt, countDur }) => {
        if (frame < t(0)) return null;
        const landed = Math.min(n, Math.max(1, Math.floor((frame - t(0)) / ((t(n - 1) - t(0)) / Math.max(1, n - 1) || 1)) + 1));
        const top = 50 + landed * PITCH;
        const v = Math.round(count(frame, countAt, countDur, total) / 100) * 100;
        return (
          <React.Fragment key={m.name}>
            <Billboard view={view} p={at(O4, [x, -50, -200])}>
              <Tag>
                <Dot color={m.c} />
                {m.name}
              </Tag>
            </Billboard>
            <Billboard view={view} p={at(O4, [x, top + 30, 0])} anchor="bottom">
              <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, ...pop(frame, t(0)) }}>
                <span style={display(150)}>{v.toLocaleString("en-US")}</span>
                <span style={mono(36, { letterSpacing: "0.16em" })}>TOKENS</span>
              </div>
            </Billboard>
          </React.Fragment>
        );
      })}
      <Billboard view={view} p={at(O4, [-260, 1120, 0])}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, ...pop(frame, ratioAt + 6, 10) }}>
          <span style={display(300, { color: ORANGE })}>2.9×</span>
          <span style={mono(64, { letterSpacing: "0.12em" })}>MORE TOKENS</span>
        </div>
      </Billboard>
    </>
  );
};

/* ------------------------------------------------------------------ W5 · flip → the balance */

const CUBE = 72;
const CUBES: V3[] = [];
[4, 3, 2, 1].forEach((n, row) => {
  for (let i = 0; i < n; i++) CUBES.push([(i - (n - 1) / 2) * 80, 42 + row * 76, 0]);
});

const World5: React.FC<{ view: View; frame: number }> = ({ view, frame }) => {
  const t0 = A("produce") - 8;
  const tCube = (i: number) => t0 + i * 3.5;
  const landed = CUBES.reduce((s, _, i) => s + clamp01((frame - tCube(i) - 6) / 6), 0);
  const settle = interpolate(landed, [0, CUBES.length], [0, 15]);
  const wob = frame > t0 ? Math.sin((frame - t0) / 3.2) * 2.2 * Math.exp(-(frame - t0) / 40) : 0;
  const th = ((settle + wob) * Math.PI) / 180;
  const PIV = at(O5, [0, 120, 0]);
  const L = add(PIV, [-460 * Math.cos(th), 460 * Math.sin(th), 0]);
  const R = add(PIV, [460 * Math.cos(th), -460 * Math.sin(th), 0]);
  const panL = add(L, [0, -300, 0]);
  const panR = add(R, [0, -300, 0]);
  const segs: Seg3[] = [
    { a: L, b: R, color: INK, w: 6 },
    { a: PIV, b: at(O5, [0, -520, 0]), color: INK, w: 5 },
    { a: at(O5, [-170, -520, 0]), b: at(O5, [170, -520, 0]), color: INK, w: 5 },
    { a: at(O5, [0, -380, 0]), b: at(O5, [-120, -520, 0]), color: INK, w: 3, o: 0.6 },
    { a: at(O5, [0, -380, 0]), b: at(O5, [120, -520, 0]), color: INK, w: 3, o: 0.6 },
  ];
  [L, R].forEach((e, j) => {
    const pc = j === 0 ? panL : panR;
    [[-160, 0], [160, 0], [0, -160], [0, 160]].forEach(([dx, dz]) => segs.push({ a: e, b: add(pc, [dx, 0, dz]), color: INK, w: 1.6, o: 0.5 }));
  });
  const panFace = (c: V3, fill: string, stroke: string) => ({ pts: ring(c, 160, 0, 0, 40), fill, stroke, w: 2 });
  const cubes = CUBES.flatMap((rel, i) => {
    const t = tCube(i);
    if (frame < t) return [];
    const e = interpolate(frame, [t, t + 10], [0, 1], { ...clamp, easing: Easing.bezier(0.5, 0, 0.6, 1.35) });
    return boxFaces(add(panR, [rel[0], rel[1] + 560 * (1 - e), rel[2]]), [CUBE, CUBE, CUBE], SOFT.violet, AC.violet, "#fdfcf8");
  });
  const flipO = fadeOut(frame, A("cheaper") - 10, 8);
  const sideO = interpolate(frame, [A("cheaper") - 4, A("cheaper") + 4], [0, 1], clamp);
  return (
    <>
      <Glow view={view} p={at(O5, [0, 0, 700])} color={SOFT.green} size={2400} />
      <Lines view={view} segs={segs} />
      <Faces view={view} faces={[panFace(panL, SOFT.green, AC.green), panFace(panR, SOFT.red, AC.red)]} cull={false} />
      <Faces view={view} faces={cubes} />
      <Billboard view={view} p={at(O5, [0, 120, -8])}>
        <div style={{ width: 26, height: 26, borderRadius: 99, background: ORANGE }} />
      </Billboard>
      <Billboard view={view} p={add(panL, [0, 90, 0])}>
        <div style={pop(frame, A("cheaper"))}>
          <Tag color={AC.green}>$ / token ↓</Tag>
        </div>
      </Billboard>
      <Billboard view={view} p={add(panR, [0, 420, 0])}>
        <div style={pop(frame, A("cost more"))}>
          <Tag color={AC.red}>total ↑</Tag>
        </div>
      </Billboard>
      {/* the flip line, read correctly once the camera rolls upright */}
      <Billboard view={view} p={at(O5, [0, 430, 0])} o={flipO}>
        <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
          <W at={A("flip")} style={serif(124)}>
            flip
          </W>
          <W at={A("it the")} style={display(124)}>
            it
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={at(O5, [0, 300, 0])} o={flipO}>
        <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
          <W at={A("other way")} style={display(124)}>
            the other way.
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={at(O5, [0, 430, 0])} o={sideO}>
        <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
          <W at={A("cheaper")} style={serif(104)}>
            cheaper per token,
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={at(O5, [0, 300, 0])} o={sideO}>
        <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
          <W at={A("cost more")} style={display(124)}>
            costs
          </W>
          <W at={A("more", 3)} style={display(124, { color: ORANGE })}>
            more.
          </W>
        </div>
      </Billboard>
    </>
  );
};

/* ------------------------------------------------------------------ W6 · compare three things */

const CheckIcon: React.FC<{ p: number }> = ({ p }) => (
  <svg width={190} height={190}>
    <circle cx={95} cy={95} r={78} fill={SOFT.green} stroke={AC.green} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(p * 1.6)} />
    <path
      d="M58 98 L86 124 L134 70"
      fill="none"
      stroke={AC.green}
      strokeWidth={13}
      strokeLinecap="round"
      strokeLinejoin="round"
      pathLength={1}
      strokeDasharray="1 1"
      strokeDashoffset={1 - clamp01(p * 1.6 - 0.6)}
    />
  </svg>
);

const CostIcon: React.FC<{ p: number }> = ({ p }) => (
  <div style={{ width: 360, height: 190, display: "flex", flexDirection: "column", justifyContent: "center", gap: 22 }}>
    {[
      { m: GPT, v: 3.26 },
      { m: FAB, v: 7.63 },
    ].map(({ m, v }, i) => {
      const k = Easing.out(Easing.cubic)(clamp01(p * 1.4 - i * 0.2));
      return (
        <div key={m.name} style={{ display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ height: 40, width: 30 + (v / 7.63) * 220 * k, borderRadius: 8, background: m.s, border: `2px solid ${m.c}` }} />
          <span style={mono(28, { color: INK, opacity: k })}>${v.toFixed(2)}</span>
        </div>
      );
    })}
  </div>
);

const ClockIcon: React.FC<{ p: number; frame: number }> = ({ p, frame }) => {
  const a = frame * 9;
  return (
    <svg width={190} height={190}>
      <circle cx={95} cy={95} r={78} fill={SOFT.blue} stroke={AC.blue} strokeWidth={6} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - clamp01(p * 1.6)} />
      <g opacity={clamp01(p * 3 - 0.6)}>
        <line x1={95} y1={95} x2={95 + 50 * Math.sin((a * Math.PI) / 180)} y2={95 - 50 * Math.cos((a * Math.PI) / 180)} stroke={INK} strokeWidth={8} strokeLinecap="round" />
        <line x1={95} y1={95} x2={95 + 32 * Math.sin((a * Math.PI) / 2160)} y2={95 - 32 * Math.cos((a * Math.PI) / 2160)} stroke={INK} strokeWidth={10} strokeLinecap="round" />
        <circle cx={95} cy={95} r={8} fill={AC.blue} />
      </g>
    </svg>
  );
};

const World6: React.FC<{ view: View; frame: number }> = ({ view, frame }) => {
  const strike = interpolate(frame, [A("token", 2) + 2, A("token", 2) + 12], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const titleO = fadeOut(frame, A("three things") + 8, 6);
  const strikePts: V3[] = Array.from({ length: 30 }, (_, i) => {
    const t = i / 29;
    return at(O6, [-450 + t * 900, 10 + Math.sin(t * 7) * 6 + t * 12, -4]);
  });
  const cards = [
    { n: "01", title: "quality.md", a: "How good", b: "the result is", t0: A("good") - 4, icon: (p: number) => <CheckIcon p={p} />, hue: SOFT.green },
    { n: "02", title: "cost.md", a: "Whole-task", b: "cost", t0: A("whole") - 4, icon: (p: number) => <CostIcon p={p} />, hue: SOFT.amber },
    { n: "03", title: "time.md", a: "How long", b: "it takes", t0: A("long") - 4, icon: (p: number) => <ClockIcon p={p} frame={frame} />, hue: SOFT.blue },
  ];
  return (
    <>
      <Glow view={view} p={at(O6, [0, 0, CARD_Z + 600])} color={SOFT.red} size={3000} />
      <Billboard view={view} p={at(O6, [0, 210, 0])} o={titleO}>
        <div style={{ display: "flex", gap: 20, alignItems: "baseline" }}>
          <W at={A("don't compare")} style={serif(104)}>
            don't compare
          </W>
        </div>
      </Billboard>
      <Billboard view={view} p={at(O6, [0, 40, 0])} o={titleO}>
        <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
          <W at={A("price", 3)} style={display(132)}>
            price
          </W>
          <W at={A("per", 4)} style={serif(124)}>
            per
          </W>
          <W at={A("token", 2)} style={display(132)}>
            token
          </W>
        </div>
      </Billboard>
      <Path3 view={view} pts={strikePts} color={ORANGE} w={11} o={titleO} progress={strike} />
      <Billboard view={view} p={at(O6, [0, -150, 0])} o={titleO}>
        <div style={pop(frame, A("compare these"))}>
          <Tag color={INK}>
            compare <span style={{ color: ORANGE }}>these 3</span> ↓
          </Tag>
        </div>
      </Billboard>
      {cards.map((c, i) => {
        const t = frame - c.t0;
        const p = interpolate(frame, [c.t0 + 4, c.t0 + 26], [0, 1], clamp);
        return (
          <React.Fragment key={c.n}>
            <Glow view={view} p={at(O6, [CARD_X[i], 0, CARD_Z + 200])} color={c.hue} size={1100} o={clamp01(t / 10)} />
            <Billboard view={view} p={at(O6, [CARD_X[i], 0, CARD_Z])} dof={0.5}>
              {t < 0 ? (
                <Win title={c.title} w={460} h={500} ghost />
              ) : (
                <div style={pop(frame, c.t0, 10)}>
                  <Win title={c.title} w={460} h={500}>
                    <div style={mono(26, { letterSpacing: "0.16em", marginBottom: 14 })}>{c.n}</div>
                    <div style={{ height: 200, display: "flex", alignItems: "center", justifyContent: "center" }}>{c.icon(p)}</div>
                    <div style={display(62, { marginTop: 18 })}>{c.a}</div>
                    <div style={serif(60, { marginTop: 4 })}>{c.b}</div>
                  </Win>
                </div>
              )}
            </Billboard>
          </React.Fragment>
        );
      })}
    </>
  );
};

/* ------------------------------------------------------------------ payoff (screen space) */

const Payoff: React.FC<{ frame: number }> = ({ frame }) => {
  const s = A("and i have");
  const o = interpolate(frame, [s, s + 8], [0, 1], clamp);
  const b = A("below");
  const arrow = interpolate(frame, [b, b + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const bob = frame > b + 10 ? Math.sin((frame - b) / 4) * 10 : 0;
  return (
    <AbsoluteFill style={{ opacity: o }}>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 760, background: "linear-gradient(180deg, rgba(247,247,244,0.94) 0%, rgba(247,247,244,0.8) 60%, rgba(247,247,244,0) 100%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
        <div style={{ display: "flex", gap: 22, alignItems: "baseline" }}>
          <W at={A("full")} style={serif(112)}>
            full
          </W>
          <W at={A("breakdown")} style={display(112)}>
            breakdown
          </W>
        </div>
        <div style={{ display: "flex", gap: 26, alignItems: "center" }}>
          <W at={A("down below")} style={display(232)}>
            below
          </W>
          <svg width={130} height={200} style={{ transform: `translateY(${bob}px)`, opacity: arrow }}>
            <path
              d="M65 14 V172 M18 124 L65 176 L112 124"
              fill="none"
              stroke={ORANGE}
              strokeWidth={18}
              strokeLinecap="round"
              strokeLinejoin="round"
              pathLength={1}
              strokeDasharray="1 1"
              strokeDashoffset={1 - arrow}
            />
          </svg>
        </div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ backdrop washes */

/** Each world tints the painted light toward its accent; washes crossfade on flights. */
const WASHES: [number, number, string][] = [
  [0, FULL_1[0], SOFT.violet],
  [FULL_1[1], A("intelligence") + 4, SOFT.blue],
  [A("intelligence") + 4, FULL_2[0], SOFT.cyan],
  [FULL_2[1], A("reason") + 2, SOFT.amber],
  [A("reason") + 2, FULL_3[0], SOFT.violet],
  [FULL_3[1], A("don't compare") + 4, SOFT.green],
  [A("don't compare") + 4, END + 30, SOFT.red],
];
const Washes: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    {WASHES.map(([a, b, c]) => {
      const o = interpolate(frame, [a - 8, a + 8, b - 8, b + 8], [0, 1, 1, 0], clamp);
      if (o <= 0) return null;
      return <AbsoluteFill key={a} style={{ opacity: o * 0.7, background: `radial-gradient(ellipse 85% 42% at 50% 30%, ${c} 0%, rgba(247,247,244,0) 72%)` }} />;
    })}
  </>
);

/* ------------------------------------------------------------------ composition */

export const ShortTokenPricing: React.FC = () => {
  const frame = useCurrentFrame();
  const full = isFull(frame);
  const view = new View(cameraAt(CAM, frame));
  const blur = cameraBlur(CAM, frame);
  const inRange = (a: number, b: number) => frame >= a && frame < b;

  return (
    <ThemeProvider value={THEME}>
      <AbsoluteFill style={{ background: THEME.paper }}>
        {!full && (
          <AbsoluteFill>
            <PastelStage />
            <Washes frame={frame} />
            <AbsoluteFill style={{ filter: blur ? `blur(${blur.toFixed(1)}px)` : undefined }}>
              <Dust view={view} frame={frame} />
              {inRange(0, FULL_1[0]) && <World0 view={view} frame={frame} />}
              {inRange(FULL_1[1], A("intelligence") + 30) && <World1 view={view} frame={frame} />}
              {inRange(A("intelligence") - 2, FULL_2[0]) && <World2 view={view} frame={frame} />}
              {inRange(FULL_2[1], A("reason") + 12) && <World3 view={view} frame={frame} />}
              {inRange(A("and the reason"), FULL_3[0]) && <World4 view={view} frame={frame} />}
              {inRange(FULL_3[1], A("don't compare") + 12) && <World5 view={view} frame={frame} />}
              {inRange(A("so don't"), END + 1) && <World6 view={view} frame={frame} />}
            </AbsoluteFill>
            {frame >= A("and i have") && <Payoff frame={frame} />}
            <Grain opacity={THEME.grain * 0.6} />
          </AbsoluteFill>
        )}

        <Speaker shot={shot} fps={FPS} full={FULLS} />

        <Captions
          words={words.words}
          isFull={isFull}
          hidden={[
            [A("twice"), FULL_1[1]],
            [A("same task"), FULL_2[1]],
            [A("way"), FULL_3[1]],
          ]}
        />
        <Emphasis from={A("twice")} to={FULL_1[1]} lines={["TWICE", "AS MUCH"]} />
        <Emphasis from={A("same task")} to={FULL_2[1]} lines={["SAME", "TASK"]} />
        <Emphasis from={A("way")} to={FULL_3[1]} lines={["WAY MORE", "OF THEM"]} />

        {/* sound — FASTEDITOR pack (public/sfx/fe-*.mp3) */}
        <Audio src={staticFile("shorts/token-pricing/music.mp3")} volume={THEME.musicVolume} />
        <Sfx src="fe-sparkle.mp3" at={0} volume={0.22} dur={50} />
        <Sfx src="fe-pop.mp3" at={A("two")} volume={0.16} />
        <Sfx src="fe-pop2.mp3" at={A("models") - 8} volume={0.16} />
        <Sfx src="fe-select.mp3" at={A("same")} volume={0.35} dur={20} />
        {[0, 3].map((d) => (
          <Sfx key={d} src="fe-pop.mp3" at={A("price") + d} volume={0.16} />
        ))}
        {FULLS.flat().map((c) => (
          <Sfx key={c} src="fe-cut.mp3" at={c - 3} volume={0.3} />
        ))}
        <Sfx src="fe-boom.mp3" at={A("twice")} volume={0.16} dur={45} />
        <Sfx src="fe-whip.mp3" at={A("fable") - 4} volume={0.2} />
        <Sfx src="fe-pop2.mp3" at={A("fable") - 6} volume={0.18} />
        <Sfx src="fe-click.mp3" at={A("same", 1) - 4} volume={0.35} />
        <Sfx src="fe-pop.mp3" at={A("10")} volume={0.18} />
        <Sfx src="fe-pop.mp3" at={A("50")} volume={0.18} />
        <Sfx src="fe-fly.mp3" at={A("intelligence") - 6} volume={0.2} dur={40} />
        <Sfx src="fe-bubble.mp3" at={A("intelligence") + 6} volume={0.2} />
        <Sfx src="fe-swish.mp3" at={A("score")} volume={0.16} />
        <Sfx src="fe-type.mp3" at={A("costs") - 2} volume={0.22} dur={22} />
        <Sfx src="fe-kaching.mp3" at={A("3 26") - 2} volume={0.22} />
        <Sfx src="fe-whip.mp3" at={A("whereas")} volume={0.2} />
        <Sfx src="fe-type.mp3" at={A("whereas") + 4} volume={0.22} dur={30} />
        <Sfx src="fe-kaching.mp3" at={A("7 63") - 2} volume={0.3} />
        <Sfx src="fe-click.mp3" at={A("7 63") + 7} volume={0.32} />
        <Sfx src="fe-pop2.mp3" at={A("7 63") + 24} volume={0.2} />
        <Sfx src="fe-fly.mp3" at={A("and the reason") + 2} volume={0.2} dur={40} />
        {towers().flatMap(({ m, n, t }) =>
          Array.from({ length: n }, (_, i) => <Sfx key={`${m.name}${i}`} src="fe-bubble.mp3" at={Math.round(t(i)) + 7} volume={0.09} />),
        )}
        <Sfx src="fe-subdrop.mp3" at={Math.round(towers()[1].t(11)) + 6} volume={0.3} dur={60} />
        <Sfx src="fe-whip.mp3" at={A("only")} volume={0.2} />
        <Sfx src="fe-future.mp3" at={A("so they have")} volume={0.14} dur={36} />
        <Sfx src="fe-pop.mp3" at={A("so they have") + 6} volume={0.2} />
        <Sfx src="fe-riser.mp3" at={FULL_3[1] - 52} volume={0.14} dur={56} />
        <Sfx src="fe-swish.mp3" at={FULL_3[1]} volume={0.22} />
        <Sfx src="fe-pop2.mp3" at={A("cheaper")} volume={0.18} />
        {CUBES.map((_, i) => (
          <Sfx key={`c${i}`} src="fe-bubble.mp3" at={Math.round(A("produce") - 8 + i * 3.5) + 8} volume={0.1} />
        ))}
        <Sfx src="fe-click.mp3" at={A("cost more") - 4} volume={0.3} />
        <Sfx src="fe-fly.mp3" at={A("so don't") - 2} volume={0.2} dur={30} />
        <Sfx src="fe-click.mp3" at={A("token", 2) - 2} volume={0.35} />
        <Sfx src="fe-future.mp3" at={A("three things")} volume={0.18} dur={40} />
        {[A("good"), A("whole"), A("long")].map((t) => (
          <React.Fragment key={t}>
            <Sfx src="fe-whip.mp3" at={t - 10} volume={0.15} />
            <Sfx src="fe-pop.mp3" at={t - 4} volume={0.18} />
          </React.Fragment>
        ))}
        <Sfx src="fe-confirm.mp3" at={A("good") + 4} volume={0.16} dur={40} />
        <Sfx src="fe-kaching.mp3" at={A("whole") + 6} volume={0.14} />
        <Sfx src="fe-tick.mp3" at={A("long") - 2} volume={0.2} dur={30} />
        <Sfx src="fe-future.mp3" at={A("and i have")} volume={0.14} dur={36} />
        <Sfx src="fe-snap.mp3" at={A("below") - 4} volume={0.22} dur={30} />
      </AbsoluteFill>
    </ThemeProvider>
  );
};
