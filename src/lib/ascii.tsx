/**
 * THE BRIGHT ASCII STYLE for shorts (theme.ascii). Kristian's long-form house look (longform-studio STYLE.md,
 * built in ascii-style-lab, Nov 2026), made for a tall frame that is watched on a phone.
 *
 *   Landscape      a split section's background: a subtle film-look landscape with the resting ASCII pass
 *   AsciiCut       a face window: the landscape flips into paper type made of his face, the paper falls away
 *                  (or stops as a band under his chin holding a statement), and the way back is the same path
 *   BackdropFlip   one landscape flips into another through type (hides a seam when his face isn't on screen)
 *   SpeakerCard    the Speaker, with the card coming in and going out (never popping), hidden in cuts and no-face stretches
 *   AsciiCaptions  SF Pro word groups that fade + rise; a number decodes in SF Mono in the accent; colour adapts
 *   glass kit      glass, GlassPane, Capsule, Sym, Lights, Win: Apple's Liquid Glass, Apple's way (solid content, glass controls)
 *   data           SolidBar, Glow, READ label colours
 *   motion         useIO (everything in and out), Stream (clean word streaming), Typed, Decode (the ASCII accent)
 *
 * Rules (Kristian's words, Nov 2026) are in .claude/skills/edit-short/references/ascii.md.
 */
