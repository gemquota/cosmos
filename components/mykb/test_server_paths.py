"""Regression tests: MyKB loopback default + canonical path containment."""
import importlib.util
import os
import sys
import tempfile
import unittest
from pathlib import Path

HERE = Path(__file__).resolve().parent


def load_server():
    argv, sys.argv = sys.argv, ["server.py"]
    try:
        spec = importlib.util.spec_from_file_location("mykb_server", HERE / "server.py")
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    finally:
        sys.argv = argv


server = load_server()


class ContainmentTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.base = Path(self.tmp.name) / "kb"
        (self.base / "sub").mkdir(parents=True)
        (self.base / "sub" / "note.md").write_text("hi")
        sibling = Path(self.tmp.name) / "kb-evil"
        sibling.mkdir()
        (sibling / "secret.md").write_text("secret")
        self.outside = Path(self.tmp.name) / "outside.md"
        self.outside.write_text("outside")
        os.symlink(self.outside, self.base / "link.md")

    def tearDown(self):
        self.tmp.cleanup()

    def test_inside_ok(self):
        got = server.resolve_contained_path(str(self.base), "sub/note.md")
        self.assertEqual(got, os.path.realpath(self.base / "sub" / "note.md"))

    def test_traversal_blocked(self):
        self.assertIsNone(server.resolve_contained_path(str(self.base), "../outside.md"))

    def test_sibling_prefix_blocked(self):
        self.assertIsNone(
            server.resolve_contained_path(str(self.base), "../kb-evil/secret.md"))

    def test_symlink_escape_blocked(self):
        self.assertIsNone(server.resolve_contained_path(str(self.base), "link.md"))

    def test_safe_md_path_symlink_escape_blocked(self):
        old = server.DIR
        server.DIR = str(self.base)
        try:
            handler = object.__new__(server.Handler)
            self.assertIsNone(handler._safe_md_path("link.md"))
            self.assertIsNotNone(handler._safe_md_path("sub/note.md"))
            self.assertEqual(
                handler.translate_path("/../outside.md"),
                os.path.join(str(self.base), ".path-traversal-blocked"))
        finally:
            server.DIR = old

    def test_loopback_by_default(self):
        if "MYKB_HOST" not in os.environ:
            self.assertEqual(server.HOST, "127.0.0.1")


if __name__ == "__main__":
    unittest.main()
