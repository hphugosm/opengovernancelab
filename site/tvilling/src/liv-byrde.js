/* ---- The burden of a life event, and the way out of it: what one must send in, whom one must go between, what one must say again, and how often the bodies check the same.
   From there to a proposal, to the services it takes in, and to a prototype one can try. The counts are made from ASKS and the bodies of the services; the time of a form is
   the middle one in Oppgaveregisteret, and the reader can move it. ---- */
const BURD = { min: null, year: 0, by: "sum", up: -1 },
  /* The middle time of a form in Oppgaveregisteret. It is for businesses, and nobody has measured it for people. */
  formMin = () => {
    const L = (SIX?.skjema || [])
      .map((r) => r[4])
      .filter((x) => x > 0)
      .sort((a, b) => a - b);
    return L[L.length >> 1] || 20;
  },
  formMid = () => (BURD.min ??= formMin()),
  asks = (slug) => {
    const m = /^([satk])(\d?)([A-Z]*)$/.exec(ASKS[slug] || "t");
    return { how: m[1], alt: m[2], know: [...m[3]] };
  },
  /* What it takes, for the services that are named: those that are instead of each other count once, with all that either of them asks */
  loadOf = (slugs, bodyOf) => {
    const G = new Map();
    for (const s of slugs) {
      const a = asks(s);
      if (a.how !== "s") continue;
      const k = a.alt ? "#" + a.alt : s,
        g = G.get(k) || { know: new Set(), who: new Set() };
      a.know.forEach((c) => g.know.add(c));
      g.who.add(bodyOf(s));
      G.set(k, g);
    }
    let again = 0,
      twice = 0;
    for (const c of Object.keys(KNOWN)) {
      const L = [...G.values()].filter((g) => g.know.has(c));
      again += Math.max(0, L.length - 1);
      twice += Math.max(0, new Set(L.map((g) => [...g.who][0])).size - 1);
    }
    return { forms: G.size, again, twice, know: Object.keys(KNOWN).filter((c) => [...G.values()].some((g) => g.know.has(c))) };
  },
  hostOf = (slug) => WD.tj[RG.slug.get(slug)]?.ro.u[0] || "",
  BUR = new Map(),
  /* `most` counts only what most people in the event must send in */
  burden = (i, most) => {
    const key = i + (most ? "m" : "");
    if (BUR.has(key)) return BUR.get(key);
    const S2 = LIV[i].s.filter((s) => !most || MOST.has(s)),
      L = loadOf(S2, hostOf),
      co = Math.max(0, (most ? new Set(S2.map(hostOf)).size : bodiesOf(evFlow(i)).length) - 1),
      b = { ...L, co, sum: L.forms + co + L.again + L.twice };
    BUR.set(key, b);
    return b;
  },
  hm = (min) => {
    const t = Math.floor(min / 60);
    return [t ? nf(t) + " t" : "", min % 60 || !t ? nf(min % 60) + " min" : ""].filter(Boolean).join(" ");
  },
  HOWB =
    "KI har lest hva hver tjeneste ber om, og talt. Det er på det meste, for ikke alle trenger alt. Ingen har målt det. Tiden per skjema er medianen i Oppgaveregisteret, som gjelder bedrifter.",
  HOWX = "KI har skrevet forslaget og valgt hva det tar med. Loven må tillate at de deler, og noen må avgjøre det.",
  fixAt = (i) => FIX[LIV[i].id];
