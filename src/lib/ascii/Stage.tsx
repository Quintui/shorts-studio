/**
 * The ASCII canvas for 1080×1920 shorts (ported from the long-form edit's src/ascii/Stage.tsx).
 * A canvas fed by his footage (cropped to the portrait frame with `rect`) and/or still images: each frame is sampled
 * into the ASCII grid and drawn with the beat's spec (engine.ts). Pure function of the frame.
 */
import React, { useCallback, useEffect, useRef, useState } from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { drawFrame, sample, W, H, type FrameSpec, type SrcRect } from "./engine";

/** SF Mono from public/fonts (Apple's font, copied from this Mac; never committed). The canvas waits for it. */
export const SF = `-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Inter Tight", sans-serif`;
export const MONO = `"SF Mono Lab", "SF Mono", Menlo, monospace`;
let ready: Promise<void> | null = null;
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
  const h = delayRender("SF Mono");
  fontsReady().then(() => continueRender(h));
}

export type StageCtx = {
  frame: number;
  t: number;
  videoPx: Uint8ClampedArray;
  img: Record<string, CanvasImageSource>;
  imgPx: Record<string, Uint8ClampedArray>;
};

const EMPTY = new Uint8ClampedArray(4 * 200 * 200);

export const AsciiStage: React.FC<{
  /** His footage (public path) to sample, cropped to `rect` (source px) = what the frame shows. */
  video?: string;
  rect?: (frame: number) => SrcRect;
  /** Composition frame where this stage's frame 0 sits (the video is trimmed to match). */
  offset?: number;
  /** Local frame windows that need the footage (the rest of the beat doesn't decode it). */
  videoWindows?: [number, number][];
  images?: Record<string, string>;
  build: (c: StageCtx) => FrameSpec;
  children?: React.ReactNode;
}> = ({ video, rect, offset = 0, videoWindows, images = {}, build, children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const lastPx = useRef<Uint8ClampedArray>(EMPTY);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [assets, setAssets] = useState<{ img: Record<string, CanvasImageSource>; imgPx: Record<string, Uint8ClampedArray> } | null>(null);
  const [handle] = useState(() => delayRender("ascii assets"));

  useEffect(() => {
    let live = true;
    (async () => {
      await fontsReady();
      const img: Record<string, CanvasImageSource> = {};
      const imgPx: Record<string, Uint8ClampedArray> = {};
      for (const [name, src] of Object.entries(images)) {
        const el = new Image();
        el.src = staticFile(src);
        await el.decode();
        img[name] = el;
        imgPx[name] = sample(el);
      }
      if (live) setAssets({ img, imgPx });
      continueRender(handle);
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const draw = useCallback(() => {
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !assets) return;
    const f = frameRef.current;
    drawFrame(ctx, build({ frame: f, t: f / fps, videoPx: lastPx.current, ...assets }));
  }, [assets, build, fps]);

  const onVideoFrame = useCallback(
    (v: CanvasImageSource) => {
      lastPx.current = sample(v, rect?.(frameRef.current));
      draw();
    },
    [draw, rect],
  );
  useEffect(() => draw(), [frame, draw]);

  const windows = video ? (videoWindows ?? [[0, durationInFrames]]) : [];
  return (
    <AbsoluteFill>
      {video &&
        windows.map(([a, b]) => (
          <Sequence key={a} from={a} durationInFrames={Math.max(1, b - a)} layout="none">
            <OffthreadVideo src={staticFile(video)} trimBefore={offset + a} muted onVideoFrame={onVideoFrame} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
          </Sequence>
        ))}
      <canvas ref={canvas} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
      {children}
    </AbsoluteFill>
  );
};
