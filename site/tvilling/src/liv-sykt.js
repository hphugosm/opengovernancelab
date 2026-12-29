/* ---- The full prototype for one event: a child is seriously ill. One statement from the hospital, one page for the family, and one list for those who decide. The three see
   the same case, each only the part they need. What fits is worked out from the words of the law (sykRules), a person decides, and nothing is sent or kept. ---- */
const FTRL = "l1997-02-28-19",
  HOL = "l2011-06-24-30",
  PBRL = "l1999-07-02-63",
  SYK0 = {
    on: false,
    role: "fam",
    mom: 0,
    age: 6,
    sent: false,
    care: true, // needs someone there all the time
    two: true, // and two of them
    last: null, // lasting, or of long duration: true, false or not known yet
    learn: false,
    move: false,
    diet: false,
    job: "ansatt",
    alone: false,
    kids: 2,
    other: 0, // hours a week others look after the child
    night: false,
    cost: [],
    heavy: [],
    coord: true,
    share: { Nav: false, Kommunen: false, Pasientreiser: false, Arbeidsgiveren: false },
    dec: {},
    log: [],
    open: null,
  },
  SYK = structuredClone(SYK0),
  /* The moments of a long illness. Each is a new statement from the hospital, and the rest follows. */
  SMOM = [
    ["På sykehuset", { age: 6, care: true, two: true, last: null, learn: false, move: false, diet: false, other: 0, night: false }],
    ["Hjem igjen", { age: 6, care: true, two: false, last: true, learn: true, move: false, diet: true, other: 15, night: false }],
    ["En ny hverdag", { age: 9, care: false, two: false, last: true, learn: false, move: true, diet: true, other: 30, night: false }],
    ["Fyller 18", { age: 18, care: true, two: false, last: true, learn: false, move: true, diet: true, other: 20, night: false }],
  ];
