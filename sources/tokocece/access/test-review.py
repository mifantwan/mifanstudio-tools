"""Check the UI review origin on a temporary local port with sample files."""

import http.client
import importlib.util
import tempfile
import threading
import unittest
from functools import partial
from http.server import ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch


class ReviewTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        (root / "docs").mkdir()
        (root / "docs/index.html").write_text("library")
        (root / "index.html").write_text("store")
        (root / "app.js").write_text("script")
        spec = importlib.util.spec_from_file_location("review", Path(__file__).with_name("serve-review.py"))
        self.review = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(self.review)
        handler = self.review.ReviewHandler
        handler.log_request = lambda *args: None
        self.server = ThreadingHTTPServer(("127.0.0.1", 0), partial(handler, directory=root))
        self.addCleanup(self.server.server_close)
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        self.addCleanup(self.server.shutdown)
        self.navigation = {
            "Sec-Fetch-Mode": "navigate",
            "Sec-Fetch-Dest": "document",
            "Accept": "text/html,application/xhtml+xml",
        }

    def request(self, path, headers=None, method="GET"):
        conn = http.client.HTTPConnection(*self.server.server_address, timeout=3)
        try:
            conn.request(method, path, headers={"Host": "ui-preview.tokocece.com", **(headers or {})})
            response = conn.getresponse()
            return response.status, response.headers, response.read()
        finally:
            conn.close()

    def test_page_and_asset_requests(self):
        for path in ["/", "/index.html?test=1", "/docs/", "/docs/index%2ehtml"]:
            self.assertEqual(self.request(path)[0], 403)
            status, headers, _ = self.request(path, self.navigation)
            self.assertEqual(status, 200)
            self.assertEqual(headers["Content-Disposition"], "inline")
            self.assertIn("no-store", headers["Cache-Control"])
        for key, value in [("Sec-Fetch-Mode", "cors"), ("Sec-Fetch-Dest", "empty"), ("Accept", "*/*")]:
            self.assertEqual(self.request("/", {**self.navigation, key: value})[0], 403)
        self.assertEqual(self.request("/app.js")[2], b"script")
        self.assertEqual(self.request("/", method="HEAD")[2], b"")
        self.assertEqual(self.request("/", {"Host": "other.example"})[0], 421)

    def test_burst_is_per_visitor_and_recovers(self):
        with patch.object(self.review, "monotonic", return_value=0):
            for _ in range(self.review.BURST):
                self.assertEqual(self.request("/", self.navigation)[0], 200)
            status, headers, _ = self.request("/", self.navigation)
            self.assertEqual(status, 429)
            self.assertEqual(headers["Retry-After"], "1")
            other = {**self.navigation, "Cf-Connecting-IP": "192.0.2.1"}
            self.assertEqual(self.request("/", other)[0], 200)
            self.assertEqual(self.request("/app.js")[0], 200)
        self.assertEqual(self.request("/", self.navigation)[0], 200)


if __name__ == "__main__":
    unittest.main()
