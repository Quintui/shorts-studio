/**
 * BRIGHT ASCII style for shorts: the long-form house style (~/Programming/assistant-ui-edit, STYLE.md) rebuilt for
 * 1080×1920. Use with `theme.bright`. Pieces:
 *
 *   Speaker      him full-frame (portrait crop of the 4K cut) with a punch-in zoom that alternates per clip (hides the
 *                jump cuts), and in World beats a flat card at the bottom. One audio track for the whole short.
 *   World        a full-screen beat: his frame turns to type rising from the bottom (in its own colours), flips cell by
 *                cell into a portrait ASCII landscape, settles; the beat's content sits on it, he drops into the card.
 *                The way out is the same path back. Put the in/out on clip seams: the sweep hides the jump cut.
 *   BehindType   big white SF type high on his wall; his head (head_alpha.webm) stays in front of it.
 *   Captions     clean SF words that rise in as spoken; key words land as a blue mono readout. White on him, ink on
 *                a landscape.
 *   Win, CodeLines, Haze, Head/Word, LogoPop, Arrow: flat Bright UI v2 pieces for the content of a World.
 *   Real UI crops with measured rings: ./ascii/realui (CropImg, RingOn, ringBox, UiTile).
 *
 * Rules carried from the long-form: SF Pro for words, SF Mono for code/labels/glyphs, no serif. ONE accent, Apple blue.
 * Flat windows (one plane, hairline, soft shadow), never glass. Glyphs are motion, never held content. Rings come from
 * DOM-measured boxes only (controls.json). Readability first: content on a landscape gets a Haze / calm zone.
 */
import React, { type CSSProperties, type ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Freeze, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { AsciiStage, MONO, SF, type StageCtx } from "./ascii/Stage";
import {
  clamp, easeInOut, easeOut, fbm, flipOrder, H, hash, settle, skyRest, smooth, type Cell, type FrameSpec, type Layer, type SrcRect,
} from "./ascii/engine";
import { useBeatIO } from "./ascii/io";
import type { SpeakerShot } from "./Speaker";
import { FPS, type Word } from "./timing";

export { SF, MONO, useBeatIO };

/* ================================================================== tokens */

export const C = {
  ink: "#1d1d1f",
  ink2: "#66666b",
  ink3: "#8c8c91",
  blue: "#0A84FF",
  blueSoft: "rgba(10,132,255,0.14)",
  surface: "#fbfbf9",
  header: "#f4f4f1",
  line: "rgba(0,0,0,.08)",
  line2: "rgba(0,0,0,.13)",
  paper: "rgba(246,245,241,1)",
  good: "#28a55f",
  bad: "#e5484d",
} as const;
export const SHADOW = "0 30px 70px -14px rgba(20,24,30,.32), 0 0 0 1px rgba(0,0,0,.08)";
export const GRADE = "contrast(1.07) saturate(1.06) brightness(1.02)";
export const BACKDROP = (n: "hills" | "ridges" | "cloudsea" | "dawnhill" | "skyline" | "meadow") => `backdrops/ascii/${n}.jpg`;
const co = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out3 = Easing.out(Easing.cubic);

/** SF Pro headline: semibold, tight. */
export const head = (size: number, color: string = C.ink, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: SF, fontWeight: 600, fontSize: size, letterSpacing: "-0.045em", lineHeight: 1.0, color, whiteSpace: "nowrap", ...extra,
});
export const mono = (size: number, color: string = C.ink2, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: MONO, fontWeight: 500, fontSize: size, letterSpacing: "-0.01em", color, whiteSpace: "nowrap", ...extra,
});
/** Small mono uppercase label (≥ 4.5 : 1 on the surfaces). */
export const label = (size = 26, color: string = C.ink2): CSSProperties => ({
  fontFamily: MONO, fontWeight: 500, fontSize: size, letterSpacing: ".12em", textTransform: "uppercase", color, whiteSpace: "nowrap",
});

/* ================================================================== his footage */

/**
 * Card he sits in during a World beat (flat, the windows' shadow). Wide, room-showing framing; it runs off the bottom of
 * the frame and his head pops out over its top edge onto the landscape (Kristian, 30 Nov 2026: "I need the camera to
 * look like this", the head-out-of-the-card look from the earlier shorts).
 */
export const CARD = { x: 36, y: 1420, w: 1008, h: 560, r: 34 };
/** Where the top of his head lands in the card layout: ~125 px above the card's top edge. */
const CARD_HEAD_Y = CARD.y - 125;
/** Face height on the full frame. */
const FACE_Y = 800;