/* Before and after, side by side. After is what the proposal aims at, not what is measured. */
function beforeAfter(i) {
  const b = burden(i),
    rows = [
      ["Skjemaer", b.forms, 1],
      ["Koordineringer", b.co, 0],
      ["Oppgis på nytt", b.again, 0],
      ["Sjekkes dobbelt", b.twice, 0],
    ],
    m = Math.max(...rows.map((r) => r[1]), 1);
  return el(
    "div",
    { class: "rba" },
    el("div", { class: "hd" }, el("span", {}), el("small", {}, "I dag"), el("small", {}, "Målet")),
    rows.map(([w, a, z]) =>
      el(
        "div",
        {},
        el("span", {}, w),
        el("b", {}, el("i", { style: "width:" + (a / m) * 100 + "%" }), el("em", {}, nf(a))),
        el("b", { class: "aft" }, el("i", { style: "width:" + (z / m) * 100 + "%" }), el("em", {}, nf(z))),
      ),
    ),
  );
}
/* From the event to the way out: four stones in a row, each a press away */
const chainB = (i, at) =>
  el(
    "div",
    { class: "rch", role: "group", "aria-label": "Fra livshendelse til løsning" },
    [
      ["h", "Hendelsen", LIV[i].k || LIV[i].w],
      ["a", "Forslaget", fixAt(i)[0]],
      ["w", "Prototypen", "Prøv løsningen"],
    ].map(([k, w, t]) =>
      el(
        "button",
        {
          type: "button",
          class: "c-" + k,
          "aria-current": k === at ? "true" : null,
          onclick: () => (k === "w" ? protoOpen(i) : ride(k + i)),
        },
        el("small", {}, w),
        el("b", {}, t),
      ),
    ),
  );
