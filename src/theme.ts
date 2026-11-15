/**
 * Themes — the one place to change how every short looks.
 *
 * A short picks a theme by wrapping its tree in <ThemeProvider value={dark}>.
 * Copy a preset, tweak it, and pass your own object. Fonts live in lib/fonts.ts.
 */
import type React from "react";
import { createContext, useContext } from "react";
import { GEIST } from "./lib/fonts";

export type Theme = {
  name: string;
  /** Split-layout backdrop. "ascii" = the bright ASCII style (default; lib/ascii.tsx draws its own landscapes), "grey-grid"/"cream-grid" = reference paper look, "black" = worlds look, "pastel" = Cursor-like painted paper, "cursor" = warm near-black + painted landscape. */
  background: "ascii" | "grey-grid" | "cream-grid" | "black" | "pastel" | "cursor";
  /** Settled text colour. */
  ink: string;
  /** Secondary text (labels, mono captions). */
  muted: string;
  /** Colour a word starts from before it settles to `ink` (the grey→ink reveal). */
  revealFrom: string;
  /** 1px borders, grid lines. */
  hairline: string;
  /** Hand-drawn marker circles / strike-throughs. */
  marker: string;
  /** Named accents. Rule of thumb: one accent per scene/world. */
  accents: { violet: string; red: string; cyan: string; green: string; blue: string; amber: string };
  /** Black label chips ("brushing" chips in the reference). */
  chip: { bg: string; fg: string };
  /** Outlined node boxes. */
  node: { border: string; bg: string };
  caption: {
    /** Split-layout caption pill. */
    pill: React.CSSProperties;
    /** Full-screen caption text (white over the face). */
    full: React.CSSProperties;
    /** Vertical centre of captions in px (frame is 1080×1920). */
    y: number;
  };
  /** Extra style on the speaker card in split layout. */
  card: React.CSSProperties;
  /** CSS filter applied to the speaker footage. */
  grade?: string;
  /** Static film grain opacity (0 disables). */
  grain: number;
  /** Music bed volume (bed is pre-normalised to −20 LUFS; voice to −14 LUFS). */
  musicVolume: number;
};

const FULL_CAPTION: React.CSSProperties = {
  color: "#fff",
  textShadow: "0 3px 18px rgba(0,0,0,0.55), 0 1px 3px rgba(0,0,0,0.5)",
};

/** Kallaway-style reference: light grid paper, black type, grey pill captions. */
export const light: Theme = {
  name: "light",
  background: "grey-grid",
  ink: "#0b0b0b",
  muted: "#5a5a5a",
  revealFrom: "#a9a9a9",
  hairline: "rgba(0,0,0,0.12)",
  marker: "#d8231f",
  accents: { violet: "#7c3aed", red: "#d8231f", cyan: "#0891b2", green: "#16a34a", blue: "#2563eb", amber: "#d97706" },
  chip: { bg: "#0b0b0b", fg: "#ffffff" },
  node: { border: "#0b0b0b", bg: "rgba(255,255,255,0.35)" },
  caption: {
    pill: {
      color: "#fff",
      background: "rgba(122,122,122,0.82)",
      padding: "10px 20px 14px",
      borderRadius: 14,
      boxShadow: "0 6px 20px rgba(0,0,0,0.08)",
    },
    full: FULL_CAPTION,
    y: 1205,
  },
  card: {},
  grain: 0.09,
  musicVolume: 0.2,
};