import React, { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { AbsoluteFill, Easing, Sequence, continueRender, delayRender, interpolate, staticFile, useCurrentFrame } from "remotion";
import {
  clamp, drawFrame, easeInOut, easeOut, flipOrder, hash, sample, settle, skyRest, smooth, sweepUp, H, W, type Cell, type FrameSpec, type Layer,
} from "../ascii/engine";
import { AsciiStage } from "../ascii/Stage";
import { MONO, SF, fontsReady } from "../ascii/fonts";
import { accent } from "../ascii/accent";
import { Speaker, fullPose, type SpeakerShot } from "./Speaker";
import { FPS, type Word } from "./timing";

export { MONO, SF };
export { accent };

/* ================================================================== tokens */

/** Apple label colours. On the landscape and paper: LABEL. On his face or dark pictures: LABEL_ON_DARK + a soft dim. */
export const LABEL = { primary: "#1d1d1f", secondary: "rgba(60,60,67,.62)", tertiary: "rgba(60,60,67,.32)" } as const;
export const LABEL_ON_DARK = { primary: "#ffffff", secondary: "rgba(235,235,245,.72)", tertiary: "rgba(235,235,245,.4)" } as const;
/** Readable label colours over a picture (visibility first): never the faint tertiary over a landscape. */
export const READ = { strong: "rgba(29,29,31,.92)", label: "rgba(29,29,31,.72)", rule: "rgba(29,29,31,.45)", grid: "rgba(29,29,31,.12)" } as const;
/** Footage grade (same as long-form). */
export const GRADE = "contrast(1.07) saturate(1.06) brightness(1.02)";
/** Vertical film-look landscapes (scripts/gen-backdrops.sh). Use a different one per section. */
export const BACKDROPS = {
  hills: "backdrops/ascii/hills.jpg",
  skyline: "backdrops/ascii/skyline.jpg",
  cloudsea: "backdrops/ascii/cloudsea.jpg",
  dawnhill: "backdrops/ascii/dawnhill.jpg",
  ridges: "backdrops/ascii/ridges.jpg",
  meadow: "backdrops/ascii/meadow.jpg",
} as const;

export const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
export const seg = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
export type Box = { x0: number; x1: number; y0: number; y1: number };
const softBox = (p: Cell, b: Box, feather: number) =>
  smooth(feather, 0, Math.hypot(Math.max(b.x0 - p.x, p.x - b.x1, 0), Math.max(b.y0 - p.y, p.y - b.y1, 0)));

/* ================================================================== motion */

/**
 * Everything comes in and goes out (Kristian: "it shouldnt just appear from nowhere"): fade + rise in at `at`
 * (12 f), fade + soft blur out at `out` (8 f).
 */
export const useIO = (at: number, out = Infinity, rise = 24) => {
  const f = useCurrentFrame();
  const e = interpolate(f, [at, at + 12], [0, 1], { ...clampOpts, easing: Easing.out(Easing.cubic) });
  const x = Number.isFinite(out) ? interpolate(f, [out, out + 8], [1, 0], { ...clampOpts, easing: Easing.in(Easing.cubic) }) : 1;
  const v = e * x;
  return { opacity: v, transform: `translateY(${(1 - e) * rise}px)`, filter: v < 0.999 ? `blur(${(1 - v) * 8}px)` : "none" } as CSSProperties;
};
/** The same as a plain function of a frame (inside maps, where hooks can't go). */
export const io = (f: number, at: number, out = Infinity, rise = 24): CSSProperties => {
  const e = interpolate(f, [at, at + 12], [0, 1], { ...clampOpts, easing: Easing.out(Easing.cubic) });
  const x = Number.isFinite(out) ? interpolate(f, [out, out + 8], [1, 0], { ...clampOpts, easing: Easing.in(Easing.cubic) }) : 1;
  const v = e * x;
  return { opacity: v, transform: `translateY(${(1 - e) * rise}px)`, filter: v < 0.999 ? `blur(${(1 - v) * 8}px)` : "none" };
};

/**
 * Clean streaming (Kristian: "it is better to show clean animation of streaming .. like fade in with slight slide
 * in"). Words arrive one after another, each fading in and rising a few px. Use it for answers, code, results.
 */
export const Stream: React.FC<{ text: string; at: number; perWord?: number; rise?: number; style?: CSSProperties }> = ({ text, at, perWord = 1, rise = 8, style }) => {
  const f = useCurrentFrame();
  let wi = 0;
  return (
    <span style={{ whiteSpace: "pre-wrap", ...style }}>
      {text.split(/(\s+)/).map((w, i) => {
        if (/^\s+$/.test(w) || w === "") return w;
        const a = at + wi++ * perWord;
        const t = interpolate(f, [a, a + 7], [0, 1], { ...clampOpts, easing: Easing.out(Easing.cubic) });
        return (
          <span key={i} style={{ display: "inline-block", opacity: t, transform: `translateY(${(1 - t) * rise}px)` }}>
            {w}
          </span>
        );
      })}
    </span>
  );
};

/** Text that types in at `cps` characters per frame, with a caret while typing. */
export const Typed: React.FC<{ text: string; at: number; cps?: number; style?: CSSProperties }> = ({ text, at, cps = 1.2, style }) => {
  const f = useCurrentFrame();
  const n = Math.max(0, Math.min(text.length, Math.floor((f - at) * cps)));
  return (
    <span style={{ whiteSpace: "pre-wrap", ...style }}>
      {text.slice(0, n)}
      {f >= at && n < text.length && <span style={{ display: "inline-block", width: "0.08em", height: "1.05em", background: "currentColor", verticalAlign: "-0.15em", marginLeft: 2 }} />}
    </span>
  );
};

const SCR = "01xX#@*+=%&$?/<>";
/** The ASCII accent for ONE key value: characters flicker as SF Mono glyphs, then lock left to right. Never on content. */
export const Decode: React.FC<{ text: string; at: number; perChar?: number; style?: CSSProperties }> = ({ text, at, perChar = 1, style }) => {
  const f = useCurrentFrame();
  const o = interpolate(f, [at, at + 4], [0, 1], clampOpts);
  const out = [...text].map((ch, i) => (ch === " " || f >= at + 3 + i * perChar ? ch : SCR[Math.floor(hash(i, Math.floor(f / 2), 7) * SCR.length)])).join("");
  return <span style={{ whiteSpace: "pre", opacity: o, ...style }}>{out}</span>;
};

/* ================================================================== the landscape */

/** A section's background: the landscape with type in drifting patches, densest high in the sky. `calm` thins the type under words. */
export const Landscape: React.FC<{ src: string; seed?: number; calm?: Box[]; drift?: number; dur?: number }> = ({ src, seed = 2, calm = [], drift = 0.03, dur = 300 }) => {
  const f = useCurrentFrame();
  const ref = useRef<HTMLCanvasElement>(null);
  const [img, setImg] = useState<{ el: HTMLImageElement; px: Uint8ClampedArray } | null>(null);
  const [handle] = useState(() => delayRender("landscape"));
  useEffect(() => {
    (async () => {
      await fontsReady();
      const el = new Image();
      el.src = staticFile(src);
      await el.decode();
      setImg({ el, px: sample(el) });
      continueRender(handle);
    })();
  }, [src, handle]);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx || !img) return;
    drawFrame(ctx, {
      base: img.el, a: { px: img.px, style: "tint" }, frame: f, mask: skyRest(img.px, seed),
      calm: calm.length ? (p) => Math.max(...calm.map((b) => softBox(p, b, 90))) * 0.9 : undefined,
    });
  }, [img, f, seed, calm]);
  return (
    <AbsoluteFill style={{ background: "#e9ece9", overflow: "hidden" }}>
      <canvas ref={ref} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", transform: `scale(${landscapeScale(f, drift, dur)})` }} />
    </AbsoluteFill>
  );
};
/** The slow push of a Landscape at local frame f (an AsciiCut taking over from it starts at the same scale). */
export const landscapeScale = (f: number, drift = 0.03, dur = 300) => 1 + drift * seg(f, 0, dur);

