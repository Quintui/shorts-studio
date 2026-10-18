/**
 * Cursor style kit: the look of the WebMCP B-rolls (~/Programming/broll-engine),
 * ported to vertical shorts. Use with `theme.cursor`. See examples/research-subagents
 * for a complete short built with it, and .claude/skills/edit-short/references/cursor.md.
 *
 * The idea: the split-layout graphics area is ONE rounded card holding a hand-painted
 * landscape (public/backdrops/<name>/, parallax layers) on a warm near-black base. A 2D
 * camera pans and pushes through one continuous world laid over the painting; crisp UI
 * floats on the art. Rules carried over from broll-engine/CLAUDE.md:
 *  - At most ONE panel on screen, and it's a real thing (agent chat, editor, terminal).
 *    Stats, labels and punchlines are bare type on the painting, never extra cards.
 *  - Geist MEDIUM (never bold), Geist Mono for code/tool names, Newsreader italic rarely.
 *  - One orange accent for the key moment. Green/red only carry meaning.
 *  - Calm motion: critically damped springs, long ease-out tails, camera moves instead
 *    of cuts. Blur only on small elements, always `blur(0px)` at rest.
 *  - Sound only on real events (a panel arriving, a click, a tool registering).
 */
import React, { type CSSProperties, type ReactNode } from "react";
import { AbsoluteFill, Audio, Easing, Img, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { GEIST, MONO, NEWSREADER } from "./fonts";
import { cursor as C } from "../theme";

export { C };
export const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/* ------------------------------------------------------------------ motion */

export const ease = {
  /** Entrances: fast start, long soft landing (expo-out). */
  out: Easing.bezier(0.16, 1, 0.3, 1),
  /** Symmetric moves between two states. */
  inOut: Easing.bezier(0.65, 0, 0.35, 1),
  /** Camera: slow lift-off, long glide into place. */
  camera: Easing.bezier(0.55, 0, 0.15, 1),
  /** Exits. */
  in: Easing.bezier(0.5, 0, 0.75, 0),
} as const;
export type EaseName = keyof typeof ease;

export const springs = {
  smooth: { stiffness: 120, damping: 22, mass: 1 },
  soft: { stiffness: 140, damping: 18.5, mass: 1 },
  gentle: { stiffness: 60, damping: 16, mass: 1 },
  snappy: { stiffness: 280, damping: 30, mass: 1 },
} as const;
export type SpringName = keyof typeof springs;

export const sp = (frame: number, start: number, preset: SpringName = "smooth", fps = 30) =>
  spring({ frame: frame - start, fps, config: springs[preset] });

/** Eased 0→1 over [start, start+dur]. */
export const prog = (frame: number, start: number, dur: number, e: EaseName = "out") =>
  interpolate(frame, [start, start + dur], [0, 1], { ...clamp, easing: ease[e] });

/** House entrance: fade + rise + de-blur. Filter is always set (blur(0px) at rest). */
export const rise = (t: number, distance = 28, blur = 8): CSSProperties => ({
  opacity: Math.min(1, Math.max(0, t * 1.4)),
  transform: `translateY(${((1 - t) * distance).toFixed(2)}px)`,
  filter: `blur(${t >= 0.999 ? 0 : Math.max(0, (1 - t) * blur).toFixed(2)}px)`,
});

/** Windows and cards: fade, rise, scale up from `from`. */
export const popIn = (t: number, from = 0.96, distance = 40): CSSProperties => ({
  opacity: Math.min(1, Math.max(0, t * 1.6)),
  transform: `translateY(${((1 - t) * distance).toFixed(2)}px) scale(${(from + (1 - from) * t).toFixed(4)})`,
});

/* ------------------------------------------------------------------ type */

export const sans = (size: number, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: GEIST,
  fontWeight: 500,
  fontSize: size,
  letterSpacing: size >= 90 ? "-0.035em" : size >= 60 ? "-0.03em" : "-0.015em",
  lineHeight: 1.04,
  color: C.ink,
  ...extra,
});

/** Newsreader italic: rare editorial accents ("research."). */
export const ed = (size: number, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: NEWSREADER,
  fontStyle: "italic",
  fontWeight: 400,
  fontSize: size,
  letterSpacing: "-0.02em",
  lineHeight: 1.0,
  color: C.ink,
  ...extra,
});

export const mono = (size: number, extra: CSSProperties = {}): CSSProperties => ({
  fontFamily: MONO,
  fontWeight: 400,
  fontSize: size,
  letterSpacing: "-0.01em",
  lineHeight: 1.3,
  color: C.ink,
  ...extra,
});

