"""Small WSGI site with a write-only early access form."""
import json
import os
import re
import sqlite3
from collections import OrderedDict
from contextlib import closing
from pathlib import Path
from threading import Lock
from time import monotonic
from wsgiref.simple_server import WSGIRequestHandler, make_server

ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv("VISOR_DATA_DIR", ROOT.parent / "visor-preview-data")).resolve()
if DATA.is_relative_to(ROOT):
    raise RuntimeError("Keep registrations outside the website directory")
DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
DB = DATA / "waitlist.sqlite3"
if DB.is_symlink():
    raise RuntimeError("Use a regular file for registrations")
DB.touch(mode=0o600, exist_ok=True)
DB.chmod(0o600)
PROFILE = {"company": 120, "job_title": 100, "industry": 100}
with closing(sqlite3.connect(DB)) as db, db:
    db.executescript("""
        CREATE TABLE IF NOT EXISTS waitlist (
            email TEXT PRIMARY KEY COLLATE NOCASE,
            joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    """)

    # Keep existing email-only registrations and their original timestamps.
    db.execute("BEGIN IMMEDIATE")
    columns = {row[1] for row in db.execute("PRAGMA table_info(waitlist)")}
    for column in PROFILE.keys() - columns:
        db.execute(f"ALTER TABLE waitlist ADD COLUMN {column} TEXT")

FILES = {
    "/developers.html": "text/html; charset=utf-8",
    "/documentation.html": "text/html; charset=utf-8",
    "/playground.js": "text/javascript",
    "/integrations.html": "text/html; charset=utf-8",
    "/trust.html": "text/html; charset=utf-8",
    "/privacy.html": "text/html; charset=utf-8",
    "/verification.html": "text/html; charset=utf-8",
    "/assessment.html": "text/html; charset=utf-8",
    "/results.html": "text/html; charset=utf-8",
    "/product.js": "text/javascript",
    "/governance-report.pdf": "application/pdf",
    "/governance-report-connected.pdf": "application/pdf",
    "/sample-gateway.json": "application/json",
    "/": "text/html; charset=utf-8",
    "/index.html": "text/html; charset=utf-8",
    "/early-access.html": "text/html; charset=utf-8",
    "/style.css": "text/css",
    "/app.js": "text/javascript",
    "/signup.js": "text/javascript",
    "/landscape.webp": "image/webp",
    "/visor.svg": "image/svg+xml",
}
INSERTS = {
    "/signup": "INSERT INTO waitlist(email,company,job_title,industry) VALUES (?,?,?,?) ON CONFLICT(email) DO NOTHING",
}
SECURITY_HEADERS = [
    ("Content-Security-Policy",
     "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; "
     "connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"),
    ("X-Frame-Options", "DENY"),
    ("X-Content-Type-Options", "nosniff"),
    ("Referrer-Policy", "no-referrer"),
    ("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()"),
    ("Cross-Origin-Resource-Policy", "same-origin"),
    ("Cross-Origin-Opener-Policy", "same-origin"),
]
LABEL = r"[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?"
EMAIL = re.compile(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@" + LABEL + r"(?:\." + LABEL + r")+")


class RateLimit:
    """Bounded, per-process token buckets. Multi-worker hosts also need edge limits."""

    def __init__(self):
        self.peers = OrderedDict()
        self.lock = Lock()

    def allow(self, peer):
        with self.lock:
            now = monotonic()
            tokens, last = self.peers.pop(peer, (10, now))
            tokens = min(10, tokens + (now - last) / 6)
            allowed = tokens >= 1
            self.peers[peer] = (tokens - int(allowed), now)
            if len(self.peers) > 4096:
                self.peers.popitem(last=False)
            return allowed


limit = RateLimit()


def register(env):
    # Only accept JSON from this page. Never trust client-supplied forwarding headers.
    if env.get("HTTP_SEC_FETCH_SITE", "same-origin") != "same-origin":
        return "403 Forbidden"
    if not limit.allow(env.get("REMOTE_ADDR", "unknown")):
        return "429 Too Many Requests"
    if env.get("CONTENT_TYPE", "").partition(";")[0].strip().lower() != "application/json":
        return "415 Unsupported Media Type"
    try:
        length = int(env.get("CONTENT_LENGTH", ""))
        if length > 2048:
            return "413 Payload Too Large"
        if length <= 0:
            return "400 Bad Request"
        payload = json.loads(env["wsgi.input"].read(length).decode("utf-8"))
    except (ValueError, RecursionError):
        return "400 Bad Request"
    if not isinstance(payload, dict) or payload.keys() != {"email", *PROFILE}:
        return "400 Bad Request"
    if not isinstance(payload["email"], str) or not payload["email"].isascii():
        return "400 Bad Request"
    profile = []
    for field, max_length in PROFILE.items():
        value = payload[field]
        if not isinstance(value, str) or not value.strip() or len(value) > max_length or not value.isprintable():
            return "400 Bad Request"
        profile.append(value.strip())
    address = payload["email"].strip(" ").lower()
    local = address.partition("@")[0]
    if (len(address) > 254 or not EMAIL.fullmatch(address)
            or local.startswith(".") or local.endswith(".") or ".." in local):
        return "400 Bad Request"
    try:
        with closing(sqlite3.connect(DB, timeout=3)) as db, db:
            db.execute(INSERTS[env["PATH_INFO"]], (address, *profile))
    except sqlite3.Error:
        return "503 Service Unavailable"
    return "200 OK"


def application(env, start_response):
    method, path = env["REQUEST_METHOD"], env["PATH_INFO"]
    status, mime, body = "404 Not Found", "text/plain", b""
    headers = SECURITY_HEADERS.copy()
    if env.get("wsgi.url_scheme") == "https":
        headers.append(("Strict-Transport-Security", "max-age=31536000"))
    if path in INSERTS and method == "POST":
        status = register(env)
        mime = "application/json"
        body = json.dumps(status == "200 OK").encode()
        if status.startswith("429"):
            headers.append(("Retry-After", "6"))
    elif path in FILES and method in ("GET", "HEAD"):
        name = path[1:] or "index.html"
        status, mime, body = "200 OK", FILES[path], (ROOT / name).read_bytes()
    headers.extend([
        ("Content-Type", mime),
        ("Content-Length", str(len(body))),
        ("Cache-Control", "no-cache" if path in FILES else "no-store"),
    ])
    start_response(status, headers)
    return [b"" if method == "HEAD" else body]


if __name__ == "__main__":
    class Handler(WSGIRequestHandler):
        timeout = 10
        server_version = "Visor"
        sys_version = ""

        def log_request(self, *args):
            pass

    host = os.getenv("HOST", "127.0.0.1")
    with make_server(host, int(os.getenv("PORT", "3000")), application,
                     handler_class=Handler) as server:
        server.serve_forever()
