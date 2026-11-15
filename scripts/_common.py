"""Shared helpers for the shorts pipeline. Paths are relative to the repo root."""
from __future__ import annotations

import json
import math
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
WORK = ROOT / "work"
PUBLIC = ROOT / "public"
WHISPER_MODEL = "large-v3-turbo"
VIDEO_EXT = {".mov", ".mp4", ".m4v", ".mkv", ".webm"}


def sh(*args: str, capture=False) -> str:
    r = subprocess.run(list(args), check=True, capture_output=capture, text=capture)
    return r.stdout if capture else ""


def probe(path: Path) -> dict:
    out = sh("ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
             "stream=width,height,r_frame_rate:format=duration", "-of", "json", str(path), capture=True)
    d = json.loads(out)
    st = d["streams"][0]
    num, den = st["r_frame_rate"].split("/")
    return {"width": st["width"], "height": st["height"], "fps": round(int(num) / int(den), 3),
            "duration": float(d["format"]["duration"])}


def source_video() -> Path:
    """The long-form video: work/source.json if set, else the single video in input/."""
    meta = WORK / "source.json"
    if meta.exists():
        return ROOT / json.load(open(meta))["path"]
    vids = [p for p in (ROOT / "input").iterdir() if p.suffix.lower() in VIDEO_EXT]
    if len(vids) != 1:
        raise SystemExit(f"Put exactly one video in input/ (found {len(vids)}), or run scripts/transcribe.py <video>.")
    return vids[0]


def source_wav() -> Path:
    """16 kHz mono WAV of the source, cached in work/audio.wav."""
    wav = WORK / "audio.wav"
    if not wav.exists():
        sh("ffmpeg", "-v", "error", "-y", "-i", str(source_video()), "-vn", "-ac", "1", "-ar", "16000", str(wav))
    return wav


def whisper_words(audio: Path, words=True) -> dict:
    """Run OpenAI Whisper CLI; returns its JSON (segments with word timings)."""
    with tempfile.TemporaryDirectory() as tmp:
        sh("whisper", str(audio), "--model", WHISPER_MODEL, "--language", "en", "--word_timestamps", str(words),
           "--output_format", "json", "--output_dir", tmp, "--fp16", "False", capture=True)
        return json.load(open(Path(tmp) / (audio.stem + ".json")))


def flat_words(d: dict) -> list[dict]:
    return [{"text": w["word"].strip(), "start": round(w["start"], 3), "end": round(w["end"], 3)}
            for s in d["segments"] for w in s.get("words", [])]


def envelope(wav: Path, t0: float, t1: float, step=0.02) -> str:
    """Loudness per 20 ms as digits 0–9 (0 ≈ silence below −55 dBFS, each step 5 dB)."""
    w = wave.open(str(wav))
    sr = w.getframerate()
    w.setpos(int(t0 * sr))
    n = int((t1 - t0) * sr)
    a = struct.unpack("<%dh" % n, w.readframes(n))
    per = int(step * sr)
    out = []
    for i in range(0, n - per + 1, per):
        seg = a[i:i + per]
        r = math.sqrt(sum(x * x for x in seg) / len(seg))
        out.append(str(max(0, min(9, int((20 * math.log10(r / 32768 + 1e-9) + 60) / 5)))))
    return "".join(out)


def fmt(t: float) -> str:
    return f"{int(t // 60):02d}:{t % 60:05.2f}"


# ---------------------------------------------------------------- render QA

QA_W, QA_H = 54, 96


def gray_frames(source: str, pattern=False) -> list[bytes]:
    """Frames of a video (or an image-sequence pattern) as tiny 54×96 grayscale buffers."""
    args = ["ffmpeg", "-v", "error"] + (["-framerate", "30"] if pattern else []) + ["-i", source,
            "-vf", f"scale={QA_W}:{QA_H},format=gray", "-f", "rawvideo", "-"]
    raw = subprocess.run(args, capture_output=True, check=True).stdout
    n = len(raw) // (QA_W * QA_H)
    return [raw[i * QA_W * QA_H:(i + 1) * QA_W * QA_H] for i in range(n)]


def _diff(a: bytes, b: bytes) -> float:
    return sum(abs(x - y) for x, y in zip(a, b)) / len(a)


