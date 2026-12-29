"""Before a folder is published: is every file that ``/tvilling/`` asks for there, or named as missing? ``scripts/check_export.py`` runs this."""

from __future__ import annotations

import fnmatch
import json
import re
from pathlib import Path
from typing import Any

from . import NEEDED, has_page, marks
from .common import MAX_FILE_BYTES
from .pack import FILES

ASKED = re.compile(r"""["'`]([\w./-]+\.json)["'`]""")  # "data.json"
ASKED_WITH_A_PART = re.compile(r"""["'`]([\w./-]+[-/])["'`] ?\+[^;\n]{1,60}?\+ ?["'`]\.json["'`]""")  # "t-" + n + ".json"
NOT_OURS = {"tests.json"}
REAL_BUILD = 1000  # laws and regulations


def _family(prefix: str, counties: set[str], win: dict[str, Any], kart: dict[str, Any]) -> set[str] | None:
    """Every name the page can make from a prefix, with what the files themselves say. None: this check does not know the prefix."""
    pictures = [n for n in [*(form["pv"] for form in win["forms"]), *(row[3] for service in win["tj"] for row in service["reg"])] if n is not None]
    parts = {
        "t-": lambda: set(win["shard"].values()), "skj-": lambda: {n // win["per"] for n in pictures}, "demo-": lambda: set(win["demo"]),
        "lok-": lambda: counties, "km-": lambda: counties, "krets-": lambda: counties, "lag-": lambda: {name[4:-5] for name in FILES if name.startswith("lag-")},
        "fare-": lambda: set(kart.get("files", ())), "../data/farekart/": lambda: set(kart.get("files", ())),
    }
    return {f"{prefix}{part}.json" for part in parts[prefix]()} if prefix in parts else None


def _is_real(dist: Path) -> bool:
    """A build made for a test has a few laws; the real one has thousands."""
    documents = dist / "data" / "documents.json"
    return documents.is_file() and len(json.loads(documents.read_text("utf-8"))) >= REAL_BUILD


def faults(dist: Path, site: Path) -> list[str]:
    """``site`` is ``site/tvilling``: while the page is not in the repository, there is nothing to look at."""
    folder = dist / "tvilling"
    if not has_page(site) and not folder.exists():
        return []
    if absent := [name for name in NEEDED if not (dist / "data" / name).is_file()]:
        if _is_real(dist):
            return [f"/tvilling/ has no page, since the build lacks {', '.join(absent)}"]
        if not folder.exists():
            return []
    try:
        page = (folder / "index.html").read_text("utf-8")
        read = lambda name: json.loads((folder / name).read_text("utf-8"))  # noqa: E731
        said, win, data = read("om.json"), read("win.json"), read("data.json")
        kart = read("map.json") if (folder / "map.json").is_file() else {}
    except (OSError, ValueError) as error:
        return [f"tvilling/ is not whole: {type(error).__name__}: {error}"]
    wanted = {name for name in ASKED.findall(page) if name not in NOT_OURS}
    out = [f"tvilling/{path.name} is {path.stat().st_size} bytes; the limit is {MAX_FILE_BYTES}" for path in sorted(folder.iterdir()) if path.stat().st_size > MAX_FILE_BYTES]
    counties = {row[0][:2] for row in data["kom"]["rows"]}
    for prefix in sorted(set(ASKED_WITH_A_PART.findall(page))):
        names = _family(prefix, counties, win, kart)
        if names is None:
            out.append(f"the page of /tvilling/ asks for files called {prefix}….json, and this check does not know which there should be")
        else:
            wanted |= names
    missing = [row["file"] for row in said["missing"] if row["file"]]
    for name in sorted(wanted):
        there, named = (folder / name).is_file(), any(fnmatch.fnmatch(name, pattern) for pattern in missing)
        if not there and not named:
            out.append(f"the page of /tvilling/ asks for {name}, which is not there, and om.json does not say so")
        if there and named:
            out.append(f"tvilling/om.json says that {name} is missing, and it is there")
    return out + marks.faults(dist / "data", said)