/** Vercel-style dark worlds: black, hairlines, white type, one glowing accent per world. */
export const dark: Theme = {
  name: "dark",
  background: "black",
  ink: "#ededed",
  muted: "#8f8f8f",
  revealFrom: "#3a3a3a",
  hairline: "rgba(255,255,255,0.14)",
  marker: "#ff4d4d",
  accents: { violet: "#8b5cf6", red: "#ff4d4d", cyan: "#22d3ee", green: "#4ade80", blue: "#3b82f6", amber: "#fbbf24" },
  chip: { bg: "#0a0a0a", fg: "#d4d4d4" },
  node: { border: "rgba(255,255,255,0.5)", bg: "#0a0a0a" },
  caption: {
    pill: {
      color: "#fff",
      background: "rgba(24,24,24,0.92)",
      border: "1px solid rgba(255,255,255,0.14)",
      padding: "10px 20px 14px",
      borderRadius: 14,
      boxShadow: "0 10px 30px rgba(0,0,0,0.6)",
    },
    full: FULL_CAPTION,
    y: 1205,
  },
  card: { boxShadow: "0 0 0 1.5px rgba(255,255,255,0.16), 0 -30px 80px rgba(0,0,0,0.6)" },
  grade: "brightness(0.94) contrast(1.06) saturate(0.88)",
  grain: 0.05,
  musicVolume: 0.17,
};

/**
 * Pastel worlds: Cursor-like warm off-white paper, warm ink, painterly pastel
 * light, with the dark style's 3D camera worlds. Each world gets one soft accent.
 * `soft` holds the matching fill tints (washes behind cards, glows, bars).
 */
export const pastel: Theme & { soft: Theme["accents"]; orange: string; paper: string; panel: string } = {
  name: "pastel",
  background: "pastel",
  ink: "#26251e",
  muted: "#8a8678",
  revealFrom: "#c9c5b8",
  hairline: "rgba(38,37,30,0.10)",
  marker: "#f54e00",
  accents: { violet: "#8f7ad9", red: "#e0735f", cyan: "#4fa3b8", green: "#6aa57a", blue: "#6b8fd6", amber: "#c99536" },
  soft: { violet: "#ddd3f6", red: "#f8d2c6", cyan: "#cbe6ec", green: "#d3e7d2", blue: "#d3def5", amber: "#f5e3b8" },
  orange: "#f54e00",
  paper: "#f7f7f4",
  panel: "#fbfbf9",
  chip: { bg: "#fbfbf9", fg: "#26251e" },
  node: { border: "#26251e", bg: "rgba(251,251,249,0.85)" },
  caption: {
    pill: {
      color: "#26251e",
      background: "rgba(251,251,249,0.94)",
      border: "1px solid rgba(38,37,30,0.10)",
      padding: "10px 20px 14px",
      borderRadius: 16,
      boxShadow: "0 10px 30px rgba(60,50,30,0.10)",
    },
    full: FULL_CAPTION,
    y: 1205,
  },
  card: { boxShadow: "0 0 0 1.5px rgba(255,255,255,0.9), 0 30px 70px rgba(70,60,40,0.18)" },
  grade: "brightness(1.03) contrast(0.96) saturate(0.92)",
  grain: 0.05,
  musicVolume: 0.18,
};

/**
 * Cursor: the look of the WebMCP B-rolls (~/Programming/broll-engine), inspired by
 * Cursor's dark landing page. Warm near-black base, a hand-painted landscape behind
 * crisp UI, thin warm hairlines, warm off-white type in Geist *medium* (never bold),
 * Newsreader italic for rare accents, and ONE orange accent for key moments. Pastels
 * only for tags; green/red only carry meaning. Kit: lib/cursor.tsx.
 */
