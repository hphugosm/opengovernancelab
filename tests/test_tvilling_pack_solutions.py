"""The state's own solutions, read from Altinn's resource registry and Digdir's page (tvilling_pack/solutions.py)."""

from __future__ import annotations

import pytest
from tvilling_pack import solutions
from tvilling_pack.web import SourceError


def _item(title: str, number: str = "974761076", kind: str = "GenericAccessResource", status: str = "Completed", name: str = "Skatteetaten", **more: object) -> dict:
    return {"title": {"nb": title}, "resourceType": kind, "status": status, "visible": True, "updatedAt": "2026-12-01T10:00:00Z", "description": {"nb": "Slik."}, "homepage": "www.skatteetaten.no",
            "hasCompetentAuthority": {"organization": number, "name": {"nb": name}}, **more}


STATE = {"974761076": "Finansdepartementet", "889640782": "Arbeids- og inkluderingsdepartementet"}


def test_only_what_the_state_has_in_use_is_taken_and_each_once():
    rows = solutions.state([
        _item("Skatteoppgjør"), _item("Beregnet skatt API", kind="MaskinportenSchema"), _item("Beregnet skatt API - På vegne av", kind="MaskinportenSchema"),
        _item("K27", number="889640782", name="NAV (Arbeids- og velferdsetaten)"),
        _item("Under arbeid", status="UnderDevelopment"), _item("Skjult", visible=False), _item("Beregnet skatt (utgått)"), _item("IKKE BRUK MEG"), _item("Et skjema", kind="AltinnApp"),
        _item("Søk om avkjørsel", homepage="https://www.test.vegvesen.no/x"), _item("skatteetaten:innkreving"), _item("Min side", number="111111111", name="Avfall AS"),
    ], STATE)
    assert [r[:3] for r in rows] == [["K27", "Nav", 0], ["Skatteoppgjør", "Skatteetaten", 0], ["Beregnet skatt API", "Skatteetaten", 1]]
    assert rows[1][3:] == ["Slik.", "https://www.skatteetaten.no", "2026-12-01", "Finansdepartementet"]


@pytest.mark.parametrize("words", ["Ring 22 33 44 55.", "Spør ola@etat.no", "Skatteoppgjør", "Tlf 800 80 000"])
def test_whom_to_call_is_not_shown_and_a_title_said_twice_is_said_once(words: str):
    assert solutions.state([_item("Skatteoppgjør", description={"nb": words})], STATE)[0][3] == ""


def test_the_level_and_the_ministry_come_from_the_register_and_not_from_a_name():
    units = {"1": {"navn": "ETATEN", "overordnetEnhet": "2", "organisasjonsform": {"kode": "ORGL"}}, "2": {"navn": "FINANSDEPARTEMENTET", "organisasjonsform": {"kode": "STAT"}},
             "3": {"navn": "STATENS VENNER AS", "organisasjonsform": {"kode": "AS"}}, "4": {"navn": "OSLO KOMMUNE", "organisasjonsform": {"kode": "KOMM"}},
             "5": {"navn": "DIGDIR", "overordnetEnhet": "6", "organisasjonsform": {"kode": "ORGL"}},
             "6": {"navn": "DIGITALISERINGS- OG FORVALTNINGSDEPARTEMENTET (DFD)", "organisasjonsform": {"kode": "STAT"}}}

    class Web:
        asked: list[str] = []

        def robots(self, site: str, *paths: str) -> None:
            self.asked.append(site)

        def json(self, address: str, **_: object) -> dict:
            assert self.asked, "robots.txt is read before anything else there"
            if (number := address.rsplit("/", 1)[1]) not in units:
                raise SourceError("404")
            return units[number]

    assert solutions.owners(Web(), {"1", "3", "4", "5", "9"}) == {"1": "Finansdepartementet", "5": "Digitaliserings- og forvaltningsdepartementet"}  # type: ignore[arg-type]


def test_digdirs_page_is_read_with_its_groups():
    page = '''<h2 class="section__title1"> Tillitstjenester </h2><a class="navigation-card__link x" href="https://samarbeid.digdir.no/id-porten/18"><img alt="">
<h3 class="navigation-card__title">ID-porten</h3> <p class="navigation-card__desc">Gjør innlogging trygt &amp; enkelt.</p></a>
<a class="navigation-card__link x" href="/designsystemet/3966"><h3 class="navigation-card__title">Designsystemet</h3></a>'''
    assert solutions.common(page) == [["ID-porten", "Tillitstjenester", "Gjør innlogging trygt & enkelt.", "https://samarbeid.digdir.no/id-porten/18"],
                                      ["Designsystemet", "Tillitstjenester", "", "https://samarbeid.digdir.no/designsystemet/3966"]]


def test_a_page_that_has_changed_is_a_source_that_could_not_be_read(monkeypatch: pytest.MonkeyPatch):
    class Web:
        def json(self, *_: object, **__: object) -> list:
            return [_item("Skatteoppgjør")]

        def text(self, _: str) -> str:
            return "<main>Noe nytt</main>"

        def robots(self, *_: str) -> None: ...

    monkeypatch.setattr(solutions, "owners", lambda *_: STATE)
    with pytest.raises(SourceError, match="only 1 solutions"):
        solutions.both(Web())  # type: ignore[arg-type]
