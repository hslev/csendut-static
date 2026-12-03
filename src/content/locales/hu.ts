import type { SiteContent } from "../schema";

/** The organizer's website: linked in the footer and in the privacy notice. */
const ORGANIZER_URL = "https://www.kosziklagyulekezet.hu";

/** The organizer as a legal entity, from its own details: the controller in the privacy notice. */
const CONTROLLER = {
  name: "Kőszikla Baptista Gyülekezet",
  address: "2040 Budaörs, Liget u. 3/2.",
  taxNumber: "18017764-1-13",
  /** The congregation's address for any enquiry, including requests about personal data. */
  email: "info@kosziklagyulekezet.hu",
};

export const hu: SiteContent = {
  lang: "hu",
  meta: {
    title: "Csendút az Adventben",
    description:
      "Hét állomás, nagyjából egy óra csend és a karácsony története. Ingyenes adventi séta Budaörsön, a PostArtban.",
    imageAlt: "A Csendút az Adventben plakátja: egy szalmakupac gyertyafényben.",
  },
  nav: [
    { id: "csendut", label: "Csendút" },
    { id: "meghivas", label: "Meghívás" },
    { id: "megallas", label: "Megállás" },
    { id: "az-ut", label: "Az út" },
    { id: "a-te-utad", label: "A te utad" },
    { id: "mikor", label: "Mikor és hol" },
    { id: "kerdesek", label: "Kérdések" },
    { id: "varunk", label: "Várunk" },
  ],
  labels: {
    navAria: "Az oldal részei",
    openMap: "Megnyitás a térképen",
    mapCredit: "Térképadatok: © OpenStreetMap-közreműködők",
    addToCalendar: "Naptárba",
    occasionPast: "Már lezajlott",
  },
  calendar: {
    eventTitle: "Csendút az Adventben",
    eventDescription:
      "Hét állomás, nagyjából egy óra csendes séta a karácsony történetén át. Ingyenes, regisztráció nélkül. Érkezz bármikor a nyitvatartási időn belül.",
  },
  hero: {
    id: "csendut",
    title: "CSENDÚT",
    tagline: "AZ ADVENTBEN",
    band: "Hét állomás. Egy történet.",
    scrollCue: "Indulj el",
  },
  invitation: {
    id: "meghivas",
    eyebrow: "Meghívás",
    headline: "Mi lenne, ha idén adventben nem sietnél tovább?",
    paragraphs: [
      "Az advent sokunk számára sűrű időszak. Ajándékokat szerzünk be, ünnepi menüt tervezünk, iskolai műsorokra járunk, igyekszünk minden feladatunk végére érni, és időt szakítani szeretteinkre.",
      "Mindeközben talán ott él bennünk a vágy, hogy az ünnep ennél több legyen. Hogy ne csak elteljenek a napok, hanem valóban meg is éljük őket. Hogy jelen legyünk mások és önmagunk számára is. Hogy történjen valami, ami túlmutat a pillanaton. Valami, ami bennünk születik, velünk történik, és talán örökre velünk marad.",
      "A Csendút az Adventben teret és időt ad ennek a vágynak. Hét állomáson keresztül egy különleges történetbe hív, amely a karácsony üzenetének mélyebb rétegeit tárja fel. Az installációk, az érzékszerveinket megszólító élmények és az apró mozdulatok segítenek, hogy ne csupán megismerd a történetet, hanem részese is legyél.",
      "Nem nézőként, hanem átélőként.",
    ],
  },
  pause: {
    id: "megallas",
    eyebrow: "Megállás",
    title: "Van, amikor a megállás a legtöbb, amit tehetünk magunkért.",
    paragraphs: [
      "Megállni. Csendben lenni. Önmagunk számára jelen lenni. Ez nagyobb kihívás, mint gondolnánk.",
      "A csend lehet hívogató és megnyugtató, de néha hangos vagy akár ijesztő is. Hiszen amikor elcsendesedik körülöttünk a világ, meghalljuk a saját gondolatainkat, érzéseinket, kérdéseinket is.",
      "Mégis, a csendben valami olyasmivel is találkozhatunk, ami túlmutat rajtunk.",
    ],
    highlight: "Hét állomás, egy út, és valami, ami veled marad.",
  },
  path: {
    id: "az-ut",
    eyebrow: "Az út",
    title: "Lépj be a csendbe, hét állomáson át.",
    paragraphs: [
      "A Csendút során hét állomáson, hét installáción haladhatsz végig, amelyek egyetlen történetté kapcsolódnak össze.",
      "Minden állomáson találsz egy rövid olvasnivalót, amely továbbvezet a történetben. Apró mozdulatok, felfedezésre hívó feladatok és érzékszerveidet megszólító élmények segítenek abban, hogy ne csak olvasd, hanem figyelmeddel és jelenléteddel is kövesd a történetet.",
    ],
    stationsLabel: "A hét állomás",
    stations: [
      {
        title: "Láss.",
        text: "A figyelem a látással kezdődik, de akkor válik belsővé, ha képesek vagyunk túllátni azon, amit a szemünk lát.",
      },
      {
        title: "Tapints.",
        text: "Vannak érintések, amelyek nem a bőrünkig jutnak. Valamit megmozdítanak bennünk, amit szavakkal nehéz kifejezni.",
      },
      {
        title: "Hallgasd.",
        text: "Vannak szavak, amelyeknek súlya van. Bár kívülről érkeznek, bennünk visszhangoznak. Talán éppen ettől válnak igazán jelentőssé.",
      },
      {
        title: "Közelíts.",
        text: "Ehhez közelség és bátorság kell. Ha vállaljuk a kockázatát, valami mindkét oldalon megváltozik.",
      },
      {
        title: "Gondolkodj.",
        text: "Két út. Két lehetőség. A válasz sokszor egy jó kérdéssel kezdődik.",
      },
      {
        title: "Figyeld meg.",
        text: "Néha egyetlen apró részlet változtatja meg azt, ahogyan az egészet látjuk.",
      },
      {
        title: "Reflektálj.",
        text: "Ugyanaz a kép, mint az első. Mégis mást látsz benne. Talán nem a kép változott, hanem te.",
      },
    ],
  },
  who: {
    id: "a-te-utad",
    eyebrow: "A te utad",
    title: "Egyedül vagy társaságban, de a magad útján.",
    paragraphs: [
      "Egyedül és társaságban is érkezhetsz. Az állomásokon viszont mindenki önállóan és csendben halad, így te is zavartalanul jelen lehetsz önmagad számára, és elmélyülhetsz a gondolataidban. Az út végén megoszthatod a megélésed azokkal, akikkel érkeztél.",
    ],
    guidesIntro:
      "A Csendút hét állomása és a történet mindenki számára ugyanaz. Háromféle megközelítés közül választhatsz, attól függően, mennyire vagy jártas a Biblia világában, és milyen módon szeretnél kapcsolódni a történethez.",
    guidesLabel: "Háromféle megközelítés",
    guides: [
      {
        name: "Felfedező",
        text: "Válaszd ezt az utat, ha nem olvasod rendszeresen a Bibliát, és szeretnél új történeteket, összefüggéseket és gondolatokat felfedezni. Nem szükséges előzetes bibliai ismeret, csak nyitottság és kíváncsiság.",
      },
      {
        name: "Szemlélődő",
        text: "Válaszd ezt az utat, ha ismered a bibliai történeteket, és szereted magad elé képzelni a helyszíneket, beleélni magad az eseményekbe. Engedd, hogy a történet ne csak gondolatban, hanem érzéseidben is megelevenedjen!",
      },
      {
        name: "Elmélkedő",
        text: "Válaszd ezt az utat, ha otthonosan mozogsz a Bibliában, és szívesen mélyülsz el a történet hátterében. A bibliai hivatkozások, történelmi összefüggések és apró részletek segítségével fedezhetsz fel újabb rétegeket.",
      },
    ],
  },
  when: {
    id: "mikor",
    eyebrow: "Mikor és hol",
    title: "Állj meg velünk Budaörsön, a PostArtban.",
    intro:
      "Négy alkalom közül választhatsz. A nyitvatartási időn belül bármikor megérkezhetsz, és a saját tempódban haladhatsz végig az állomásokon. Az út nagyjából egy óráig tart, ezért zárás előtt legalább egy órával érdemes elindulnod.",
    occasions: [
      { date: "2026-12-14", from: "16:00", to: "22:30" },
      { date: "2026-12-15", from: "16:00", to: "22:30" },
      { date: "2026-12-17", from: "16:00", to: "19:00" },
      { date: "2026-12-19", from: "12:00", to: "19:00" },
    ],
    freeEntryConfirmed: true,
    venue: {
      name: "PostArt",
      city: "Budaörs",
      address: "2040 Budaörs, Clementis László u. 2",
      mapUrl:
        "https://www.google.com/maps/place//data=!4m2!3m1!1s0x4741de229018ec63:0x1253e4d4c263e4d0?sa=X&ved=1t:8290&ictx=111",
    },
  },
  organizer: {
    label: "Szervező",
    name: "Kőszikla Baptista Gyülekezet Budaörs",
    url: ORGANIZER_URL,
    mission: "Isten szeretetének továbbadása őszinte emberi kapcsolatokon keresztül.",
    missionCredit: "a gyülekezet küldetése",
  },
  contact: {
    label: "Kapcsolattartó",
    name: "Szabados Zsófia",
    email: "szabados.zsofia@kosziklagyulekezet.hu",
  },
  faq: {
    id: "kerdesek",
    eyebrow: "Kérdések",
    title: "Amit előre érdemes tudnod",
    items: [
      {
        question: "Mi ez pontosan?",
        answer:
          "Egy csendes séta hét állomáson át, egyetlen történetté összekapcsolva. Minden állomáson találsz egy rövid olvasnivalót, apró mozdulatokat, felfedezésre hívó feladatokat és az érzékszerveidet megszólító élményeket. Lassan haladva elmélyedhetsz a gondolataidban, megéléseidben és érzéseidben, és nem csak olvasod, hanem át is éled a karácsony történetét.",
      },
      {
        question: "Mennyibe kerül? Kell előre jelentkezni?",
        answer:
          "Ingyenes, és nem kell hozzá regisztrálnod. Nem kell jegyet váltanod vagy időpontot foglalnod: egyszerűen érkezz, amikor neked megfelel.",
      },
      {
        question: "Hány éves kortól ajánlott?",
        answer:
          "Az állomások hosszabb megállásra, elcsendesedésre és elmélyülésre hívnak, ezért a Csendút 16 éves kortól ajánlott.",
      },
      {
        question: "Hozhatok kisebb gyereket? Van gyermekfelügyelet?",
        answer:
          "Sajnos a helyszínen nem tudunk gyermekfelügyeletet biztosítani. Ha kisebb gyerek is van a családodban, válassz olyan alkalmat, amikor valaki más vigyázhat rá, vagy ha ketten jöttök, járjátok végig az utat felváltva. Így mindenki zavartalanul jelen lehet a csendben, te pedig nyugodtan időzhetsz az állomásokon.",
      },
    ],
    walkItems: [
      {
        question: "Kell részt vennem valamiben?",
        answer:
          "Semmi sem kötelező. Nincs vezetés és nincs közönség. Az állomásokon apró mozdulatok és felfedezésre hívó feladatok segítenek, hogy átéld a történetet, de azt is te döntöd el, mit próbálsz ki belőlük, és meddig időzöl el rajtuk. Nem kell megosztanod semmit a séta után, beszélgetned sem kell. Ez az idő most csak a tiéd.",
      },
    ],
    organizerQuestion: "Kik szervezik?",
    organizerAnswer: {
      before: "A Csendút az Adventben a budaörsi ",
      linked: "Kőszikla Baptista Gyülekezet",
      after: " szervezésében jön létre.",
    },
    contactPrompt: "Kérdésed van? Írj nekünk bátran:",
  },
  closing: {
    id: "varunk",
    headline: "Szeretettel várunk a Csendúton, a budaörsi PostArtban.",
    paragraphs: [
      "Ajándékozz magadnak egy órát. Állj meg, légy jelen, és engedd meg, hogy megszólítson a történet. Lehet valami olyanra találsz rá, amire nem is számítottál.",
    ],
  },
  footer: {
    line: "Csendút az Adventben · Budaörs, PostArt",
    privacy: "Ez az oldal nem használ sütiket, és nem követ téged.",
    privacyLink: "Adatkezelési tájékoztató",
  },
  privacy: {
    meta: {
      title: "Adatkezelési tájékoztató · Csendút az Adventben",
      description:
        "Hogyan bánik a Csendút az Adventben oldala az adataiddal: nem használ sütiket, nem követ, és semmit nem gyűjt rólad.",
    },
    eyebrow: "Adatvédelem",
    title: "Adatkezelési tájékoztató",
    intro:
      "Szeretnénk, ha az oldalunkon is ugyanolyan nyugodtan időzhetnél, mint a Csendúton. Ezért úgy készítettük el, hogy ne használjon sütiket, ne kövessen, és semmit ne gyűjtsön rólad. Itt leírjuk, pontosan mi történik, amikor megnyitod, és milyen jogaid vannak.",
    updated: "2026-11-28",
    updatedLabel: "Utoljára frissítve:",
    backLabel: "Vissza a Csendúthoz",
    sections: [
      {
        id: "roviden",
        title: "Röviden",
        blocks: [
          {
            list: [
              "Nem használunk sütiket (cookie-kat), és semmit nem tárolunk a böngésződben.",
              "Nincs látogatottságmérés, hirdetés vagy közösségimédia-gomb, és nem figyeljük, merre jársz az oldalon.",
              "Nincs regisztráció és nincs űrlap: az oldal semmilyen adatot nem kér tőled.",
              "A betűtípusokat, a képeket és a térképet is a saját tárhelyünkről töltjük be, így az oldal megnyitásakor más szolgáltató nem kap rólad adatot.",
              "Nem hozunk rólad automatizált döntést, és nem készítünk rólad profilt.",
              "Személyes adatot csak akkor kezelünk, ha e-mailt írsz nekünk, és csak arra, hogy válaszolhassunk.",
            ],
          },
        ],
      },
      {
        id: "adatkezelo",
        title: "Ki felel az adataidért?",
        blocks: [
          {
            p: "Az oldalt a Csendút az Adventben szervezője, a Kőszikla Baptista Gyülekezet üzemelteti. Az Európai Unió általános adatvédelmi rendelete (GDPR) szerint a gyülekezet az adatkezelő, és egyben a weboldal szolgáltatója is.",
          },
          {
            facts: [
              { term: "Név", value: CONTROLLER.name },
              { term: "Székhely", value: CONTROLLER.address },
              { term: "Adószám", value: CONTROLLER.taxNumber },
              { term: "E-mail", value: CONTROLLER.email, href: `mailto:${CONTROLLER.email}` },
              { term: "Honlap", value: "kosziklagyulekezet.hu", href: ORGANIZER_URL },
            ],
          },
        ],
      },
      {
        id: "sutik",
        title: "Sütik és helyi tárolás",
        blocks: [
          {
            p: "Az oldal nem helyez el sütit a készülékeden, nem használ helyi tárolót (például localStorage-t), és nem próbálja azonosítani a böngésződet.",
          },
          {
            p: "A háttérben szálló fények a böngésződtől csak annyit kérdeznek meg, mekkora a képernyő, és kérted-e a mozgások csökkentését. Ezt kizárólag a megjelenítéshez használjuk: nem tároljuk, és nem küldjük el sehová.",
          },
          {
            p: "Ezért nem kérünk tőled hozzájárulást, és nem jelenik meg sütisáv. Erre csak akkor volna szükség, ha az oldal a működéséhez nem feltétlenül szükséges adatot tárolna a készülékeden vagy olvasna ki onnan (az elektronikus hírközlésről szóló 2003. évi C. törvény 155. § (4) bekezdése).",
          },
        ],
      },
      {
        id: "megnyitas",
        title: "Amikor megnyitod az oldalt",
        blocks: [
          {
            p: "Ahhoz, hogy az oldal megjelenjen, a böngésződ a tárhelyszolgáltatónk szerveréhez kapcsolódik, és ilyenkor, mint minden weboldal megnyitásakor, technikai adatokat küld: az IP-címedet, a megnyitás idejét, a kért oldal címét és a böngésződ típusát.",
          },
          {
            p: "Az oldalt a Netlify szolgáltatás tárolja. Mint minden tárhely, a Netlify kiszolgálói is megkapják az IP-címedet és a fenti technikai adatokat, amikor megnyitod az oldalt, a Netlify pedig ezeket a saját adatvédelmi nyilatkozata szerint kezeli. Azért ezt a tárhelyet választottuk, hogy az oldal biztonságosan és megbízhatóan elérhető legyen; ennek jogalapja a jogos érdekünk (GDPR 6. cikk (1) bekezdés f) pont). Nem kapcsoltunk be a Netlifynél látogatottságmérést, és semmilyen statisztikát nem készítünk a látogatókról.",
          },
          {
            p: "A Netlify, Inc. az Amerikai Egyesült Államokban működik, ezért az adataid az Európai Unión kívülre is kerülhetnek. A Netlify tanúsította, hogy megfelel az EU–USA adatvédelmi keretrendszer (EU–U.S. Data Privacy Framework) elveinek, így az adatok továbbítása az Európai Bizottság megfelelőségi határozatán alapul (GDPR 45. cikk). Ahol ez szükséges, a Netlify az Európai Bizottság általános szerződési feltételeit is alkalmazza.",
          },
          {
            facts: [
              { term: "Tárhelyszolgáltató", value: "Netlify, Inc." },
              {
                term: "Címe",
                value: "101 2nd Street, San Francisco, CA 94105, Amerikai Egyesült Államok",
              },
              {
                term: "Elérhetősége",
                value: "privacy@netlify.com",
                href: "mailto:privacy@netlify.com",
              },
              {
                term: "A naplók megőrzése",
                value:
                  "A Netlify nem ad meg pontos időtartamot: adatvédelmi nyilatkozata szerint addig őrzi az adatokat, ameddig az adatgyűjtés céljához szükséges, vagy ameddig jogszabály megköveteli.",
              },
              {
                term: "Adatvédelmi nyilatkozata",
                value: "netlify.com/privacy",
                href: "https://www.netlify.com/privacy/",
              },
            ],
          },
        ],
      },
      {
        id: "level",
        title: "Ha írsz nekünk",
        blocks: [
          {
            p: "Ha e-mailben megkeresel minket, a neved, az e-mail-címed és a leveled tartalma eljut hozzánk. Ezeket csak arra használjuk, hogy válaszoljunk neked, és senkinek nem adjuk tovább.",
          },
          {
            p: "Ennek jogalapja a jogos érdekünk, hogy válaszolhassunk annak, aki hozzánk fordul (GDPR 6. cikk (1) bekezdés f) pont). A leveleket az e-mail-szolgáltatónk tárolja, aki adatfeldolgozóként jár el. Kérjük, csak annyit írj meg magadról, amennyi a válaszhoz szükséges.",
          },
          {
            facts: [
              {
                term: "Megőrzés",
                value:
                  "A Csendúttal kapcsolatos leveleket 2027. január 31-ig őrizzük meg, utána töröljük őket.",
              },
            ],
          },
        ],
      },
      {
        id: "hivatkozasok",
        title: "Naptárfájlok és külső hivatkozások",
        blocks: [
          {
            p: "A naptárfájlok (.ics) előre elkészítve találhatók az oldalon. Letöltésükkor hozzánk nem jut el semmilyen adat, a tárhelyszolgáltató pedig csak a fent leírt technikai adatokat kapja meg.",
          },
          {
            p: "Az oldalon a Google Térképre, az OpenStreetMap oldalára és a szervező gyülekezet honlapjára mutató hivatkozások is vannak. Ezek csak akkor nyílnak meg, ha rájuk kattintasz, és onnantól az adott oldal saját adatkezelési szabályai érvényesek.",
          },
        ],
      },
      {
        id: "jogaid",
        title: "A jogaid",
        blocks: [
          { p: "Bármikor kérheted tőlünk:" },
          {
            list: [
              "tájékoztatást arról, hogy kezelünk-e rólad személyes adatot, és ha igen, milyet és miért (hozzáférés, GDPR 15. cikk);",
              "a pontatlan adataid helyesbítését (16. cikk);",
              "az adataid törlését (17. cikk);",
              "az adatkezelés korlátozását (18. cikk).",
            ],
          },
          {
            p: "Tiltakozhatsz is a jogos érdeken alapuló adatkezelés ellen (21. cikk). Kérésedet írd meg a fenti e-mail-címre. Díjmentesen, legkésőbb egy hónapon belül válaszolunk.",
          },
        ],
      },
      {
        id: "panasz",
        title: "Ha panaszod van",
        blocks: [
          {
            p: "Ha úgy érzed, hogy nem bántunk jól az adataiddal, kérjük, először írj nekünk, hogy rendbe hozhassuk. Panaszt tehetsz az adatvédelmi hatóságnál is:",
          },
          {
            facts: [
              {
                term: "Hatóság",
                value: "Nemzeti Adatvédelmi és Információszabadság Hatóság (NAIH)",
              },
              { term: "Cím", value: "1055 Budapest, Falk Miksa utca 9–11." },
              { term: "Levélcím", value: "1363 Budapest, Pf. 9." },
              { term: "Telefon", value: "+36 1 391 1400", href: "tel:+3613911400" },
              {
                term: "E-mail",
                value: "ugyfelszolgalat@naih.hu",
                href: "mailto:ugyfelszolgalat@naih.hu",
              },
              { term: "Honlap", value: "naih.hu", href: "https://naih.hu" },
            ],
          },
          {
            p: "Bírósághoz is fordulhatsz. A pert választásod szerint a lakóhelyed vagy a tartózkodási helyed szerinti törvényszék előtt is megindíthatod.",
          },
        ],
      },
      {
        id: "valtozas",
        title: "Ha változik ez a tájékoztató",
        blocks: [
          {
            p: "Ha az oldal működése változik, például új szolgáltatást kapcsolunk be, ezt a tájékoztatót még a változás előtt frissítjük. Az érvényes változat mindig itt olvasható, a frissítés dátumával.",
          },
          {
            p: "A tájékoztató az Európai Unió általános adatvédelmi rendelete (2016/679/EU, GDPR), az információs önrendelkezési jogról és az információszabadságról szóló 2011. évi CXII. törvény (Infotv.), az elektronikus kereskedelmi szolgáltatásokról szóló 2001. évi CVIII. törvény és az elektronikus hírközlésről szóló 2003. évi C. törvény alapján készült.",
          },
        ],
      },
    ],
  },
};
