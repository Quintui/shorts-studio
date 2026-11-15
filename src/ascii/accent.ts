import { getInputProps } from "remotion";

/** The ONE accent of the bright ASCII style: Apple blue. A render can try another with --props='{"accent":"#3D5AFE"}', or "none". */
export const ACCENT = "#0A84FF";

export const accentHex = (): string | null => {
  const raw = (getInputProps() as { accent?: string }).accent;
  if (raw === "none") return null;
  return raw ?? ACCENT;
};
export const accent = (fallback: string) => accentHex() ?? fallback;
export const hexRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace("#", ""), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
export const accentRgba = (alpha: number, fallback = "#ffffff") => {
  const [r, g, b] = hexRgb(accent(fallback));
  return `rgba(${r},${g},${b},${alpha})`;
};