/** A section: a Landscape that lives from `from` to `to` (absolute frames), with its content on top. */
export const Section: React.FC<{ from: number; to: number; backdrop: string; seed?: number; calm?: Box[]; drift?: number; children?: ReactNode }> = ({
  from,
  to,
  backdrop,
  seed,
  calm,
  drift = 0.03,
  children,
}) => (
  <Sequence from={from} durationInFrames={Math.max(1, to - from)} layout="none">
    <Landscape src={backdrop} seed={seed} calm={calm} drift={drift} dur={to - from} />
    <AbsoluteFill>{children}</AbsoluteFill>
  </Sequence>
);

/* ================================================================== face windows */

/**
 * A face window. `in`: the frame the landscape starts turning into type; `out`: the frame the paper starts
 * covering his face again. Timing (frames): gather + flip 16 → paper falls away 14 → his face … → paper
 * covers 14 → flips into the next landscape 10 → settles 18.
 */
export type Cut = { in: number; out: number };
export const CUT = { flipIn: 16, recede: 14, cover: 14, flipOut: 10, settle: 18 } as const;
/** The Speaker's full-face window for a cut (pass these as Speaker `full`). */
export const faceRange = (c: Cut): [number, number] => [c.in + CUT.flipIn, c.out + CUT.cover];
/** When the next section's landscape is at rest. Its content can start coming in ~12 frames earlier, during the settle. */
export const cutEnd = (c: Cut) => c.out + CUT.cover + CUT.flipOut + CUT.settle;

export const AsciiCut: React.FC<{
  cut: Cut;
  shot: SpeakerShot;
  /** Landscape before and after (BACKDROPS.*). */
  from: string;
  to: string;
  /** A thesis line on a paper band under his chin. `accentWord` is set in the accent colour. */
  statement?: { lines: string[]; accentWord?: string };
  /** Top edge of the paper band (px). */
  band?: number;
  seedFrom?: number;
  seedTo?: number;
  /** Scale the `from` Landscape had reached (landscapeScale), so the hand-over doesn't jump. */
  fromScale?: number;
}> = ({ cut, shot, from, to, statement, band = 1330, seedFrom = 2, seedTo = 2, fromScale = 1 }) => {
  const D = cut.out - cut.in;
  const total = cutEnd(cut) - cut.in;
  const [f0, f1] = faceRange(cut);
  const bandY = statement ? band : H + 420;
  const textBox: Box = { x0: 80, x1: 1000, y0: band + 90, y1: band + 420 };
  const pose = (local: number) => {
    const g = cut.in + local;
    const p = fullPose(shot, clamp((g - f0) / Math.max(1, f1 - f0)));
    return { scale: p.scale, x: p.x, y: p.y };
  };
  const build = ({ frame: f, t, videoPx, img, imgPx }: Parameters<React.ComponentProps<typeof AsciiStage>["build"]>[0]): FrameSpec => {
    const P: Layer = { px: videoPx, style: "paper" };
    const A: Layer = { px: imgPx.a, style: "tint" };
    const B: Layer = { px: imgPx.b, style: "tint" };
    const calmAmt = statement ? smooth(CUT.flipIn + 6, CUT.flipIn + 16, f) * (1 - smooth(D - 2, D + 6, f)) : 0;
    const calm = (p: Cell) => softBox(p, textBox, 80) * calmAmt * 0.94;
    if (f < CUT.flipIn) {
      // the landscape gathers into full type, then flips into paper made of his face
      const g = easeOut(seg(f, 0, 7));
      return { base: img.a, a: A, b: P, flip: flipOrder(easeInOut(seg(f, 5, CUT.flipIn))), mask: settle(skyRest(imgPx.a, seedFrom), 1 - g), flatten: 0.55 + 0.37 * g, frame: f };
    }
    if (f < CUT.flipIn + CUT.recede) {
      // the paper falls away, top first, down to the band (or out of the frame)
      const edge = -320 + (bandY + 320) * easeOut(seg(f, CUT.flipIn, CUT.flipIn + CUT.recede));
      return { base: null, a: P, mask: sweepUp(edge, t), calm, frame: f };
    }
    if (f < D) return { base: null, a: P, mask: statement ? sweepUp(bandY, t) : () => 0, calm, frame: f };
    if (f < D + CUT.cover) {
      const edge = bandY - (bandY + 320) * easeInOut(seg(f, D, D + CUT.cover));
      return { base: null, a: P, mask: sweepUp(edge, t), calm, frame: f };
    }
    if (f < D + CUT.cover + CUT.flipOut) {
      return { base: img.b, a: P, b: B, flip: flipOrder(easeInOut(seg(f, D + CUT.cover, D + CUT.cover + CUT.flipOut))), mask: () => 1, flatten: 0.92, frame: f };
    }
    const q = easeOut(seg(f, D + CUT.cover + CUT.flipOut, total));
    return { base: img.b, a: B, mask: settle(skyRest(imgPx.b, seedTo), q), flatten: 0.92 - 0.37 * q, frame: f };
  };
  return (
    <Sequence from={cut.in} durationInFrames={total} layout="none">
      <CutStage
        build={build}
        from={from}
        to={to}
        shot={shot}
        pose={pose}
        windows={[[0, D + CUT.cover + 2]]}
        fromScale={fromScale}
        statement={statement}
        band={band}
        D={D}
      />
    </Sequence>
  );
};

