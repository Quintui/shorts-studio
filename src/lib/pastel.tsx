/**
 * Pastel worlds kit: the Cursor-like look (warm paper, warm ink, painted pastel
 * light, floating app windows) on top of the 3D world camera in ./world.tsx.
 * Use with `theme.pastel`. See examples/pastel/Short.tsx for a full short.
 */
import React from "react";
import { Easing, interpolate } from "remotion";
import { pastel } from "../theme";
import { MONO, SANS } from "./fonts";
import { clamp } from "./kit";
import { Billboard, Seg3, V3, View, add, clamp01, rand } from "./world";

const INK = pastel.ink;
const MUTED = pastel.muted;
const HAIR = pastel.hairline;

/** Soft drop shadow for floating panels on the light paper. */
export const SHADOW = "0 40px 90px -24px rgba(70,60,40,0.26), 0 2px 8px rgba(70,60,40,0.06)";

/* ------------------------------------------------------------------ type */

/** Cursor-ish display grotesk: Inter Tight 600, tight tracking. Pair with `serif()` from kit. */
export const display = (size: number, extra: React.CSSProperties = {}): React.CSSProperties => ({
  fontFamily: SANS,
  fontWeight: 600,
  fontSize: size,
  letterSpacing: "-0.055em",
  lineHeight: 0.92,
  color: INK,
  ...extra,
});

/** Muted mono labels ("2 FRONTIER AI MODELS", "TOTAL"). */
export const mono = (size: number, extra: React.CSSProperties = {}): React.CSSProperties => ({
  fontFamily: MONO,
  fontWeight: 500,
  fontSize: size,
  letterSpacing: "0.06em",
  color: MUTED,
  ...extra,
});

/* ------------------------------------------------------------------ motion */

export const backOut = Easing.bezier(0.34, 1.56, 0.64, 1);
/** Whip between two framings. */
export const SNAP = Easing.bezier(0.75, 0, 0.25, 1);
/** Slow drift. */
export const GLIDE = Easing.bezier(0.45, 0, 0.25, 1);
/** Fast flight from one world to the next (passes through, then settles). */
export const FLIGHT = Easing.bezier(0.6, 0, 0.2, 1);
/** Jump straight to a key: teleports hidden under a full-screen face window. */
export const HOLD = () => 1;

/** Back-out pop with a blur-in, for HTML inside billboards. */
export const pop = (frame: number, t0: number, d = 9): React.CSSProperties => {
  const t = frame - t0;
  if (t < 0) return { opacity: 0 };
  const p = interpolate(t, [0, d], [0, 1], { ...clamp, easing: backOut });
  return { transform: `scale(${0.6 + 0.4 * p})`, opacity: clamp01(t / 4), filter: t < 6 ? `blur(${((6 - t) * 1.4).toFixed(1)}px)` : undefined };
};
export const fadeOut = (frame: number, t0: number, d = 8) => interpolate(frame, [t0, t0 + d], [1, 0], clamp);
/** Number that counts up from t0 and lands on `to` after d frames. Land it on the spoken word. */
export const count = (frame: number, t0: number, d: number, to: number) => to * Easing.inOut(Easing.quad)(clamp01((frame - t0) / d));

/* ------------------------------------------------------------------ world pieces */

/** Soft painted light behind a subject (use a `pastel.soft.*` colour). */
export const Glow: React.FC<{ view: View; p: V3; color: string; size?: number; o?: number }> = ({ view, p, color, size = 1400, o = 1 }) => (
  <Billboard view={view} p={p} o={o} dof={0}>
    <div style={{ width: size, height: size, borderRadius: "50%", opacity: 0.9, background: `radial-gradient(circle, ${color} 0%, rgba(247,247,244,0) 62%)` }} />
  </Billboard>
);

/** Warm grey + white specks through the whole space: constant parallax for free. `zMax` = deepest world + ~2000. */
export const Dust: React.FC<{ view: View; frame: number; zMax?: number; n?: number }> = ({ view, frame, zMax = 21000, n = 320 }) => (
  <svg width={1080} height={1920} style={{ position: "absolute" }}>
    {Array.from({ length: n }, (_, i) => {
      const p: V3 = [(rand(i, 1) - 0.5) * 5200, (rand(i, 2) - 0.5) * 3600 + 200, -1600 + rand(i, 3) * (zMax + 1600)];
      const s = view.point(p);
      if (!s.vis) return null;
      const o = 0.55 * view.fog(s.z, 3600, 2400) * (0.35 + 0.65 * rand(i, 4)) * (0.75 + 0.25 * Math.sin(frame / 9 + i));
      if (o < 0.02) return null;
      return <circle key={i} cx={s.x} cy={s.y} r={Math.max(0.7, 2.6 * s.k)} fill={i % 3 === 0 ? "#ffffff" : "#b9b3a3"} opacity={o} />;
    })}
  </svg>
);