export const cursor: Theme & {
  orange: string;
  base: string;
  inset: string;
  panel: string;
  raised: string;
  raisedHi: string;
  borderStrong: string;
  faint: string;
  good: string;
  bad: string;
  pastels: { lavender: string; sage: string; sky: string; ochre: string; rose: string; clay: string };
} = {
  name: "cursor",
  background: "cursor",
  ink: "#ece6da",
  muted: "#a39d90",
  faint: "#6f6a60",
  revealFrom: "#4d483f",
  hairline: "rgba(236,226,205,0.09)",
  borderStrong: "rgba(236,226,205,0.15)",
  marker: "#f0894c",
  orange: "#f0894c",
  base: "#14120e",
  inset: "#100f0b",
  panel: "#1c1a15",
  raised: "#24221c",
  raisedHi: "#2d2a23",
  good: "#8fbf86",
  bad: "#e0806f",
  accents: { violet: "#b5a9d8", red: "#e0806f", cyan: "#9fb6cc", green: "#8fbf86", blue: "#9fb6cc", amber: "#d6b680" },
  pastels: { lavender: "#b5a9d8", sage: "#a7be9a", sky: "#9fb6cc", ochre: "#d6b680", rose: "#d9a7a0", clay: "#c99a7b" },
  chip: { bg: "#24221c", fg: "#ece6da" },
  node: { border: "rgba(236,226,205,0.15)", bg: "#1c1a15" },
  caption: {
    pill: {
      // Captions.tsx spreads this last, so the Geist medium face wins over the default heavy grotesk.
      fontFamily: GEIST,
      fontWeight: 500,
      letterSpacing: "-0.03em",
      color: "#ece6da",
      background: "rgba(28,26,21,0.94)",
      boxShadow: "inset 0 0 0 1px rgba(236,226,205,0.15), 0 20px 50px -18px rgba(8,6,3,0.7)",
      padding: "12px 24px 16px",
      borderRadius: 16,
    },
    full: { ...FULL_CAPTION, fontFamily: GEIST, fontWeight: 500, letterSpacing: "-0.03em", color: "#f1ebdf" },
    y: 1205,
  },
  card: { boxShadow: "0 0 0 1.5px rgba(236,226,205,0.15), 0 50px 120px -20px rgba(8,6,3,0.75)" },
  grade: "brightness(0.95) contrast(1.05) saturate(0.86) sepia(0.06)",
  grain: 0.05,
  musicVolume: 0.15,
};

/**
 * THE BRIGHT ASCII STYLE (default since Nov 2026): Kristian's long-form house look on a tall frame. Subtle film-look
 * landscapes partly rendered as type, his face turning into paper type and back, SF Pro + SF Mono, ONE accent
 * (Apple blue), Apple's Liquid Glass used Apple's way, solid readable data. No sound effects: voice + music bed.
 * The pieces live in lib/ascii.tsx (Landscape, AsciiCut, SpeakerCard, AsciiCaptions, Win, SolidBar…); rules in
 * .claude/skills/edit-short/references/ascii.md.
 */
export const ascii: Theme & { accent: string; label: { primary: string; secondary: string; tertiary: string } } = {
  name: "ascii",
  background: "ascii",
  ink: "#1d1d1f",
  muted: "rgba(60,60,67,0.62)",
  revealFrom: "rgba(60,60,67,0.32)",
  hairline: "rgba(60,60,67,0.12)",
  marker: "#0A84FF",
  accent: "#0A84FF",
  label: { primary: "#1d1d1f", secondary: "rgba(60,60,67,0.62)", tertiary: "rgba(60,60,67,0.32)" },
  // green and red only carry meaning; everything else is ink + the one accent
  accents: { violet: "#0A84FF", red: "#e5484d", cyan: "#0A84FF", green: "#28a55f", blue: "#0A84FF", amber: "#0A84FF" },
  chip: { bg: "#fbfbfc", fg: "#1d1d1f" },
  node: { border: "rgba(60,60,67,0.2)", bg: "#fbfbfc" },
  caption: {
    // AsciiCaptions (lib/ascii.tsx) draws the captions in this style; these keep the old Captions usable.
    pill: { color: "#1d1d1f", padding: "6px 20px" },
    full: { color: "#fff" },
    y: 1205,
  },
  card: { borderRadius: 44, boxShadow: "0 50px 110px -30px rgba(20,24,30,.55)", outline: "1.5px solid rgba(255,255,255,.42)", outlineOffset: -1.5 },
  grade: "contrast(1.07) saturate(1.06) brightness(1.02)",
  grain: 0,
  musicVolume: 0.17,
};

const ThemeContext = createContext<Theme>(light);
export const ThemeProvider = ThemeContext.Provider;
export const useTheme = () => useContext(ThemeContext);