const CutStage: React.FC<{
  build: React.ComponentProps<typeof AsciiStage>["build"];
  from: string;
  to: string;
  shot: SpeakerShot;
  pose: (f: number) => { scale: number; x: number; y: number };
  windows: [number, number][];
  fromScale: number;
  statement?: { lines: string[]; accentWord?: string };
  band: number;
  D: number;
}> = ({ build, from, to, shot, pose, windows, fromScale, statement, band, D }) => {
  const f = useCurrentFrame();
  const scale = f < CUT.flipIn ? fromScale + (1 - fromScale) * easeInOut(seg(f, 4, CUT.flipIn)) : 1;
  const text = io(f, CUT.flipIn + 8, D - 6, 18);
  const word = (w: string, i: number) => (
    <React.Fragment key={i}>
      {i > 0 && " "}
      <span style={statement && w.replace(/[.,!?:;]+$/, "") === statement.accentWord ? { color: accent(LABEL.primary) } : undefined}>{w}</span>
    </React.Fragment>
  );
  return (
    <AsciiStage
      video={{ src: shot.src, windows, pose, srcW: shot.srcW, srcH: shot.srcH, filter: GRADE }}
      images={{ a: from, b: to }}
      build={build}
      canvasStyle={{ transform: `scale(${scale})` }}
    >
      {statement && (
        <div
          style={{
            position: "absolute", left: 70, right: 70, top: band + 110, textAlign: "center", fontFamily: SF, fontWeight: 700, fontSize: 84,
            letterSpacing: "-.035em", lineHeight: 1.04, color: LABEL.primary, ...text,
          }}
        >
          {statement.lines.map((l, i) => (
            <div key={i}>{l.split(" ").map(word)}</div>
          ))}
        </div>
      )}
    </AsciiStage>
  );
};

/** One landscape flips into another through type (`at` = the frame the new one is fully type). 34 frames in all. */
export const BackdropFlip: React.FC<{ at: number; from: string; to: string; seedFrom?: number; seedTo?: number; fromScale?: number }> = ({
  at,
  from,
  to,
  seedFrom = 2,
  seedTo = 2,
  fromScale = 1,
}) => {
  const build: React.ComponentProps<typeof AsciiStage>["build"] = ({ frame: f, img, imgPx }) => {
    const A: Layer = { px: imgPx.a, style: "tint" };
    const B: Layer = { px: imgPx.b, style: "tint" };
    if (f < 6) {
      const g = easeOut(seg(f, 0, 6));
      return { base: img.a, a: A, mask: settle(skyRest(imgPx.a, seedFrom), 1 - g), flatten: 0.55 + 0.37 * g, frame: f };
    }
    if (f < 16) return { base: seg(f, 6, 16) < 0.5 ? img.a : img.b, a: A, b: B, flip: flipOrder(easeInOut(seg(f, 6, 16))), mask: () => 1, flatten: 0.92, frame: f };
    const q = easeOut(seg(f, 16, 34));
    return { base: img.b, a: B, mask: settle(skyRest(imgPx.b, seedTo), q), flatten: 0.92 - 0.37 * q, frame: f };
  };
  return (
    <Sequence from={at - 10} durationInFrames={34} layout="none">
      <FlipStage build={build} from={from} to={to} fromScale={fromScale} />
    </Sequence>
  );
};
const FlipStage: React.FC<{ build: React.ComponentProps<typeof AsciiStage>["build"]; from: string; to: string; fromScale: number }> = ({ build, from, to, fromScale }) => {
  const f = useCurrentFrame();
  const scale = f < 16 ? fromScale + (1 - fromScale) * easeInOut(seg(f, 4, 16)) : 1;
  return <AsciiStage images={{ a: from, b: to }} build={build} canvasStyle={{ transform: `scale(${scale})` }} />;
};