/** Faint ink grid on the plane y = o[1] (for floors under bars, towers, stacks). */
export const floor = (o: V3, x0: number, x1: number, z0: number, z1: number, step: number, alpha = 0.09): Seg3[] => {
  const segs: Seg3[] = [];
  for (let x = x0; x <= x1; x += step) segs.push({ a: add(o, [x, 0, z0]), b: add(o, [x, 0, z1]), color: INK, w: 1.2, o: alpha });
  for (let z = z0; z <= z1; z += step) segs.push({ a: add(o, [x0, 0, z]), b: add(o, [x1, 0, z]), color: INK, w: 1.2, o: alpha });
  return segs;
};

/** Hand-drawn marker loop in a world's XY plane: draw with <Path3 pts={loop(...)} progress color={pastel.orange}/>. */
export const loop = (c: V3, rx: number, ry: number): V3[] =>
  Array.from({ length: 90 }, (_, i) => {
    const k = i / 89;
    const t = -2.1 + k * 1.16 * Math.PI * 2;
    const wob = 1 + 0.03 * Math.sin(t * 2.2 + 0.7) + k * 0.07;
    return [c[0] + rx * wob * Math.cos(t), c[1] + ry * wob * Math.sin(t), c[2]];
  });

/* ------------------------------------------------------------------ UI */

export const Dot: React.FC<{ color: string; size?: number }> = ({ color, size = 16 }) => (
  <span style={{ width: size, height: size, borderRadius: 99, background: color, display: "inline-block", flexShrink: 0 }} />
);

/**
 * Cursor-style app window: warm panel, hairline, grey traffic lights, centred title.
 * `ghost` draws a dashed placeholder (show it before the window's word so a camera
 * flight never lands on an empty world).
 */
export const Win: React.FC<{ title: string; w: number; children?: React.ReactNode; ghost?: boolean; h?: number; style?: React.CSSProperties }> = ({
  title,
  w,
  children,
  ghost,
  h,
  style,
}) =>
  ghost ? (
    <div style={{ width: w, height: h ?? 420, borderRadius: 20, border: "3px dashed rgba(38,37,30,0.3)", background: "rgba(251,251,249,0.45)", ...style }} />
  ) : (
    <div style={{ width: w, minHeight: h, background: pastel.panel, borderRadius: 20, border: `1.5px solid ${HAIR}`, boxShadow: SHADOW, overflow: "hidden", ...style }}>
      <div style={{ height: 54, position: "relative", display: "flex", alignItems: "center", background: "#f2f1ec", borderBottom: `1.5px solid ${HAIR}` }}>
        <div style={{ display: "flex", gap: 9, marginLeft: 20 }}>
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ width: 14, height: 14, borderRadius: 99, background: "#dcd9cf" }} />
          ))}
        </div>
        <div style={{ position: "absolute", left: 0, right: 0, textAlign: "center", fontFamily: SANS, fontWeight: 500, fontSize: 24, letterSpacing: "-0.02em", color: MUTED }}>
          {title}
        </div>
      </div>
      <div style={{ padding: "26px 32px 32px" }}>{children}</div>
    </div>
  );

/** Rounded pill label ("$ / token", "= same score"). */
export const Tag: React.FC<{ children: React.ReactNode; color?: string; bg?: string; style?: React.CSSProperties }> = ({
  children,
  color = INK,
  bg = pastel.panel,
  style,
}) => (
  <div
    style={{
      display: "inline-flex",
      alignItems: "center",
      gap: 12,
      padding: "12px 20px",
      borderRadius: 999,
      background: bg,
      border: `1.5px solid ${HAIR}`,
      boxShadow: "0 10px 26px rgba(70,60,40,0.10)",
      fontFamily: SANS,
      fontWeight: 600,
      fontSize: 34,
      letterSpacing: "-0.03em",
      color,
      ...style,
    }}
  >
    {children}
  </div>
);
