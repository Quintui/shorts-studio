"""Copy your local sound effects + music source into the project (they are NOT in git).

usage: python3 scripts/setup_assets.py

Reads assets.config.json (copy assets.config.example.json and point it at your files):
  { "sfx": { "whoosh.mp3": "~/Desktop/sounds/whoosh.mp3", ... },  "music": "~/Desktop/music-bed.mp3" }

Shorts reference effects by the left-hand names via <Sfx src="whoosh.mp3" …/>. Names may include a
subfolder ("cursor/whoosh.wav" → public/sfx/cursor/whoosh.wav, played by <CSfx> in lib/cursor.tsx).
A source in another format (e.g. .wav) is transcoded with ffmpeg to the target's extension.
Why not commit them: stock SFX licences (e.g. Mixkit) forbid redistributing the files themselves.
"""
import json
import shutil
import subprocess
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
cfg_path = ROOT / "assets.config.json"
if not cfg_path.exists():
    raise SystemExit("create assets.config.json first (see assets.config.example.json)")
cfg = json.load(open(cfg_path))
dst = ROOT / "public" / "sfx"
dst.mkdir(parents=True, exist_ok=True)
SF_DATALESS = 0x40000000  # macOS: file evicted to iCloud ("Optimise Mac Storage")


def materialise(p: Path):
    """Download an iCloud-evicted file before reading it; plain reads don't always trigger it."""
    if getattr(p.stat(), "st_flags", 0) & SF_DATALESS:
        subprocess.run(["brctl", "download", str(p)], capture_output=True)
        for _ in range(60):
            if not p.stat().st_flags & SF_DATALESS:
                break
            time.sleep(1)


missing = []
for name, src in cfg.get("sfx", {}).items():
    p = Path(src).expanduser()
    if not p.exists():
        missing.append(f"{name} ← {src}")
        continue
    try:
        (dst / name).parent.mkdir(parents=True, exist_ok=True)
        materialise(p)
        if p.suffix.lower() == Path(name).suffix.lower():
            shutil.copy(p, dst / name)
        else:
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(p), "-ac", "2", "-ar", "44100", "-b:a", "192k", str(dst / name)],
                           check=True, capture_output=True)
    except (OSError, subprocess.CalledProcessError) as e:
        missing.append(f"{name} ← {src} (could not read: {e.__class__.__name__})")
music = cfg.get("music")
if music and not Path(music).expanduser().exists():
    missing.append(f"music ← {music}")
print(f"copied {len(cfg.get('sfx', {})) - len([m for m in missing if not m.startswith('music ')])} effects into public/sfx/")
for m in missing:
    print("  missing:", m)

# SF Mono for the bright style's ASCII engine and labels (Apple's font: copied from this Mac, never committed).
fonts = ROOT / "public" / "fonts"
fonts.mkdir(parents=True, exist_ok=True)
font_dirs = [Path("/Library/Fonts"), Path.home() / "Library/Fonts", Path("/System/Applications/Utilities/Terminal.app/Contents/Resources/Fonts")]
for weight, fallback in (("Regular", None), ("Medium", None), ("Semibold", "Bold")):
    for name in (weight, fallback):
        src = next((d / f"SF-Mono-{name}.otf" for d in font_dirs if name and (d / f"SF-Mono-{name}.otf").exists()), None)
        if src:
            shutil.copy(src, fonts / f"SF-Mono-{weight}.otf")
            print(f"font: SF-Mono-{weight}.otf ← {src}")
            break
    else:
        print(f"font: SF-Mono-{weight}.otf not found (the bright style falls back to Menlo)")
