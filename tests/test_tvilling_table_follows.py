"""The owner on 29 December 2026: details open in the standard panel at the right, with more in a window, and the table under the picture follows what is pressed in it."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import pytest

from node_script import run_node

SRC = Path(__file__).resolve().parents[1] / "site" / "tvilling" / "src"

# The page round the file, as small as it can be: 200 rows, of which every fourth belongs to one ministry
FRAME = """
let sel = null, shown = 60, tables = 0, pilled = 0, RV = { direct: [] };
const rows = { scrollTop: 0, clientHeight: 200,
  querySelector: () => ({ offsetHeight: 46 }),
  querySelectorAll: () => tabRows().slice(0, shown).map((r, i) => ({ offsetTop: 46 + i * 46, offsetHeight: 46, dataset: { id: r.id }, classList: { toggle: (c, on) => (r.on = on) } })) };
const $ = () => rows, S = { view: 0 }, FOLK = null,
  A = { id: "lover", rows: Array.from({ length: 200 }, (_, i) => ({ id: "d" + i, name: "Lov " + i, dep: i %% 4 })) },
  depName = (d) => "Departement " + d, specOf = (r) => (r.t ? r : { t: "law", k: r.id }), nodeId = (r) => r.id, nodeN = (id) => "Navn " + id;
let vis = [...A.rows];
const table = () => (tables++, A.rows.forEach((r) => (r.on = false))), pills = () => pilled++;
%s
const say = [], look = (w) => say.push([w, tabRows().length, pkNow()?.w || null, A.rows.filter((r) => r.on).map((r) => r.id).join(), shown > 60, rows.scrollTop > 0]);
%s
console.log(JSON.stringify(say));
"""


def _follow(steps: str) -> list:
    if not shutil.which("node"):
        pytest.skip("node is not here")
    done = run_node(FRAME % ((SRC / "bilde-tabell.js").read_text("utf-8"), steps))
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


def test_a_ministry_in_the_picture_leaves_its_own_rows_and_the_other_rows_come_back():
    got = _follow("""
pkFrom({ id: "st2", ghost: 1, dep: 2 }); look("one");
vis = vis.filter((r) => +r.id.slice(1) < 100); look("filtered");
pkOff(); look("off");
pkFrom({ id: "st2", ghost: 1, dep: 2 }); S.view = 1; look("another picture");
pkFrom({ id: "st9", ghost: 1, dep: 9 }); look("a ministry with no row here");
""")
    assert [x[:3] for x in got] == [["one", 50, "Departement 2"], ["filtered", 25, "Departement 2"], ["off", 100, None], ["another picture", 100, None], ["a ministry with no row here", 100, None]]


def test_a_row_far_down_is_drawn_marked_and_brought_into_view():
    got = _follow("""
sel = A.rows[150]; seeRow(sel); look("chosen");
rows.scrollTop = 0; shown = 60; sel = null;
pkFrom({ id: "w", ghost: 1, win: { t: "law", k: "d120" } }); look("a law that opens a window");
""")
    assert got == [["chosen", 200, None, "d150", True, True], ["a law that opens a window", 200, None, "d120", True, True]]


def test_a_row_that_is_already_seen_does_not_move_the_table():
    assert _follow("sel = A.rows[1]; seeRow(sel); look('near');") == [["near", 200, None, "d1", False, False]]


def test_the_journey_is_followed_too():
    got = _follow("""
pkNode("d3"); look("a node that is a row");
RV.direct = [{ id: "d5" }, { id: "d6" }, { id: "x1" }]; pkNode("s1"); look("a node that is not");
pkNode(null); look("outside");
""")
    assert [x[:4] for x in got] == [["a node that is a row", 200, None, "d3"], ["a node that is not", 2, "Navn s1", ""], ["outside", 200, None, ""]]


def test_every_choice_goes_through_it():
    code = {n: (SRC / n).read_text("utf-8") for n in ("detaljer.js", "pyramide.js", "reise-rom.js", "tabell.js", "livskvalitet.js")}
    assert code["detaljer.js"].count("if (sel) seeRow(sel);") == 2, "both ways a row is chosen"
    assert "pkFrom(r);" in code["pyramide.js"] and "if (!stay) pkNode(RV.id);" in code["reise-rom.js"]
    drawn = code["tabell.js"][code["tabell.js"].index("function table()"): code["tabell.js"].index("/* ---- one column's menu")]
    assert "T = tabRows()," in drawn and " vis" not in drawn, "the table draws the rows that belong to the choice"
    assert '"Fra bildet: "' in code["tabell.js"], "the reader sees why there are fewer rows"


def test_the_quality_of_life_uses_the_standard_panel_and_a_window():
    code = (SRC / "livskvalitet.js").read_text("utf-8")
    pick = code[code.index("function lkPick("): code.index("function lkTable(")]
    assert 'pickLag({ k: "qol"' in pick and "pkSet(" in pick and "lkEvents(g, s)" in pick
    assert 'openWin({ t: "qol", g, s })' in code and '"Se alle detaljer"' in code
    assert "lkSide(o)" in (SRC / "kart-lag.js").read_text("utf-8")
    assert "async qol(x)" in (SRC / "vindu-innhold.js").read_text("utf-8")