export type Cut = { shot: SpeakerShot; words: { duration: number; clips: number[][] }; zoom?: (frame: number) => number };

/** Clip seams in cut seconds (from words.json `clips`, source in/out pairs). */
export const seams = (clips: number[][]) => {
  const out: number[] = [];
  let t = 0;
  for (const [a, b] of clips.slice(0, -1)) out.push((t += b - a));
  return out;
};

/**
 * The punch-in zoom: alternates per clip (1.0 / 1.13) so every jump cut becomes a punch, with a slow push inside each
 * clip. `extra` adds beats: [frame, zoom] holds a zoom from that frame until the next seam.
 */
export const makeZoom = (clips: number[][], extra: [number, number][] = []) => {
  const cuts = [0, ...seams(clips).map((s) => Math.round(s * FPS)), 1e9];
  return (frame: number) => {
    let i = 0;
    while (frame >= cuts[i + 1]) i++;
    const p = clamp((frame - cuts[i]) / Math.max(1, Math.min(cuts[i + 1], cuts[i] + 300) - cuts[i]));
    const hit = extra.filter(([f]) => f <= frame && f >= cuts[i]).pop();
    const base = hit ? hit[1] : i % 2 === 0 ? 0.92 : 1.05;
    return base * (1 + 0.035 * easeInOut(p));
  };
};

/** Where the 4K footage sits on the full frame (scale + offset), his face at FACE_Y. */
export const fullPose = (s: SpeakerShot, z: number) => {
  const sc = ((2 * 1080) / s.srcH) * z;
  const face = s.head.y + s.srcH / 6;
  const x = Math.min(0, Math.max(1080 - s.srcW * sc, 540 - s.head.x * sc));
  // never show past the footage's bottom edge (zoom ≥ 0.89 keeps 2160 px ≥ 1920)
  const y = Math.min(0, Math.max(1920 - s.srcH * sc, FACE_Y - face * sc));
  return { sc, x, y };
};
export const fullRect = (s: SpeakerShot, z: number): SrcRect => {
  const p = fullPose(s, z);
  return { x: -p.x / p.sc, y: -p.y / p.sc, w: 1080 / p.sc, h: 1920 / p.sc };
};
/** His footage inside the card (card-local px): chest-up with the room around him, head top at CARD_HEAD_Y. */
const cardPose = (s: SpeakerShot) => {
  const sc = (0.75 * 1080) / s.srcH;
  return { sc, x: CARD.w / 2 - s.head.x * sc, y: CARD_HEAD_Y - CARD.y - s.head.y * sc };
};

/** Transition timing (frames at 30 fps): sweep, flip, settle. */
export const SW = 13, FL = 10, ST = 18;
export const SETTLED = SW + FL + ST;

/**
 * His footage: full frame outside World beats, the card inside them (rising in once the landscape has flipped).
 * Draw it first; Worlds go over it, captions over everything.
 */
export const Speaker: React.FC<{ cut: Cut; worlds: [number, number][]; end: number }> = ({ cut, worlds, end }) => {
  const frame = useCurrentFrame();
  const { shot } = cut;
  const zoom = cut.zoom ?? (() => 1);
  const last = Math.floor(shot.duration * FPS) - 1;
  const frozen = frame >= last;
  // full frame wherever a World isn't settled over it
  const fullWins: [number, number][] = [];
  let cur = 0;
  for (const [a, b] of [...worlds].sort((p, q) => p[0] - q[0])) {
    const hideA = a === 0 ? 0 : a + SW + FL + 2, hideB = b - SW - FL - 2;
    if (hideA > cur) fullWins.push([cur, hideA]);
    cur = Math.max(cur, hideB);
  }
  fullWins.push([cur, end]);
  const p = fullPose(shot, zoom(Math.min(frame, last)));
  return (
    <>
      <Audio src={staticFile(shot.src)} />
      {fullWins.map(([a, b]) => (
        <Sequence key={`f${a}`} from={a} durationInFrames={Math.max(1, b - a)} layout="none">
          <AbsoluteFill style={{ overflow: "hidden", background: "#000" }}>
            <Freeze frame={last - a} active={frozen}>
              <OffthreadVideo muted src={staticFile(shot.src)} trimBefore={a} style={{ position: "absolute", left: 0, top: 0, width: shot.srcW, height: shot.srcH, transformOrigin: "0 0", transform: `translate(${p.x}px, ${p.y}px) scale(${p.sc})`, filter: GRADE }} />
            </Freeze>
          </AbsoluteFill>
        </Sequence>
      ))}
    </>
  );
};


