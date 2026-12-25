#!/usr/bin/env python3
"""Serves the dashboard uncached, passing /ha/api/... GET requests on to Home Assistant so REST calls need no CORS setup."""

import re
import sys
import time
import urllib.error
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HA_URL = re.search(
    r'"home-assistant-url":\s*"([^"]+)"',
    (ROOT / "settings.js").read_text(encoding="utf-8"),
)[1]

VERSION = str(time.time_ns()).encode()


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=ROOT)

    def do_GET(self):
        if self.path.startswith("/ha/api/"):
            self.proxy()
        elif self.path == "/version":
            self.reply(200, "text/plain", VERSION)
        else:
            super().do_GET()

    def end_headers(self):
        self.send_header("Cache-Control", "no-cache, no-store, must-revalidate")
        super().end_headers()

    def proxy(self):
        request = urllib.request.Request(HA_URL + self.path.removeprefix("/ha"))
        if token := self.headers["Authorization"]:
            request.add_header("Authorization", token)
        try:
            response = urllib.request.urlopen(request, timeout=20)
        except urllib.error.HTTPError as error:
            response = error
        except OSError:
            self.send_error(502, "Home Assistant unreachable")
            return
        with response:
            self.reply(
                response.status, response.headers["Content-Type"], response.read()
            )

    def reply(self, status, content_type, body):
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
print(f"Dashboard on http://localhost:{port}", flush=True)
ThreadingHTTPServer(("", port), Handler).serve_forever()