/** Soft halo so light type lifts off the painting without a box. */
export const HALO = "0 2px 22px rgba(10,8,5,0.6), 0 1px 3px rgba(10,8,5,0.45)";

/**
 * One spoken word: rises in on `at`, colour settles from the dim reveal ink to `ink`.
 * `out` fades it away again.
 */
export const Wd: React.FC<{ at: number; out?: number; children: ReactNode; style?: CSSProperties; ink?: string }> = ({
  at,
  out,
  children,
  style,
  ink = C.ink,
}) => {
  const frame = useCurrentFrame();
  const t = sp(frame, at, "smooth");
  const c = interpolate(frame - at, [2, 14], [0, 1], clamp);
  const o = out === undefined ? 1 : interpolate(frame, [out, out + 8], [1, 0], clamp);
  const r = rise(t, 22, 10);
  return (
    <span
      style={{
        display: "inline-block",
        whiteSpace: "pre",
        ...r,
        opacity: (r.opacity as number) * o,
        color: c >= 1 ? ink : interpolateHex(C.revealFrom, ink, c),
        ...style,
      }}
    >
      {children}
    </span>
  );
};

/** A block that rises in at `at` and (optionally) sinks away at `out`. */
export const Rise: React.FC<{ at: number; out?: number; children: ReactNode; style?: CSSProperties; distance?: number; preset?: SpringName }> = ({
  at,
  out,
  children,
  style,
  distance = 26,
  preset = "smooth",
}) => {
  const frame = useCurrentFrame();
  const t = sp(frame, at, preset);
  const o = out === undefined ? 0 : prog(frame, out, 10, "in");
  if (frame < at - 1) return null;
  const r = rise(t, distance, 8);
  return (
    <div
      style={{
        ...r,
        opacity: (r.opacity as number) * (1 - o),
        transform: `translateY(${((1 - t) * distance - o * 14).toFixed(2)}px)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

const hex = (h: string) => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const interpolateHex = (a: string, b: string, t: number) => {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(",")})`;
};

/* ------------------------------------------------------------------ camera + stage */

export type Cam = { x: number; y: number; zoom: number };
export type CamMove = Partial<Cam> & { at: number; dur: number; ease?: EaseName };

/** Camera at `frame` for a start pose and sequential moves. Zoom interpolates in log space; a breath of drift keeps holds alive. */
export const cameraAt = (start: Partial<Cam>, moves: CamMove[], frame: number, drift = 1): Cam => {
  let s: Cam = { x: 0, y: 0, zoom: 1, ...start };
  for (const m of moves) {
    if (frame <= m.at) break;
    const t = interpolate(frame, [m.at, m.at + m.dur], [0, 1], { ...clamp, easing: ease[m.ease ?? "camera"] });
    const to: Cam = { x: m.x ?? s.x, y: m.y ?? s.y, zoom: m.zoom ?? s.zoom };
    s = {
      x: s.x + (to.x - s.x) * t,
      y: s.y + (to.y - s.y) * t,
      zoom: Math.exp(Math.log(s.zoom) + (Math.log(to.zoom) - Math.log(s.zoom)) * t),
    };
  }
  if (drift) {
    s.x += Math.sin(frame / 53) * 4 * drift;
    s.y += Math.sin(frame / 71 + 1.3) * 3 * drift;
    s.zoom *= 1 + Math.sin(frame / 97) * 0.003 * drift;
  }
  return s;
};

/** The painted card on screen (split layout). The speaker card sits below it at y 1410. */
export const STAGE = { x: 32, y: 52, w: 1016, h: 1318, r: 46 };

const LAYERS = [
  { key: "sky", depth: 0.32, drift: 0.18 },
  { key: "far", depth: 0.24, drift: 0 },
  { key: "mid", depth: 0.16, drift: 0 },
  { key: "water", depth: 0.13, drift: 0 },
  { key: "shore", depth: 0.06, drift: 0 },
] as const;
const IMG_ASPECT = 4800 / 2760;

/**
 * Painted stage + camera world. Children are placed in world px with <At>; (0,0) is the
 * card centre when the camera sits at x=0, y=0. Painting layers parallax behind them.
 * `dim` darkens the painting (0 raw … 1 near black) so the UI wins.
 */
export const Stage: React.FC<{
  cam: Cam;
  children?: ReactNode;
  painting?: string;
  dim?: number;
  tint?: string;
  tintO?: number;
  /**
   * World point the painting is centred on. Worlds far apart would slide the painting off
   * its edges, so set this to the current world's origin (change it under a full-screen
   * window, or ease it along with a long camera pan).
   */
  anchor?: { x: number; y: number };
}> = ({
  cam,
  anchor = { x: 0, y: 0 },
  children,
  painting = "lake-dusk",
  dim = 0.34,
  tint,
  tintO = 0,
}) => {
  const frame = useCurrentFrame();
  const { w, h } = STAGE;
  // cover the card with margin for parallax + zoom-outs down to ~0.8
  const imgH = h * 1.42;
  const imgW = imgH * IMG_ASPECT;
  return (
    <AbsoluteFill style={{ background: C.base }}>
      <div
        style={{
          position: "absolute",
          left: STAGE.x,
          top: STAGE.y,
          width: w,
          height: h,
          borderRadius: STAGE.r,
          overflow: "hidden",
          background: C.panel,
        }}
      >
        {LAYERS.map((l) => {
          const k = Math.pow(cam.zoom, 1 - l.depth);
          return (
            <div
              key={l.key}
              style={{
                position: "absolute",
                left: 0,
                top: 0,
                transformOrigin: "0 0",
                transform: `translate(${w / 2}px, ${h / 2}px) scale(${k.toFixed(5)}) translate(${(-(cam.x - anchor.x) * (1 - l.depth)).toFixed(2)}px, ${(-(cam.y - anchor.y) * (1 - l.depth)).toFixed(2)}px)`,
              }}
            >
              <Img
                src={staticFile(`backdrops/${painting}/${l.key}.webp`)}
                style={{ position: "absolute", left: -imgW / 2 - 260 + frame * l.drift, top: -imgH / 2 - 60, width: imgW, height: imgH }}
              />
            </div>
          );
        })}
        {/* warm dim + vignette toward the base colour */}
        <AbsoluteFill
          style={{
            background: `radial-gradient(120% 85% at 50% 40%, rgba(20,18,14,${(dim * 0.6).toFixed(3)}) 0%, rgba(20,18,14,${Math.min(1, dim + 0.3).toFixed(3)}) 100%)`,
          }}
        />
        {/* the lower edge darkens where the caption and head sit */}
        <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(20,18,14,0) 70%, rgba(20,18,14,0.55) 100%)" }} />
        {tint && tintO > 0 && (
          <AbsoluteFill style={{ opacity: tintO, background: `radial-gradient(70% 45% at 50% 40%, ${tint}, rgba(20,18,14,0) 75%)` }} />
        )}
        <div
          style={{
            position: "absolute",
            left: 0,
            top: 0,
            transformOrigin: "0 0",
            transform: `translate(${w / 2}px, ${h / 2}px) scale(${cam.zoom.toFixed(5)}) translate(${(-cam.x).toFixed(2)}px, ${(-cam.y).toFixed(2)}px)`,
          }}
        >
          {children}
        </div>
        <AbsoluteFill style={{ borderRadius: "inherit", boxShadow: `inset 0 0 0 1px ${C.borderStrong}`, pointerEvents: "none" }} />
      </div>
    </AbsoluteFill>
  );
};

/** Place children centred on a world point (or by their top-left). */
export const At: React.FC<{ x: number; y: number; children: ReactNode; style?: CSSProperties; anchor?: "center" | "top-left" | "top" }> = ({
  x,
  y,
  children,
  style,
  anchor = "center",
}) => (
  <div
    style={{
      position: "absolute",
      left: x,
      top: y,
      transform: anchor === "center" ? "translate(-50%, -50%)" : anchor === "top" ? "translateX(-50%)" : undefined,
      ...style,
    }}
  >
    {children}
  </div>
);

/** Static grain (shares public/grain.png with the other themes). */
export const Grain: React.FC<{ opacity?: number }> = ({ opacity = 0.05 }) => (
  <AbsoluteFill
    style={{
      opacity,
      backgroundImage: `url(${staticFile("grain.png")})`,
      backgroundSize: "1080px 1920px",
      pointerEvents: "none",
    }}
  />
);

/* ------------------------------------------------------------------ UI */

export const SHADOW = {
  window: "0 50px 120px -20px rgba(8,6,3,0.7), 0 18px 40px -12px rgba(8,6,3,0.55)",
  card: "0 20px 50px -18px rgba(8,6,3,0.55)",
};

/** App window: dark warm panel, thin border, muted dots, title / URL pill / file tabs. */
export const Panel: React.FC<{
  w: number;
  h?: number;
  title?: string;
  url?: string;
  tabs?: { label: string; active?: boolean }[];
  right?: ReactNode;
  children?: ReactNode;
  style?: CSSProperties;
  bodyStyle?: CSSProperties;
}> = ({ w, h, title, url, tabs, right, children, style, bodyStyle }) => {
  const barH = 78;
  return (
    <div
      style={{
        width: w,
        height: h,
        borderRadius: 24,
        background: C.panel,
        boxShadow: `${SHADOW.window}, inset 0 0 0 1px ${C.borderStrong}`,
        overflow: "hidden",
        display: "flex",
        flexDirection: "column",
        fontFamily: GEIST,
        color: C.ink,
        ...style,
      }}
    >
      <div
        style={{
          height: barH,
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          gap: 20,
          padding: "0 26px",
          borderBottom: `1px solid ${C.hairline}`,
          background: "rgba(255,248,235,0.015)",
        }}
      >
        <div style={{ display: "flex", gap: 10 }}>
          {[0, 1, 2].map((i) => (
            <div key={i} style={{ width: 15, height: 15, borderRadius: 99, background: C.raisedHi }} />
          ))}
        </div>
        {tabs ? (
          <div style={{ flex: 1, display: "flex", gap: 6, alignSelf: "stretch", alignItems: "flex-end" }}>
            {tabs.map((t) => (
              <div
                key={t.label}
                style={{
                  ...mono(26, { color: t.active ? C.ink : C.faint }),
                  padding: "0 22px",
                  height: 56,
                  display: "flex",
                  alignItems: "center",
                  borderRadius: "12px 12px 0 0",
                  background: t.active ? C.inset : "transparent",
                  boxShadow: t.active ? `inset 0 0 0 1px ${C.hairline}` : undefined,
                  borderBottom: t.active ? `2px solid ${C.orange}` : undefined,
                }}
              >
                {t.label}
              </div>
            ))}
          </div>
        ) : url ? (
          <div
            style={{
              flex: 1,
              height: 50,
              borderRadius: 10,
              background: C.inset,
              boxShadow: `inset 0 0 0 1px ${C.hairline}`,
              display: "flex",
              alignItems: "center",
              padding: "0 20px",
              ...mono(26, { color: C.muted }),
            }}
          >
            {url}
          </div>
        ) : (
          <div style={{ flex: 1, ...sans(32, { color: C.muted, textAlign: "center", marginRight: 65 }) }}>{title}</div>
        )}
        {right}
      </div>
      <div style={{ flex: 1, position: "relative", padding: 36, ...bodyStyle }}>{children}</div>
    </div>
  );
};

/** Spinner that resolves into a check on `doneAt`. */
export const Status: React.FC<{ start: number; doneAt: number; size?: number; tone?: string }> = ({ start, doneAt, size = 40, tone = C.good }) => {
  const frame = useCurrentFrame();
  const done = frame >= doneAt;
  const ring = sp(frame, doneAt, "snappy");
  if (frame < start) return <div style={{ width: size, height: size }} />;
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ flexShrink: 0, overflow: "visible" }}>
      {!done ? (
        <g style={{ transformOrigin: "20px 20px", transform: `rotate(${(frame - start) * 14}deg)` }}>
          <circle cx="20" cy="20" r="15" stroke={C.borderStrong} strokeWidth="3.5" fill="none" />
          <path d="M20 5 a15 15 0 0 1 15 15" stroke={C.muted} strokeWidth="3.5" fill="none" strokeLinecap="round" />
        </g>
      ) : (
        <>
          <circle cx="20" cy="20" r={15} fill="rgba(143,191,134,0.16)" />
          <path
            d="M12.5 20.5 l5 5 l10 -11"
            stroke={tone}
            strokeWidth="3.8"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
            pathLength={1}
            strokeDasharray="1 1"
            strokeDashoffset={1 - ring}
          />
        </>
      )}
    </svg>
  );
};