/* What the law's words give for a case. For each service: its conditions, each true, false or null (a person must judge it) with the section it stands in, and what it gives. */
function sykRules(s) {
  const work = s.job === "ansatt" || s.job === "selv" ? true : s.job === "ledig" ? null : false,
    kid = s.age < 18,
    pct = s.night ? 100 : Math.round(100 * (1 - s.other / 37.5)),
    base = s.kids > 2 ? 15 : 10,
    days = (base + (s.last ? 10 : 0)) * (s.alone ? 2 : 1),
    doc = [s.sent || null, "Lege i spesialisthelsetjenesten har skrevet erklæring", FTRL, "9-16"],
    long = [s.last, "Sykdommen er varig eller langvarig"],
    R = (id, slug, body, cond, gives) => ({
      id,
      slug,
      body,
      cond: cond.map(([ok, w, l, p]) => ({ ok: ok ?? null, w, l, p })),
      gives,
      fit: cond.some((c) => c[0] === false) ? "nei" : cond.some((c) => c[0] == null) ? "vurder" : "ja",
    });
  return [
    R(
      "pleie",
      "stat-pleiepenger-for-sykt-barn",
      "Nav",
      [
        [kid, "Barnet er under 18 år", FTRL, "9-10"],
        [s.care, "Barnet trenger tilsyn og pleie hele tiden", FTRL, "9-10"],
        [work, "Dere har vært i arbeid i minst fire uker", FTRL, "9-2"],
        [pct >= 20, "Andre passer barnet mindre enn 80 prosent av en arbeidsuke", FTRL, "9-11"],
        doc,
      ],
      pct + " % pleiepenger" + (s.two ? ", også for to samtidig" : ""),
    ),
    R(
      "omsorg",
      "stat-omsorgspenger",
      "Nav",
      [
        [s.job === "ansatt" || s.job === "selv", "Dere er i arbeid", FTRL, "9-5"],
        [s.age <= 12 || (!!s.last && s.age <= 18), "Barnet er 12 år eller yngre, eller 18 når sykdommen er langvarig", FTRL, "9-5"],
        ...(s.last ? [[null, "Nav godtar at sykdommen gir klart mer fravær fra jobben", FTRL, "9-6"]] : []),
      ],
      days + " dager i året" + (s.alone ? " når du er alene om omsorgen" : " for hver av dere"),
    ),
    R(
      "oppl",
      "stat-opplaeringspenger",
      "Nav",
      [
        [s.learn, "Dere må lære noe for å kunne ta vare på barnet", FTRL, "9-14"],
        [long[0], long[1], FTRL, "9-14"],
        [work, "Dere har vært i arbeid i minst fire uker", FTRL, "9-2"],
        [s.sent || null, "Legen har skrevet at opplæringen er nødvendig", FTRL, "9-16"],
      ],
      "Lønnen dekkes mens dere er på opplæring",
    ),
    R(
      "hjelp",
      "stat-hjelpestoenad",
      "Nav",
      [
        [long[0], "Sykdommen er varig", FTRL, "6-4"],
        [s.other < 37.5, "Dere gjør pleien selv hjemme", FTRL, "6-4"],
        [null, "Barnet trenger klart mer stell enn friske barn på samme alder", FTRL, "6-4"],
      ],
      "Fast støtte hver måned",
    ),
    R(
      "forh",
      "stat-forhoeyet-hjelpestoenad",
      "Nav",
      [
        [kid, "Barnet er under 18 år", FTRL, "6-5"],
        [long[0], "Sykdommen er varig", FTRL, "6-4"],
        [s.care ? null : false, "Behovet er vesentlig større enn det vanlig hjelpestønad dekker", FTRL, "6-5"],
      ],
      "2, 4 eller 6 ganger vanlig hjelpestønad",
    ),
    R(
      "grunn",
      "stat-grunnstoenad",
      "Nav",
      [
        [long[0], "Sykdommen er varig", FTRL, "6-3"],
        [s.cost.length > 0, "Dere har faste ekstrautgifter til reise, spesialmat eller slitte klær", FTRL, "6-3"],
        ...(s.cost.includes("mat") ? [[s.diet, "Legen har skrevet at barnet må ha spesialmat", FTRL, "6-3"]] : []),
        [null, "Utgiftene er minst like høye som laveste sats", FTRL, "6-3"],
      ],
      "Fast støtte til ekstrautgiftene",
    ),
    R(
      "reise",
      "stat-reisestoette-for-pasientreiser",
      "Pasientreiser",
      [
        [true, "Reisen er til behandling på sykehus", PBRL, "2-6"],
        [true, "Kravet kommer innen seks måneder", "f2015-06-25-793", "25"],
      ],
      "Reisen dekkes for barnet og for den som er med",
    ),
    R(
      "koord",
      "individuell-plan-og-koordinator",
      "Kommunen",
      [
        [kid, "Barnet er under 18 år", HOL, "7-2a"],
        [s.last === false ? false : s.last, "Familien trenger flere tjenester over lang tid", HOL, "7-2a"],
        [s.coord, "Dere ønsker det", HOL, "7-2a"],
      ],
      "Én barnekoordinator og én plan",
    ),
    R(
      "avlast",
      "stoette-til-paaroerende",
      "Kommunen",
      [
        [s.heavy.includes("avlast"), "Dere har sagt at dere trenger avlastning", HOL, "3-6"],
        [null, "Omsorgen er særlig tung", HOL, "3-6"],
      ],
      "Avlastning uten egenandel",
    ),
    R(
      "utstyr",
      "korttidsutlaan-av-hjelpemidler",
      "Kommunen",
      [
        [s.heavy.includes("utstyr"), "Dere har sagt at dere mangler utstyr", "f2011-12-16-1256", "9"],
        [null, "Hjelpemidlet løser det barnet trenger", "f2011-12-16-1256", "9"],
      ],
      "Hjelpemidler hjem",
    ),
    R(
      "bil",
      "stat-stoenad-til-bil-og-spesialutstyr",
      "Nav",
      [
        [s.move, "Barnet har varige vansker med å forflytte seg", "f2003-03-07-290", "3"],
        [long[0], "Sykdommen er varig", "f2003-03-07-290", "3"],
        [null, "Behovet kan ikke dekkes på en annen måte", "f2003-03-07-290", "3"],
      ],
      "Støtte til bil eller ombygging",
    ),
    R(
      "sosken",
      "barn-som-paaroerende",
      "Sykehuset",
      [[s.kids > 1, "Barnet har søsken under 18 år", "l1999-07-02-64", "10a"]],
      "Noen snakker med søsknene",
    ),
  ];
}
/* Who sees what. Nobody but the hospital sees the diagnosis. */
const SEES = {
    Nav: ["Tilsyn hele tiden", "Hvor lenge det varer", "Hvor mye andre passer barnet", "Lønn og jobb"],
    Kommunen: ["Hjelp barnet trenger hjemme", "Hvor lenge det varer", "Søsken i familien"],
    Pasientreiser: ["Hvilken dag timen er", "At en voksen må være med"],
    Arbeidsgiveren: ["Hvilke dager du er borte"],
  },
  HOWS =
    "KI har laget prototypen og gjort vilkårene i loven om til spørsmål. Den dekker ikke alle unntak. Barnet er tenkt, og ingenting blir sendt eller lagret. Loven må tillate at de deler.",
  sykSay = (t) => SYK.log.unshift(t),
  sykSet = (o, t) => {
    Object.assign(SYK, o);
    // What is decided holds only for the case it was decided on
    if (!("dec" in o) && !("role" in o) && !("open" in o)) SYK.dec = {};
    if (t) sykSay(t);
    protoDraw();
  },
  sykGet = (r) => r.body === "Sykehuset" || SYK.share[r.body],
  /* Where a service stands for the family */
  sykStat = (r) => {
    if (r.fit === "nei") return "nei";
    if (!SYK.sent && r.body !== "Pasientreiser") return "lege";
    if (!sykGet(r)) return "dele";
    return SYK.dec[r.id] || r.fit;
  },
  SWORD = {
    lege: "Venter på sykehuset",
    dele: "Venter på ditt ja til å dele",
    vurder: "Et menneske må vurdere det",
    ja: "Ser ut til å passe",
    innvilget: "Innvilget",
    avslag: "Avslag",
    nei: "Passer ikke nå",
  };
