/* ---- What each service of a life asks of the one who needs it, as AI has read it out of what the service is. Nobody has checked it (rule 4), and it is said where it stands.
   The first letter: "s" one must send something in, "a" it comes by itself, "t" an offer one takes part in without a form that counts, "k" only when there is a dispute or
   something is wrong. A digit after it ties those that are instead of each other, so that they count once. Then what one must tell or prove, by the letters of KNOWN. ---- */
const LDAY = "29. desember 2026",
  KNOWN = {
    P: ["Navn, adresse og familie", "Folkeregisteret"],
    I: ["Inntekt og formue", "Skatteetaten"],
    J: ["Arbeidsforhold", "Aa-registeret hos Nav"],
    B: ["Bolig og eiendom", "Kartverket"],
    H: ["Helseopplysninger", "Lege eller sykehus"],
    U: ["Utdanning og karakterer", "Vitnemålsportalen og skolen"],
    K: ["Kontonummer", "Kontoregisteret hos Skatteetaten"],
    F: ["Foretaket og hvem som styrer det", "Brønnøysundregistrene"],
  },
  ASKS = Object.fromEntries(
    `svangerskaps-og-barselomsorg t|stat-registrering-av-barn-foedt-i-norge a|stat-foedselsattest a|stat-navn-paa-barn sP|stat-farskap-erklaering s1P|stat-medmorskap s1P
helsestasjon-og-skolehelsetjeneste t|barnehageplass s2PB|redusert-foreldrebetaling-i-barnehage sPI|tilrettelegging-barnehage-nedsatt-funksjonsevne sPH|spesialpedagogisk-hjelp-foer-skolealder sPH
flerspraaklig-stoette-i-barnehage t|trygt-og-godt-barnehagemiljoe k|stat-pleiepenger-for-sykt-barn sPIJH|stat-opplaeringspenger sPIJH|stat-omsorgspenger sPJH|stat-grunnstoenad sPHK
stat-hjelpestoenad s3PHK|stat-forhoeyet-hjelpestoenad s3PHK|stat-reisestoette-for-pasientreiser sPHK|individuell-plan-og-koordinator sPH|habilitering-og-rehabilitering sPH
korttidsopphold-i-institusjon sPH|barn-som-paaroerende t|stoette-til-paaroerende sPH|korttidsutlaan-av-hjelpemidler sPH|stat-stoenad-til-bil-og-spesialutstyr sPIH
grunnskoleopplaering a|skoleplass-og-skolebytte sPB|skolefritidsordning sPB|redusert-foreldrebetaling-i-sfo sPI|skoleskyss sPB|trygt-og-godt-skolemiljoe k
individuelt-tilrettelagt-opplaering s4PHU|pedagogisk-psykologisk-tjeneste s4PHU|tannhelsetjeneste a|bekymringsmelding-og-undersoekelse-i-barnevernet s5P|stat-bekymringsmelding-til-barnevernet s5P
hjelpetiltak-fra-barnevernet sPIH|barnevernstiltak t|fosterhjem t|familieraad t|bedre-tverrfaglig-innsats sPHU|overgrepsmottak t|ettervern-i-barnevernet sPU
stat-mekling-ved-samlivsbrudd sP|stat-delt-fast-bosted-for-barn sPB|stat-foreldreansvar-registrere-eller-endre sP|stat-barnebidrag sPIK|stat-bidragsforskudd sPIK|stat-utvidet-barnetrygd sPB
stat-foreldretvist k|stat-fordeling-av-reisekostnader-ved-samvaer k|videregaaende-opplaering s6PU|laereplass-og-fagopplaering s6PU|utdannings-og-yrkesveiledning t
stat-utstyrsstipend-og-annen-stoette-til-videregaaende-skole sPUK|stat-borteboerstipend sPBU|stat-inntektsavhengig-stipend sPIU|oppfolgingstjenesten t|klage-paa-karakter k
stemmegivning-ved-valg a|stat-sesjon sPHU|stat-foerstegangstjeneste a|stat-foererkort-ta-foerste-eller-utvide-med-ny-klasse sPH|stat-pass sP|stat-nasjonalt-id-kort sP
stat-fullmakt-til-aa-bruke-helsenorge-for-andre sP|stat-flytting-i-norge s7PB|stat-bostoette sPIBK|stat-klage-i-husleietvist k|kommunal-utleiebolig sPIB|stat-bolignummer-registrere-eller-endre s7PB
stat-opptak-til-hoeyere-utdanning-gjennom-samordna-opptak s8PU|stat-opptak-til-universitet-og-hoegskole s8PU|stat-laan-og-stipend-til-universitet-og-hoegskole-i-norge s9PIUK
stat-laan-og-stipend-til-fagskole s9PIUK|stat-omgjoering-av-studielaan-til-stipend a|stat-sykestipend sPHU|stat-klage-paa-eksamen k|stat-skattekort-og-frikort sIJ
stat-rapportering-av-arbeidsforhold-til-aa-registeret a|stat-politiattest sPJ|stat-hms-kort sPJ|stat-tips-om-daarlige-arbeidsforhold k|stat-skattemelding-for-personer sPIB
stat-oppholdstillatelse-for-faglaerte s1PIJU|stat-registrering-for-eu-eoes-borgere s1PJ|stat-familieinnvandring-for-ektefelle-og-samboer s1PIB|stat-beskyttelse-asyl s1P|stat-flytting-til-norge s2PBJ
stat-d-nummer s2PJ|bosetting-av-flyktninger t|introduksjonsprogram sPJU|opplaering-i-norsk-og-samfunnskunnskap sPU|stat-godkjenning-av-hoeyere-utdanning-fra-utlandet sPU
stat-bytte-av-utenlandsk-foererkort-til-norsk sPH|tuberkuloseundersoekelse a|stat-permanent-oppholdstillatelse sPIJU|stat-norsk-statsborgerskap sPU|stat-proevingsattest-foer-ekteskap sP
vigsel sP|stat-vigselsattest a|stat-navneendring sP|stat-tinglysing-av-ektepakt sPB|startlaan s3PIBK|stat-boliglaan s3PIBJ|stat-tinglysing-av-skjoete-ved-overfoering-av-eiendom s4PB
stat-tinglysing-av-overfoert-borettslagsandel s4PB|stat-tinglysing-av-pant-i-bolig sPB|stat-grunnboksutskrift-og-kopi-av-tinglyst-dokument sB|innsyn-i-byggesaksarkiv sPB|innsyn-i-eiendomsskatt a
stat-foreldrepenger s3PIJ|stat-engangsstoenad-ved-foedsel-eller-adopsjon s3PIK|stat-svangerskapspenger sPIJH|stat-barnetrygd a|stat-kontantstoette s2PK|familiens-hus t|foreldreveiledningskurs t
stat-foreldrestipend sPU|fastlege t|legevakt-og-oyeblikkelig-hjelp t|stat-sykepenger sPIJH|stat-arbeidsavklaringspenger-aap sPIJH|stat-legemidler-paa-blaa-resept a|stat-innsyn-i-pasientjournal a
psykiske-helse-og-rustjenester sPH|fysioterapi-og-ergoterapi sPH|stat-hjelpemidler-og-tilrettelegging-paa-arbeidsplassen sPJH|stat-erstatning-for-pasientskade k|stat-registrering-som-arbeidssoeker sPJU
stat-dagpenger sPIJK|stat-meldekort sPJ|stat-tiltakspenger sPIJK|stat-tilleggsstoenader-ved-arbeidsrettede-tiltak sPJK|stat-loennsgaranti k|stat-melding-om-permittering-eller-nedbemanning a
oekonomisk-stoenad sPIBK|kvalifiseringsprogram sPIJ|opplysning-raad-og-veiledning t|arbeidstrening-og-lavterskel-arbeid sPJ|stat-registrering-av-enkeltpersonforetak s5PF|stat-registrering-av-aksjeselskap s5PF
stat-registrering-av-underenhet sPF|stat-registrering-av-reelle-rettighetshavere sPF|naeringsveiledning t|etablererproeven sP|serveringsbevilling sPIF|melding-om-virksomhet-som-kan-paavirke-helsen sFB
stat-skattemelding-for-naeringsdrivende-og-selskaper sPIF|stat-innsending-av-aarsregnskap sIF|stat-forskuddsskatt sPIF|stat-forsikring-for-smaa-bedrifter-mot-sykepengeutgifter sIF
stat-registrering-av-lag-foreninger-og-sameier s6PF|stat-registrering-i-frivillighetsregisteret s6PF|frivilligsentral-og-frivillighetsregister t|generelle-tilskuddsordninger sIFK|idrettstilskudd sIFK
kulturmidler sIFK|spillemidler sIFB|leie-av-kommunale-lokaler sFP|arrangement-paa-kommunal-grunn sFP|stat-separasjon s7P|stat-skilsmisse s7P|stat-ektefellebidrag k
stat-overgangsstoenad-til-enslig-mor-eller-far sPIJB|stat-offentlig-skifte-av-doedsbo-eller-fellesbo s1PIB|stat-uskiftet-bo s1PIB|krisesenter t|forhaandskonferanse-i-byggesak sPB
byggesaksbehandling sPB|dispensasjon-etter-plan-og-bygningsloven sPB|melding-om-bygg-uten-soeknadsplikt sPB|utslippstillatelse-for-mindre-avloepsanlegg sPB|vann-og-avloep sPB
stat-laan-til-oppgradering-av-bolig sPIBK|stat-klage-i-plan-og-byggesaker k|stat-registrere-paaroerende sP|stat-stadfesting-av-fremtidsfullmakt sPH|stat-oppnevning-av-verge sPIH|hukommelsesteam sPH
stat-pleiepenger-i-livets-sluttfase sPIJH|stat-ufoeretrygd sPIJH|stat-ufoerepensjon sPIJH|stat-honnoerkort a|stat-sletting-av-studielaan-for-ufoere sPI|brukerstyrt-personlig-assistanse sPH
aktiv-paa-dagtid t|stat-alderspensjon sPIK|stat-alderspensjon-statens-pensjonskass sPIJK|stat-afp-i-privat-sektor s8PIJ|stat-livsvarig-afp s8PIJ|seniorsenter t|treningsgrupper-for-eldre t
kulturelle-spaserstokken t|sorggrupper t|stat-omstillingsstoenad-til-etterlatte sPIJ|stat-ektefellepensjon sPIK|forebyggende-hjemmebesoek a|digital-hjelp t|matombringing sPH|dagsenter-for-eldre sPH
helse-og-omsorgstjenester-i-hjemmet sPIH|trygghetsalarm sPIH|velferdsteknologi sPH|tilskudd-til-etablering-og-tilpasning-av-bolig sPIBH|tt-kort sPH|dagaktivitetstilbud-demens sPH|omsorgsbolig sPIBH
plass-i-sykehjem sPIH|lindrende-behandling sPH|helsehjelp-uten-samtykke k|ombud-for-helse-og-omsorg k|stat-klage-paa-helse-og-omsorgstjenester k|gravferd-og-fri-grav sP|stat-gravferdsstoenad sPIK
stat-stoenad-ved-baaretransport sPK|stat-skifteattest-ved-privat-skifte s1PI|stat-proklama-i-doedsbo sP|stat-avdoedes-skattemelding-og-skatteoppgjoer sPI|stat-tinglysing-av-arvet-eiendom-eller-borettslagsandel sPB
stat-sletting-av-studielaan-ved-doedsfall a|stat-barnepensjon sPIK|avgjoerelse-ved-uenighet-om-gravferd k`
      .split(/[|\n]/)
      .map((x) => x.trim().split(" ")),
  );