/** His card during World beats. Draw it AFTER the Worlds (it sits on the landscape). */
export const SpeakerCard: React.FC<{ cut: Cut; worlds: [number, number][] }> = ({ cut, worlds }) => {
  const frame = useCurrentFrame();
  const { shot } = cut;
  const last = Math.floor(shot.duration * FPS) - 1;
  const frozen = frame >= last;
  const cp = cardPose(shot);
  return (
    <>
      {worlds.map(([a, b]) => {
        const ia = a === 0 ? -20 : a + SW + FL - 2, ob = b - SW - FL - 6;
        const v = interpolate(frame, [ia, ia + 12], [0, 1], { ...co, easing: out3 }) * interpolate(frame, [ob, ob + 8], [1, 0], { ...co, easing: Easing.in(Easing.cubic) });
        return (
          <Sequence key={`c${a}`} from={Math.max(0, ia)} durationInFrames={Math.max(1, ob + 8 - Math.max(0, ia))} layout="none">
            <div style={{ position: "absolute", left: CARD.x, top: CARD.y, width: CARD.w, height: CARD.h, opacity: v, transform: `translateY(${(1 - v) * 60}px) scale(${0.96 + 0.04 * v})`, transformOrigin: "50% 100%" }}>
              <div style={{ position: "absolute", inset: 0, borderRadius: CARD.r, overflow: "hidden", background: "#111", boxShadow: SHADOW }}>
                <Freeze frame={last - Math.max(0, ia)} active={frozen}>
                  <OffthreadVideo muted src={staticFile(shot.src)} trimBefore={Math.max(0, ia)} style={{ position: "absolute", left: 0, top: 0, width: shot.srcW, height: shot.srcH, transformOrigin: "0 0", transform: `translate(${cp.x}px, ${cp.y}px) scale(${cp.sc})`, filter: GRADE }} />
                </Freeze>
              </div>
              {/* his head over the card's top edge: the alpha layer, clipped to everything above the card */}
              <div style={{ position: "absolute", left: -CARD.x, top: -CARD.y, width: 1080, height: CARD.y + 1, overflow: "hidden" }}>
                <Freeze frame={last - Math.max(0, ia)} active={frozen}>
                  <OffthreadVideo muted transparent src={staticFile(shot.headSrc)} trimBefore={Math.max(0, ia)} style={{ position: "absolute", left: CARD.x + cp.x + shot.headCrop.x * cp.sc, top: CARD.y + cp.y + shot.headCrop.y * cp.sc, width: shot.headCrop.w * cp.sc, height: shot.headCrop.h * cp.sc, filter: GRADE }} />
                </Freeze>
              </div>
            </div>
          </Sequence>
        );
      })}
    </>
  );
};

/* ================================================================== World: the ASCII full-screen beat */

/** A noisy horizontal edge at `edge` px; below it is type (rises from the bottom). */
const riseMask = (edge: number, t: number, soft = 150) => (p: Cell) =>
  smooth(edge - soft, edge + soft, p.y + (fbm(p.x / 150, t * 0.5, 19) - 0.5) * 260 + (fbm(p.x / 90, p.y / 90 + t * 0.3, 23) - 0.5) * 140);
const RISE_FROM = H + 560, RISE_TO = -560;
const seg = (f: number, a: number, b: number) => clamp((f - a) / (b - a));
const full = () => 1;
export type Box = { x0: number; x1: number; y0: number; y1: number };
const softBox = (p: Cell, b: Box, feather: number) => smooth(feather, 0, Math.hypot(Math.max(b.x0 - p.x, p.x - b.x1, 0), Math.max(b.y0 - p.y, p.y - b.y1, 0)));

/**
 * A full-screen beat on a portrait ASCII landscape. `from`/`to` in frames. `enter="open"`: the short opens on it (no
 * sweep in). `calm` boxes thin the type under the content. The card (Speaker) rises in by itself.
 */
