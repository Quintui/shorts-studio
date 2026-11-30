"""Render a composition to out/<id>.mp4 — self-healing — then run QA.

usage: python3 scripts/render.py <CompositionId> [--frames 0-120]

Headless Chrome occasionally captures a half-painted frame (a tiled or blank "flash"),
more often when the machine is busy. So instead of rendering straight to MP4:
  1. render a JPEG image sequence + a WAV of the audio
  2. find glitch / blank-speaker frames, re-render just those (up to 3 passes)
     — a frame that comes out identical twice is real content, not a glitch
  3. encode the sequence + audio with ffmpeg, then run scripts/qa.py on the result
"""
import shutil
import subprocess
import sys
from pathlib import Path

from _common import ROOT, _diff, blank_speaker_frames, glitch_frames

comp = sys.argv[1]
frames_arg = sys.argv[sys.argv.index("--frames") + 1] if "--frames" in sys.argv else None
work = ROOT / "out" / f"render-{comp}"
seq = work / "frames"
# --keep-frames: reuse a finished frame pass from an interrupted run (only the audio, checks and encode run again)
keep = "--keep-frames" in sys.argv and seq.exists() and any(seq.iterdir())
if not keep:
    shutil.rmtree(work, ignore_errors=True)
seq.mkdir(parents=True, exist_ok=True)


# bundle once; every render below (the sequence, the audio, each re-render) reuses it
bundle = work / "bundle"
if not (keep and bundle.exists()):
    subprocess.run(["npx", "remotion", "bundle", "src/index.ts", "--out-dir", str(bundle), "--log=error"], check=True, cwd=ROOT)


def remotion(*args: str, tries: int = 3, timeout: int | None = None):
    for attempt in range(tries):  # a busy machine sometimes times out connecting to Chrome
        try:
            r = subprocess.run(["npx", "remotion", "render", str(bundle), comp, *args, "--log=error"], cwd=ROOT, timeout=timeout)
            if r.returncode == 0:
                return
        except subprocess.TimeoutExpired:
            print("  remotion stalled, killed it")
        print(f"  remotion failed (attempt {attempt + 1}), retrying…")
    raise SystemExit(f"remotion render failed {tries} times")


def total_frames() -> int:
    """Frames of the composition. Shorts follow the template convention DURATION = round(words.duration + 0.8, 1), so
    read it from the short's words.json (asking Remotion means launching Chrome, which can hang on a loaded machine)."""
    import json, re
    for f in (ROOT / "src" / "shorts").glob("*/Short.tsx"):
        if re.search(rf"export const {comp}\b", f.read_text()):
            d = json.loads((ROOT / "public" / "shorts" / f.parent.name / "words.json").read_text())["duration"]
            return round(round(d + 0.8, 1) * 30)
    out = subprocess.run(["npx", "remotion", "compositions", str(bundle), "--log=error"], cwd=ROOT, capture_output=True, text=True, timeout=600).stdout
    for line in out.splitlines():
        parts = line.split()
        if parts and parts[0] == comp:
            return int(next(x for x in parts[3:] if x.isdigit()))
    raise SystemExit(f"{comp} not found")


# On a memory-starved machine a long render stalls part-way (Chrome tabs swap out, the frame times out, Remotion
# cancels it). So the full sequence renders in short chunks, each a fresh process with a hard timeout and retries.
CHUNK = 90


def runs(frames: list[int]) -> list[tuple[int, int]]:
    """Contiguous runs, so a suspect stretch (an ASCII sweep) re-renders in one call, not one process per frame."""
    out: list[tuple[int, int]] = []
    for i in frames:
        if out and i == out[-1][1] + 1:
            out[-1] = (out[-1][0], i)
        else:
            out.append((i, i))
    return out


