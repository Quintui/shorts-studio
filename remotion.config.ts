import { Config } from "@remotion/cli/config";

// Bundled chrome-headless-shell hangs on this Mac; use system Chrome.
Config.setBrowserExecutable("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome");
Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(95);
Config.setConcurrency(Number(process.env.REMOTION_CONCURRENCY ?? 2)); // 6 starved this Mac under memory pressure (ffprobe got killed mid-render)
Config.setDelayRenderTimeoutInMilliseconds(120000);
