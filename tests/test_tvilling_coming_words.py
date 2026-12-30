"""Each kind of coming change has its own words on /tvilling/ (issue #1384). The kinds are those of "Coming changes" in the contract."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import pytest

from node_script import run_node
from ogl_publish.steps.comingchanges import CHANGES

SRC = Path(__file__).resolve().parents[1] / "site" / "tvilling" / "src"


def _comes(rows: list[list[str]]) -> list[str]:
    """The page's own words for rows with these kinds, run in Node."""
    if not shutil.which("node"):
        pytest.skip("no node")
    code = (SRC / "flater.js").read_text("utf-8")
    words = code[code.index("const COMES = {") : code.index("function surfaces()")]
    done = run_node(f"{words}console.log(JSON.stringify({json.dumps(rows)}.map(comes)))")
    assert done.returncode == 0, done.stderr
    return json.loads(done.stdout)


def test_each_kind_alone_has_its_own_word():
    said = dict(zip(CHANGES, _comes([[kind] for kind in CHANGES])))
    assert said == {
        "change": "Vedtatt endring",
        "add": "Nytt legges til",
        "repeal": "Oppheves",
        "heading": "Ny overskrift",
        "starts": "Begynner å gjelde",
        "starts_in_part": "Flere deler begynner å gjelde",
        "ends": "Slutter å gjelde",
        "amending_act": "Endrer andre lover eller forskrifter",
    }


def test_a_row_with_several_kinds_is_not_told_as_one_of_them_and_a_repeal_is_still_said():
    assert _comes([["change", "repeal"], ["add", "change", "heading", "repeal"], ["add", "change"], ["change", "heading"]]) == [
        "Vedtatt endring, noe oppheves",
        "Vedtatt endring, noe oppheves",
        "Vedtatt endring",
        "Vedtatt endring",
    ]


def test_the_list_and_the_window_of_a_law_use_these_words():
    assert "comes(c[3])," in (SRC / "flater.js").read_text("utf-8")
    window = (SRC / "vindu-innhold.js").read_text("utf-8")
    assert '(COMES[c[1]] || "Endres")' in window and "repealed:" not in window
