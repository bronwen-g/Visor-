"""Offline WSGI checks against a disposable database."""
import importlib.util
import io
import json
import os
import sqlite3
import tempfile
import unittest
from pathlib import Path
from contextlib import closing
from unittest.mock import patch


def registration(**changes):
    values = dict(email="a@example.com", company="  Northbank  ", job_title="Director", industry="Education")
    return json.dumps({**values, **changes}).encode()


class WebsiteTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = tempfile.TemporaryDirectory()
        cls.addClassCleanup(cls.data.cleanup)
        with patch.dict(os.environ, VISOR_DATA_DIR=cls.data.name):
            spec = importlib.util.spec_from_file_location("test_site", Path(__file__).with_name("server.py"))
            cls.site = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(cls.site)

    def setUp(self):
        self.site.limit = self.site.RateLimit()

    def request(self, path="/signup", method="POST", body=b'{"email":"a@example.com"}', **extra):
        env = {
            "REQUEST_METHOD": method, "PATH_INFO": path, "wsgi.input": io.BytesIO(body),
            "CONTENT_LENGTH": str(len(body)), "CONTENT_TYPE": "application/json",
            "wsgi.url_scheme": "https", "REMOTE_ADDR": "127.0.0.1", **extra,
        }
        def start(status, headers):
            self.status = int(status[:3])
            self.headers = dict(headers)
        self.body = b"".join(self.site.application(env, start))
        return self.status

    def test_headers(self):
        self.assertEqual(self.request("/", "GET"), 200)
        policy = self.headers["Content-Security-Policy"]
        self.assertIn("frame-ancestors 'none'", policy)
        self.assertNotIn("unsafe-inline", policy)
        self.assertNotIn(b" style=", self.body)
        self.assertIn("Strict-Transport-Security", self.headers)
        self.assertEqual(self.headers["Referrer-Policy"], "no-referrer")

    def test_read_access(self):
        for path in ("/pilot", "/signup", "/waitlist.sqlite3", "/server.py", "/.env"):
            self.assertEqual(self.request(path, "GET"), 404)
            self.assertEqual(self.body, b"")

    def test_registration(self):
        for address in (registration(email="A@example.com"), registration(company="Other")):
            self.assertEqual(self.request(body=address), 200)
            self.assertEqual(self.body, b"true")
            self.assertEqual(self.headers["Cache-Control"], "no-store")
        with closing(sqlite3.connect(self.site.DB)) as db:
            self.assertEqual(db.execute("SELECT email, company, job_title, industry FROM waitlist").fetchall(), [("a@example.com","Northbank","Director","Education")])
        self.assertEqual(self.request("/pilot"), 404)

    def test_validation(self):
        for body in (b'{}', b'[]', b'{"email":5}', b'{"email":"bad@localhost"}',
                     b'{"email":"a..b@example.com"}', b'{"email":"a@example.com","name":"A"}'):
            self.assertEqual(self.request(body=body), 400)
        self.assertEqual(self.request(body=b" " * 2049), 413)
        self.assertEqual(self.request(CONTENT_TYPE="text/plain"), 415)
        self.assertEqual(self.request(HTTP_SEC_FETCH_SITE="cross-site"), 403)

    def test_profile_validation(self):
        for fields in (dict(email="bad@localhost"), dict(company="  "), dict(company="a"*121),
                       dict(job_title=None), dict(industry="line\nbreak"), dict(extra=1)):
            self.assertEqual(self.request(body=registration(**fields)), 400)

    def test_upgrade(self):
        with tempfile.TemporaryDirectory() as directory, patch.dict(os.environ, VISOR_DATA_DIR=directory):
            with closing(sqlite3.connect(Path(directory)/"waitlist.sqlite3")) as db:
                db.executescript("CREATE TABLE waitlist(email TEXT PRIMARY KEY,joined_at TEXT);"
                                 "INSERT INTO waitlist VALUES ('old@example.com','2026-01-01');")
                self.site.__spec__.loader.exec_module(importlib.util.module_from_spec(self.site.__spec__))
                self.assertEqual(db.execute("SELECT email,joined_at,company FROM waitlist").fetchone(),
                                 ("old@example.com","2026-01-01",None))

    def test_limit_recovers(self):
        with patch.object(self.site, "monotonic", return_value=100) as clock:
            for _ in range(10):
                self.assertEqual(self.request(body=b"{}"), 400)
            self.assertEqual(self.request("/signup"), 429)
            self.assertEqual(self.headers["Retry-After"], "6")
            clock.return_value += 6
            self.assertEqual(self.request(body=b"{}"), 400)