export const World: React.FC<{
  cut: Cut;
  from: number;
  to: number;
  backdrop: string;
  seed?: number;
  calm?: Box[];
  enter?: "sweep" | "open";
  children?: ReactNode;
}> = ({ cut, from, to, backdrop, seed = 2, calm = [], enter = "sweep", children }) => {
  const D = to - from;
  const open = enter === "open";
  const zoom = cut.zoom ?? (() => 1);
  const rect = React.useCallback((lf: number) => fullRect(cut.shot, zoom(from + lf)), [cut.shot, zoom, from]);
  const calmKey = JSON.stringify(calm);
  const build = React.useCallback(
    ({ frame: f0, t, videoPx, img, imgPx }: StageCtx): FrameSpec => {
      const f = open ? Math.max(f0, SETTLED) : f0;
      const A: Layer = { px: videoPx, style: "tone" };
      const B: Layer = { px: imgPx.bg, style: "tint" };
      if (f < SW) return { base: null, a: A, mask: riseMask(RISE_FROM + (RISE_TO - RISE_FROM) * easeInOut(f / SW), t), flatten: 0.94, frame: f0 };
      if (f >= D - SW) return { base: null, a: A, mask: riseMask(RISE_TO + (RISE_FROM - RISE_TO) * easeInOut((f - (D - SW)) / SW), t), flatten: 0.94, frame: f0 };
      if (f >= D - SW - FL) return { base: img.bg, a: A, b: B, flip: flipOrder(1 - easeInOut((f - (D - SW - FL)) / FL)), mask: full, flatten: 0.92, frame: f0 };
      const flip = easeInOut(seg(f, SW, SW + FL));
      const q = easeOut(seg(f, SW + FL, SETTLED)) * (1 - easeInOut(seg(f, D - SW - FL - 8, D - SW - FL)));
      const boxes = JSON.parse(calmKey) as Box[];
      const calmFn = boxes.length ? (p: Cell) => Math.max(...boxes.map((b) => softBox(p, b, 110))) * 0.92 * q : undefined;
      return { base: img.bg, a: A, b: B, flip: flipOrder(flip), mask: f < SW + FL ? full : settle(skyRest(imgPx.bg, seed), q), flatten: 0.92 - 0.37 * q, calm: calmFn, frame: f0 };
    },
    [D, open, seed, calmKey],
  );
  const frame = useCurrentFrame();
  const io = useBeatIO(open ? from - 12 : from + SW + FL + 2, to - SW - FL - 6);
  return (
    <>
    <Sequence from={from} durationInFrames={D} layout="none">
      <AsciiStage
        video={cut.shot.src}
        rect={rect}
        offset={from}
        videoWindows={[...(open ? [] : [[0, SW + FL + 2] as [number, number]]), [D - SW - FL - 2, D]]}
        images={{ bg: backdrop }}
        build={build}
      />
    </Sequence>
    {frame >= from && frame < to && <div style={{ position: "absolute", inset: 0, ...io }}>{children}</div>}
    </>
  );
};

/* ================================================================== type behind him */

const SCR = "01xX#@*+=%&$?/<>";

/** One line of type that decodes in letter by letter (mono glyphs → SF). */
export const DecodeLine: React.FC<{ text: string; at: number; out: number; style: CSSProperties; glyph?: string }> = ({ text, at, out, style, glyph = "rgba(255,255,255,.75)" }) => {
  const f = useCurrentFrame();
  const size = Number(style.fontSize ?? 100);
  return (
    <span style={{ display: "inline-flex", ...style }}>
      {[...text].map((ch, i) => {
        const a = at + i * 1.6;
        const enter = interpolate(f, [a, a + 8], [0, 1], { ...co, easing: out3 });
        const leave = interpolate(f, [out + i * 1.2, out + i * 1.2 + 8], [0, 1], co);
        const resolve = interpolate(f, [a + 5, a + 9], [0, 1], co);
        const v = enter * (1 - leave);
        return (
          <span key={i} style={{ position: "relative", display: "inline-block", whiteSpace: "pre", opacity: v, transform: `translateY(${(1 - enter) * 40 - leave * 20}px)`, filter: `blur(${v < 0.999 ? ((1 - v) * 10).toFixed(2) : 0}px)` }}>
            <span style={{ opacity: resolve }}>{ch}</span>
            <span style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", fontFamily: MONO, fontSize: size * 0.8, fontWeight: 500, color: glyph, opacity: 1 - resolve }}>
              {ch === " " ? " " : SCR[Math.floor(hash(i, Math.floor(f / 2), 5) * SCR.length)]}
            </span>
          </span>
        );
      })}
    </span>
  );
};

