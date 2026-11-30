"""Upload rendered shorts to YouTube as private + scheduled (publishAt), through the Data API directly.

usage: YT_TOKEN=kristianvtr.token.json python3 scripts/youtube_upload.py --channel "@kristianvtr" [--dry-run]

Reads work/shorts-upload.json:
  [{"file": "ShortX", "publishAt": "2026-12-01T15:00:00Z", "title": "...", "description": "...", "tags": [...],
    "paid": true}]   # paid = "includes paid promotion" (sponsored videos)
uploads out/<file>.mp4 for each, then writes work/uploaded.json (ids + publish times).

Tokens live in ~/.config/yutu/ (yutu's OAuth client). yutu's own token can be bound to a different channel than the one
you want, so this refuses to upload unless the token's channel handle matches --channel. Make a token for a channel
with scripts/youtube_auth.py (it prints a consent URL; pick the channel in Google's chooser).
Don't upload with yutu itself: it appends a "yutu🐰" tag.
"""
import json
import sys
import urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from yt import TOKEN, get  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
want = sys.argv[sys.argv.index("--channel") + 1] if "--channel" in sys.argv else None
dry = "--dry-run" in sys.argv
me = get("channels", part="snippet", mine="true")["items"][0]
handle = me["snippet"].get("customUrl", "")
print(f"token channel: {me['snippet']['title']} {handle} ({me['id']})")
if not want or handle.lower() != want.lower():
    raise SystemExit(f"refusing to upload: pass --channel {handle or '<handle>'} if that's really the right channel")

done = []
for s in json.loads((ROOT / "work" / "shorts-upload.json").read_text()):
    path = ROOT / "out" / f"{s['file']}.mp4"
    meta = {
        "snippet": {"title": s["title"], "description": s["description"], "tags": s.get("tags", []), "categoryId": s.get("categoryId", "28"),
                    "defaultLanguage": "en", "defaultAudioLanguage": "en"},
        "status": {"privacyStatus": "private", "publishAt": s["publishAt"], "selfDeclaredMadeForKids": False, "embeddable": True},
        "paidProductPlacementDetails": {"hasPaidProductPlacement": bool(s.get("paid"))},
    }
    if dry:
        print("would upload", path.name, s["publishAt"], s["title"])
        continue
    data = path.read_bytes()
    init = urllib.request.Request(
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status,paidProductPlacementDetails",
        data=json.dumps(meta).encode(), method="POST",
        headers={"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json; charset=UTF-8",
                 "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": str(len(data))})
    loc = urllib.request.urlopen(init).headers["Location"]
    r = json.load(urllib.request.urlopen(urllib.request.Request(loc, data=data, method="PUT", headers={"Content-Type": "video/mp4", "Content-Length": str(len(data))})))
    # the insert response sometimes drops paidProductPlacementDetails: set it again explicitly
    if s.get("paid"):
        body = {"id": r["id"], "paidProductPlacementDetails": {"hasPaidProductPlacement": True}}
        urllib.request.urlopen(urllib.request.Request("https://www.googleapis.com/youtube/v3/videos?part=paidProductPlacementDetails", data=json.dumps(body).encode(), method="PUT",
                                                      headers={"Authorization": "Bearer " + TOKEN, "Content-Type": "application/json"}))
    print(s["file"], f"https://youtu.be/{r['id']}", r["status"]["privacyStatus"], r["status"].get("publishAt"), flush=True)
    done.append({"id": r["id"], "publishAt": r["status"].get("publishAt"), "title": s["title"], "file": s["file"]})
if done:
    (ROOT / "work" / "uploaded.json").write_text(json.dumps(done, indent=1))
