/**
 * Fonts of the bright ASCII style: SF Pro for words, SF Mono for code, numbers, labels and the ASCII glyphs. No serif.
 *   SF:   SF Pro, the system font on the Mac that renders (system Chrome, remotion.config.ts).
 *   MONO: SF Mono, copied from this Mac into public/fonts by scripts/setup_fonts.sh (Apple's font, never in git).
 *         Falls back to Menlo if the files are missing.
 */
import { continueRender, delayRender, staticFile } from "remotion";

export const SF = `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter Tight", sans-serif`;
export const MONO = `"SF Mono Lab", "SF Mono", Menlo, monospace`;

let ready: Promise<void> | null = null;
/** Resolves when SF Mono is loaded (canvases need it before drawing glyphs). */
export const fontsReady = () =>
  (ready ??= Promise.all(
    ([["Regular", "400"], ["Medium", "500"], ["Semibold", "600"]] as const).map(([file, weight]) =>
      new FontFace("SF Mono Lab", `url(${staticFile(`fonts/SF-Mono-${file}.otf`)})`, { weight })
        .load()
        .then((f) => void document.fonts.add(f))
        .catch(() => undefined),
    ),
  ).then(() => undefined));

if (typeof document !== "undefined") {
  const handle = delayRender("SF Mono");
  fontsReady().then(() => continueRender(handle));
}
