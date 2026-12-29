"""tests/open_every_page.mjs opens the pages after a publish. It must find the pages, and must not call a broken one fine."""

from __future__ import annotations

import functools
import shutil
import subprocess
import threading
from http.server import ThreadingHTTPServer
from pathlib import Path

import pytest

from test_portal_layout import Quiet

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "tests" / "open_every_page.mjs"
NODE = shutil.which("node")
pytestmark = pytest.mark.skipif(NODE is None, reason="node is needed")


def run(*arguments: str) -> subprocess.CompletedProcess:
    return subprocess.run([NODE, str(SCRIPT), *arguments], capture_output=True, text=True, timeout=170)


def test_the_addresses_come_from_the_page_itself():
    pages = run("--list").stdout.split("\n")
    assert len(pages) > 50 and {"", "kommune", "arbeidsbenk/innbygger", "simnorge/gulvet"} <= set(pages)


def test_a_page_that_throws_or_says_it_failed_is_reported(tmp_path):
    if subprocess.run([NODE, "-e", "require('playwright')"], cwd=SCRIPT.parent, capture_output=True).returncode:
        pytest.skip("Playwright is not here")
    (tmp_path / "index.html").write_text("""<!DOCTYPE html><meta charset="utf-8"><main id="view"></main><script>
      const at = location.hash.slice(1), said = { kommune: "Det gikk ikke", simnorge: "Vi fikk ikke hentet siden" }[at] || "En side";
      document.getElementById("view").append(Object.assign(document.createElement("h1"), { textContent: said }));
      if (at === "arbeidsbenk/innbygger") throw new Error("no recipients");
    </script>""", encoding="utf-8")
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(tmp_path)))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    try:
        done = run(f"http://127.0.0.1:{server.server_port}/")
    finally:
        server.shutdown()
        server.server_close()
    assert done.returncode == 1 and "3 failed" in done.stdout, done.stdout + done.stderr
    for page, words in (("#kommune\n", "Det gikk ikke"), ("#simnorge\n", "Vi fikk ikke hentet siden"), ("#arbeidsbenk/innbygger\n", "no recipients")):
        assert page in done.stdout and words in done.stdout