/* ================================================================== the speaker card */

/** Card style of the ASCII theme: deep soft shadow, a light rim, rounder corners. */
export const CARD: CSSProperties = {
  borderRadius: 44,
  boxShadow: "0 50px 110px -30px rgba(20,24,30,.55), 0 14px 34px -14px rgba(20,24,30,.3)",
  outline: "1.5px solid rgba(255,255,255,.42)",
  outlineOffset: -1.5,
};

/**
 * The Speaker in the ASCII style: the card rises in and sinks out (never pops), stays hidden while a cut's type
 * covers the frame, and during `noFace` stretches (he reads off a script there: graphics only).
 */
export const SpeakerCard: React.FC<{ shot: SpeakerShot; cuts: Cut[]; noFace?: [number, number][]; seams?: number[] }> = ({ shot, cuts, noFace = [], seams = [] }) => {
  const f = useCurrentFrame();
  let v = 1;
  let face = false;
  for (const c of cuts) {
    const [a, b] = faceRange(c);
    const end = cutEnd(c);
    if (f >= c.in - 10 && f < c.in) v = Math.min(v, 1 - easeInOut(seg(f, c.in - 10, c.in)));
    else if (f >= c.in && f < a) v = 0;
    else if (f >= a && f < b) face = true;
    else if (f >= b && f < end - 4) v = 0;
    else if (f >= end - 4 && f < end + 10) v = Math.min(v, easeOut(seg(f, end - 4, end + 10)));
  }
  for (const [a, b] of noFace) {
    if (f >= a - 10 && f < a) v = Math.min(v, 1 - easeInOut(seg(f, a - 10, a)));
    else if (f >= a && f < b) v = 0;
    else if (f >= b && f < b + 12) v = Math.min(v, easeOut(seg(f, b, b + 12)));
  }
  if (face) v = 1;
  return (
    <AbsoluteFill style={{ opacity: v, transform: face ? undefined : `translateY(${(1 - v) * 70}px)` }}>
      <Speaker shot={shot} fps={FPS} full={cuts.map(faceRange)} cardStyle={CARD} grade={GRADE} punch={false} seams={seams} />
    </AbsoluteFill>
  );
};

/* ================================================================== captions */