async function toLaw(l, p) {
  const i = docOf(l);
  if (i == null) return;
  const F = await readLaw(i),
    j = F ? secAt(i, p) : -1;
  protoShut();
  ride(j >= 0 ? "p" + i + "." + j : "d" + i);
}
const parB = (c) =>
    el(
      "button",
      { type: "button", class: "lnk2", onclick: () => toLaw(c.l, c.p), title: "Les paragrafen" },
      "§ " + c.p.replace(/(\d)a$/, "$1 a"),
    ),
  mark3 = (ok) =>
    el(
      "i",
      { class: ok ? "yes" : ok == null ? "may" : "no", "aria-label": ok ? "Ja" : ok == null ? "Må vurderes" : "Nei" },
      ok ? "✓" : ok == null ? "?" : "–",
    ),
  pick = (w, now, L, set) =>
    el(
      "div",
      { class: "spk", role: "group", "aria-label": w },
      el("b", {}, w),
      el(
        "span",
        {},
        L.map(([v, t]) =>
          el("button", { type: "button", "aria-pressed": Array.isArray(now) ? now.includes(v) : now === v, onclick: () => set(v, t) }, t),
        ),
      ),
    ),
  flip = (L, v) => (L.includes(v) ? L.filter((x) => x !== v) : [...L, v]);
