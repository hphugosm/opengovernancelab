"""A person's name in the words of a form is left out (AGENTS.md, section 4, rule 3; issue #1160).

A form's help text can say who to ask. ``without_people`` is used where the previews are made (``steps.formpreviews``) and by the privacy check over
the table and the exported files, so that the two can never disagree on what a name is.
"""

from __future__ import annotations

import re

from law_graph_agent.private_persons import NAME_LEFT_OUT, names_in

PHONE_LEFT_OUT = "(telefonnummer utelatt)"
_PHONE = re.compile(r"(?<!\d)(?:(?:\+|00)47 ?)?(?:\d{2} \d{2} \d{2} \d{2}|\d{3} \d{2} \d{3}|\d{8})(?!\d)")
# Two capitalised words or more after the word for a role, or after "kontakt" and "v/", are a name also when ``names_in`` does not know the first one,
# unless a word shows that it is a body or a register, or "kommune" and the like come after.
_BODY = r"(?i:\w*(?:kommune|etaten|tilsynet|direktoratet|departementet|registeret|forvalteren|verket|vesenet|kontoret|senteret|banken|forbundet|foreningen|avdeling(?:en)?|seksjon(?:en)?)|statens|norges?|norsk|nav|nibio|altinn|kundeservice|helse|region|as|asa|sa)(?![\w-])"
_WORD = rf"(?!{_BODY})[A-ZÆØÅ][\w-]+"
_NAMED = rf"{_WORD}(?: (?:[A-ZÆØÅ]\.|{_WORD})){{1,4}}(?! ?(?:[A-ZÆØÅ]|{_BODY}|fylke|universitet|sykehus))(?![\w-])"
_IN_A_ROLE = re.compile(rf"(\b(?:(?i:saksbehandler(?:en)?|saksansvarlig|kontaktperson(?:en)?|(?:senior)?rådgiver(?:en)?)(?: er| heter)?[ ,:–-]+|(?i:kontakt)(?: med)?:? |(?i:behandlet av): ?|[vV]/ ?))({_NAMED})")


def without_people(text: str | None) -> str | None:
    """The text with NAME_LEFT_OUT in the place of each person's name, and without a phone number on the same line, which is then that person's."""
    if not text:
        return text
    out = _IN_A_ROLE.sub(lambda m: m[1] + NAME_LEFT_OUT, text)
    for name in sorted(names_in(out), key=len, reverse=True):
        out = out.replace(name, NAME_LEFT_OUT)
    return text if out == text else "\n".join(_PHONE.sub(PHONE_LEFT_OUT, line) if NAME_LEFT_OUT in line else line for line in out.split("\n"))