def glitch_frames(fr: list[bytes], max_run=5) -> list[int]:
    """Runs of 1–5 frames that differ sharply from both sides while the two sides agree —
    Chrome capturing a half-painted frame (shows as a tiled/blank "flash")."""
    bad: set[int] = set()
    n = len(fr)
    for run in range(1, max_run + 1):
        for i in range(1, n - run):
            before, after = fr[i - 1], fr[i + run]
            outside = _diff(before, after)
            inside = [min(_diff(fr[k], before), _diff(fr[k], after)) for k in range(i, i + run)]
            if all(d > 8 for d in inside) and outside < min(inside) * 0.5:
                bad.update(range(i, i + run))
    return sorted(bad)


def blank_speaker_frames(fr: list[bytes]) -> list[int]:
    """Frames whose speaker area (bottom card / face, x 200–880 y 1500–1900) is empty: near black,
    blown out, or one flat fill (a coloured base like the cursor theme's warm #14120e has no texture)."""
    out = []
    for i, f in enumerate(fr):
        vals = [f[y * QA_W + x] for y in range(75, 95) for x in range(10, 44)]
        m = sum(vals) / len(vals)
        sd = (sum((v - m) ** 2 for v in vals) / len(vals)) ** 0.5
        if m < 6 or m > 200 or sd < 2.5:
            out.append(i)
    return out


def intended_no_speaker(comp: str) -> set[int]:
    """Frames where the edit hides the speaker on purpose (the ASCII style's face cuts and no-face stretches),
    from src/shorts/<name>/qa.json: {"noSpeaker": [[start, end], ...]} (end exclusive). The short whose Short.tsx
    exports `comp` owns it. Empty if there is no qa.json."""
    for d in (ROOT / "src" / "shorts").iterdir():
        tsx, qa = d / "Short.tsx", d / "qa.json"
        if tsx.exists() and qa.exists() and f"export const {comp}" in tsx.read_text():
            return {i for a, b in json.loads(qa.read_text()).get("noSpeaker", []) for i in range(a, b)}
    return set()


FL_W, FL_H = 36, 64  # one value per 30 px tile of the 1080×1920 frame


def tile_frames(source: str, start_number: int | None = None) -> list[bytes]:
    """Frames as 36×64 grey tiles (area-averaged): fine enough to see a small element vanish.
    `source` is a video, or an image-sequence pattern when `start_number` is given."""
    args = ["-framerate", "30", "-start_number", str(start_number), "-i", source] if start_number is not None else ["-i", source]
    raw = subprocess.run(["ffmpeg", "-v", "error", *args, "-vf", f"scale={FL_W}:{FL_H}:flags=area,format=gray", "-f", "rawvideo", "-"],
                         capture_output=True, check=True).stdout
    return [raw[i * FL_W * FL_H:(i + 1) * FL_W * FL_H] for i in range(len(raw) // (FL_W * FL_H))]


def local_flicker_frames(fr: list[bytes], thresh=6, y_max=1140) -> list[int]:
    """1–2-frame runs where a patch of tiles in the graphics zone (y < y_max: above the caption and the speaker
    card) differs from BOTH neighbours while the neighbours agree: an element Chrome failed to paint on that frame
    (a toolbar capsule's text, a label). glitch_frames (54×96, whole frame) can't see these. Real motion changes
    the neighbours too, so it doesn't trip this; his hands and the captions are outside the zone."""
    bad: set[int] = set()
    n, rows = len(fr), y_max // 30
    for run in (1, 2):
        for i in range(1, n - run):
            a, b = fr[i - 1], fr[i + run]
            hit = set()
            for p in range(rows * FL_W):
                outside = abs(a[p] - b[p])
                inside = min(min(abs(fr[k][p] - a[p]), abs(fr[k][p] - b[p])) for k in range(i, i + run))
                if inside >= thresh and outside <= inside * 0.3:
                    hit.add(p)
            # a missing element is a patch: two touching tiles at least (glyph churn hits single tiles)
            if any(p + 1 in hit and (p + 1) % FL_W or p + FL_W in hit for p in hit):
                bad.update(range(i, i + run))
    return sorted(bad)
