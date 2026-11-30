"""One-time OAuth for a YouTube channel with yutu's client: writes the consent URL to work/youtube_auth_url.txt, waits on
localhost:8765 for the redirect, saves the token to ~/.config/yutu/<name>.token.json (0600). Never prints secrets.

usage: python3 scripts/youtube_auth.py kristianvtr     (then open the URL and pick the channel in Google's chooser)
"""
import sys
import http.server, json, os, secrets, urllib.parse, urllib.request
from pathlib import Path
CFG = Path.home() / ".config/yutu"
c = json.loads((CFG / "client_secret.json").read_text())["installed"]
PORT = 8765
REDIRECT = f"http://localhost:{PORT}"
state = secrets.token_urlsafe(16)
url = c["auth_uri"] + "?" + urllib.parse.urlencode({
    "client_id": c["client_id"], "redirect_uri": REDIRECT, "response_type": "code",
    "scope": "https://www.googleapis.com/auth/youtube", "access_type": "offline", "prompt": "consent select_account", "state": state})
NAME = sys.argv[1] if len(sys.argv) > 1 else "channel"
out_url = Path(__file__).resolve().parent.parent / "work" / "youtube_auth_url.txt"
out_url.write_text(url)
print(f"open the URL in {out_url}", flush=True)
class H(http.server.BaseHTTPRequestHandler):
    def do_GET(self):
        q = dict(urllib.parse.parse_qsl(urllib.parse.urlparse(self.path).query))
        if q.get("state") != state or "code" not in q:
            self.send_response(400); self.end_headers(); self.wfile.write(b"Missing code"); return
        body = urllib.parse.urlencode({"code": q["code"], "client_id": c["client_id"], "client_secret": c["client_secret"], "redirect_uri": REDIRECT, "grant_type": "authorization_code"}).encode()
        tok = json.load(urllib.request.urlopen(urllib.request.Request(c["token_uri"], data=body)))
        out = CFG / f"{NAME}.token.json"
        out.write_text(json.dumps(tok)); os.chmod(out, 0o600)
        self.send_response(200); self.send_header("Content-Type", "text/html"); self.end_headers()
        self.wfile.write(b"<h2>Done. You can close this tab and go back to Claude.</h2>")
        print("TOKEN SAVED", flush=True)
        raise SystemExit
http.server.HTTPServer(("localhost", PORT), H).handle_request()
