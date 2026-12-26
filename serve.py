#!/usr/bin/env python3
"""Serves the dashboard built into dist/ with its private files, passing /ha/api/... GET requests on to Home Assistant
so REST calls need no CORS setup, and favourite photos from Immich so its API key stays out of the browser."""

import json
import os
import posixpath
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent
HA_URL = re.search(
    r'"home-assistant-url":\s*"([^"]+)"',
    (ROOT / "settings.js").read_text(encoding="utf-8"),
)[1].rstrip("/")
IMMICH_API_KEY = os.environ.get("IMMICH_API_KEY")
IMMICH_URL = os.environ.get("IMMICH_URL", "").rstrip("/")

# Private or mounted files, served from beside this script; everything else is in dist/.
UNBUNDLED = ("/memories/", "/people/")
VERSION = str(time.time_ns()).encode()


def clean_path(path):
    return posixpath.normpath(
        urllib.parse.unquote(path.split("#", 1)[0].split("?", 1)[0])
    )


class Handler(SimpleHTTPRequestHandler):
    favourites = (0, b"")  # Immich's favourite photos, and when to ask again

    def do_GET(self):
        if self.path.startswith("/ha/api/"):
            self.proxy()
        elif self.path == "/immich/memories":
            self.memories()
        elif photo := re.fullmatch(r"/immich/photos/([0-9a-f-]{36})", self.path):
            if reply := self.immich(f"/api/assets/{photo[1]}/thumbnail?size=preview"):
                self.reply(*reply)
        elif self.path == "/version":
            self.reply(200, "text/plain", VERSION)
        else:
            super().do_GET()

    def end_headers(self):
        # Built files have a hash of their contents in their names.
        built = (
            clean_path(getattr(self, "path", "")).startswith("/assets/")
            and getattr(self, "status", 500) < 400
        )
        self.send_header(
            "Cache-Control",
            "public, max-age=31536000, immutable" if built else "no-store",
        )
        super().end_headers()

    def fetch(self, name, request):
        """The upstream's (status, content type, body), or None once an error has been sent."""
        try:
            response = urllib.request.urlopen(request, timeout=20)
        except urllib.error.HTTPError as error:
            response = error
        except OSError:
            self.send_error(502, f"{name} unreachable")
            return None
        with response:
            return response.status, response.headers["Content-Type"], response.read()

    def immich(self, path, search=None):
        """Immich's reply, as fetch() returns it."""
        if not (IMMICH_API_KEY and IMMICH_URL):
            self.send_error(503, "IMMICH_API_KEY and IMMICH_URL are not set")
            return None
        request = urllib.request.Request(
            IMMICH_URL + path,
            data=search and json.dumps(search).encode(),
            headers={"Content-Type": "application/json", "x-api-key": IMMICH_API_KEY},
        )
        return self.fetch("Immich", request)

    def memories(self):
        """Every favourite photo as {file, date, caption}, asking Immich at most every five minutes."""
        expires, body = Handler.favourites
        if time.monotonic() < expires:
            self.reply(200, "application/json", body)
            return
        search = {
            "filter": {
                "isFavorite": {"eq": True},
                "trashedAt": {"eq": None},
                "type": {"eq": "IMAGE"},
                "visibility": {"eq": "timeline"},
            },
            "size": 1000,
            "withExif": True,
        }
        photos = []
        while True:
            if not (reply := self.immich("/api/search/metadata", search)):
                return
            status, content_type, body = reply
            if status != 200:
                self.reply(status, content_type, body)
                return
            found = json.loads(body)["assets"]
            photos += [
                {
                    "file": f"/immich/photos/{photo['id']}",
                    "date": photo["localDateTime"][:10],
                    "caption": (exif := photo.get("exifInfo") or {}).get("description")
                    or exif.get("city"),
                }
                for photo in found["items"]
            ]
            if not (cursor := found["nextCursor"]):
                break
            search["cursor"] = cursor
        body = json.dumps(photos).encode()
        Handler.favourites = (time.monotonic() + 300, body)
        self.reply(200, "application/json", body)

    def proxy(self):
        request = urllib.request.Request(HA_URL + self.path.removeprefix("/ha"))
        if token := self.headers["Authorization"]:
            request.add_header("Authorization", token)
        if reply := self.fetch("Home Assistant", request):
            self.reply(*reply)

    def reply(self, status, content_type, body):
        self.send_response(status)
        if content_type:
            self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_response(self, code, message=None):
        self.status = code
        super().send_response(code, message)

    def translate_path(self, path):
        norm = clean_path(path)
        unbundled = norm == "/settings.js" or norm.startswith(UNBUNDLED)
        self.directory = str(ROOT if unbundled else ROOT / "dist")
        return super().translate_path(path)


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8080
print(f"Dashboard on http://localhost:{port}", flush=True)
ThreadingHTTPServer(("", port), Handler).serve_forever()