/* One service, as the family sees it: what it gives, where it stands, and why when one asks */
function sykCard(r) {
  const st = sykStat(r),
    k = RG.slug.get(r.slug),
    app = WD.tj[k]?.app[0],
    open = SYK.open === r.id;
  return el(
    "li",
    { class: "sca s-" + st },
    el(
      "button",
      { type: "button", "aria-expanded": open, onclick: () => sykSet({ open: open ? null : r.id }) },
      el("span", {}, el("b", {}, DATA.services[k][0]), el("small", {}, r.gives)),
      el("em", {}, SWORD[st]),
    ),
    open
      ? el(
          "div",
          {},
          el(
            "ul",
            {},
            r.cond.map((c) => el("li", {}, mark3(c.ok), el("span", {}, c.w), parB(c))),
          ),
          st === "avslag" || st === "innvilget"
            ? el(
                "p",
                {},
                el("b", {}, "Uenig? "),
                app?.[0]
                  ? "Klagen avgjøres av: " + app[0][0] + (app[1] ? " Fristen er " + app[1][0] : "")
                  : "Vi har ikke funnet hvem som avgjør klagen.",
              )
            : null,
        )
      : null,
  );
}
function sykFam(R) {
  const on = R.filter((r) => r.fit !== "nei"),
    off = R.filter((r) => r.fit === "nei"),
    un = Object.keys(SYK.share).filter((k) => !SYK.share[k]);
  return [
    el("h3", { tabindex: "-1" }, "Planen for barnet"),
    el(
      "p",
      {},
      !SYK.sent
        ? "Sykehuset skriver erklæringen. Dere trenger ikke gjøre noe nå."
        : un.length === 4
          ? "Erklæringen er klar. Si ja til å dele den, så slipper dere å fortelle det igjen."
          : "Alt under bygger på det sykehuset skrev og det dere har svart. Dere trenger ikke søke.",
    ),
    SYK.sent && un.length
      ? el(
          "button",
          {
            type: "button",
            class: "ppg",
            onclick: () =>
              sykSet(
                { share: Object.fromEntries(Object.keys(SYK.share).map((k) => [k, true])) },
                "Familien sa ja til å dele. Hver får bare sin del.",
              ),
          },
          "Ja, del det de trenger",
        )
      : null,
    el("h4", {}, "Det dere kan få"),
    el("ul", { class: "scl" }, on.map(sykCard)),
    off.length
      ? el(
          "details",
          {},
          el("summary", {}, times(off.length, "ordning", "ordninger") + " passer ikke nå"),
          el("ul", { class: "scl" }, off.map(sykCard)),
        )
      : null,
    el("h4", {}, "Det bare dere vet"),
    pick(
      "Jobben din",
      SYK.job,
      [
        ["ansatt", "Ansatt"],
        ["selv", "Selvstendig eller frilans"],
        ["ledig", "Arbeidsledig"],
        ["ute", "Ikke i jobb"],
      ],
      (v, t) => sykSet({ job: v }, "Familien svarte: " + t.toLowerCase() + "."),
    ),
    pick(
      "Hvor mange er dere om omsorgen?",
      SYK.alone,
      [
        [false, "To"],
        [true, "Jeg er alene"],
      ],
      (v, t) => sykSet({ alone: v }, "Familien svarte: " + t.toLowerCase() + "."),
    ),
    pick(
      "Barn hjemme",
      SYK.kids,
      [
        [1, "Ett"],
        [2, "To"],
        [3, "Tre eller flere"],
      ],
      (v) => sykSet({ kids: v }, "Familien svarte hvor mange barn de har."),
    ),
    pick(
      "Ekstra utgifter",
      SYK.cost,
      [
        ["reise", "Reise"],
        ["mat", "Spesialmat"],
        ["slit", "Slitte klær"],
      ],
      (v) => sykSet({ cost: flip(SYK.cost, v) }, "Familien svarte om utgifter."),
    ),
    pick(
      "Hva er tyngst nå?",
      SYK.heavy,
      [
        ["avlast", "Vi får ikke hvilt"],
        ["utstyr", "Vi mangler utstyr"],
      ],
      (v) => sykSet({ heavy: flip(SYK.heavy, v) }, "Familien sa hva som er tyngst."),
    ),
    pick(
      "Vil dere ha én fast kontakt?",
      SYK.coord,
      [
        [true, "Ja"],
        [false, "Nei takk"],
      ],
      (v) => sykSet({ coord: v }, "Familien svarte om barnekoordinator."),
    ),
    el("h4", {}, "Hvem ser hva"),
    el(
      "ul",
      { class: "ssh" },
      Object.keys(SEES).map((k) =>
        el(
          "li",
          {},
          el(
            "button",
            {
              type: "button",
              role: "switch",
              "aria-checked": SYK.share[k],
              onclick: () =>
                sykSet(
                  { share: { ...SYK.share, [k]: !SYK.share[k] } },
                  SYK.share[k] ? "Familien stanset delingen med " + k + "." : "Familien delte med " + k + ".",
                ),
            },
            el("i", {}),
            el("b", {}, k),
          ),
          el("small", {}, SEES[k].join(", ")),
        ),
      ),
      el("li", {}, el("small", {}, "Bare sykehuset ser diagnosen.")),
    ),
  ];
}
function sykDoc() {
  const box = (k, w, p) =>
    el(
      "label",
      { class: "sbx" },
      el("input", {
        type: "checkbox",
        checked: !!SYK[k],
        onchange: (e) => sykSet({ [k]: e.target.checked, sent: false }, "Sykehuset endret erklæringen."),
      }),
      el("span", {}, w, el("small", {}, p)),
    );
  return [
    el("h3", { tabindex: "-1" }, "Én erklæring, brukt av alle"),
    el("p", {}, "Legen skriver den én gang. Hvert kryss svarer på et vilkår i loven."),
    box("care", "Barnet trenger tilsyn og pleie hele tiden", "Pleiepenger"),
    box("two", "Det trengs to voksne samtidig", "Pleiepenger til to"),
    pick(
      "Er sykdommen varig eller langvarig?",
      SYK.last,
      [
        [true, "Ja"],
        [false, "Nei"],
        [null, "Vet ikke ennå"],
      ],
      (v) => sykSet({ last: v, sent: false }, "Sykehuset endret erklæringen."),
    ),
    box("learn", "Foreldrene må lære å stelle barnet", "Opplæringspenger"),
    box("diet", "Barnet må ha spesialmat", "Grunnstønad"),
    box("move", "Barnet har vansker med å forflytte seg", "Bil og utstyr"),
    el(
      "label",
      { class: "srg" },
      el("b", {}, "Andre passer barnet, timer i uken"),
      el("input", {
        type: "range",
        min: "0",
        max: "37",
        value: String(SYK.other),
        onchange: (e) => sykSet({ other: +e.target.value }, "Timene med annet tilsyn er endret."),
        oninput: (e) => (e.target.nextSibling.textContent = e.target.value),
      }),
      el("output", {}, nf(SYK.other)),
    ),
    box("night", "Barnet må passes om natten, så den voksne ikke kan jobbe", "Pleiepengene blir ikke satt ned"),
    SYK.sent
      ? el("p", { class: "okl" }, "✓ Sendt. Ingen trenger å be om den igjen.")
      : el(
          "button",
          { type: "button", class: "ppg", onclick: () => sykSet({ sent: true }, "Sykehuset sendte én erklæring.") },
          "Send én gang",
        ),
  ];
}
function sykCase(R) {
  const L = R.filter((r) => r.fit !== "nei"),
    ready = L.filter((r) => ["ja", "vurder", "innvilget", "avslag"].includes(sykStat(r)));
  return [
    el("h3", { tabindex: "-1" }, "Det som må avgjøres"),
    el(
      "p",
      {},
      ready.length
        ? "Vilkårene som kan sjekkes, er sjekket. Du vurderer resten og avgjør. Familien ser svaret med én gang."
        : "Ingenting er klart ennå. " + (SYK.sent ? "Familien må si ja til å dele." : "Sykehuset har ikke sendt erklæringen."),
    ),
    ...["Nav", "Kommunen", "Pasientreiser", "Sykehuset"].flatMap((b) => {
      const Q = ready.filter((r) => r.body === b);
      return Q.length
        ? [
            el("h4", {}, b),
            el(
              "ul",
              { class: "scl" },
              Q.map((r) =>
                el(
                  "li",
                  { class: "sca s-" + sykStat(r) },
                  el("div", { class: "hd" }, el("b", {}, DATA.services[RG.slug.get(r.slug)][0]), el("small", {}, r.gives)),
                  el(
                    "ul",
                    {},
                    r.cond.map((c) => el("li", {}, mark3(c.ok), el("span", {}, c.w), parB(c))),
                  ),
                  el(
                    "div",
                    { class: "sde" },
                    ["innvilget", "avslag"].map((v) =>
                      el(
                        "button",
                        {
                          type: "button",
                          "aria-pressed": SYK.dec[r.id] === v,
                          onclick: () =>
                            sykSet(
                              { dec: { ...SYK.dec, [r.id]: SYK.dec[r.id] === v ? undefined : v } },
                              b + (v === "innvilget" ? " innvilget: " : " ga avslag på: ") + DATA.services[RG.slug.get(r.slug)][0] + ".",
                            ),
                        },
                        v === "innvilget" ? "Innvilg" : "Avslå",
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ]
        : [];
    }),
    R.some((r) => r.id === "hjelp" && r.fit !== "nei") && SYK.heavy.includes("avlast")
      ? el("p", { class: "tip" }, "Hjelpestønad kommer før omsorgsstønad fra kommunen. ", parB({ l: FTRL, p: "6-4" }))
      : null,
  ];
}
/* Behind it all: what is gone, who has got what, and what has happened */
function sykBack(R) {
  const i = PRO.i,
    b = burden(i),
    f = evFlow(i),
    used = new Set(LIV[i].s.filter((s) => asks(s).know.includes("H")).map((s) => asks(s).alt || s)).size; // the services that ask about the health of the child
  return el(
    "section",
    { class: "ppw", "aria-label": "Det som skjer bak" },
    el("h3", {}, "Det som skjer bak"),
    el(
      "div",
      { class: "ppn" },
      [
        ["Skjemaer", nf(b.forms), "0"],
        ["Må vite om helsen", nf(used) + " tjenester", "1 erklæring"],
        ["Oppgis på nytt", nf(b.again), "0"],
        ["Kontakter for familien", nf(b.co + 1), "1"],
      ].map(([w, a, z]) => el("div", {}, el("b", {}, a, el("i", {}, " → "), el("em", {}, z)), el("small", {}, w))),
    ),
    el("h4", {}, "Erklæringen, delt opp"),
    el(
      "ol",
      { class: "ppl" },
      Object.keys(SEES).map((k, n) =>
        el(
          "li",
          { class: SYK.sent && SYK.share[k] ? "on" : SYK.sent ? "half" : "", style: "--k:" + n },
          el("b", {}, k),
          el(
            "span",
            {},
            SYK.sent && SYK.share[k]
              ? SEES[k].map((w) => el("em", {}, w))
              : el("small", {}, SYK.sent ? "Venter på at familien sier ja" : "Venter på sykehuset"),
          ),
        ),
      ),
    ),
    el("h4", {}, "Det som har skjedd"),
    SYK.log.length
      ? el(
          "ol",
          { class: "slo" },
          SYK.log.slice(0, 7).map((t) => el("li", {}, t)),
        )
      : el("p", {}, "Ingenting ennå. Begynn hos sykehuset."),
    el("h4", {}, "Det som må på plass i virkeligheten"),
    el(
      "ul",
      { class: "snx" },
      el("li", {}, "En regel som lar sykehus, Nav og kommune dele når familien sier ja."),
      el("li", {}, "Én felles erklæring som alle godtar."),
      f.err.length ? el("li", {}, times(f.err.length, "mulig feil", "mulige feil") + " i reglene bør avklares.") : null,
    ),
    chainB(i, "w"),
    kib(HOWS, LDAY),
  );
}
function sykDraw(B) {
  const R = sykRules(SYK),
    view = { fam: () => sykFam(R), doc: sykDoc, sak: () => sykCase(R) }[SYK.role],
    top0 = [".ppf", ".ppw"].map((q) => B.querySelector(q)?.scrollTop || 0),
    same = B.dataset.role === SYK.role,
    at = document.activeElement,
    spot = B.contains(at) ? [...B.querySelectorAll("button,input,summary")].indexOf(at) : -1;
  B.dataset.role = SYK.role;
  B.replaceChildren(
    el(
      "header",
      {},
      el("div", {}, el("small", {}, "Prototype"), el("h2", { tabindex: "-1" }, fixAt(PRO.i)[0])),
      el(
        "span",
        { class: "seg2", role: "group", "aria-label": "Hvem du er" },
        [
          ["fam", "Familien"],
          ["doc", "Sykehuset"],
          ["sak", "Saksbehandleren"],
        ].map(([k, w]) => el("button", { type: "button", "aria-pressed": SYK.role === k, onclick: () => sykSet({ role: k }) }, w)),
      ),
      el(
        "span",
        { class: "seg2", role: "group", "aria-label": "Hvor i forløpet" },
        SMOM.map(([w, o], k) =>
          el(
            "button",
            {
              type: "button",
              "aria-pressed": SYK.mom === k,
              onclick: () => sykSet({ mom: k, ...o, sent: k > 0 && SYK.sent }, w + ": barnet er " + o.age + " år."),
            },
            w,
          ),
        ),
      ),
      el("button", { type: "button", class: "shut", onclick: protoShut }, "Lukk"),
    ),
    el(
      "div",
      { class: "ppb syk" },
      el("section", { class: "ppf", "aria-label": "Det du ser" }, el("div", { class: "pph" }, view())),
      sykBack(R),
    ),
  );
  if (same) [".ppf", ".ppw"].forEach((q, k) => (B.querySelector(q).scrollTop = top0[k]));
  if (spot >= 0) [...B.querySelectorAll("button,input,summary")][spot]?.focus({ preventScroll: true });
}