const GLUE = new Set(["a", "an", "the", "of", "to", "in", "on", "at", "is", "as", "by", "so", "and", "or", "but", "we", "i", "it", "you", "your", "my", "this", "that", "with", "for", "be", "are", "was"]);
type Chunk = { text: string; start: number; end: number };
const chunk = (words: Word[]): Chunk[] => {
  const out: Chunk[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const bare = w.text.replace(/[^a-zA-Z0-9']/g, "").toLowerCase();
    const next = words[i + 1];
    if (next && !/[.,!?]$/.test(w.text) && GLUE.has(bare) && next.start - w.end < 0.25 && next.text.length <= 9) {
      out.push({ text: `${w.text} ${next.text}`, start: w.start, end: next.end });
      i++;
    } else out.push({ text: w.text, start: w.start, end: w.end });
  }
  return out;
};
const isKey = (w: string) => /\d/.test(w);

/**
 * Captions in the style. One or two words at a time; each group fades in and rises (clean, no pop), the previous
 * one fades out under it. A number (a key value) is set in SF Mono in the accent and decodes in (the ASCII accent).
 * `surface(frame)`: "light" = ink on the landscape or paper, with a soft light glow behind; "face" = white with a soft
 * dim (no box, no text shadow). `y(frame)` = vertical centre.
 */
export const AsciiCaptions: React.FC<{
  words: Word[];
  surface: (f: number) => "light" | "face";
  y: (f: number) => number;
  hidden?: [number, number][];
}> = ({ words, surface, y, hidden = [] }) => {
  const frame = useCurrentFrame();
  const chunks = useMemo(() => chunk(words), [words]);
  if (hidden.some(([a, b]) => frame >= a && frame < b)) return null;
  const t = frame / FPS;
  let idx = -1;
  for (let i = 0; i < chunks.length; i++) if (chunks[i].start <= t + 0.03) idx = i;
  const show = (i: number) => {
    const c = chunks[i];
    if (!c) return null;
    const a = Math.round(c.start * FPS) - 1;
    const next = chunks[i + 1];
    const until = next ? Math.round(next.start * FPS) - 1 : Math.round((c.end + 0.6) * FPS);
    const e = interpolate(frame, [a, a + 4], [0, 1], { ...clampOpts, easing: Easing.out(Easing.cubic) });
    const x = interpolate(frame, [until, until + 3], [1, 0], clampOpts);
    const v = e * x;
    if (v <= 0.001) return null;
    const light = surface(frame) === "light";
    return (
      <div
        key={i}
        style={{
          position: "absolute", left: 0, right: 0, top: y(frame), display: "flex", justifyContent: "center",
          transform: `translateY(calc(-50% + ${(1 - e) * 12}px))`, opacity: v,
        }}
      >
        <div style={{ position: "relative", padding: "6px 34px" }}>
          {/* a feathered glow behind the words, not a box */}
          <div style={{ position: "absolute", inset: "-30px -40px", background: `radial-gradient(closest-side, ${light ? "rgba(246,245,241,.62)" : "rgba(10,12,16,.36)"}, ${light ? "rgba(246,245,241,.25)" : "rgba(10,12,16,.14)"} 60%, ${light ? "rgba(246,245,241,0)" : "rgba(10,12,16,0)"})` }} />
          <div style={{ position: "relative", fontFamily: SF, fontWeight: 700, fontSize: 66, letterSpacing: "-.025em", lineHeight: 1, whiteSpace: "nowrap", color: light ? LABEL.primary : LABEL_ON_DARK.primary }}>
            {c.text.split(" ").map((w, k) => (
              <React.Fragment key={k}>
                {k > 0 && " "}
                {isKey(w) ? (
                  <>
                    <Decode text={w.replace(/[.,!?:;]+$/, "")} at={a} perChar={1} style={{ fontFamily: MONO, fontWeight: 600, fontSize: 60, color: accent(light ? LABEL.primary : "#fff") }} />
                    {w.match(/[.,!?:;]+$/)?.[0]}
                  </>
                ) : (
                  w
                )}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    );
  };
  return (
    <>
      {show(idx - 1)}
      {show(idx)}
    </>
  );
};

/* ================================================================== Liquid Glass, Apple's way */
/*
 * HIG Materials, macOS Tahoe / iOS 26: content stays solid; toolbars and controls are glass capsules floating over it;
 * sidebars are inset glass panes; corners are concentric. Regular glass for anything with text, clear only over media.
 * Kristian: "it shouldnt be full glass but like in apple style … every ui piece should be kind of like this".
 * Sizes are for a phone: capsule text ≥ 26 px, window content ≥ 36 px.
 */
export const glass = (variant: "regular" | "clear" = "regular", tint = variant === "regular" ? 0.55 : 0.14): CSSProperties => {
  const blur = variant === "regular" ? "blur(30px) saturate(180%) brightness(1.05)" : "blur(10px) saturate(150%)";
  return {
    background: `linear-gradient(160deg, rgba(255,255,255,${tint + 0.08}), rgba(255,255,255,${tint * 0.7}))`,
    backdropFilter: blur,
    WebkitBackdropFilter: blur,
    boxShadow: "inset 0 1px 0 rgba(255,255,255,.95), inset 0 0 0 1px rgba(255,255,255,.45), inset 0 -1px 0 rgba(255,255,255,.2), 0 12px 34px -10px rgba(20,24,30,.22), 0 0 0 0.5px rgba(0,0,0,.06)",
  };
};
export const GlassPane: React.FC<{ variant?: "regular" | "clear"; tint?: number; radius?: number; style?: CSSProperties; children?: ReactNode }> = ({ variant = "regular", tint, radius = 32, style, children }) => (
  <div style={{ position: "absolute", borderRadius: radius, ...glass(variant, tint), ...style }}>
    <div
      style={{
        position: "absolute", inset: 0, borderRadius: radius, padding: 1.5, pointerEvents: "none",
        background: "linear-gradient(135deg, rgba(255,255,255,.95), rgba(255,255,255,.12) 32%, rgba(255,255,255,0) 58%, rgba(255,255,255,.5))",
        WebkitMask: "linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)", WebkitMaskComposite: "xor", maskComposite: "exclude",
      }}
    />
    {children}
  </div>
);
export const Capsule: React.FC<{ children: ReactNode; height?: number; round?: boolean; style?: CSSProperties }> = ({ children, height = 62, round, style }) => (
  <div
    style={{
      position: "relative", height, minWidth: round ? height : undefined, padding: round ? 0 : `0 ${Math.round(height * 0.42)}px`, borderRadius: height / 2, flex: "none",
      display: "flex", alignItems: "center", justifyContent: "center", gap: Math.round(height * 0.24), fontFamily: SF, fontSize: Math.round(height * 0.45),
      fontWeight: 600, color: LABEL.primary, ...glass("regular", 0.62), ...style,
    }}
  >
    {children}
  </div>
);
/** SF Symbols-style icons as SVG (text glyphs like ⌄ ‹ ⌁ sit off the baseline). */
export const Sym: React.FC<{ name: "chevron.down" | "chevron.left" | "plus" | "arrow.up" | "ellipsis" | "lock" | "sparkle"; size?: number; color?: string; weight?: number }> = ({
  name,
  size = 24,
  color = "currentColor",
  weight = 2.4,
}) => {
  const p = { fill: "none", stroke: color, strokeWidth: weight, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", flex: "none" }}>
      {name === "chevron.down" && <path d="M6 9.5l6 6 6-6" {...p} />}
      {name === "chevron.left" && <path d="M15 5l-7 7 7 7" {...p} />}
      {name === "plus" && <path d="M12 5v14M5 12h14" {...p} />}
      {name === "arrow.up" && <path d="M12 19V6M6 11.5L12 5.5l6 6" {...p} />}
      {name === "lock" && <g {...p}><rect x="5" y="10.5" width="14" height="10" rx="2.6" /><path d="M8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" /></g>}
      {name === "sparkle" && <path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9z" {...p} />}
      {name === "ellipsis" && <g fill={color}><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></g>}
    </svg>
  );
};
export const Lights: React.FC<{ size?: number }> = ({ size = 18 }) => (
  <div style={{ display: "flex", gap: size * 0.62, flex: "none" }}>
    {["#ff5f57", "#febc2e", "#28c840"].map((c) => (
      <i key={c} style={{ width: size, height: size, borderRadius: "50%", background: c, boxShadow: "inset 0 0 0 0.5px rgba(0,0,0,.15)" }} />
    ))}
  </div>
);

/**
 * A macOS Tahoe window: solid content, the toolbar as glass capsules floating over it (content fades under them),
 * radius 44, deep soft shadow, specular rim. Children start `TOOLBAR` px below the top.
 */
export const TOOLBAR = 96;
const SOLID_BEHIND: CSSProperties = { backdropFilter: "none", WebkitBackdropFilter: "none", background: "linear-gradient(160deg, rgba(255,255,255,.98), rgba(246,246,248,.94))" };
export const Win: React.FC<{ x: number; y: number; w: number; h: number; title?: string; right?: ReactNode; children?: ReactNode; style?: CSSProperties }> = ({
  x,
  y,
  w,
  h,
  title,
  right,
  children,
  style,
}) => {
  const R = 44;
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, borderRadius: R, ...style }}>
      <div style={{ position: "absolute", inset: 0, borderRadius: R, boxShadow: "0 60px 120px -30px rgba(20,24,30,.42), 0 16px 38px -16px rgba(20,24,30,.22), 0 0 0 1px rgba(0,0,0,.07)" }} />
      <div style={{ position: "absolute", inset: 0, background: "#fbfbfc", borderRadius: R, overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 0, right: 0, top: TOOLBAR, bottom: 0 }}>{children}</div>
        <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: TOOLBAR + 26, background: "linear-gradient(#fbfbfc 55%, rgba(251,251,252,0))" }} />
        <div style={{ position: "absolute", left: 20, right: 20, top: 17, height: 62, display: "flex", alignItems: "center", gap: 14 }}>
          <div style={{ padding: "0 10px" }}><Lights /></div>
          {/* these capsules float over the window's own solid content, where a backdrop blur shows nothing; without it
              headless Chrome can't drop their contents under load (a blind test lost the right capsule's text on ~half the frames) */}
          {title && <Capsule style={SOLID_BEHIND}>{title}</Capsule>}
          {right && <Capsule style={{ ...SOLID_BEHIND, marginLeft: "auto" }}>{right}</Capsule>}
        </div>
      </div>
      <div style={{ position: "absolute", inset: 0, borderRadius: R, pointerEvents: "none", boxShadow: "inset 0 1px 0 rgba(255,255,255,.95), inset 0 0 0 1px rgba(255,255,255,.4)" }} />
    </div>
  );
};

/* ================================================================== data */

/**
 * A chart bar that reads at a glance (Kristian: "the graph is not fully redable"): a solid rounded fill grows from
 * the baseline; glyphs are only a faint texture inside and a short flicker on the growing edge. (x, y) is where it
 * starts: the left end (centred) for a horizontal bar, the bottom centre for a vertical one.
 */
const TEX = "@#0X8%&*+x";
export const SolidBar: React.FC<{ x: number; y: number; length: number; thickness: number; progress: number; color: string; vertical?: boolean; seed?: number }> = ({
  x,
  y,
  length,
  thickness,
  progress,
  color,
  vertical = false,
  seed = 1,
}) => {
  const f = useCurrentFrame();
  if (progress <= 0.001) return null;
  const L = Math.max(6, length * progress);
  const ch = thickness >= 120 ? 32 : thickness / 2.2;
  const cw = ch * 0.74;
  const across = Math.max(1, Math.floor(thickness / (vertical ? cw : ch)));
  const along = Math.ceil(length / (vertical ? ch : cw)) + 1;
  const edge = 1 - smooth(0.86, 1, progress);
  const text: CSSProperties = { position: "absolute", fontFamily: MONO, fontWeight: 600, fontSize: ch * 0.8, lineHeight: `${ch}px`, whiteSpace: "pre", textAlign: "center", letterSpacing: cw - ch * 0.8 * 0.6 };
  const row = (r: number, n: number, churn: boolean) => Array.from({ length: n }, (_, c) => TEX[Math.floor(hash(c, r + seed * 31, churn ? Math.floor(f / 2) : seed) * TEX.length)]).join("");
  const radius = Math.min(20, thickness * 0.28);
  const box: CSSProperties = vertical ? { left: x - thickness / 2, top: y - L, width: thickness, height: L } : { left: x, top: y - thickness / 2, width: L, height: thickness };
  return (
    <>
      <div style={{ position: "absolute", ...box, borderRadius: radius, background: color, overflow: "hidden", boxShadow: "inset 0 1px 0 rgba(255,255,255,.25)" }}>
        <div style={{ ...text, color: "#fff", opacity: 0.16, ...(vertical ? { left: 0, right: 0, bottom: 0 } : { left: 0, top: 0, bottom: 0, textAlign: "left" }) }}>
          {vertical ? Array.from({ length: along }, (_, r) => <div key={r}>{row(r, across, false)}</div>) : Array.from({ length: across }, (_, r) => <div key={r}>{row(r, along, false)}</div>)}
        </div>
      </div>
      {edge > 0.01 && (
        <div style={{ ...text, color, opacity: edge, ...(vertical ? { left: x - thickness / 2, width: thickness, top: y - L - ch * 2, height: ch * 2 } : { left: x + L, top: y - thickness / 2, height: thickness, textAlign: "left" }) }}>
          {vertical ? [1, 0].map((r) => <div key={r} style={{ opacity: r ? 0.45 : 0.85 }}>{row(r + 90, across, true)}</div>) : Array.from({ length: across }, (_, r) => <div key={r}>{row(r + 90, 2, true)}</div>)}
        </div>
      )}
    </>
  );
};

/** A soft light glow behind data or words on the landscape: an ellipse that fades to nothing, never a box. */
export const Glow: React.FC<{ cx: number; cy: number; rx: number; ry: number; strength?: number; style?: CSSProperties }> = ({ cx, cy, rx, ry, strength = 0.8, style }) => (
  <div
    style={{
      position: "absolute", left: cx - rx, top: cy - ry, width: rx * 2, height: ry * 2,
      background: `radial-gradient(closest-side, rgba(246,245,241,${strength}) 0%, rgba(246,245,241,${strength * 0.8}) 45%, rgba(246,245,241,${strength * 0.3}) 75%, rgba(246,245,241,0) 100%)`,
      ...style,
    }}
  />
);
