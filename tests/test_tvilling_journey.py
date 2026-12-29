"""The journey (reise.js, reise-rom.js): what a paragraph points at is read out of its words, and every type gets its place around a node."""

from __future__ import annotations

import json
import shutil
from pathlib import Path

import pytest

from node_script import run_node

SRC = Path(__file__).resolve().parents[1] / "site" / "tvilling" / "src"


MIX_END = "\n/* ----"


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
""" + _part("reise-rom.js", "const groupT =", MIX_END) + """
const L = [...Array(50)].map((_, i) => ({id: "l" + i})).concat([{id: "s0"}], [...Array(9)].map((_, i) => ({id: "k" + i})));
const a = mixT(L, 10, 3).map((x) => x.id); RV.page = 1;
const b = mixT(L, 10, 3).map((x) => x.id);
console.log(JSON.stringify([a.length, [..."lsk"].map((t) => a.some((x) => x[0] === t)), b.some((x) => x[0] === "l" && a.includes(x))]));"""
    assert _run(program) == [10, [True, True, True], False]


def test_the_journey_is_a_choice_on_every_surface_with_rows_and_marks_what_ai_tied():
    pictures = (SRC / "flere-bilder.js").read_text("utf-8")
    assert 'if (u.id !== "simnorge") u.views.push(["Reisen", "reise", ""]);' in pictures
    rooms = (SRC / "reise-rom.js").read_text("utf-8")
    assert 'L.push("Stiplet: KI har koblet dem");' in rooms and "x.way ? [2, 7] : x.ki ? [9, 6] : []" in rooms and "hot.ki || hot.way ? [10, 6] : []" in rooms.replace("(hot.ki || hot.way)", "hot.ki || hot.way")
    assert '" KI har koblet dem. Ikke validert."' in rooms


def test_the_people_are_counted_by_part_of_life_and_a_group_nobody_can_part_is_left_out():
    people = (SRC / "reise-folk.js").read_text("utf-8")
    program = """
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), nf = String, RV = {yr: 0}, gone = async () => ({
  y: 2026, cuts: [0, 6, 16, 20, 40, 67, 80], m: [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6, 21]], k: [[1, 2, 3, 4, 5, 6, 7], [1, 2, 3, 4, 5, 6, 21]], lo: [], hi: []});
let getF = gone;
const FOLK = {all: [[2, 4, 6, 8, 10, 12, 14]], k: {}, s: [{id: "home", ages: [[0, 66, 30], [67, 79, 6], [80, null, 7]], rate: [1, 1, 1, 1, 1, .5, .5]}]}, getFolk = async () => {};
""" + people[: people.index("/* Four columns, one for each")] + """
readPeople().then(() => console.log(JSON.stringify([folkN(2026, ""), segN(6, 2026, ""), segN(6, 2027, ""), segN(6, 2026.5, ""), useN(FOLK.s[0], 2027, "", 6), useN(FOLK.s[0], 2026, "", 4), useN(FOLK.s[0], 2026, ""), FOLK.s[0].rest])));"""
    assert _run(program) == [56, 14, 42, 28, 21, 0, 43, [[0, 66]]]


def test_a_life_has_the_seven_events_of_digdir_and_more_and_each_says_what_one_needs():
    """Every event has three needs, a question and services by their own names, and stands once. Digdir's seven are marked as theirs."""
    events = _run((SRC / "liv-data.js").read_text("utf-8") + "\nconsole.log(JSON.stringify(LIV));")
    assert {e["id"] for e in events if e.get("d")} == {"syktbarn", "ny", "barn", "ledig", "firma", "lag", "dod"}
    assert len(events) == len({e["id"] for e in events}) == 28
    assert [e["a"] for e in events] == sorted(e["a"] for e in events)
    for e in events:
        assert len(e["b"]) == 3 and e["q"].endswith("?") and e["s"] and len(set(e["s"])) == len(e["s"]), e["id"]


def test_what_happens_in_a_life_is_counted_from_the_people_and_the_unknown_is_not_filled():
    """Births and deaths of a later year are read out of the projection, the others happen as often at each age as today, and what nobody has counted stays empty."""
    program = """
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), nf = String, FOLK = {s: [{id: "school", ages: [[6, 6, 10], [7, 15, 80]]}]}, useN = () => 90, WD = {}, ORG = {};
const year = (n, old) => Array.from({length: 106}, (_, a) => a === 0 ? n : a === 60 ? old : a === 61 ? old / 2 : a > 61 ? 0 : 100);
const LIFE = {y: 2026, pop: [year(50, 40), year(60, 40), year(90, 80), year(90, 80)], n: {fodt: 6, dod: 7, gift: 3}, birth: [], dead: [], move: [["20-24", 50]]};
""" + _part("liv.js", "/* ---- How many ---- */", "/* ---- Who one meets ---- */").replace("handsGrow = ", "handsGrow0 = ") + """
const E = [{by: "birth", n: "fodt"}, {by: "dead", n: "dod"}, {n: "gift"}, {by: "move", n: "flytt"}, {use: "school"}, {}];
console.log(JSON.stringify([E.map((e) => evN(e)), E.map((e) => evN(e, 2027)), evStay(E[4]), takt(525600 / 9)]));"""
    today, later, stay, beat = _run(program)
    assert today == [6, 7, 3, 50, 10, None]
    assert later == [9, 3.5, None, 50, 10, None]
    assert stay == 9 and beat == "én hvert 9. minutt"


def test_a_life_is_marked_as_thought_up_and_a_later_year_never_borrows_todays_count():
    code = (SRC / "liv.js").read_text("utf-8")
    assert "KI har diktet opp personen." in code and "Et tenkt menneske: " in (SRC / "liv-elv.js").read_text("utf-8")
    assert 'was = y === LIFE.y ? "" : ", i dag"' in code
    assert "på det meste, for ikke alle møter alle" in code and "Forslag fra KI. Loven må tillate at de deler." in code


def test_the_figures_on_the_square_are_the_whole_country():
    """Rounded one by one, the seven parts of life could be a figure or two more or fewer than the people there are. The numbers under them are of the same year."""
    program = _part("reise-folk.js", "const sharesOf = ", "function figuresAt(") + """
console.log(JSON.stringify([sharesOf([332, 630, 277, 1494, 1935, 675, 285], 25), sharesOf([10, 10, 10], 25), sharesOf([0, 50], 25)]));"""
    people, few, none = _run(program)
    assert sum(people) == round(5628 / 25) and all(abs(n - v / 25) < 1 for n, v in zip(people, [332, 630, 277, 1494, 1935, 675, 285]))
    assert sum(few) == 1 and none == [0, 2]
    house = (SRC / "reise-hus.js").read_text("utf-8")
    assert 'figuresAt(yNow(), "", FIGURE)' in house and 'about(segN(k, yNow(), ""))' in house