/** A tool call row inside a panel: status icon, mono name, faint args. `hot` 0–1 lights it orange. */
export const ToolRow: React.FC<{ name: string; args?: string; start: number; doneAt: number; size?: number; hot?: number; style?: CSSProperties }> = ({
  name,
  args,
  start,
  doneAt,
  size = 34,
  hot = 0,
  style,
}) => (
  <div
    style={{
      display: "flex",
      alignItems: "center",
      gap: 18,
      padding: "14px 20px",
      borderRadius: 14,
      background: C.raised,
      boxShadow: `inset 0 0 0 1px ${hot > 0 ? `rgba(240,137,76,${(0.15 + hot * 0.45).toFixed(3)})` : C.hairline}`,
      whiteSpace: "nowrap",
      overflow: "hidden",
      ...style,
    }}
  >
    <Status start={start} doneAt={doneAt} size={size + 4} />
    <span style={mono(size, { color: C.ink })}>{name}</span>
    {args && <span style={mono(size, { color: C.faint, overflow: "hidden", textOverflow: "ellipsis" })}>{args}</span>}
  </div>
);

/** Tag pill in a pastel (categories only). */
export const Tag: React.FC<{ children: ReactNode; tone?: string; size?: number; style?: CSSProperties }> = ({ children, tone = C.pastels.lavender, size = 28, style }) => {
  const [r, g, b] = hex(tone);
  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 18px",
        borderRadius: 99,
        background: `rgba(${r},${g},${b},0.14)`,
        boxShadow: `inset 0 0 0 1px rgba(${r},${g},${b},0.3)`,
        ...mono(size, { color: tone }),
        ...style,
      }}
    >
      {children}
    </span>
  );
};

