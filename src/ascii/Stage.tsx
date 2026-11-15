import React, { useCallback, useEffect, useRef, useState } from "react";
import { AbsoluteFill, OffthreadVideo, Sequence, continueRender, delayRender, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { drawFrame, sample, W, H, type FrameSpec } from "./engine";
import { fontsReady } from "./fonts";

/** Where the (landscape) speaker footage sits in the tall frame: frame px = x + video px × scale. */
export type Pose = { scale: number; x: number; y: number };

export type StageCtx = {
  frame: number;
  t: number; // seconds into the stage
  /** The speaker footage already posed into the 1080×1920 frame (a canvas), or null before the first frame arrives. */
  video: CanvasImageSource | null;
  videoPx: Uint8ClampedArray;
  img: Record<string, HTMLImageElement>;
  imgPx: Record<string, Uint8ClampedArray>;
};

type Props = {
  /** The speaker footage, posed into the frame. `windows` = local frame ranges that need it (default: the whole stage). */
  video?: { src: string; trimBefore?: number; windows?: [number, number][]; pose: (frame: number) => Pose; srcW: number; srcH: number; filter?: string };
  images?: Record<string, string>;
  build: (c: StageCtx) => FrameSpec;
  /** Extra style on the canvas (e.g. a scale that matches the landscape it takes over from). */
  canvasStyle?: React.CSSProperties;
  children?: React.ReactNode;
};

const EMPTY = new Uint8ClampedArray(4 * 80 * 80);

/**
 * A canvas that runs the ASCII pass every frame. The speaker footage (landscape 4K) is drawn into a tall
 * offscreen canvas with the same pose the Speaker uses, sampled into the grid, and handed to `build`.
 */
export const AsciiStage: React.FC<Props> = ({ video, images = {}, build, canvasStyle, children }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const posed = useRef<HTMLCanvasElement | null>(null);
  const hasVideo = useRef(false);
  const lastPx = useRef<Uint8ClampedArray>(EMPTY);
  const frameRef = useRef(frame);
  frameRef.current = frame;
  const [assets, setAssets] = useState<{ img: Record<string, HTMLImageElement>; imgPx: Record<string, Uint8ClampedArray> } | null>(null);
  const [handle] = useState(() => delayRender("ascii assets"));

  useEffect(() => {
    let live = true;
    (async () => {
      await fontsReady();
      const img: Record<string, HTMLImageElement> = {};
      const imgPx: Record<string, Uint8ClampedArray> = {};
      for (const [name, path] of Object.entries(images)) {
        const el = new Image();
        el.src = staticFile(path);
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
    drawFrame(ctx, build({ frame: f, t: f / fps, video: hasVideo.current ? posed.current : null, videoPx: lastPx.current, ...assets }));
  }, [assets, build, fps]);

  const onVideoFrame = useCallback(
    (v: CanvasImageSource) => {
      if (!video) return;
      if (!posed.current) {
        posed.current = document.createElement("canvas");
        posed.current.width = W;
        posed.current.height = H;
      }
      const g = posed.current.getContext("2d")!;
      const p = video.pose(frameRef.current);
      g.fillStyle = "#000";
      g.fillRect(0, 0, W, H);
      g.filter = video.filter ?? "none";
      g.drawImage(v, p.x, p.y, video.srcW * p.scale, video.srcH * p.scale);
      g.filter = "none";
      hasVideo.current = true;
      lastPx.current = sample(posed.current);
      draw();
    },
    [draw, video],
  );
  useEffect(() => draw(), [frame, draw]);

  const windows = video ? (video.windows ?? [[0, durationInFrames]]) : [];
  return (
    <AbsoluteFill>
      {video &&
        windows.map(([a, b]) => (
          <Sequence key={a} from={a} durationInFrames={Math.max(1, b - a)} layout="none">
            <OffthreadVideo src={staticFile(video.src)} trimBefore={(video.trimBefore ?? 0) + a} muted onVideoFrame={onVideoFrame} style={{ position: "absolute", width: 1, height: 1, opacity: 0 }} />
          </Sequence>
        ))}
      <canvas ref={canvas} width={W} height={H} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", ...canvasStyle }} />
      {children}
    </AbsoluteFill>
  );
};
