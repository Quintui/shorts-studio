/**
 * Short: cost-math — the bright ASCII style (theme.ascii, lib/ascii.tsx). The reference edit for the style.
 *
 *   S1 hook     (split, hills)    same tokens: "Cache miss" bar vs "Cache hit" bar at true scale, 12.5× decodes in
 *   S2 resend   (split, hills)    a Tahoe chat window: a new message goes out and the whole conversation is sent
 *                                 again from the top; the toolbar status counts 40 → 4,812 tokens
 *   CUT 1       (face)            the hills turn into paper type made of his face; the paper falls to a band under
 *                                 his chin: "You pay for all of it. Again." (hides the seam at 11.5 s on the way out)
 *   S3 prices   (split, skyline)  price per token as solid bars: normal 1× · writing to the cache 1.25× · reading 0.1×
 *   S4 math     (no face, ridges) he reads off a script from here: the card leaves, the landscape flips through type
 *                                 (hides the seam at 20.6 s); 20,000 × 10,000 a day × $3 / M = $600 a day
 *   S5 payoff   (no face)         $600 vs $60 a day as solid bars, $60 in the accent
 *
 * No sound effects: voice + music bed (Kristian, Nov 2026).
 */
import React from "react";
import { AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame } from "remotion";
import words from "../../../public/shorts/cost-math/words.json";
import shot from "../../../public/shorts/cost-math/shot.json";
import { FPS, makeTimeline } from "../../lib/timing";
import {
  AsciiCaptions, AsciiCut, BACKDROPS, BackdropFlip, CUT, Decode, Glow, LABEL, MONO, READ, SF, Section, SolidBar, SpeakerCard, Stream, Sym, Win,
  accent, clampOpts, cutEnd, faceRange, io, landscapeScale, seg, type Cut,
} from "../../lib/ascii";
import { ThemeProvider, ascii } from "../../theme";

const THEME = ascii;
export const DURATION = Math.round((words.duration + 0.8) * 10) / 10;
const END = Math.round(DURATION * FPS);

const T = makeTimeline(words.words);
const A = (phrase: string, nth = 0) => T.f(T.at(phrase, nth));

/* ------------------------------------------------------------------ edit plan */
const SEAM_1 = 150; // "hit." | "Every"  (inside S1 → S2: the card punches on it)
const CUT_1: Cut = { in: A("from"), out: A("again", 1) - 3 }; // paper fully over his face before the 11.5 s seam
const NOFACE: [number, number] = [A("say") - 8, END + 30]; // he reads the example off a script: graphics only
const FLIP = A("say") + 10; // after the 20.6 s seam (the card is gone by then): the landscape flips skyline → ridges through type

const S1: [number, number] = [0, CUT_1.in + 4];
const S2: [number, number] = [CUT_1.out + CUT.cover, FLIP - 6];
const S3: [number, number] = [FLIP - 6, END];
const DRIFT = 0.03;

/* ------------------------------------------------------------------ S1 hook: miss vs hit */
const BAR_X = 100, BAR_LEN = 880;
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const OUT = SEAM_1 + 20;
  const miss = interpolate(f, [A("miss"), A("miss") + 26], [0, 1], { ...clampOpts, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const hit = interpolate(f, [A("hit") - 8, A("hit") + 6], [0, 1], { ...clampOpts, easing: (t) => 1 - Math.pow(1 - t, 3) });
  const label: React.CSSProperties = { position: "absolute", left: BAR_X, fontFamily: SF, fontWeight: 700, fontSize: 56, letterSpacing: "-.025em", color: READ.strong };
  return (
    <AbsoluteFill>
      <Glow cx={540} cy={560} rx={640} ry={560} strength={0.72} style={io(f, 0, OUT, 0)} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: MONO, fontWeight: 600, fontSize: 32, letterSpacing: ".16em", color: READ.label, ...io(f, 0, OUT) }}>
        SAME TOKENS
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, top: 200, textAlign: "center", ...io(f, A("12") - 2, OUT) }}>
        <Decode text="12.5×" at={A("12")} perChar={1.5} style={{ fontFamily: MONO, fontWeight: 600, fontSize: 190, letterSpacing: "-.03em", color: accent(LABEL.primary) }} />
      </div>
      <div style={{ ...label, top: 530, ...io(f, 2, OUT) }}>Cache miss</div>
      <div style={{ position: "absolute", left: BAR_X, top: 612, width: BAR_LEN, height: 96, borderRadius: 20, background: READ.grid, ...io(f, 4, OUT, 0) }} />
      <div style={{ position: "absolute", left: BAR_X, top: 872, width: BAR_LEN, height: 96, borderRadius: 20, background: READ.grid, ...io(f, 10, OUT, 0) }} />
      <SolidBar x={BAR_X} y={660} length={BAR_LEN} thickness={96} progress={miss * (1 - seg(f, OUT, OUT + 8))} color="rgba(29,29,31,.8)" seed={1} />
      <div style={{ ...label, top: 790, ...io(f, 8, OUT) }}>Cache hit</div>
      <SolidBar x={BAR_X} y={920} length={BAR_LEN / 12.5} thickness={96} progress={hit * (1 - seg(f, OUT, OUT + 8))} color={accent(LABEL.primary)} seed={2} />
      <div style={{ position: "absolute", left: BAR_X + BAR_LEN / 12.5 + 30, top: 886, fontFamily: MONO, fontWeight: 600, fontSize: 52, color: accent(LABEL.primary), ...io(f, A("hit") + 2, OUT, 10) }}>1×</div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ S2 the whole conversation is sent again */
