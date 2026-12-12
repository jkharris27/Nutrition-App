"""Read-only, single-participant RENPHO verification service.
Not a public multi-user login API. Run behind authenticated HTTPS, with
secrets supplied by the deployment environment. No measurements persisted.
"""
import hmac
import json
import os
import threading
import time
from datetime import datetime, timezone, timedelta
from probe import normalize

ORIGINS = {"https://jkharris27.github.io", "https://appassets.androidplatform.net"}
lock = threading.Lock()
cached = None
last_attempt = 0.0
client = None

def preview():
    global cached, last_attempt, client
    with lock:
        now = time.monotonic()
        if cached is not None and now - last_attempt < 900:
            return cached
        if last_attempt and now - last_attempt < 120:
            raise RuntimeError("Cooldown")
        last_attempt = now
        email = os.environ["RENPHO_SHARING_EMAIL"].strip()
        primary = os.environ["RENPHO_PRIMARY_EMAIL"].strip()
        friend_id = os.environ["RENPHO_FRIEND_ID"].strip()
        if not email or not primary or email.casefold() == primary.casefold() or not friend_id:
            raise RuntimeError("Sharing configuration invalid")
        from renpho import RenphoClient
        if client is None:
            candidate = RenphoClient(email, os.environ["RENPHO_SHARING_PASSWORD"])
            candidate.login()
            client = candidate
        # Recheck the accepted friend relationship; never accept a caller-supplied ID.
        friends = client.get_friends()
        if not any(str(f.get("userId")) == friend_id for f in friends if isinstance(f, dict)):
            raise RuntimeError("Sharing relationship unavailable")
        since = int((datetime.now(timezone.utc) - timedelta(days=30)).timestamp())
        rows = client.get_friend_measurements(friend_id, since=since, max_pages=5)
        start = datetime.fromtimestamp(since, timezone.utc).date().isoformat()
        end = datetime.now(timezone.utc).date().isoformat()
        values = [r for r in normalize(rows) if start <= r["date"] <= end]
        cached = {"metrics": sorted({r["key"] for r in values}),
                  "days": len({r["date"] for r in values})}
        return cached

def application(environ, start_response):
    origin = environ.get("HTTP_ORIGIN", "")
    headers = [("Content-Type", "application/json"), ("Cache-Control", "no-store"), ("Vary", "Origin")]
    if origin in ORIGINS:
        headers.extend([("Access-Control-Allow-Origin", origin),
                        ("Access-Control-Allow-Methods", "POST, OPTIONS"),
                        ("Access-Control-Allow-Headers", "Authorization, Content-Type")])
    def reply(status, data):
        start_response(status, headers)
        return [json.dumps(data, separators=(",", ":")).encode()]
    if environ.get("PATH_INFO") == "/healthz" and environ.get("REQUEST_METHOD") == "GET":
        return reply("200 OK", {"status": "ok"})
    if origin not in ORIGINS or environ.get("PATH_INFO") != "/preview":
        return reply("404 Not Found", {"error": "Not available"})
    method = environ.get("REQUEST_METHOD")
    if method == "OPTIONS":
        return reply("200 OK", {})
    if method != "POST":
        return reply("405 Method Not Allowed", {"error": "Not available"})
    secret = os.environ.get("RENPHO_PREVIEW_TOKEN", "")
    supplied = environ.get("HTTP_AUTHORIZATION", "")
    if len(secret) < 32 or not hmac.compare_digest(supplied.encode(), ("Bearer " + secret).encode()):
        return reply("401 Unauthorized", {"error": "Not available"})
    if os.environ.get("RENPHO_PREVIEW_ENABLED") != "yes":
        return reply("503 Service Unavailable", {"error": "Not available"})
    try:
        return reply("200 OK", preview())
    except Exception:
        # Do not log vendor errors: they may contain sensitive data.
        return reply("503 Service Unavailable", {"error": "Verification unavailable"})
