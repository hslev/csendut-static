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
      "Ha megállnál egy kicsit. Ha egy órára kiléphetnél a teendők, a listák és az ünnepi készülődés forgatagából. Ha lenne egy órád, ami tényleg csak a tiéd.",
      "A Csendút az Adventben egy csendes séta hét állomáson át, amely végigvezet a karácsony történetén, és azon is túl: azon, ami a jászol után következett. Talán úgy, ahogy még sosem láttad.",
      "Nem nézőként érkezel. Az installációk között te magad léphetsz be a történet egy-egy pillanatába: leülhetsz, körülnézhetsz, elidőzhetsz benne.",
      "Nincs színpad, nincs előadás, és nincs közönség sem. Nem kell megfelelned senkinek, és nem kell sietned. Jöhetsz egyedül, kettesben vagy a családdal. Mindenki a saját tempójában halad.",
    ],
  },
  pause: {
    id: "megallas",
    eyebrow: "Megállás",
    title: "Van, amikor megállni a legjobb, amit tehetünk.",
    paragraphs: [
      "Az év vége sokszor csupa rohanás: teendők, találkozások, elvárások. Adventben könnyű úgy készülődni, hogy pont arra nem marad idő, amiről ez az ünnep szól. A Csendút szelíd meghívás: lassíts le, és maradj egy kicsit.",
    ],
    highlight: "Hét állomás, egy út, és valami, ami veled marad.",
  },
  path: {
    id: "az-ut",
    eyebrow: "Az út",
    title: "Hét állomáson át vezet egy út befelé, amely tovább kísér.",
    paragraphs: [
      "Az állomások egymás után következnek, és mindegyik a karácsonyi történet egy-egy pillanatát, kérdését vagy gondolatát tárja eléd. Olvashatsz, nézelődhetsz, elidőzhetsz, és ha készen állsz, továbbindulhatsz.",
    ],
    stationsLabel: "A hét állomás",
    stations: [
      {
        title: "Kit látsz?",
        text: "Egy kővályú, benne egy bepólyált gyermek. Szalma, tompa fény, csend. Csak figyeld.",
      },
      {
        title: "Betlehem",
        text: "A bárányok legelője. Ülj le a báránybőrre, és képzeld el a pásztorok éjszakáját.",
      },
      {
        title: "Jordánnál",
        text: "Egy ember a folyóparton így mutat Jézusra: „Íme az Isten Báránya!” Állj a pap helyére, akinek ki kell mondania a végső szót.",
      },
      {
        title: "Nagyhét eseményei",
        text: "Jézus utolsó hete Jeruzsálemben: az ünnepélyes bevonulás, a kert csendje és a tenyér, amely átadja a terhet.",
      },
      {
        title: "Jézus és Barabás",
        text: "Két név, két „fiú”, egy választás. Figyeld meg, mi ragad meg benned.",
      },
      {
        title: "A kereszt",
        text: "Egy ősi ünnep bárányának története, amely a kereszt alatt új értelmet kap.",
      },
      {
        title: "Betlehem jászol",
        text: "Ugyanaz a jászol. A történet ugyanaz, de te már nem vagy ugyanaz.",
      },
    ],
  },
  who: {
    id: "a-te-utad",
    eyebrow: "A te utad",
    title: "Egyedül vagy szeretteiddel. A magad módján.",
    paragraphs: [
      "Egyedül is jöhetsz, és szeretteiddel is: a hét állomást együtt járhatjátok végig, de útközben mindenki csendben marad, hogy a többiek is elmélyülhessenek. Ha van egy gondolatod, amit meg szeretnél osztani, tartogasd a végére, és mondd el annak, akivel jöttél. Úgy légy jelen, ahogy neked természetes.",
    ],
    guidesIntro:
      "Az út és a hét állomás mindenkinek ugyanaz, de háromféleképpen járhatod végig. Válaszd azt, amelyik a legközelebb áll hozzád:",
    guidesLabel: "Háromféleképpen járhatod végig",
    guides: [
      {
        name: "Szemlélődő",
        text: "Neked szól, ha jólesik elcsendesedni, és szívesebben érzékelsz, mint elemzel. Lassan, szelíd szavakkal kísér: arra hív, hogy megállj, körülnézz, megérints, és belehelyezkedj a jelenetbe. Nem kell semmit megfejtened. Elég, ha jelen vagy.",
      },
      {
        name: "Intellektuális",
        text: "Neked szól, ha szereted érteni, mi rejlik egy történet mélyén. Állomásról állomásra történeti háttér, a korabeli zsidó hagyományok magyarázata, források és elgondolkodtató kérdések kísérnek. Ami a fejedben letisztul, talán a szívedig is elér.",
      },
      {
        name: "Felfedező",
        text: "Neked szól, ha most találkozol először ezzel a történettel, vagy egyszerűen kíváncsi vagy, miért ilyen fontos a karácsony a keresztényeknek. Egyszerű szavakkal kísér, és nem kell hozzá semmilyen előismeret. A kérdéseidet és a kételyeidet is nyugodtan hozhatod.",
      },
    ],
  },
  when: {
    id: "mikor",
    eyebrow: "Mikor és hol",
    title: "Találkozzunk Budaörsön, a PostArtban.",
    intro:
      "Válassz egy neked megfelelő alkalmat, és ajándékozd meg magad ezzel a sétával. A nyitvatartási időn belül bármikor érkezhetsz.",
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
    title: "Amit előre érdemes tudni",
    items: [
      {
        question: "Mi ez pontosan?",
        answer:
          "Egy imaséta, vagyis egy régi keresztény hagyományt követő, csendes séta: lassan haladsz, minden megállónál elcsendesedsz, és figyelsz arra, ami benned megmozdul. Aki hisz, imádkozhat közben, aki nem, egyszerűen elgondolkodhat. Mindkettő ugyanúgy helyénvaló. Egy kép, egy rövid szöveg vagy egy kérdés segít elindulni, aztán addig maradsz, ameddig jólesik. A hét állomás Jézus történetét járja körül, a jászoltól a keresztig, majd újra vissza a jászolhoz.",
      },
      {
        question: "Kell hívőnek lennem?",
        answer:
          "Nem. Sem hitre, sem vallási vagy teológiai tudásra nincs szükséged, és semmit nem kell elfogadnod ahhoz, hogy eljöhess. Az állomások Jézus történetét mutatják be úgy, ahogy a Biblia elmondja, és mindenkit szeretettel várunk: azt is, aki hisz, azt is, aki keres, és azt is, aki csak kíváncsi. Ha most találkozol először ezzel a történettel, válaszd a Felfedezőt: kifejezetten neked szól.",
      },
      {
        question: "Mennyibe kerül? Kell előre jelentkezni?",
        answer:
          "Ingyenes, regisztráció nélkül. Nem kell jegyet váltanod vagy időpontot foglalnod. Egyszerűen csak gyere el.",
      },
      {
        question: "Mennyi ideig tart?",
        answer:
          "Nagyjából egy órát vesz igénybe, de nem kell az órát nézned. Mindenki a saját tempójában halad: van, aki tovább időzik egy-egy állomásnál, és van, aki hamarabb továbbindul.",
      },
      {
        question: "Mi vár az állomásokon?",
        answer:
          "Hét installáció, amely a karácsony történetének egy-egy pillanatát idézi meg szalmával, kővel, tompa fénnyel és csenddel. Rövid szövegek segítenek elcsendesedni és elgondolkodni, és van, ahol le is ülhetsz.",
      },
      {
        question: "Hány éves kortól ajánlott?",
        answer:
          "A Csendút 16 éves kortól ajánlott: az állomások hosszabb elcsendesedésre és elmélyült gondolkodásra hívnak, és ez ebben a korban válhat igazán személyes élménnyé. Ha 16 év feletti gyerekeddel érkezel, járjátok végig együtt, a saját tempótokban.",
      },
      {
        question: "Hozhatok kisebb gyereket? Van gyermekfelügyelet?",
        answer:
          "A helyszínen sajnos nem tudunk gyermekfelügyeletet biztosítani. Ha kisebb gyerek is van a családban, arra kérünk, hogy olyan alkalmat válassz, amikor valaki más vigyáz rá, vagy ha ketten jöttök, járjátok végig felváltva. Így mindenki zavartalanul elmerülhet a csendben, és te is nyugodtan időzhetsz az állomásokon.",
      },
    ],
    walkItems: [
      {
        question: "Kell részt vennem valamiben? Beszélgethetünk séta közben?",
        answer:
          "Nem. Senki nem kér tőled semmit: nincs vezetés, nincs feladat, és nincs közönség. Az út végig csendben zajlik: kérjük, ne beszélgessetek séta közben, hogy mások elmélyülését ne zavarjátok. A gondolataidat megoszthatod azzal, akivel jöttél, miután kiértetek.",
      },
    ],
    datesQuestion: "Mikor jöhetek?",
    datesAnswer:
      "Négy alkalommal várunk. A nyitvatartási időn belül bármikor érkezhetsz. Mivel a séta nagyjából egy óra, zárás előtt legalább egy órával érdemes megérkezni.",
    venueQuestion: "Hol van a helyszín?",
    venueNote: "Budaörs régi belvárosában, a Templom tér közelében.",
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
    headline: "Szeretettel várunk erre a különleges adventi sétára a budaörsi PostArtban!",
    paragraphs: [
      "Csak gyere el, ajándékozz magadnak egy órát, és engedd, hogy megszólítson valami.",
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
