"""Serve Visor and accept write-only early access registrations."""
import json
import os
import re
import sqlite3
from contextlib import closing
from pathlib import Path
from wsgiref.simple_server import make_server, WSGIRequestHandler

ROOT = Path(__file__).resolve().parent
DATA = Path(os.getenv('VISOR_DATA_DIR', ROOT.parent / 'visor-data')).resolve()
if DATA.is_relative_to(ROOT):
    raise RuntimeError('Keep registrations outside the website directory')
DATA.mkdir(mode=0o700, parents=True, exist_ok=True)
DB = DATA / 'waitlist.sqlite3'
DB.touch(mode=0o600, exist_ok=True)
with closing(sqlite3.connect(DB)) as db:
    db.execute('''CREATE TABLE IF NOT EXISTS waitlist (
        email TEXT PRIMARY KEY COLLATE NOCASE,
        joined_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )''')

    db.execute('''CREATE TABLE IF NOT EXISTS pilots (
        email TEXT PRIMARY KEY COLLATE NOCASE,
        requested_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    )''')

FILES = {'index.html': 'text/html', 'early-access.html': 'text/html',
         'style.css': 'text/css', 'app.js': 'text/javascript',
         'signup.js': 'text/javascript', 'landscape.webp': 'image/webp'}
LABEL = r'[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?'
EMAIL = re.compile(r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]{1,64}@" + LABEL + r'(?:\.' + LABEL + r')+')


def register(env):
    if env.get('CONTENT_TYPE', '').split(';')[0] != 'application/json':
        return '415 Unsupported Media Type'
    try:
        length = int(env.get('CONTENT_LENGTH', ''))
        if not 0 < length <= 1024:
            return '413 Payload Too Large'
        address = json.loads(env['wsgi.input'].read(length))['email'].strip().lower()
        local = address.partition('@')[0]
        if (len(address) > 254 or not EMAIL.fullmatch(address) or
                local.startswith('.') or local.endswith('.') or '..' in local):
            return '400 Bad Request'
    except (ValueError, KeyError, AttributeError, TypeError, RecursionError):
        return '400 Bad Request'
    try:
        with closing(sqlite3.connect(DB)) as db, db:
            statement = ('INSERT INTO pilots(email) VALUES (?) ON CONFLICT(email) DO NOTHING'
                         if env['PATH_INFO'] == '/pilot' else
                         'INSERT INTO waitlist(email) VALUES (?) ON CONFLICT(email) DO NOTHING')
            db.execute(statement, (address,))
    except sqlite3.Error:
        return '503 Service Unavailable'
    return '200 OK'


def application(env, start_response):
    method = env['REQUEST_METHOD']
    path = env['PATH_INFO']
    status, mime, body = '404 Not Found', 'text/plain', b''
    if path in ('/signup', '/pilot') and method == 'POST':
        status = register(env)
        mime, body = 'application/json', json.dumps(status == '200 OK').encode()
    elif method in ('GET', 'HEAD'):
        name = path[1:] or 'index.html'
        if name in FILES:
            status, mime, body = '200 OK', FILES[name], (ROOT / name).read_bytes()
    start_response(status, [('Content-Type', mime), ('Content-Length', str(len(body))),
                            ('Cache-Control', 'no-store'), ('X-Content-Type-Options', 'nosniff'),
                            ('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; base-uri 'none'; form-action 'self'")])
    return [b'' if method == 'HEAD' else body]


if __name__ == '__main__':
    class Handler(WSGIRequestHandler):
        def log_request(self, *args):
            pass

    with make_server('0.0.0.0', int(os.getenv('PORT', '3000')), application,
                     handler_class=Handler) as server:
        server.serve_forever()
