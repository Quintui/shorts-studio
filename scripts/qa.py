"""Automated checks on a rendered short. Exit code 1 if anything fails.

usage: python3 scripts/qa.py out/<id>.mp4

  glitch frames   1–3-frame runs that differ sharply from both neighbours while the
                  neighbours agree (Chrome capture glitches — they read as "flashing")
  local flicker   the same at 30-px-tile level: a small element (a toolbar capsule's text, a label)
                  that Chrome failed to paint on one or two frames. Listed, not failed: blinks and decoding
                  numbers trip it too; render.py re-renders every such frame and keeps only what repeats
  blank speaker   frames where the speaker area (bottom card / face) is empty, except frames the short
                  hides him on purpose (src/shorts/<name>/qa.json "noSpeaker": face cuts, no-face stretches)
  loudness        integrated LUFS (target −14 ±1.5 for shorts)
"""
import re
import subprocess
import sys

from pathlib import Path

from _common import blank_speaker_frames, glitch_frames, gray_frames, intended_no_speaker, local_flicker_frames, tile_frames

video = sys.argv[1]
fr = gray_frames(video)
glitches = glitch_frames(fr)
flicker = local_flicker_frames(tile_frames(video))
_ok = Path(video).with_suffix("").as_posix() + ".confirmed.json"  # written by render.py: re-rendered identically = real
if Path(_ok).exists():
    flicker = [i for i in flicker if i not in set(__import__("json").loads(Path(_ok).read_text()))]
blank = [i for i in blank_speaker_frames(fr) if i not in intended_no_speaker(Path(video).stem)]  # qa.json: hidden on purpose
err = subprocess.run(["ffmpeg", "-hide_banner", "-i", video, "-af", "ebur128", "-f", "null", "-"],
                     capture_output=True, text=True).stderr
lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", err)[-1])
ok = not glitches and not blank and -15.5 <= lufs <= -12.5
print(f"{len(fr)} frames | glitch frames: {glitches or 'none'} | local flicker (not confirmed by render.py: look at these): {flicker[:20] or 'none'} | blank speaker: {blank[:20] or 'none'} | loudness {lufs} LUFS")
print("QA PASS" if ok else "QA FAIL")
sys.exit(0 if ok else 1)