export const Dot: React.FC<{ c: string; size?: number; style?: CSSProperties }> = ({ c, size = 16, style }) => (
  <span style={{ display: "inline-block", width: size, height: size, borderRadius: 99, background: c, flexShrink: 0, ...style }} />
);

/** Text that types on at `cps` characters per second, with a soft orange caret. */
export const TypeOn: React.FC<{ text: string; start: number; cps?: number; caret?: boolean; style?: CSSProperties }> = ({
  text,
  start,
  cps = 30,
  caret = true,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = Math.max(0, Math.min(text.length, Math.floor(((frame - start) / fps) * cps)));
  const doneAt = start + (text.length / cps) * fps;
  const show = caret && frame >= start && (n < text.length || (frame - doneAt < fps * 1.2 && Math.floor((frame - doneAt) / 9) % 2 === 0));
  return (
    <span style={style}>
      {text.slice(0, n)}
      <span style={{ display: "inline-block", width: "0.08em", height: "1em", marginLeft: "0.04em", verticalAlign: "-0.12em", background: C.orange, opacity: show ? 1 : 0 }} />
      <span style={{ opacity: 0 }}>{text.slice(n)}</span>
    </span>
  );
};

/* ------------------------------------------------------------------ full-screen titles */

/**
 * Editorial title over the face in full-screen windows: Geist medium, sentence case,
 * optional Newsreader italic / orange parts. Replaces the heavy ALL-CAPS Emphasis.
 */
export const Title: React.FC<{ from: number; to: number; lines: { text: string; serif?: boolean; accent?: boolean }[][]; y?: number; size?: number }> = ({
  from,
  to,
  lines,
  y = 1180,
  size = 120,
}) => {
  const frame = useCurrentFrame();
  if (frame < from || frame >= to) return null;
  let i = 0;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, transform: "translateY(-50%)", textAlign: "center" }}>
      {lines.map((line, li) => (
        <div key={li} style={{ display: "flex", justifyContent: "center", gap: size * 0.24, alignItems: "baseline" }}>
          {line.map((p) => {
            const t = sp(frame, from + i++ * 3, "smooth");
            const base = p.serif ? ed(size * 1.08) : sans(size);
            return (
              <span key={p.text} style={{ ...base, ...rise(t, 30, 12), color: p.accent ? C.orange : "#f1ebdf", textShadow: HALO, display: "inline-block" }}>
                {p.text}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* ------------------------------------------------------------------ sound */

/**
 * Level-matched UI foley from the broll-engine kit (public/sfx/cursor/*.wav, copied in by
 * scripts/setup_assets.py from assets.config.json; licensed, never in git). Quiet, under the voice; never risers, booms or glitches.
 */
export const SFX = {
  whoosh: { file: "whoosh", volume: 0.42 }, // panel in/out, camera moves
  whooshAir: { file: "whoosh-air", volume: 0.32 }, // bigger move (layout cut to full-screen)
  pop: { file: "pop", volume: 0.28 },
  popLight: { file: "pop-light", volume: 0.28 },
  click: { file: "click", volume: 0.45 },
  shutter: { file: "shutter", volume: 0.36 },
  typing: { file: "typing", volume: 0.22 },
  key: { file: ["key-1", "key-2", "key-3"], volume: 0.26 },
} as const;
export type SfxName = keyof typeof SFX;
export const SFX_MASTER = 0.9;

export const CSfx: React.FC<{ name: SfxName; at: number; volume?: number; dur?: number; variant?: number }> = ({ name, at, volume, dur, variant = 0 }) => {
  const f = SFX[name].file;
  const file = typeof f === "string" ? f : f[variant % f.length];
  return (
    <Sequence from={Math.round(at)} durationInFrames={dur} layout="none" name={`sfx:${name}`}>
      <Audio src={staticFile(`sfx/cursor/${file}.wav`)} volume={(volume ?? SFX[name].volume) * SFX_MASTER} />
    </Sequence>
  );
};