const HISTORY: { me: boolean; text: string }[] = [
  { me: true, text: "Summarise this contract" },
  { me: false, text: "Here's the summary: a 2-year licence, renewal on 1 March, termination with 60 days' notice." },
  { me: true, text: "What does clause 7 say?" },
  { me: false, text: "Clause 7 caps liability at the fees paid in the last 12 months." },
];
const NEW_MSG = "And clause 9?";
const Chat: React.FC = () => {
  const f = useCurrentFrame();
  const IN = SEAM_1 + 22, OUT = CUT_1.in - 10;
  const sent = A("message") - 2;
  const sweep = interpolate(f, [A("whole"), A("again") - 2], [0, 1], { ...clampOpts, easing: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2) });
  const count = Math.round(40 + (4812 - 40) * sweep);
  const all = [...HISTORY, { me: true, text: NEW_MSG }];
  const win = io(f, IN, OUT, 40);
  return (
    <AbsoluteFill>
      <Win
        x={50} y={120} w={980} h={980} title="Chat" style={win}
        right={
          <span style={{ display: "flex", alignItems: "center", gap: 10, fontVariantNumeric: "tabular-nums", color: f >= A("whole") ? accent(LABEL.primary) : LABEL.secondary }}>
            <Sym name="arrow.up" size={24} weight={2.6} />
            <span style={{ fontFamily: MONO, fontSize: 26 }}>{(f >= A("whole") ? count : f >= sent ? 40 : 0).toLocaleString("en-US")} tokens</span>
          </span>
        }
      >
        <div style={{ position: "absolute", left: 70, right: 36, top: 26, display: "flex", flexDirection: "column", gap: 20, fontFamily: SF, fontSize: 36, lineHeight: 1.28 }}>
          {all.map((m, i) => {
            const isNew = i === all.length - 1;
            if (isNew && f < sent) return null;
            // the whole conversation lights up from the top as it's sent again
            const lit = seg(sweep * all.length, i, i + 0.6);
            const b = isNew ? io(f, sent, Infinity, 16) : undefined;
            return (
              <div
                key={i}
                style={{
                  alignSelf: m.me ? "flex-end" : "flex-start", maxWidth: m.me ? 620 : 760, padding: "18px 26px", borderRadius: 30,
                  background: m.me ? (isNew ? accent("#1d1d1f") : "#e9e9ee") : "transparent",
                  color: m.me && isNew ? "#fff" : LABEL.primary,
                  opacity: f >= A("whole") ? 0.45 + 0.55 * lit : 1, ...b,
                }}
              >
                {isNew ? <Stream text={m.text} at={sent} perWord={1.2} /> : m.text}
              </div>
            );
          })}
        </div>
        {/* the bracket: everything above the new message goes out again */}
        <div style={{ position: "absolute", left: 34, top: 40, width: 6, borderRadius: 3, height: 690 * sweep, background: accent(LABEL.primary), opacity: sweep > 0.01 ? 1 : 0 }} />
      </Win>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ S3 price per token */
const P_LEN = 640; // 1×
const ROWS = [
  { label: "Normal", value: 1, text: "1×", from: cutEnd(CUT_1) + 4, grow: [cutEnd(CUT_1) + 8, cutEnd(CUT_1) + 26], at: cutEnd(CUT_1) + 22, key: false },
  { label: "Writing to the cache", value: 1.25, text: "1.25×", from: A("cache") - 4, grow: [A("extra"), A("quarter") + 4], at: A("quarter"), key: false },
  { label: "Reading it back", value: 0.1, text: "0.1×", from: A("reading") - 6, grow: [A("reading"), A("back") + 8], at: A("back") + 6, key: true },
];
const Prices: React.FC = () => {
  const f = useCurrentFrame();
  const IN = cutEnd(CUT_1), OUT = FLIP - 20; // gone before the flip covers the frame
  return (
    <AbsoluteFill>
      <Glow cx={540} cy={600} rx={640} ry={560} strength={0.72} style={io(f, IN, OUT, 0)} />
      <div style={{ position: "absolute", left: 100, top: 170, fontFamily: MONO, fontWeight: 600, fontSize: 32, letterSpacing: ".16em", color: READ.label, ...io(f, IN, OUT) }}>PRICE PER TOKEN</div>
      {ROWS.map((r, i) => {
        const y = 340 + i * 260;
        const p = interpolate(f, [r.grow[0], r.grow[1]], [0, 1], { ...clampOpts, easing: (t) => 1 - Math.pow(1 - t, 3) }) * (1 - seg(f, OUT, OUT + 8));
        const color = r.key ? accent(LABEL.primary) : "rgba(29,29,31,.8)";
        return (
          <React.Fragment key={r.label}>
            <div style={{ position: "absolute", left: 100, top: y, fontFamily: SF, fontWeight: 700, fontSize: 52, letterSpacing: "-.025em", color: READ.strong, ...io(f, r.from, OUT) }}>{r.label}</div>
            <SolidBar x={100} y={y + 120} length={P_LEN * r.value} thickness={84} progress={p} color={color} seed={i + 3} />
            <div style={{ position: "absolute", left: 100 + P_LEN * r.value + 30, top: y + 90, fontFamily: MONO, fontWeight: 600, fontSize: 52, color: r.key ? color : READ.strong, ...io(f, r.at - 2, OUT, 10) }}>
              {r.key ? <Decode text={r.text} at={r.at} perChar={1.5} /> : r.text}
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ S4 the math (no face) */
const MathBeat: React.FC = () => {
  const f = useCurrentFrame();
  const OUT = A("with caching") - 12;
  const line = (top: number, at: number, children: React.ReactNode, sub?: [number, string]) => (
    <div style={{ position: "absolute", left: 100, right: 80, top }}>
      <div style={{ fontFamily: MONO, fontWeight: 600, fontSize: 92, letterSpacing: "-.02em", color: READ.strong, ...io(f, at, OUT, 18) }}>{children}</div>
      {sub && <div style={{ fontFamily: SF, fontWeight: 600, fontSize: 42, color: READ.label, marginTop: 6, ...io(f, sub[0], OUT, 12) }}>{sub[1]}</div>}
    </div>
  );
  const rule = interpolate(f, [A("that's") - 6, A("that's") + 8], [0, 1], clampOpts) * (1 - seg(f, OUT, OUT + 8));
  return (
    <AbsoluteFill>
      <Glow cx={540} cy={720} rx={660} ry={720} strength={0.74} style={io(f, FLIP + 20, OUT, 0)} />
      {line(200, A("20000") - 2, "20,000 tokens", [A("instructions"), "of instructions, every request"])}
      {line(470, A("10000") - 2, "× 10,000 a day")}
      {line(660, A("3") - 2, "× $3 / million")}
      <div style={{ position: "absolute", left: 100, top: 860, width: 880 * rule, height: 5, borderRadius: 3, background: READ.rule }} />
      <div style={{ position: "absolute", left: 100, right: 80, top: 900 }}>
        <div style={{ fontFamily: MONO, fontWeight: 600, fontSize: 150, letterSpacing: "-.03em", color: READ.strong, ...io(f, A("600") - 2, OUT, 18) }}>
          <Decode text="$600" at={A("600")} perChar={1.5} />
          <span style={{ fontFamily: SF, fontSize: 64, fontWeight: 700, letterSpacing: "-.02em", marginLeft: 22 }}>a day</span>
        </div>
        <div style={{ fontFamily: SF, fontWeight: 600, fontSize: 42, color: READ.label, marginTop: 4, ...io(f, A("reading", 1) - 4, OUT, 12) }}>just from reading instructions</div>
      </div>
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ S5 payoff: $600 vs $60 */
const BASE = 1250;
const Payoff: React.FC = () => {
  const f = useCurrentFrame();
  const IN = A("with caching") - 4, OUT = END - 10;
  const big = interpolate(f, [IN + 4, IN + 24], [0, 1], { ...clampOpts, easing: (t) => 1 - Math.pow(1 - t, 3) }) * (1 - seg(f, OUT, OUT + 8));
  const small = interpolate(f, [A("60") - 8, A("60") + 4], [0, 1], { ...clampOpts, easing: (t) => 1 - Math.pow(1 - t, 3) }) * (1 - seg(f, OUT, OUT + 8));
  const bars = [
    { x: 330, len: 820, p: big, color: "rgba(29,29,31,.8)", value: "$600", name: "Without caching", at: IN + 18, key: false },
    { x: 750, len: 82, p: small, color: accent(LABEL.primary), value: "$60", name: "With caching", at: A("60"), key: true },
  ];
  return (
    <AbsoluteFill>
      <Glow cx={540} cy={1000} rx={640} ry={520} strength={0.78} style={io(f, IN, OUT, 0)} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 150, textAlign: "center", fontFamily: MONO, fontWeight: 600, fontSize: 32, letterSpacing: ".16em", color: READ.label, ...io(f, IN, OUT) }}>PER DAY</div>
      <div style={{ position: "absolute", left: 120, top: BASE - 3, width: 840, height: 6, borderRadius: 3, background: READ.rule, transformOrigin: "0 50%", transform: `scaleX(${seg(f, IN, IN + 14) * (1 - seg(f, OUT, OUT + 8))})` }} />
      {bars.map((b, i) => (
        <React.Fragment key={b.name}>
          <SolidBar x={b.x} y={BASE - 3} length={b.len} thickness={240} progress={b.p} color={b.color} vertical seed={i + 7} />
          <div style={{ position: "absolute", left: b.x - 260, width: 520, top: BASE - b.len - 140, textAlign: "center", fontFamily: MONO, fontWeight: 600, fontSize: b.key ? 120 : 92, color: b.key ? b.color : READ.strong, ...io(f, b.at - 2, OUT, 14) }}>
            {b.key ? <Decode text={b.value} at={b.at} perChar={1.5} /> : b.value}
          </div>
          <div style={{ position: "absolute", left: b.x - 260, width: 520, top: BASE + 26, textAlign: "center", fontFamily: SF, fontWeight: 700, fontSize: 46, letterSpacing: "-.02em", color: READ.strong, ...io(f, b.key ? A("caching") : IN + 6, OUT, 12) }}>
            {b.name}
          </div>
        </React.Fragment>
      ))}
    </AbsoluteFill>
  );
};

/* ------------------------------------------------------------------ the short */
const [FACE_A, FACE_B] = faceRange(CUT_1);
const surface = (f: number) => (f >= FACE_A && f < FACE_B ? "face" : "light") as "face" | "light";
const capY = (f: number) => (f >= NOFACE[0] ? 1440 : 1205);

export const ShortCostMath: React.FC = () => (
  <ThemeProvider value={THEME}>
    <AbsoluteFill style={{ background: "#e9ece9" }}>
      <Section from={S1[0]} to={S1[1]} backdrop={BACKDROPS.hills} seed={3} drift={DRIFT} calm={[{ x0: 60, x1: 1020, y0: 120, y1: 1000 }]} />
      <Section from={S2[0]} to={S2[1]} backdrop={BACKDROPS.skyline} seed={4} drift={DRIFT} calm={[{ x0: 60, x1: 1020, y0: 140, y1: 1020 }]} />
      <Section from={S3[0]} to={S3[1]} backdrop={BACKDROPS.ridges} seed={5} drift={DRIFT} calm={[{ x0: 60, x1: 1020, y0: 120, y1: 1500 }]} />

      <Hook />
      <Chat />
      <Prices />
      <MathBeat />
      <Payoff />

      <SpeakerCard shot={shot} cuts={[CUT_1]} noFace={[NOFACE]} seams={[SEAM_1]} />
      <AsciiCut
        cut={CUT_1} shot={shot} from={BACKDROPS.hills} to={BACKDROPS.skyline} seedFrom={3} seedTo={4}
        fromScale={landscapeScale(CUT_1.in - S1[0], DRIFT, S1[1] - S1[0])}
        statement={{ lines: ["You pay for all of it.", "Again."], accentWord: "Again" }}
      />
      <BackdropFlip at={FLIP} from={BACKDROPS.skyline} to={BACKDROPS.ridges} seedFrom={4} seedTo={5} fromScale={landscapeScale(FLIP - 10 - S2[0], DRIFT, S2[1] - S2[0])} />

      <AsciiCaptions words={words.words} surface={surface} y={capY} hidden={[[FACE_A, FACE_B]]} />
      <Audio src={staticFile("shorts/cost-math/music.mp3")} volume={THEME.musicVolume} />
    </AbsoluteFill>
  </ThemeProvider>
);
