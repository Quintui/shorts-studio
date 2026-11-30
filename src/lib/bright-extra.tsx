/**
 * Extra pieces for the bright ASCII shorts (built for the Mastra Factory shorts, 30 Nov 2026): real-screenshot crops,
 * rings that draw on, and step rows that tick from a spinner to a check.
 */
import React from "react";
import { Easing, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { C, Rise, SHADOW, SF, head } from "./bright";

const co = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const out3 = Easing.out(Easing.cubic);

/** A crop of a real screenshot (px of the source image), scaled, with no chrome of its own. */
export const Crop: React.FC<{ src: string; srcW: number; crop: { x: number; y: number; w: number; h: number }; scale: number; children?: React.ReactNode }> = ({ src, srcW, crop, scale, children }) => (
  <div style={{ position: "relative", width: crop.w * scale, height: crop.h * scale, overflow: "hidden" }}>
    <Img src={staticFile(src)} style={{ position: "absolute", left: -crop.x * scale, top: -crop.y * scale, width: srcW * scale, maxWidth: "none" }} />
    {children}
  </div>
);

/** A ring that draws on around a box (blue by default; red/green carry meaning). */
export const Ring: React.FC<{ at: number; x: number; y: number; w: number; h: number; color?: string; r?: number }> = ({ at, x, y, w, h, color = C.blue, r = 18 }) => {
  const f = useCurrentFrame();
  const t = interpolate(f, [at, at + 10], [0, 1], { ...co, easing: out3 });
  return <div style={{ position: "absolute", left: x - 8, top: y - 8, width: w + 16, height: h + 16, borderRadius: r, boxShadow: `0 0 0 ${6 * t}px ${color}`, opacity: t, transform: `scale(${1.08 - 0.08 * t})` }} />;
};

/** A step row: icon disc + text; the dot ripples while it runs and becomes a check (or a red mark) when done. */
export const Step: React.FC<{ at: number; text: string; bad?: boolean }> = ({ at, text, bad }) => {
  const f = useCurrentFrame();
  const done = interpolate(f, [at + 14, at + 20], [0, 1], co);
  const spin = (f - at) / 4;
  return (
    <Rise at={at} d={20}>
      <div style={{ display: "flex", alignItems: "center", gap: 26, height: 96, padding: "0 34px", borderRadius: 48, background: C.surface, boxShadow: SHADOW, width: 900 }}>
        <div style={{ position: "relative", width: 52, height: 52, flex: "none" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: 26, border: `5px solid ${C.blueSoft}`, borderTopColor: C.blue, transform: `rotate(${spin}rad)`, opacity: 1 - done }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: 26, background: bad ? C.bad : C.blue, opacity: done, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SF, fontWeight: 700, fontSize: 30, color: "#fff" }}>{bad ? "!" : "✓"}</div>
        </div>
        <span style={head(44)}>{text}</span>
      </div>
    </Rise>
  );
};

