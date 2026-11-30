import { Easing, interpolate, useCurrentFrame } from "remotion";

const clampOpts = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** A beat's content fades and rises in at `inAt` and leaves at `outAt`. Filter always set (blur(0px) at rest): toggling
 *  it to "none" swaps compositing layers and headless Chrome then captures half-painted frames. */
export const useBeatIO = (inAt: number, outAt: number) => {
  const f = useCurrentFrame();
  const e = interpolate(f, [inAt, inAt + 12], [0, 1], { ...clampOpts, easing: Easing.out(Easing.cubic) });
  const x = interpolate(f, [outAt, outAt + 8], [1, 0], { ...clampOpts, easing: Easing.in(Easing.cubic) });
  const v = e * x;
  return { opacity: v, transform: `translateY(${(1 - e) * 26}px)`, filter: `blur(${v < 0.999 ? ((1 - v) * 8).toFixed(2) : 0}px)` };
};
