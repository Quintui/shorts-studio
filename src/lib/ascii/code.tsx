/**
 * Syntax highlighting for every editor and terminal in the edit (Kristian, 16 Nov 2026: "it's important for our code to
 * have all the syntax highlighting. The same goes for terminals"). A small line tokenizer for TS/TSX, JSON, shell
 * commands and command output, in Bright UI's code palette where every colour reads at ≥ 4.5 : 1 on the editor's
 * #fbfbf9 (the readability check measures code too). Code streams in word by word (fade + 8 px rise), never a glyph
 * scramble.
 */
import React, { type CSSProperties } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";

export const SYN = {
  // Bright UI v2's code colours (bright-ui/css/bright.css .b-code), not Xcode's (20 Nov 2026: "subtle … use the actual
  // bright UI as an inspiration for the browser, for the editor"): ink, blue keywords, green strings, one violet for
  // types and numbers, comments in secondary ink. All ≥ 4.5 : 1 on the window's #fbfbf9.
  plain: "#1c1c1e",
  kw: "#0071e3", // import, const, from, return …
  str: "#1a7f3c", // strings
  num: "#7a35e6", // numbers, true/false/null
  com: "#66666b", // comments
  type: "#7a35e6", // Types, Components, JSX tags
  fn: "#1c1c1e", // function and method names
  prop: "#1c1c1e", // object keys, JSX attributes, flags
  out: "#48484a", // command output
  ok: "#1a7f3c", // ✓, passed
} as const;

export type Lang = "ts" | "json" | "sh" | "out";
type Tok = { t: string; c: string; b?: boolean };

const KW = new Set(["import", "from", "export", "const", "let", "var", "function", "return", "async", "await", "new", "type", "interface", "if", "else", "for", "of", "in", "default"]);
const LIT = new Set(["true", "false", "null", "undefined"]);