/** His head and shoulders (alpha) drawn over whatever came before: type behind him stays behind him. */
export const HeadOver: React.FC<{ cut: Cut; from: number; to: number }> = ({ cut, from, to }) => {
  const frame = useCurrentFrame();
  const s = cut.shot;
  const last = Math.floor(s.duration * FPS) - 1;
  const p = fullPose(s, (cut.zoom ?? (() => 1))(Math.min(frame, last)));
  return (
    <Sequence from={from} durationInFrames={Math.max(1, to - from)} layout="none">
      <Freeze frame={last - from} active={frame >= last}>
        <OffthreadVideo
          src={staticFile(s.headSrc)}
          transparent
          muted
          trimBefore={from}
          style={{ position: "absolute", left: p.x + s.headCrop.x * p.sc, top: p.y + s.headCrop.y * p.sc, width: s.headCrop.w * p.sc, height: s.headCrop.h * p.sc, filter: GRADE }}
        />
      </Freeze>
    </Sequence>
  );
};

/**
 * Big white type high on his wall, behind his head. Lines stack; each line decodes in on its own word.
 * `tone` "blue" paints a line in the accent.
 */
export const BehindType: React.FC<{
  cut: Cut;
  lines: { text: string; at: number; blue?: boolean; size?: number }[];
  out: number;
  top?: number;
  size?: number;
}> = ({ cut, lines, out, top = 150, size = 190 }) => {
  const from = Math.min(...lines.map((l) => l.at)) - 4;
  // fit above his head (hair may overlap ~40 px, like the long-form): scale every line down together if needed
  const s = cut.shot;
  const z = (cut.zoom ?? (() => 1))(from + 4);
  const pose = fullPose(s, z);
  const headTop = pose.y + s.head.y * pose.sc; // the real pose: it's clamped to the footage's edges
  const total = lines.reduce((acc, l) => acc + (l.size ?? size) * 1.02, 0);
  const k = Math.min(1, (headTop + 40 - top) / total);
  return (
    <>
      {/* a soft shade on the wall so white type reads on the light curtain */}
      <ShadeTop at={from} out={out + 8} h={top + total * k + 160} />
      <div style={{ position: "absolute", left: 0, right: 0, top, display: "flex", flexDirection: "column", alignItems: "center" }}>
        {lines.map((l, i) => (
          <DecodeLine key={i} text={l.text} at={l.at} out={out} style={head(Math.round((l.size ?? size) * k), l.blue ? "#4aa3ff" : "#ffffff", { lineHeight: 1.02 })} />
        ))}
      </div>
      <HeadOver cut={cut} from={from} to={out + 20} />
    </>
  );
};

const ShadeTop: React.FC<{ at: number; out: number; h: number }> = ({ at, out, h }) => {
  const f = useCurrentFrame();
  const v = interpolate(f, [at, at + 10], [0, 1], co) * interpolate(f, [out, out + 10], [1, 0], co);
  return <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: h, opacity: v, background: "linear-gradient(rgba(8,10,14,.5), rgba(8,10,14,.28) 60%, rgba(8,10,14,0))" }} />;
};

/* ================================================================== captions */

type Line = { words: { text: string; at: number; key: boolean }[]; start: number; end: number };
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9']/g, "");

/** Short lines (≤ ~16 chars or 3 words), broken at punctuation and pauses, so a phone reads them at a glance. */
const toLines = (words: Word[], keys: string[]): Line[] => {
  const K = new Set(keys.map(norm));
  const lines: Line[] = [];
  let cur: Line | null = null;
  words.forEach((w, i) => {
    const text = w.text.trim();
    const prev = words[i - 1];
    const len = cur ? cur.words.map((x) => x.text).join(" ").length : 0;
    const brk = !cur || len + 1 + text.length > 17 || cur.words.length >= 3 || /[.,!?]$/.test(prev?.text ?? "") || (prev && w.start - prev.end > 0.35);
    if (brk) {
      cur = { words: [], start: w.start, end: w.end };
      lines.push(cur);
    }
    cur!.words.push({ text, at: Math.round(w.start * FPS), key: K.has(norm(text)) });
    cur!.end = w.end;
  });
  return lines;
};

const CapWord: React.FC<{ w: { text: string; at: number; key: boolean }; idx: number; out: number; size: number; color: string }> = ({ w, idx, out, size, color }) => {
  const f = useCurrentFrame();
  const enter = interpolate(f, [w.at - 2, w.at + 5], [0, 1], { ...co, easing: out3 });
  const leave = interpolate(f, [out + idx * 0.6, out + idx * 0.6 + 5], [0, 1], co);
  const v = enter * (1 - leave);
  const common: CSSProperties = { display: "inline-block", opacity: v, transform: `translateY(${(1 - enter) * 14 - leave * 8}px)`, filter: `blur(${v < 0.999 ? ((1 - v) * 3).toFixed(2) : 0}px)` };
  if (w.key) {
    const chars = [...w.text].map((ch, i) => (f >= w.at + 3 + i * 2 || /[^A-Za-z0-9]/.test(ch) ? ch : SCR[Math.floor(hash(i + idx * 17, Math.floor(f / 2), 9) * SCR.length)]));
    return <span style={{ ...common, fontFamily: MONO, fontWeight: 600, fontSize: size * 0.94, letterSpacing: "-.02em", color: color === "#fff" ? "#5eb0ff" : C.blue }}>{chars.join("")}</span>;
  }
  return <span style={{ ...common, fontFamily: SF, fontWeight: 600, fontSize: size, letterSpacing: "-.03em", color }}>{w.text}</span>;
};