/* Those that most people in the event must send in. The others are for some of them, by income, health or choice, and are left out when everyone in a year is counted. */
const MOST = new Set(
  `stat-navn-paa-barn stat-farskap-erklaering stat-medmorskap barnehageplass stat-pleiepenger-for-sykt-barn stat-omsorgspenger stat-hjelpestoenad stat-reisestoette-for-pasientreiser
individuell-plan-og-koordinator skolefritidsordning stat-bekymringsmelding-til-barnevernet bekymringsmelding-og-undersoekelse-i-barnevernet hjelpetiltak-fra-barnevernet stat-mekling-ved-samlivsbrudd
stat-delt-fast-bosted-for-barn stat-foreldreansvar-registrere-eller-endre stat-barnebidrag stat-utvidet-barnetrygd videregaaende-opplaering laereplass-og-fagopplaering
stat-utstyrsstipend-og-annen-stoette-til-videregaaende-skole stat-sesjon stat-foererkort-ta-foerste-eller-utvide-med-ny-klasse stat-pass stat-flytting-i-norge
stat-opptak-til-hoeyere-utdanning-gjennom-samordna-opptak stat-opptak-til-universitet-og-hoegskole stat-laan-og-stipend-til-universitet-og-hoegskole-i-norge stat-laan-og-stipend-til-fagskole
stat-skattekort-og-frikort stat-skattemelding-for-personer stat-oppholdstillatelse-for-faglaerte stat-registrering-for-eu-eoes-borgere stat-familieinnvandring-for-ektefelle-og-samboer stat-beskyttelse-asyl
stat-flytting-til-norge stat-d-nummer stat-proevingsattest-foer-ekteskap vigsel stat-navneendring stat-tinglysing-av-skjoete-ved-overfoering-av-eiendom stat-tinglysing-av-overfoert-borettslagsandel
stat-tinglysing-av-pant-i-bolig stat-foreldrepenger stat-engangsstoenad-ved-foedsel-eller-adopsjon stat-sykepenger stat-arbeidsavklaringspenger-aap stat-registrering-som-arbeidssoeker stat-dagpenger
stat-meldekort stat-registrering-av-enkeltpersonforetak stat-registrering-av-aksjeselskap stat-skattemelding-for-naeringsdrivende-og-selskaper stat-forskuddsskatt
stat-registrering-av-lag-foreninger-og-sameier stat-registrering-i-frivillighetsregisteret generelle-tilskuddsordninger stat-separasjon stat-skilsmisse byggesaksbehandling stat-registrere-paaroerende
stat-ufoeretrygd stat-alderspensjon stat-afp-i-privat-sektor stat-livsvarig-afp stat-omstillingsstoenad-til-etterlatte helse-og-omsorgstjenester-i-hjemmet trygghetsalarm
korttidsutlaan-av-hjelpemidler plass-i-sykehjem gravferd-og-fri-grav stat-skifteattest-ved-privat-skifte stat-offentlig-skifte-av-doedsbo-eller-fellesbo stat-uskiftet-bo
stat-avdoedes-skattemelding-og-skatteoppgjoer`.split(/\s+/),
);
/* One proposal for each event: [what it is called, what happens instead, the questions that only the person can answer]. An answer names the services it starts; those that
   no question names start by themselves. Written by AI. ---- */
