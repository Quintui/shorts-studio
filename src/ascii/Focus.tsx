import React, { useId } from "react";
import { accent } from "./accent";

/**
 * The house highlight (15 Nov 2026): no box. Everything but the phrase fades back (focus), and one
 * accent stroke draws under the exact words, left to right. Kristian: the boxed highlight "looks very AI".
 *
 *   boxes     the phrase's word/line boxes, in the coordinate space of the overlay (width × height)
 *   progress  0→1: the stroke draws across the boxes in order
 *   focus     0→1: how far the rest fades back
 *   light     page is light (white veil) or dark (dark veil)
 */
export type Box = { x: number; y: number; w: number; h: number };

export const FocusMarks: React.FC<{ width: number; height: number; boxes: Box[]; progress: number; focus: number; light?: boolean }> = ({
  width,
  height,
  boxes,
  progress,
  focus,
  light = true,
}) => {
  const id = useId().replace(/:/g, "");
  const total = boxes.reduce((a, b) => a + b.w, 0) || 1;
  const veil = light ? "255,255,255" : "16,16,20";
  let acc = 0;
  return (
    <svg width={width} height={height} style={{ position: "absolute", left: 0, top: 0, overflow: "visible", pointerEvents: "none" }}>
      <defs>
        <filter id={`f${id}`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation={Math.max(4, (boxes[0]?.h ?? 20) * 0.35)} />
        </filter>
        <mask id={`m${id}`} maskUnits="userSpaceOnUse" x={-width} y={-height} width={width * 3} height={height * 3}>
          <rect x={-width} y={-height} width={width * 3} height={height * 3} fill="white" />
          <g filter={`url(#f${id})`}>
            {boxes.map((b, i) => (
              <rect key={i} x={b.x - b.h * 0.5} y={b.y - b.h * 0.45} width={b.w + b.h} height={b.h * 1.9} rx={b.h * 0.4} fill="black" />
            ))}
          </g>
        </mask>
      </defs>
      {focus > 0.001 && <rect x={-width} y={-height} width={width * 3} height={height * 3} fill={`rgba(${veil},${0.62 * focus})`} mask={`url(#m${id})`} />}
      {boxes.map((b, i) => {
        const a = acc / total;
        acc += b.w;
        const z = acc / total;
        const local = Math.max(0, Math.min(1, (progress - a) / (z - a)));
        if (local <= 0) return null;
        const th = Math.max(3, b.h * 0.12);
        return <rect key={i} x={b.x - 1} y={b.y + b.h + b.h * 0.06} width={(b.w + 2) * local} height={th} rx={th / 2} fill={accent("#1d1d1f")} />;
      })}
    </svg>
  );
};