/**
 * Captions. On him: white over a soft dark pool, low on his chest. In a World: ink over a soft paper pool just above
 * his card. `keys` are the words that land as a blue mono readout (one or two per short, never every line).
 */
export const Captions: React.FC<{ words: Word[]; worlds: [number, number][]; keys?: string[]; hidden?: [number, number][]; size?: number }> = ({ words, worlds, keys = [], hidden = [], size = 64 }) => {
  const f = useCurrentFrame();
  const lines = React.useMemo(() => toLines(words, keys), [words, keys]);
  if (hidden.some(([a, b]) => f >= a && f < b)) return null;
  const t = f / FPS;
  let idx = -1;
  for (let i = 0; i < lines.length; i++) if (lines[i].start - 0.08 <= t) idx = i;
  if (idx < 0) return null;
  const L = lines[idx];
  const next = lines[idx + 1];
  const out = Math.round((next ? next.start : L.end + 0.6) * FPS) - 3;
  if (f > out + 8) return null;
  const inWorld = worlds.some(([a, b]) => f >= a + SW + FL && f < b - SW - FL);
  const y = inWorld ? CARD_HEAD_Y - 72 : 1330; // above his head when it pops out of the card
  const color = inWorld ? C.ink : "#fff";
  const shown = interpolate(f, [L.words[0].at - 4, L.words[0].at + 4], [0, 1], co) * interpolate(f, [out, out + 8], [1, 0], co);
  return (
    <>
      <div
        style={{
          position: "absolute", left: 40, width: 1000, top: y - 120, height: 240, opacity: shown,
          background: inWorld
            ? "radial-gradient(closest-side, rgba(250,249,246,.9), rgba(250,249,246,.6) 55%, rgba(250,249,246,0))"
            : "radial-gradient(closest-side, rgba(8,10,14,.42), rgba(8,10,14,.22) 55%, rgba(8,10,14,0))",
        }}
      />
      <div style={{ position: "absolute", left: 40, width: 1000, top: y - size * 0.62, display: "flex", justifyContent: "center", alignItems: "baseline", columnGap: size * 0.26 }}>
        {L.words.map((w, i) => (
          <CapWord key={`${idx}-${i}`} w={w} idx={i} out={out} size={size} color={color} />
        ))}
      </div>
    </>
  );
};

/* ================================================================== content on a landscape */

/** Feathered light veil behind content on a landscape (never a box). */
export const Haze: React.FC<{ boxes: Box[]; strength?: number }> = ({ boxes, strength = 0.85 }) => (
  <>
    {boxes.map((b, i) => (
      <div key={i} style={{ position: "absolute", left: b.x0 - (b.x1 - b.x0) * 0.25, top: b.y0 - (b.y1 - b.y0) * 0.35, width: (b.x1 - b.x0) * 1.5, height: (b.y1 - b.y0) * 1.7, background: `radial-gradient(closest-side, rgba(246,245,241,${strength}) 0%, rgba(246,245,241,${strength * 0.8}) 50%, rgba(246,245,241,0) 100%)` }} />
    ))}
  </>
);

/** Rises in at `at` (fade + 26 px + de-blur), optionally leaves at `out`. */
export const Rise: React.FC<{ at: number; out?: number; children: ReactNode; style?: CSSProperties; d?: number }> = ({ at, out = 1e9, children, style, d = 30 }) => {
  const f = useCurrentFrame();
  const e = interpolate(f, [at, at + 12], [0, 1], { ...co, easing: out3 });
  const x = interpolate(f, [out, out + 8], [1, 0], { ...co, easing: Easing.in(Easing.cubic) });
  const v = e * x;
  return <div style={{ opacity: v, transform: `translateY(${(1 - e) * d}px)`, filter: `blur(${v < 0.999 ? ((1 - v) * 8).toFixed(2) : 0}px)`, ...style }}>{children}</div>;
};

