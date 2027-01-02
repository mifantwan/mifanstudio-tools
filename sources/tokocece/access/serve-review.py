"""Loopback static origin for the Toko Cece review tunnel."""

from collections import OrderedDict
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from time import monotonic

HOST = "ui-preview.tokocece.com"
PORT = 8082
ROOT = Path.cwd()

# Match the release page budget. Only the tunnel connects to this loopback port.
RATE = 8
BURST = 30
visitors = OrderedDict()
lock = Lock()


def allow_page(visitor):
    with lock:
        now = monotonic()
        credit, previous = visitors.pop(visitor, (BURST, now))
        credit = min(BURST, credit + (now - previous) * RATE)
        allowed = credit >= 1
        visitors[visitor] = (credit - int(allowed), now)
        if len(visitors) > 4096:
            visitors.popitem(last=False)
        return allowed


class ReviewHandler(SimpleHTTPRequestHandler):
    timeout = 20

    def end_headers(self):
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("X-Robots-Tag", "noindex, nofollow, noarchive")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Content-Security-Policy", "frame-ancestors 'self'")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def send_response(self, code, message=None):
        super().send_response(code, message)
        if code == 200 and getattr(self, "is_page", False):
            self.send_header("Content-Disposition", "inline")
            self.send_header("Vary", "Sec-Fetch-Mode, Sec-Fetch-Dest, Accept")
        if code == 429:
            self.send_header("Retry-After", "1")

    def send_head(self):
        host = self.headers.get("Host", "").lower()
        local = host == f"127.0.0.1:{PORT}" and not self.headers.get("Cf-Ray")
        if not local and host not in {HOST, HOST + ":443"}:
            self.send_error(421)
            return
        path = Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(self.directory) or path.name in {"manifest.json", "entrypoints.json"}:
            self.send_error(404)
            return
        self.is_page = path.suffix == ".html" or (path / "index.html").is_file()
        if self.is_page and self.command == "GET":
            # Fetch Metadata distinguishes a page visit from a download in modern
            # browsers. It is a deterrent, not authentication.
            if (
                self.headers.get("Sec-Fetch-Mode") != "navigate"
                or self.headers.get("Sec-Fetch-Dest") not in {"document", "iframe", "frame"}
                or "text/html" not in self.headers.get("Accept", "").lower()
            ):
                self.send_error(403, "Open the review link in a browser")
                return
            if not allow_page(self.headers.get("Cf-Connecting-IP", self.client_address[0])):
                self.send_error(429)
                return
        return super().send_head()

    def log_request(self, code="-", size="-"):
        # Keep demo account details and query strings out of the journal.
        if int(code) >= 400:
            self.log_message("%s %s", self.command, code)


if __name__ == "__main__":
    if not (ROOT / "docs/index.html").is_file():
        raise SystemExit("Run from the static review root")
    with ThreadingHTTPServer(("127.0.0.1", PORT), ReviewHandler) as server:
        server.serve_forever()
