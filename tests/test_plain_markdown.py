"""The Markdown twin of every plain page (issue #1331): the same content as the HTML page, in Markdown. No network."""

from __future__ import annotations

import posixpath
import re
from pathlib import Path

from ogl_publish import plainmarkdown, plainpages
from ogl_publish.export import HEADERS

from test_plain_pages import folder  # noqa: F401  (the module's built folder)

ROOT = Path(__file__).resolve().parents[1]
MARKS = ("Ikke validert", "mulige feil", "Mulige feil", "Forslag fra KI", "Analyse fra KI", "Gjengitt av KI", "Oppsummert av KI", "Skrevet av KI")


def pages(folder: Path) -> list[Path]:
    return sorted((folder / "les").rglob("*.html"))


def test_every_page_has_a_twin_with_the_same_marks_dates_and_sections(folder):
    found = pages(folder)
    assert len(found) > 20
    for page in found:
        html, md = page.read_text("utf-8").split("<body>", 1)[1], page.with_suffix(".md").read_text("utf-8")   # the twin has no <title>
        where = page.relative_to(folder).as_posix()
        for mark in MARKS:
            assert html.count(mark) == md.count(mark), f"{where}: {mark}"
        # the model's names and the days stand as they do on the page, and the footer's dates with them
        assert re.findall(r"\b\d{1,2}\.\d{1,2}\.\d{4}\b", html) == re.findall(r"\b\d{1,2}\.\d{1,2}\.\d{4}\b", md), where
        assert re.search(r"Lover per \S+, forskrifter per \S+\.", md), where
        for heading in ("Kilder", "Forbehold"):
            assert (f"<h2>{heading}</h2>" in html) == (f"\n## {heading}\n" in md), f"{where}: {heading}"
        assert plainmarkdown.TWIN_LINE.format(page=page.name) in md
        assert "<script" not in md and "<style" not in md


def test_never_feil_where_the_page_says_mulige_feil(folder):
    for page in pages(folder):
        html, md = page.read_text("utf-8").split("<body>", 1)[1], page.with_suffix(".md").read_text("utf-8")   # the twin has no <title>
        md = md.replace(plainmarkdown.TWIN_LINE.format(page=page.name), "")   # whose address may have the word in it
        assert len(re.findall(r"\bfeil\b", html, re.I)) == len(re.findall(r"\bfeil\b", md, re.I)), page.name


def test_each_page_names_its_twin_in_its_head(folder):
    for page in pages(folder):
        head = page.read_text("utf-8").split("</head>", 1)[0]
        assert f'<link rel="alternate" type="text/markdown" href="{page.stem}.md">' in head, page.name


def test_a_twin_links_the_other_twins_and_leaves_data_and_the_portal_as_they_are(folder):
    seen = set()
    for page in pages(folder):
        md = page.with_suffix(".md")
        here = md.relative_to(folder / "les").as_posix()
        for href in re.findall(r"\]\(<?([^)>\s]+)>?\)", md.read_text("utf-8")):
            if re.match(r"https?:|mailto:|#", href):
                continue
            path = href.split("#", 1)[0]
            there = posixpath.normpath(posixpath.join("les", posixpath.dirname(here), path))
            assert not path.endswith(".html") or path == page.name, f"{here} -> {href}"   # only the line that names the HTML page
            if there.startswith("les/") and path.endswith(".md"):
                assert (folder / there).is_file(), f"{here} -> {href}"
                seen.add(there)
            elif "data/" in path:
                assert (folder / there).is_file(), f"{here} -> {href}"
    assert "les/index.md" in seen and "les/kommuner.md" in seen


def test_the_twin_of_a_link_and_the_markdown_of_a_table():
    assert plainmarkdown.twin_href("../kommune/0301.html#okonomi", "tjeneste/x.html") == "../kommune/0301.md#okonomi"
    assert plainmarkdown.twin_href("../../data/doc/law-1.json", "dokument/law-1.html") == "../../data/doc/law-1.json"
    assert plainmarkdown.twin_href("../../#kommune/0301", "kommune/0301.html") == "../../#kommune/0301"
    assert plainmarkdown.twin_href("../index.html", "index.html") == "../index.html"   # the portal's own front page, outside les/
    assert plainmarkdown.twin_href("https://lovdata.no/x.html", "index.html") == "https://lovdata.no/x.html"
    md = plainmarkdown.page('<html><head><title>T</title><script>x()</script></head><body><main><h1>T</h1><h2 id="a">B</h2>'
                            '<div class="wide"><table><caption>Tall (<a href="https://ssb.no/t">SSB</a>)</caption><thead><tr><td></td><th scope="col">2025</th></tr></thead>'
                            '<tbody><tr><td>A | B</td><td>1<br>2</td></tr></tbody></table></div><p>[Ikke validert] *ikke* &lt;b&gt; 1. mai</p>'
                            '<ul><li><a href="kommune/0301.html">Oslo</a></li><li><code>review_status</code></li></ul></main></body></html>', "index.html")
    assert md == ("# T\n\n" + plainmarkdown.TWIN_LINE.format(page="index.html") + '\n\n## B <a id="a"></a>\n\nTall ([SSB](https://ssb.no/t))\n\n'
                  "|  | 2025 |\n|---|---|\n| A \\| B | 1 2 |\n\n\\[Ikke validert\\] \\*ikke\\* \\<b\\> 1. mai\n\n- [Oslo](kommune/0301.md)\n- `review_status`\n")


def test_a_twin_is_served_as_markdown_and_named_where_a_tool_looks():
    """The host serves .md as text/markdown (as data/build_basis/*.md today); _headers sets no other type for les/."""
    assert "/les/" not in HEADERS
    llms = (ROOT / "site" / "portal" / "llms.txt").read_text("utf-8")
    assert "[les/index.md](les/index.md)" in llms and "`les/x.html` has the twin `les/x.md`" in llms
    assert plainpages.twin("kommune/0301.html") == "kommune/0301.md"
