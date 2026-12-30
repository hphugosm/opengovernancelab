"""Large files of the export, also in smaller parts with an index (issue #1332).

Some assistants and fetch tools cut off or refuse a file of more than about a megabyte. For the files named in ``SPLIT``
the export writes, beside the whole file, which stays as it is, a folder with one file per group of rows and
``index.json``, which names the parts. A part is no larger than ``PART_BYTES`` unless one row is larger alone; a
group too large for one part is cut in several, ``<group>-1.json``, ``<group>-2.json`` and on.

Every row stands in exactly one part, as it stands in the whole file, and keeps the whole file's order within its part.
Each part and the index carry the sources of the rows with their dates, as ``build.json`` has them.
"""

from __future__ import annotations

import hashlib
import json
import re
from collections.abc import Callable, Iterable, Mapping, Sequence
from typing import Any

PART_BYTES = 500_000
INDEX = "index.json"
_SLUG = re.compile(r"[a-z0-9][a-z0-9-]*")


def _slug(name: str) -> str:
    """A name as part of a file name. For a body's name it is what plainpages.body_slug makes for les/mulige-feil-<body>.html."""
    return re.sub(r"[^a-z0-9]+", "-", name.lower().translate(str.maketrans({"æ": "ae", "ø": "o", "å": "a"}))).strip("-")


def _first_body(row: Mapping[str, Any]) -> str | None:
    return row["responsible"][0] if row.get("responsible") else None


def _kind_of_document(row: Mapping[str, Any]) -> str | None:
    return {"law": "lover", "forskrift": "forskrifter"}.get(row.get("document_kind") or "", row.get("document_kind"))


# The whole file, the folder of its parts, what makes a group, and how the index says it.
SPLIT: dict[str, tuple[str, Callable[[Mapping[str, Any]], str | None], str]] = {
    "data/rule_faults.json": ("data/rule_faults/", _first_body,
                              "the first body in responsible: a row that names more than one body stands in the part of the first only"),
    "data/outdated_references.json": ("data/outdated_references/", _kind_of_document,
                                      "the kind of the document the reference stands in: lover (laws) or forskrifter (regulations)"),
}
FOLDERS = tuple(folder for folder, _, _ in SPLIT.values())
NO_GROUP = "uten-gruppe"  # a row the group cannot be read from; none is guessed


def _text(value: Any) -> str:
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(",", ":"))


def in_parts(whole: str, rows: Sequence[Mapping[str, Any]], sources: Sequence[Mapping[str, Any]]) -> tuple[dict[str, Any], dict[str, str]]:
    """What ``index.json`` says, and the text of each part by its name, for the rows of ``whole``, which is one of ``SPLIT``.

    The parts follow the order in which their groups first stand in the whole file. Two groups with the same file name are a ValueError."""
    folder, group_of, split_by = SPLIT[whole]
    groups: dict[str | None, list[Mapping[str, Any]]] = {}
    for row in rows:
        groups.setdefault(group_of(row), []).append(row)
    stems: dict[str, str | None] = {}
    for group in groups:
        stem = NO_GROUP if group is None else _slug(group)
        if not _SLUG.fullmatch(stem) or stems.setdefault(stem, group) != group:
            raise ValueError(f"{whole}: the group {group!r} cannot have a file of its own ({stem!r})")
    named = {group: stem for stem, group in stems.items()}
    listed, texts = [], {}
    for group, members in groups.items():
        cuts = list(_cut(members, group, whole, sources))
        for number, part in enumerate(cuts, 1):
            name = f"{folder}{named[group]}" + (f"-{number}" if len(cuts) > 1 else "") + ".json"
            text = _text({"whole": whole, "group": group, "part": number, "parts_of_group": len(cuts), "rows": part, "sources": list(sources)})
            data = text.encode("utf-8")
            texts[name] = text
            listed.append({"file": name, "group": group, "part": number, "rows": len(part), "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest()})
    index = {"whole": whole, "rows": len(rows), "split_by": split_by, "part_bytes": PART_BYTES, "sources": list(sources), "parts": listed}
    return index, texts


def _cut(members: list[Mapping[str, Any]], group: str | None, whole: str, sources: Sequence[Mapping[str, Any]]) -> Iterable[list[Mapping[str, Any]]]:
    """The rows of one group in parts of at most ``PART_BYTES``, with all that stands around the rows counted."""
    frame = len(_text({"whole": whole, "group": group, "part": 99, "parts_of_group": 99, "rows": [], "sources": list(sources)}).encode("utf-8"))
    part: list[Mapping[str, Any]] = []
    size = frame
    for row in members:
        more = len(_text(row).encode("utf-8")) + 1  # and the comma after it
        if part and size + more > PART_BYTES:
            yield part
            part, size = [], frame
        part.append(row)
        size += more
    if part:
        yield part


def joined(index: Mapping[str, Any], read: Callable[[str], bytes]) -> list[Any]:
    """The rows of every part the index names, in its order. A part that is not the one the index names is a ValueError."""
    rows: list[Any] = []
    folder = SPLIT[index["whole"]][0]
    for said in index["parts"]:
        if not said["file"].startswith(folder) or "/" in said["file"].removeprefix(folder):
            raise ValueError(f"{said['file']!r} is not a part of {index['whole']}")
        data = read(said["file"])
        if len(data) != said["bytes"] or hashlib.sha256(data).hexdigest() != said["sha256"]:
            raise ValueError(f"{said['file']} is not the part the index names")
        part = json.loads(data)
        if part["whole"] != index["whole"] or part["group"] != said["group"] or len(part["rows"]) != said["rows"]:
            raise ValueError(f"{said['file']} does not say what the index says of it")
        rows += part["rows"]
    if len(rows) != index["rows"]:
        raise ValueError(f"the parts of {index['whole']} hold {len(rows)} rows, and the index says {index['rows']}")
    return rows


def same_rows(whole: Iterable[Any], parts: Iterable[Any]) -> bool:
    """Whether the parts hold the rows of the whole file, each as often, whatever the order."""
    return sorted(map(_text, whole)) == sorted(map(_text, parts))
