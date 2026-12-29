"""The owner on 29 December 2026: every surface lands on the picture that serves what it is for, and the table under it shows the same."""

from __future__ import annotations

import re
from pathlib import Path

SRC = Path(__file__).resolve().parents[1] / "site" / "tvilling" / "src"


def _file(name: str) -> str:
    return (SRC / name).read_text("utf-8")


def _landing(surface: str) -> str:
    """The first question of a surface, which is the one it opens with."""
    code = _file("sporsmal.js")
    start = re.search(rf"^  {surface}: \[$", code, re.M).end()
    return code[start: code.index("\n    },", start)]


def test_one_who_comes_from_another_surface_gets_the_picture_of_this_one():
    code = _file("tilstand.js")
    opened = code[code.index("function open(id, clean)"): code.index("function rail()")]
    assert "lands = !clean && open.seen && open.at !== A.id && !putView.hold && !open.keep;" in opened, "a saved or shared view, and a reload, keep what was there"
    assert "let k = clean || lands ? null : was;" in opened
    narrowed = code[code.index("function narrow("): code.index("function sorted()")]
    assert re.search(r"^  wake\(\);", narrowed, re.M), "else the journey stays on top of the next surface"


def test_the_first_column_the_table_is_sorted_by_is_what_the_picture_shows():
    shown = {"kommune": ("Kart", "80+ i 2026"), "tjenester": ("Tusen mennesker", "Regler"), "lover": ("Rommene", "Står under"), "lovendringer": ("Departement", "Dag"), "skjemaer": ("Tid", "Timer i året"),
             "departement": ("Penger", "Budsjett {Y}")}
    for surface, (view, sort) in shown.items():
        first = _landing(surface)
        assert f'view: "{view}"' in first and f'sort: "{sort}"' in first, surface
        assert "cols: [" not in first or f'"{sort}"' in first[first.index("cols: ["):], f"{surface}: the column it is sorted by is shown"
    assert "sel && sel.q ? sel : vis[0]," in _file("flere-valg.js"), "Lovlab opens the rule that stands first in the table"


def test_the_heading_over_the_people_has_its_width_when_the_page_opens_there():
    """Services open on "Tusen mennesker", before the picture has a size: a width reckoned from the picture was nought then, and the heading a narrow column."""
    code = _file("tidslinje.js")
    assert '"max(160px, 100% - "' in code and "W - $(\"views\")" not in code


def test_every_row_in_lovlab_with_what_ai_thinks_says_that_nobody_has_checked_it():
    assert """cut(r.eff, 120) + (/KI mener/.test(r.eff) ? " Ikke validert." : "")""" in _file("strommer.js")