const FIX = {
  fodt: [
    "Fødselen er søknaden",
    "Sykehuset melder fødselen. Da settes nummer, foreldre, helsestasjon og barnetrygd i gang, og foreldrene velger bare navnet.",
    [
      [
        "Hvem er barnets andre forelder?",
        [
          ["Far", ["stat-farskap-erklaering"]],
          ["Medmor", ["stat-medmorskap"]],
          ["Vi er gift, dere vet det", []],
        ],
      ],
      [
        "Vil dere velge navn nå?",
        [
          ["Ja", ["stat-navn-paa-barn"]],
          ["Senere", []],
        ],
      ],
    ],
  ],
  bhg: [
    "Riktig pris fra første dag",
    "Barnehageplassen og prisen er samme sak. Kommunen henter inntekten fra Skatteetaten, og ingen må søke om lavere pris.",
    [
      [
        "Trenger barnet ekstra hjelp?",
        [
          ["Nei", []],
          ["Ja, vi vil snakke om det", ["tilrettelegging-barnehage-nedsatt-funksjonsevne", "spesialpedagogisk-hjelp-foer-skolealder"]],
        ],
      ],
    ],
  ],
  syktbarn: [
    "Én legeerklæring for alt",
    "Sykehuset sender én erklæring. Nav, kommunen og reisekontoret bruker den samme, og én koordinator svarer foreldrene.",
    [
      [
        "Må en av dere være borte fra jobb?",
        [
          ["Ja", ["stat-pleiepenger-for-sykt-barn", "stat-opplaeringspenger", "stat-omsorgspenger"]],
          ["Nei", []],
        ],
      ],
      [
        "Hva trenger dere hjemme?",
        [
          ["Avlastning", ["korttidsopphold-i-institusjon", "stoette-til-paaroerende"]],
          ["Hjelpemidler eller bil", ["korttidsutlaan-av-hjelpemidler", "stat-stoenad-til-bil-og-spesialutstyr"]],
          ["Ikke noe nå", []],
        ],
      ],
    ],
  ],
  skole: [
    "Skolestart i ett svar",
    "Skoleplassen er klar. SFO, pris og skyss følger adressen og inntekten som alt er kjent.",
    [
      [
        "Skal barnet gå på SFO?",
        [
          ["Ja", ["skolefritidsordning", "redusert-foreldrebetaling-i-sfo"]],
          ["Nei", []],
        ],
      ],
      [
        "Trenger barnet ekstra hjelp?",
        [
          ["Nei", []],
          ["Ja", ["individuelt-tilrettelagt-opplaering", "pedagogisk-psykologisk-tjeneste"]],
        ],
      ],
    ],
  ],
  vern: [
    "Én dør for barnet",
    "Den som er bekymret, sier det ett sted. Barnet får én voksen, og tjenestene deler det de har lov til.",
    [
      [
        "Haster det?",
        [
          ["Ja", ["stat-bekymringsmelding-til-barnevernet", "bekymringsmelding-og-undersoekelse-i-barnevernet"]],
          ["Nei, vi trenger råd", ["bedre-tverrfaglig-innsats"]],
        ],
      ],
    ],
  ],
  tohjem: [
    "Avtalen gjør resten",
    "Foreldrene skriver én avtale hos mekleren. Bosted, foreldreansvar, bidrag og barnetrygd følger av den.",
    [
      [
        "Hvor skal barnet bo?",
        [
          ["Like mye hos begge", ["stat-delt-fast-bosted-for-barn"]],
          ["Mest hos én", ["stat-utvidet-barnetrygd"]],
        ],
      ],
      [
        "Er dere enige om bidraget?",
        [
          ["Ja", []],
          ["Nei, Nav må regne", ["stat-barnebidrag", "stat-bidragsforskudd"]],
        ],
      ],
    ],
  ],
  vgs: [
    "Støtten følger skoleplassen",
    "Når skoleplassen er klar, regner Lånekassen ut stipendet. Eleven sier bare fra ved flytting hjemmefra.",
    [
      [
        "Må du bo borte fra foreldrene?",
        [
          ["Nei", []],
          ["Ja", ["stat-borteboerstipend"]],
        ],
      ],
    ],
  ],
  myndig: [
    "18-årsbrevet",
    "Ett brev på bursdagen sier hva som endrer seg, og hva man kan bestille med ett trykk.",
    [
      [
        "Hva vil du bestille?",
        [
          ["Pass og ID-kort", ["stat-pass", "stat-nasjonalt-id-kort"]],
          ["Førerkort", ["stat-foererkort-ta-foerste-eller-utvide-med-ny-klasse"]],
          ["Ingenting nå", []],
        ],
      ],
    ],
  ],
  ut: [
    "Flytt én gang",
    "Flyttemeldingen går til alle som bruker adressen. Bostøtten blir regnet ut på nytt av seg selv.",
    [
      [
        "Leier eller eier du?",
        [
          ["Leier", ["stat-bostoette"]],
          ["Eier", []],
          ["Trenger et sted å bo", ["kommunal-utleiebolig", "stat-bostoette"]],
        ],
      ],
    ],
  ],
  studier: [
    "Studieplass med lån i samme svar",
    "Den som takker ja til plassen, får tilbud om lån og stipend i samme svar.",
    [
      [
        "Vil du ha lån og stipend?",
        [
          ["Ja", ["stat-laan-og-stipend-til-universitet-og-hoegskole-i-norge", "stat-laan-og-stipend-til-fagskole"]],
          ["Nei", []],
        ],
      ],
    ],
  ],
  jobb: [
    "Jobben melder seg selv",
    "Arbeidsgiveren melder jobben én gang. Skattekortet blir riktig, og kortene man trenger, blir bestilt.",
    [
      [
        "Krever jobben noe av dette?",
        [
          ["Politiattest", ["stat-politiattest"]],
          ["HMS-kort", ["stat-hms-kort"]],
          ["Ingen av dem", []],
        ],
      ],
    ],
  ],
  ny: [
    "Vis hvem du er én gang",
    "Ett oppmøte med pass. Politiet, Skatteetaten, Nav og kommunen bruker den samme kontrollen, og nummer, adresse og opplæring følger etter.",
    [
      [
        "Hvorfor kommer du?",
        [
          ["Jobb", ["stat-oppholdstillatelse-for-faglaerte"]],
          ["Fra et EU- eller EØS-land", ["stat-registrering-for-eu-eoes-borgere"]],
          ["Familie", ["stat-familieinnvandring-for-ektefelle-og-samboer"]],
          ["Beskyttelse", ["stat-beskyttelse-asyl", "bosetting-av-flyktninger", "introduksjonsprogram"]],
        ],
      ],
      [
        "Har du med deg noe som må godkjennes?",
        [
          ["Utdanning", ["stat-godkjenning-av-hoeyere-utdanning-fra-utlandet"]],
          ["Førerkort", ["stat-bytte-av-utenlandsk-foererkort-til-norsk"]],
          ["Nei", []],
        ],
      ],
    ],
  ],
  sammen: [
    "Ett ja, og så er dere gift",
    "Prøving, vigsel og nytt navn i samme bestilling. Attesten kommer etter vigselen.",
    [
      [
        "Vil noen bytte navn?",
        [
          ["Ja", ["stat-navneendring"]],
          ["Nei", []],
        ],
      ],
      [
        "Vil dere ha særeie?",
        [
          ["Ja", ["stat-tinglysing-av-ektepakt"]],
          ["Nei", []],
        ],
      ],
    ],
  ],
  bolig: [
    "Boligkjøpet i ett oppgjør",
    "Kjøper, selger, bank og Kartverket arbeider i samme sak. Opplysningene om boligen følger med.",
    [
      [
        "Trenger du startlån?",
        [
          ["Ja", ["startlaan"]],
          ["Nei", []],
        ],
      ],
      [
        "Hva kjøper du?",
        [
          ["Hus eller selveier", ["stat-tinglysing-av-skjoete-ved-overfoering-av-eiendom"]],
          ["Borettslag", ["stat-tinglysing-av-overfoert-borettslagsandel"]],
        ],
      ],
    ],
  ],
  barn: [
    "Termindatoen setter alt i gang",
    "Jordmoren melder termin. Nav regner ut hva familien har rett til, og viser det som ett forslag de kan godta.",
    [
      [
        "Hvordan vil dere dele permisjonen?",
        [
          ["Likt", ["stat-foreldrepenger"]],
          ["Vi velger selv", ["stat-foreldrepenger"]],
          ["Vi har ikke hatt jobb", ["stat-engangsstoenad-ved-foedsel-eller-adopsjon"]],
        ],
      ],
      [
        "Hva vil dere etter permisjonen?",
        [
          ["Barnehage", ["barnehageplass"]],
          ["Være hjemme litt til", ["stat-kontantstoette"]],
          ["Vet ikke ennå", []],
        ],
      ],
    ],
  ],
  syk: [
    "Sykmeldingen er nok",
    "Legen skriver det én gang. Nav, arbeidsgiveren og kommunen får den delen de trenger, og én plan følger den som er syk.",
    [
      [
        "Hva er viktigst for deg nå?",
        [
          ["Å beholde jobben", ["stat-hjelpemidler-og-tilrettelegging-paa-arbeidsplassen"]],
          ["Noen å snakke med", ["psykiske-helse-og-rustjenester"]],
          ["Å trene meg opp", ["fysioterapi-og-ergoterapi"]],
        ],
      ],
    ],
  ],
  ledig: [
    "Pengene kommer når lønnen stopper",
    "Arbeidsgiveren melder at jobben slutter. Nav vet lønnen, regner ut dagpengene og spør bare om det som er nytt.",
    [
      [
        "Vil du ha hjelp til å finne jobb?",
        [
          ["Ja", ["arbeidstrening-og-lavterskel-arbeid"]],
          ["Nei, jeg søker selv", []],
        ],
      ],
      [
        "Klarer du husleien denne måneden?",
        [
          ["Ja", []],
          ["Nei", ["oekonomisk-stoenad"]],
        ],
      ],
    ],
  ],
  firma: [
    "Ett svar på hva bedriften trenger",
    "Gründeren sier hva bedriften skal gjøre. Registrering, skatt og tillatelser kommer som én liste, og opplysningene går igjen.",
    [
      [
        "Hva slags bedrift?",
        [
          ["Bare meg", ["stat-registrering-av-enkeltpersonforetak"]],
          [
            "Aksjeselskap",
            ["stat-registrering-av-aksjeselskap", "stat-registrering-av-reelle-rettighetshavere", "stat-innsending-av-aarsregnskap"],
          ],
        ],
      ],
      [
        "Skal du servere mat?",
        [
          ["Ja", ["serveringsbevilling", "etablererproeven"]],
          ["Nei", []],
        ],
      ],
    ],
  ],
  lag: [
    "Søk én gang, få svar fra alle",
    "Laget skriver én søknad og én rapport. Kommunen og statens ordninger leser den samme.",
    [
      [
        "Hva trenger laget?",
        [
          ["Penger", ["generelle-tilskuddsordninger", "idrettstilskudd", "kulturmidler"]],
          ["Et lokale", ["leie-av-kommunale-lokaler"]],
          ["Et arrangement", ["arrangement-paa-kommunal-grunn"]],
        ],
      ],
    ],
  ],
  brudd: [
    "Enige på én dag",
    "De som er enige, søker sammen ett sted. Adresse, skatt og støtte følger av svaret.",
    [
      [
        "Har dere barn under 16 år?",
        [
          ["Ja", ["stat-mekling-ved-samlivsbrudd", "stat-overgangsstoenad-til-enslig-mor-eller-far"]],
          ["Nei", []],
        ],
      ],
    ],
  ],
  bygge: [
    "Svar mens du tegner",
    "Tegningen blir sjekket mot plan og regler med én gang. Det som er greit, blir godkjent, og saksbehandleren får resten.",
    [
      [
        "Hva skal du bygge?",
        [
          ["Noe lite, som bod eller garasje", ["melding-om-bygg-uten-soeknadsplikt"]],
          ["Tilbygg eller nytt hus", ["byggesaksbehandling", "forhaandskonferanse-i-byggesak"]],
          ["Noe planen ikke tillater", ["byggesaksbehandling", "dispensasjon-etter-plan-og-bygningsloven"]],
        ],
      ],
    ],
  ],
  parorende: [
    "Ett nummer for familien",
    "Den som er pårørende, blir registrert én gang og får én kontakt i kommunen. Alle tjenestene ser det samme.",
    [
      [
        "Hva er vanskeligst nå?",
        [
          ["Å få fri fra jobben", ["stat-omsorgspenger"]],
          ["Økonomien til mor eller far", ["stat-stadfesting-av-fremtidsfullmakt", "stat-oppnevning-av-verge"]],
          ["Hukommelsen svikter", ["hukommelsesteam"]],
        ],
      ],
    ],
  ],
  ufor: [
    "Avklart i én sak",
    "Nav, pensjonskassen og Lånekassen bruker samme vedtak. Den som er syk, slipper å bevise det flere ganger.",
    [
      [
        "Har du studielån?",
        [
          ["Ja", ["stat-sletting-av-studielaan-for-ufoere"]],
          ["Nei", []],
        ],
      ],
      [
        "Har du jobbet i det offentlige?",
        [
          ["Ja", ["stat-ufoerepensjon"]],
          ["Nei", []],
        ],
      ],
    ],
  ],
  pensjon: [
    "Hele pensjonen i ett bilde",
    "Nav og pensjonskassene viser én sum. Ett svar starter alle utbetalingene.",
    [
      [
        "Når vil du begynne?",
        [
          ["Nå", []],
          ["Litt etter litt", []],
          ["Jeg vil jobbe videre", []],
        ],
      ],
      [
        "Hvor jobbet du sist?",
        [
          ["I det offentlige", ["stat-alderspensjon-statens-pensjonskass", "stat-livsvarig-afp"]],
          ["I det private", ["stat-afp-i-privat-sektor"]],
        ],
      ],
    ],
  ],
  alene: [
    "Noen ringer deg",
    "Dødsfallet er kjent. Støtten blir regnet ut uten søknad, og kommunen ringer for å høre hvordan det går.",
    [
      [
        "Hva ville hjulpet nå?",
        [
          ["Å møte andre", ["sorggrupper", "dagsenter-for-eldre"]],
          ["Middag levert hjem", ["matombringing"]],
          ["Ingenting nå", []],
        ],
      ],
    ],
  ],
  hjelp: [
    "Ett besøk, én plan",
    "Én fra kommunen kommer hjem. Alarm, middag, hjelpemidler og stell blir ordnet i samme vedtak.",
    [
      [
        "Hva er vanskelig hjemme?",
        [
          ["Stell og medisiner", ["helse-og-omsorgstjenester-i-hjemmet"]],
          ["Å føle seg trygg", ["trygghetsalarm", "velferdsteknologi"]],
          ["Å komme seg ut", ["tt-kort", "dagaktivitetstilbud-demens"]],
        ],
      ],
    ],
  ],
  sykehjem: [
    "Plassen er klar når du er det",
    "Kommunen kjenner behovet fra hjemmesykepleien. Familien svarer på hva som er viktig, ikke på det som alt står i journalen.",
    [
      [
        "Er det for en kort tid?",
        [
          ["Ja", ["korttidsopphold-i-institusjon"]],
          ["Nei", ["plass-i-sykehjem"]],
        ],
      ],
    ],
  ],
  dod: [
    "Én melding når noen dør",
    "Legen melder dødsfallet. Alt som kan stanses eller starte av seg selv, gjør det. Familien får én side med de få valgene som er deres.",
    [
      [
        "Hvordan vil dere gjøre opp arven?",
        [
          ["Vi gjør det selv", ["stat-skifteattest-ved-privat-skifte", "stat-proklama-i-doedsbo"]],
          ["Ektefellen blir sittende med alt", ["stat-uskiftet-bo"]],
          ["Retten skal gjøre det", ["stat-offentlig-skifte-av-doedsbo-eller-fellesbo"]],
        ],
      ],
      [
        "Eide den som døde, en bolig?",
        [
          ["Ja", ["stat-tinglysing-av-arvet-eiendom-eller-borettslagsandel"]],
          ["Nei", []],
        ],
      ],
    ],
  ],
};