function tsTokens(s: string): Tok[] {
  const out: Tok[] = [];
  let i = 0;
  const push = (t: string, c: string) => t && out.push({ t, c });
  while (i < s.length) {
    const rest = s.slice(i);
    let m: RegExpMatchArray | null;
    if ((m = rest.match(/^\/\/.*/)) || (m = rest.match(/^\/\*.*?(\*\/|$)/))) { push(m[0], SYN.com); i += m[0].length; continue; }
    if ((m = rest.match(/^("([^"\\]|\\.)*"?|'([^'\\]|\\.)*'?|`([^`\\]|\\.)*`?)/))) { push(m[0], SYN.str); i += m[0].length; continue; }
    if ((m = rest.match(/^<\/?([A-Za-z][\w.]*)/))) { push(m[0].slice(0, m[0].length - m[1].length), SYN.plain); push(m[1], SYN.type); i += m[0].length; continue; }
    if ((m = rest.match(/^\d+(\.\d+)?/))) { push(m[0], SYN.num); i += m[0].length; continue; }
    if ((m = rest.match(/^[A-Za-z_$][\w$]*/))) {
      const w = m[0];
      const after = s.slice(i + w.length);
      let c: string = SYN.plain;
      if (KW.has(w)) c = SYN.kw;
      else if (LIT.has(w)) c = SYN.num;
      else if (/^\s*\(/.test(after)) c = SYN.fn; // a call or a method
      else if (/^\s*:(?!:)/.test(after)) c = SYN.prop; // an object key
      else if (/^=(\{|")/.test(after)) c = SYN.prop; // a JSX attribute
      else if (/^[A-Z]/.test(w)) c = SYN.type;
      push(w, c);
      i += w.length;
      continue;
    }
    push(s[i], SYN.plain);
    i++;
  }
  return out;
}

function jsonTokens(s: string): Tok[] {
  const out: Tok[] = [];
  const re = /("([^"\\]|\\.)*")(\s*:)?|(-?\d+(\.\d+)?)|\b(true|false|null)\b|([^"\d\-tfn]+|.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m[1]) { out.push({ t: m[1], c: m[3] ? SYN.prop : SYN.str }); if (m[3]) out.push({ t: m[3], c: SYN.plain }); }
    else if (m[4]) out.push({ t: m[4], c: SYN.num });
    else if (m[6]) out.push({ t: m[6], c: SYN.num });
    else out.push({ t: m[0], c: SYN.plain });
  }
  return out;
}

function shTokens(s: string): Tok[] {
  const out: Tok[] = [];
  const parts = s.split(/(\s+)/);
  let first = true;
  for (const p of parts) {
    if (!p) continue;
    if (/^\s+$/.test(p)) { out.push({ t: p, c: SYN.plain }); continue; }
    if (first) { out.push({ t: p, c: SYN.kw, b: true }); first = false; continue; }
    if (/^-{1,2}[\w-]+/.test(p)) out.push({ t: p, c: SYN.prop });
    else if (/^["'].*["']$/.test(p)) out.push({ t: p, c: SYN.str });
    else if (/^(add|install|run|test|build)$/.test(p)) out.push({ t: p, c: SYN.fn });
    else out.push({ t: p, c: SYN.plain });
  }
  return out;
}

function outTokens(s: string): Tok[] {
  return s.split(/(\s+)/).filter(Boolean).map((p) => {
    if (p === "✓" || /^passed/.test(p) || /^\(\d+\)$/.test(p)) return { t: p, c: SYN.ok, b: p === "✓" };
    if (/^\|\w+.*\|$/.test(p)) return { t: p, c: SYN.com };
    if (/^\d+(\.\d+)?(s|ms)?,?$/.test(p)) return { t: p, c: SYN.num };
    return { t: p, c: SYN.out };
  });
}

export const tokens = (s: string, lang: Lang): Tok[] => (lang === "ts" ? tsTokens(s) : lang === "json" ? jsonTokens(s) : lang === "sh" ? shTokens(s) : outTokens(s));

/**
 * One highlighted line (inline). With `at`, it streams in word by word from that frame (`per` frames apart).
 * `flat` paints every token one colour (a struck, retired line).
 * `marks`: identifiers to underline, each from its own frame: the stroke sits under that token only, never under
 * indentation or brackets, and the line keeps its colours (16 Nov 2026: "I don't like what the selection of the code
 * looks like"). `nth` picks the occurrence (0 = first).
 */
export type CodeMark = { word: string; at: number; nth?: number };
export const Code: React.FC<{ text: string; lang?: Lang; at?: number; per?: number; flat?: string; style?: CSSProperties; marks?: CodeMark[] }> = ({ text, lang = "ts", at, per = 1.4, flat, style, marks = [] }) => {
  const f = useCurrentFrame();
  const toks = tokens(text, lang);
  // char range of each mark (whole identifier occurrences only)
  const ranges = marks.map((m) => {
    const re = new RegExp(`(?<![\\w$])${m.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\w$])`, "g");
    let hit: RegExpExecArray | null = null;
    for (let k = 0; k <= (m.nth ?? 0); k++) hit = re.exec(text);
    return hit ? { a: hit.index, z: hit.index + m.word.length, at: m.at } : null;
  });
  let pos = 0;
  // words = runs of tokens between whitespace; each word fades in at its own frame
  let word = 0;
  let prevSpace = true;
  return (
    <span style={{ whiteSpace: "pre", ...style }}>
      {toks.map((tk, i) => {
        const space = /^\s+$/.test(tk.t);
        const t0 = pos;
        pos += tk.t.length;
        if (!space && prevSpace) word++;
        prevSpace = space;
        if (space) return <span key={i}>{tk.t}</span>;
        const mark = ranges.find((r) => r && t0 >= r.a && t0 + tk.t.length <= r.z);
        const u = mark ? interpolate(f, [mark.at, mark.at + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) }) : 0;
        const a = at === undefined ? -Infinity : at + (word - 1) * per;
        const v = at === undefined ? 1 : interpolate(f, [a, a + 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
        return (
          <span key={i} style={{ position: "relative", color: flat ?? tk.c, fontWeight: tk.b ? 650 : undefined, display: "inline-block", opacity: v, transform: v < 1 ? `translateY(${(1 - v) * 8}px)` : undefined }}>
            {tk.t}
            {u > 0 && <span style={{ position: "absolute", left: 0, bottom: "-0.2em", height: "0.13em", minHeight: 3, width: `${u * 100}%`, borderRadius: 4, background: "#0A84FF" }} />}
          </span>
        );
      })}
    </span>
  );
};