/** One word that settles from faint to its colour as spoken. */
export const Wd: React.FC<{ at: number; children: ReactNode; style: CSSProperties; from?: string }> = ({ at, children, style, from = "rgba(29,29,31,.18)" }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at - 2, at + 8], [0, 1], { ...co, easing: out3 });
  const col = String(style.color ?? C.ink);
  return (
    <span style={{ ...style, display: "inline-block", color: t >= 1 ? col : from, transform: `translateY(${(1 - t) * 10}px)`, transition: "none" }}>
      <span style={{ color: col, opacity: t }}>{children}</span>
    </span>
  );
};

/** Place children with their centre (or top-left) at a frame point. */
export const At: React.FC<{ x: number; y: number; children: ReactNode; anchor?: "center" | "top" | "top-left"; style?: CSSProperties }> = ({ x, y, children, anchor = "center", style }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: anchor === "center" ? "translate(-50%,-50%)" : anchor === "top" ? "translateX(-50%)" : undefined, ...style }}>{children}</div>
);

/** A flat Bright UI v2 window: one plane, hairline, soft shadow, a plain header with a mono path/title. */
export const Win: React.FC<{ w: number; h?: number; title?: string; right?: ReactNode; children: ReactNode; style?: CSSProperties; bodyStyle?: CSSProperties }> = ({ w, h, title, right, children, style, bodyStyle }) => {
  const i = title ? title.lastIndexOf("/") : -1;
  return (
    <div style={{ width: w, height: h, borderRadius: 24, overflow: "hidden", background: C.surface, boxShadow: SHADOW, ...style }}>
      {title && (
        <div style={{ height: 76, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 30px", background: C.header, borderBottom: `1px solid ${C.line}` }}>
          <span style={mono(27, C.ink)}>
            {i >= 0 && <span style={{ color: C.ink2 }}>{title.slice(0, i + 1)}</span>}
            {title.slice(i + 1)}
          </span>
          {right && <span style={mono(25, C.ink2)}>{right}</span>}
        </div>
      )}
      <div style={{ position: "relative", ...bodyStyle }}>{children}</div>
    </div>
  );
};

/** Line numbers + code lines (pass <Code/> elements or strings). */
export const CodeLines: React.FC<{ lines: ReactNode[]; size?: number; lh?: number; start?: number; hl?: { line: number; at: number; out?: number }[] }> = ({ lines, size = 30, lh = 1.6, start = 1, hl = [] }) => {
  const f = useCurrentFrame();
  return (
    <div style={{ padding: "22px 0", fontFamily: MONO, fontSize: size, lineHeight: lh }}>
      {lines.map((l, i) => {
        const h = hl.find((x) => x.line === i);
        const v = h ? interpolate(f, [h.at, h.at + 8], [0, 1], co) * interpolate(f, [h.out ?? 1e9, (h.out ?? 1e9) + 8], [1, 0], co) : 0;
        return (
          <div key={i} style={{ position: "relative", display: "flex", alignItems: "baseline", whiteSpace: "pre" }}>
            {v > 0 && <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0, background: C.blueSoft, opacity: v, borderLeft: `5px solid ${C.blue}` }} />}
            <span style={{ position: "relative", width: size * 2.4, flex: "none", textAlign: "right", paddingRight: size * 0.9, color: "#8c8c91", fontSize: size * 0.8, fontVariantNumeric: "tabular-nums" }}>{i + start}</span>
            <span style={{ position: "relative" }}>{l}</span>
          </div>
        );
      })}
    </div>
  );
};

/** A logo (public/logos/<k>.png) with its name, popping in. */
export const LogoPop: React.FC<{ k: string; name?: string; at: number; size?: number; dark?: boolean }> = ({ k, name, at, size = 120, dark }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at, at + 12], [0, 1], { ...co, easing: Easing.out(Easing.back(1.6)) });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: size * 0.28, opacity: Math.min(1, t * 1.4), transform: `scale(${0.7 + 0.3 * t})` }}>
      <Img src={staticFile(`logos/${k}.png`)} style={{ width: size, height: size, objectFit: "contain" }} />
      {name && <span style={head(size * 0.62, dark ? "#fff" : C.ink)}>{name}</span>}
    </div>
  );
};

