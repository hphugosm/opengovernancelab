"""The journey (reise.js, reise-rom.js): what a paragraph points at is read out of its words, and every type gets its place around a node."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import pytest

from node_script import run_node

SRC = Path(__file__).resolve().parents[1] / "site" / "tvilling" / "src"


def _part(name: str, start: str, end: str) -> str:
    text = (SRC / name).read_text("utf-8")
    return text[text.index(start): text.index(end, text.index(start))]


def _run(program: str) -> object:
    if not shutil.which("node"):
        pytest.skip("no node")
    done = run_node(program, timeout=30)
    assert done.returncode == 0, done.stderr[-800:]
    return json.loads(done.stdout)


def test_the_paragraphs_a_paragraph_names_are_found_in_the_right_law():
    """Its own law when no other is named, the named one when only one law has the name, and none when more than one has it or it is not here."""
    program = """
const DATA = {docs: [["Barnehageloven – bhl", 0], ["Opplæringslova", 0], ["Tvillingloven", 0], ["Tvillingloven", 0]]}, RDOC = new Map(), lawN2 = (n) => n.split(" – ")[0];
""" + _part("reise.js", "let RNAME = null;", "const secAt") + """
const said = (text) => { RDOC.set(0, {s: [["1", "", text]]}); return refsOf(0, 0).map((r) => r.join(":")); };
console.log(JSON.stringify([
  said("Se § 10 og § 17 a. "), said("jf. opplæringslova § 4-7."), said("etter tvillingloven § 3."), said("etter ukjentloven § 3."), said("etter § 5 i forskriften om noe."), said("etter § 6 i loven her."),
  said("lov 29. november 1996 nr. 68 om skatt til Svalbard § 3-2 fjerde ledd."), said("jf. opplæringslova § 4-7 og § 5-1. Se også § 8."), said("etter ukjentloven § 3 og § 4.")]));"""
    assert _run(program) == [["0:10", "0:17a"], ["1:4-7"], [], [], [], ["0:6"], [], ["1:4-7", "1:5-1", "0:8"], []]


def test_every_type_has_a_place_around_a_node_and_the_next_page_shows_others():
    program = """
const RTK = ["law", "svc", "kom"], RV = {page: 0}, nodeT = (id) => ({l: "law", s: "svc", k: "kom"})[id[0]];
""" + _part("reise-rom.js", "const groupT =", "/* From outside") + """
const L = [...Array(50)].map((_, i) => ({id: "l" + i})).concat([{id: "s0"}], [...Array(9)].map((_, i) => ({id: "k" + i})));
const a = mixT(L, 10, 3).map((x) => x.id); RV.page = 1;
const b = mixT(L, 10, 3).map((x) => x.id);
console.log(JSON.stringify([a.length, [..."lsk"].map((t) => a.some((x) => x[0] === t)), b.some((x) => x[0] === "l" && a.includes(x))]));"""
    assert _run(program) == [10, [True, True, True], False]


def test_the_journey_is_a_choice_on_every_surface_with_rows_and_marks_what_ai_tied():
    pictures = (SRC / "flere-bilder.js").read_text("utf-8")
    assert 'if (u.id !== "simnorge") u.views.push(["Reisen", "reise", ""]);' in pictures
    rooms = (SRC / "reise-rom.js").read_text("utf-8")
    assert '"KI har koblet tjenester og lover" : "Stiplet: KI har koblet dem"' in rooms and "x.way ? [2, 6] : x.ki ? [7, 5] : []" in rooms