def render_frames(dst: Path, rng: str | None):
    tmp = dst.parent / "tmp"
    shutil.rmtree(tmp, ignore_errors=True)
    if rng:
        ranges = [rng]
    else:
        n = total_frames()
        ranges = [f"{a}-{min(a + CHUNK, n) - 1}" for a in range(0, n, CHUNK)]
    for i, r in enumerate(ranges):
        if len(ranges) > 1:
            print(f"  chunk {i + 1}/{len(ranges)}: frames {r}", flush=True)
        # --muted: the frame pass never needs the audio assets (the WAV pass below renders the sound)
        remotion(str(tmp), "--sequence", "--muted", "--image-format=jpeg", "--jpeg-quality=95", f"--frames={r}", tries=4, timeout=900)
    for p in tmp.iterdir():  # element-<n>.jpeg (padding varies) → frame_00000.jpg
        n = int(p.stem.split("-")[-1])
        p.replace(dst / f"frame_{n:05d}.jpg")
    shutil.rmtree(tmp)


if keep and len(list(seq.iterdir())) >= total_frames():
    print(f"reusing {len(list(seq.iterdir()))} rendered frames")
else:
    print(f"rendering {comp} frames…")
    render_frames(seq, frames_arg)
first = int(frames_arg.split("-")[0]) if frames_arg else 0
def render_audio(dst: Path):
    """The sound, in chunks too (one long WAV pass got killed part-way on this machine). At 48 kHz / 30 fps a frame is
    exactly 1600 samples, so chunks cut on frame boundaries concatenate seamlessly."""
    if frames_arg:
        remotion(str(dst), "--codec=wav", f"--frames={frames_arg}")
        return
    n, step = total_frames(), 300
    parts = []
    for i, a in enumerate(range(0, n, step)):
        part = work / f"audio_{i:02d}.wav"
        print(f"  audio {i + 1}/{(n + step - 1) // step}: frames {a}-{min(a + step, n) - 1}", flush=True)
        remotion(str(part), "--codec=wav", f"--frames={a}-{min(a + step, n) - 1}", tries=4, timeout=900)
        parts.append(part)
    lst = work / "audio_parts.txt"
    lst.write_text("".join(f"file '{p.name}'\n" for p in parts))
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst), "-c", "copy", str(dst)], check=True, cwd=work)


if not (keep and (work / "audio.wav").exists()):
    render_audio(work / "audio.wav")

pattern = str(seq / "frame_%05d.jpg")
start = ["-start_number", str(first)]
confirmed: set[int] = set()
for attempt in range(3):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-framerate", "30", *start, "-i", pattern, "-vf",
                          "scale=54:96,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    fr = [raw[i * 54 * 96:(i + 1) * 54 * 96] for i in range(len(raw) // (54 * 96))]
    bad = sorted((set(glitch_frames(fr)) | set(blank_speaker_frames(fr))) - confirmed)
    if not bad:
        break
    print(f"pass {attempt + 1}: re-rendering {len(bad)} suspect frames {bad[:12]}{'…' if len(bad) > 12 else ''}")
    before = {i: fr[i] for i in bad}
    for a, b in runs(bad):
        render_frames(seq, f"{first + a}-{first + b}")
    raw = subprocess.run(["ffmpeg", "-v", "error", "-framerate", "30", *start, "-i", pattern, "-vf",
                          "scale=54:96,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    fr2 = [raw[i * 54 * 96:(i + 1) * 54 * 96] for i in range(len(raw) // (54 * 96))]
    for i in bad:
        if _diff(before[i], fr2[i]) < 1.5:  # identical on re-render → real content (e.g. a legit flash)
            confirmed.add(i)

out = ROOT / "out" / f"{comp}.mp4"
subprocess.run(["ffmpeg", "-v", "error", "-y", "-framerate", "30", *start, "-i", pattern, "-i", str(work / "audio.wav"),
                "-c:v", "libx264", "-crf", "16", "-preset", "slow", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "256k", "-shortest", "-movflags", "+faststart", str(out)], check=True)
shutil.rmtree(work)
# frames that rendered identically twice are real content (an ASCII sweep over the speaker area, a full-screen
# landscape): qa.py reads this list and doesn't fail them as "blank speaker"
(ROOT / "out" / f"{comp}.qa-allow.json").write_text(__import__("json").dumps(sorted(confirmed)))
print(f"rendered {out.relative_to(ROOT)}" + (f" (kept {sorted(confirmed)} as real content)" if confirmed else ""))
sys.exit(subprocess.run([sys.executable, str(ROOT / "scripts" / "qa.py"), str(out)]).returncode)