/** A line that draws on from (x1,y1) to (x2,y2) with an arrow head. */
export const Arrow: React.FC<{ x1: number; y1: number; x2: number; y2: number; at: number; color?: string; w?: number }> = ({ x1, y1, x2, y2, at, color = C.blue, w = 6 }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at, at + 14], [0, 1], { ...co, easing: Easing.inOut(Easing.cubic) });
  const len = Math.hypot(x2 - x1, y2 - y1);
  const ang = Math.atan2(y2 - y1, x2 - x1);
  const hx = x1 + (x2 - x1) * t, hy = y1 + (y2 - y1) * t;
  const a = 22;
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, overflow: "visible", pointerEvents: "none" }}>
      <line x1={x1} y1={y1} x2={hx} y2={hy} stroke={color} strokeWidth={w} strokeLinecap="round" />
      {t > 0.85 && len > 0 && (
        <path d={`M ${hx - a * Math.cos(ang - 0.5)} ${hy - a * Math.sin(ang - 0.5)} L ${hx} ${hy} L ${hx - a * Math.cos(ang + 0.5)} ${hy - a * Math.sin(ang + 0.5)}`} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
};

/** A struck line drawn through content (a blue rule, not red: red only carries meaning). */
export const Strike: React.FC<{ at: number; w: number; y?: number; color?: string }> = ({ at, w, y = 0.52, color = C.ink }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at, at + 10], [0, 1], { ...co, easing: Easing.inOut(Easing.cubic) });
  return <div style={{ position: "absolute", left: -8, top: `${y * 100}%`, width: (w + 16) * t, height: 8, borderRadius: 4, background: color }} />;
};

/** A screen recording in a flat browser-ish window, cropped and scaled, played from `start` seconds at `at`. */
export const Rec: React.FC<{ src: string; at: number; start?: number; crop: { x: number; y: number; w: number; h: number }; scale: number; srcW: number; title?: string; playbackRate?: number }> = ({ src, at, start = 0, crop, scale, srcW, title, playbackRate = 1 }) => (
  <Win w={crop.w * scale} title={title}>
    <div style={{ position: "relative", width: crop.w * scale, height: crop.h * scale, overflow: "hidden", background: C.surface }}>
      <Sequence from={at} layout="none">
        <OffthreadVideo muted src={staticFile(src)} trimBefore={Math.round(start * FPS)} playbackRate={playbackRate} style={{ position: "absolute", left: -crop.x * scale, top: -crop.y * scale, width: srcW * scale, maxWidth: "none" }} />
      </Sequence>
    </div>
  </Win>
);

/** A screenshot crop (px of the image) in a flat window, with an optional slow push (`push` 0…1 over `at`→`at+dur`). */
export const Screen: React.FC<{ src: string; srcW: number; crop: { x: number; y: number; w: number; h: number }; scale: number; title?: string; at?: number; dur?: number; push?: number }> = ({ src, srcW, crop, scale, title, at = 0, dur = 120, push = 0 }) => {
  const f = useCurrentFrame();
  const z = 1 + push * interpolate(f, [at, at + dur], [0, 1], { ...co, easing: Easing.inOut(Easing.cubic) });
  return (
    <Win w={crop.w * scale} title={title}>
      <div style={{ position: "relative", width: crop.w * scale, height: crop.h * scale, overflow: "hidden", background: C.surface }}>
        <div style={{ position: "absolute", inset: 0, transformOrigin: "50% 30%", transform: `scale(${z})` }}>
          <Img src={staticFile(src)} style={{ position: "absolute", left: -crop.x * scale, top: -crop.y * scale, width: srcW * scale, maxWidth: "none" }} />
        </div>
      </div>
    </Win>
  );
};

/**
 * Fix Whisper's spelling of names in the cut's words (captions + anchors): each [tokens, replacement] merges a run of
 * tokens (compared lower-case without punctuation) into one word spanning their times, keeping trailing punctuation.
 */
export const retext = (ws: Word[], fixes: [string[], string][]): Word[] => {
  const n = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
  const out: Word[] = [];
  for (let i = 0; i < ws.length; i++) {
    const hit = fixes.find(([seq]) => seq.every((s, k) => ws[i + k] && n(ws[i + k].text) === n(s)));
    if (hit) {
      const [seq, rep] = hit;
      const last = ws[i + seq.length - 1];
      const punct = (last.text.match(/[.,!?:;]+$/) ?? [""])[0];
      // a replacement with spaces becomes several words sharing the span ("TiriTry," → "edit, retry,")
      const parts = rep.split(" ");
      const span = (last.end - ws[i].start) / parts.length;
      parts.forEach((t, k) => out.push({ text: t + (k === parts.length - 1 ? punct : ""), start: ws[i].start + k * span, end: ws[i].start + (k + 1) * span }));
      i += seq.length - 1;
    } else out.push(ws[i]);
  }
  return out;
};
