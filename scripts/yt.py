"""Tiny YouTube Data API helper using yutu's OAuth client + token (refreshes the access token, never prints secrets)."""
import json, sys, urllib.parse, urllib.request
from pathlib import Path
CFG = Path.home() / ".config/yutu"
def token():
    c = json.loads((CFG / "client_secret.json").read_text())["installed"]
    import os; t = json.loads((CFG / os.environ.get("YT_TOKEN", "youtube.token.json")).read_text())
    body = urllib.parse.urlencode({"client_id": c["client_id"], "client_secret": c["client_secret"], "refresh_token": t["refresh_token"], "grant_type": "refresh_token"}).encode()
    r = json.load(urllib.request.urlopen(urllib.request.Request(c["token_uri"], data=body)))
    return r["access_token"]
def get(path, **q):
    req = urllib.request.Request("https://www.googleapis.com/youtube/v3/" + path + "?" + urllib.parse.urlencode(q), headers={"Authorization": "Bearer " + TOKEN})
    return json.load(urllib.request.urlopen(req))
TOKEN = token()
if __name__ == "__main__":
    me = get("channels", part="snippet,contentDetails", mine="true")
    for ch in me.get("items", []):
        print("token channel:", ch["id"], ch["snippet"]["title"], ch["snippet"].get("customUrl"))
    v = get("videos", part="snippet,status", id="t1tkm1lC-qY,wGxMbLKwfhM")
    for it in v.get("items", []):
        print("prev short:", it["id"], it["snippet"]["channelTitle"], it["snippet"]["channelId"], it["status"]["privacyStatus"], it["status"].get("publishAt"))