const burdenFacts = (i) => {
  const b = burden(i);
  return fact([
    ["skjemaer", nf(b.forms)],
    ["koordineringer mellom organer", nf(b.co)],
    ["ganger man oppgir det samme på nytt", nf(b.again)],
    ["ganger forvaltningen sjekker det samme", nf(b.twice)],
    ["med skjemaer", hm(b.forms * formMid())],
  ]);
};
/* The proposal (a) and the prototype (w) as cards in the rooms */
function tellFix(id, lev) {
  const i = +id.slice(1),
    e = LIV[i],
    f = fixAt(i),
    b = burden(i),
    ev = evFlow(i),
    go = el("div", { class: "racts" }, el("button", { type: "button", class: "rgo2", onclick: () => protoOpen(i) }, "Prøv prototypen"));
  if (id[0] === "w")
    return [
      el("p", { class: "big" }, f[1]),
      chainB(i, "w"),
      go,
      lev > 1 ? el("small", {}, "Det den henter, så ingen må si det på nytt") : null,
      lev > 1
        ? el(
            "ul",
            {},
            b.know.map((c) => el("li", {}, el("b", {}, KNOWN[c][0]), " fra " + KNOWN[c][1])),
          )
        : null,
      kib("KI har laget prototypen. Den sender ikke noe, og den bruker ingen personopplysninger.", LDAY),
    ];
  return [
    el("p", { class: "big" }, f[1]),
    beforeAfter(i),
    chainB(i, "a"),
    lev > 1 ? go : null,
    lev > 1 && ev.err.length
      ? el(
          "p",
          {},
          el("b", {}, "Mulige feil i reglene å avklare først: "),
          ev.err.slice(0, lev > 2 ? 12 : 4).flatMap((x, j) => [j ? ", " : "", rgo("e" + x, nodeN("e" + x))]),
          ev.err.length > (lev > 2 ? 12 : 4) ? " og " + (ev.err.length - (lev > 2 ? 12 : 4)) + " til." : ".",
        )
      : null,
    lev > 2
      ? el(
          "div",
          {},
          el("h4", {}, "Tjenestene det tar med"),
          el(
            "ul",
            {},
            ev.K.map((k) => el("li", {}, rgo("s" + k, DATA.services[k][0]), el("small", {}, " " + (WD.tj[k].ro.u[0] || "")))),
          ),
        )
      : null,
    kib(HOWX, LDAY),
  ];
}
function fixTies(id, add) {
  if (!hasLife()) return;
  const n = +id.slice(1),
    e = LIV[n];
  if (id[0] === "h") {
    add("a" + n, "gjør dette enklere", 2e4, 1);
    add("w" + n, "viser hvordan det kan bli", 2e4, 1);
  }
  if (id[0] === "a" || id[0] === "w") {
    add("h" + n, "hendelsen det gjelder", 2e4, 1);
    add(id[0] === "a" ? "w" + n : "a" + n, id[0] === "a" ? "viser forslaget i bruk" : "forslaget bak", 2e4, 1);
    const f = evFlow(n);
    for (const k of f.K) {
      const a = asks(DATA.services[k][4]);
      add(
        "s" + k,
        a.how === "s" ? "søknaden faller bort" : a.how === "a" ? "kommer av seg selv" : "blir tilbudt",
        a.how === "s" ? 90 : 10,
        1,
      );
      RG.sol0.forEach(
        (r, s) => (r.sol.v === DATA.services[k][4] || r.sol.n === DATA.services[k][4]) && add("l" + s, "en løsning som finnes", 50, 1),
      );
    }
    bodiesOf(f).forEach(([w, K]) => {
      const o = ORG.o.findIndex((x) => x[0] === w);
      if (o >= 0) add("n" + o, "deler opplysninger om " + times(K.length, "tjeneste", "tjenester"), K.length, 1);
    });
    if (id[0] === "a") for (const x of f.err.slice(0, 40)) add("e" + x, "bør avklares først", RG.err0[x].size, 1);
  }
  if (id[0] === "s") LIV.forEach((q, i) => q.s.includes(DATA.services[n][4]) && add("a" + i, "tar med tjenesten", 500, 1));
  if (id[0] === "e") LIV.forEach((q, i) => evFlow(i).err.includes(n) && add("a" + i, "bygger på regelen", 500, 1));
}
/* ---- The board of burden: which event weighs most, for one person or for all in a year, with the way to the proposal and the prototype in each row. ---- */
function burdenRows() {
  return LIV.map((e, i) => {
    const b = burden(i, BURD.year),
      n = evN(e),
      k = BURD.year ? n || 0 : 1;
    return {
      i,
      e,
      n,
      ...b,
      forms1: b.forms,
      F: b.forms * k,
      C: b.co * k,
      A: b.again * k,
      T: b.twice * k,
      sum1: b.sum,
      S: b.sum * k,
      M: b.forms * formMid() * k,
    };
  });
}
function burdenBoard() {
  const all = burdenRows(),
    R2 = BURD.year ? all.filter((r) => r.n) : all,
    out3 = all.length - R2.length,
    key = { sum: "S", forms: "F", co: "C", again: "A", twice: "T", min: "M", n: "n" }[BURD.by] || "S",
    S2 = R2.sort((a, b) => ((a[key] ?? -1) - (b[key] ?? -1)) * BURD.up),
    mx = Object.fromEntries(["F", "C", "A", "T", "S", "M"].map((k) => [k, Math.max(...R2.map((r) => r[k]), 1)])),
    num9 = (v) => (BURD.year ? about(v) : nf(v)),
    tim = (v) => (BURD.year ? about(v / 60) + " t" : hm(v)),
    C2 = [
      ["forms", "Skjemaer", "F", num9],
      ["co", "Koordineringer", "C", num9],
      ["again", "Oppgis på nytt", "A", num9],
      ["twice", "Sjekkes dobbelt", "T", num9],
      ["sum", "Byrde i alt", "S", num9],
      ["min", "Tid med skjemaer", "M", tim],
    ],
    by = (k) => R2.toSorted((a, b) => b[k] - a[k])[0],
    top = [
      [
        BURD.year ? "Tyngst for landet i året" : "Tyngst for den det gjelder",
        by("S"),
        (r) => num9(r.S) + " steg i alt, fordelt på " + nf(r.co + 1) + " organer.",
      ],
      ["Mest tid med skjemaer", by("M"), (r) => tim(r.M) + ", med " + nf(formMid()) + " minutter per skjema."],
      ["Mest dobbeltarbeid i forvaltningen", by("T"), (r) => num9(r.T) + " ganger blir det samme sjekket av enda et organ."],
    ],
    head = (k, w) =>
      el(
        "th",
        { "aria-sort": BURD.by === k ? (BURD.up > 0 ? "ascending" : "descending") : null },
        el("button", { type: "button", onclick: () => ((BURD.up = BURD.by === k ? -BURD.up : -1), (BURD.by = k), leanBoard()) }, w),
      );
  return [
    el(
      "div",
      { class: "rfi" },
      top.map(([h, r, t]) =>
        el(
          "button",
          { type: "button", onclick: () => ((RV.lean = 0), leanBoard(), ride("a" + r.i)) },
          el("small", {}, h),
          el("p", {}, el("b", {}, r.e.w), ". " + t(r)),
        ),
      ),
    ),
    el(
      "div",
      { class: "rbo" },
      el(
        "span",
        { class: "seg2", role: "group", "aria-label": "Hvem det telles for" },
        ["For én person", "For alle i året"].map((w, y) =>
          el("button", { type: "button", "aria-pressed": BURD.year === y, onclick: () => ((BURD.year = y), leanBoard()) }, w),
        ),
      ),
      el(
        "label",
        {},
        "Minutter per skjema ",
        el("input", {
          type: "range",
          min: "5",
          max: "90",
          step: "5",
          value: String(formMid()),
          oninput: (ev) => ((BURD.min = +ev.target.value), (ev.target.nextSibling.textContent = nf(BURD.min))),
          onchange: () => leanBoard(),
        }),
        el("output", {}, nf(formMid())),
      ),
      formMid() === formMin() ? el("small", {}, "Medianen i Oppgaveregisteret") : null,
    ),
    el(
      "div",
      { class: "rtb brd", tabindex: "0" },
      el(
        "table",
        {},
        el(
          "thead",
          {},
          el(
            "tr",
            {},
            el("th", {}, "Nr."),
            el("th", {}, "Det som skjer"),
            head("n", "I året"),
            ...C2.map(([k, w]) => head(k, w)),
            el("th", {}, "Forslaget"),
            el("th", {}, "Løsningen"),
          ),
        ),
        el(
          "tbody",
          {},
          S2.map((r, j) =>
            el(
              "tr",
              {},
              el("td", {}, nf(j + 1)),
              el(
                "th",
                { scope: "row" },
                el("button", { type: "button", onclick: () => ((RV.lean = 0), leanBoard(), ride("h" + r.i)) }, nsign("h" + r.i, 18), r.e.w),
                r.e.d ? el("small", {}, "Digdir") : null,
              ),
              el("td", {}, r.n ? about(r.n) : "–"),
              ...C2.map(([k, , v, f]) =>
                el(
                  "td",
                  { class: k === "sum" ? "sum" : "" },
                  el("i", { style: "width:" + (r[v] / mx[v]) * 82 + "%" }),
                  el("span", {}, f(r[v])),
                ),
              ),
              el(
                "td",
                { class: "fx" },
                el("button", { type: "button", onclick: () => ((RV.lean = 0), leanBoard(), ride("a" + r.i)) }, fixAt(r.i)[0]),
              ),
              el("td", { class: "fx" }, el("button", { type: "button", class: "rgo2", onclick: () => protoOpen(r.i) }, "Prøv")),
            ),
          ),
        ),
      ),
    ),
    el(
      "footer",
      {},
      el(
        "p",
        {},
        "Byrde i alt er de fire tallene lagt sammen: skjemaer man sender, koordineringer mellom organer, opplysninger man gir på nytt, og ganger forvaltningen sjekker det samme. ",
        BURD.year
          ? "Her er bare det KI mener de fleste må gjøre, ganget med SSBs tall. "
          : "Alt er på det meste, for ikke alle trenger alt. ",
        BURD.year && out3 ? times(out3, "hendelse", "hendelser") + " er ikke med, for ingen har talt hvor mange det gjelder." : "",
      ),
      kib(HOWB, LDAY),
    ),
  ];
}
