import type { SiteContent } from "../schema";

export const hu: SiteContent = {
  lang: "hu",
  meta: {
    title: "Csendút az Adventben",
    description:
      "Hét állomás, egy nagyjából egyórás csendes séta a karácsony történetén át. Ingyenes, Budaörs, PostArt.",
    imageAlt: "A Csendút az Adventben plakátja: egy szalmakupac gyertyafényben.",
  },
  nav: [
    { id: "csendut", label: "Csendút" },
    { id: "meghivas", label: "Meghívás" },
    { id: "megallas", label: "Megállás" },
    { id: "az-ut", label: "Az út" },
    { id: "kivel", label: "Kivel" },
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
      "Hét állomás, egy körülbelül egyórás út a karácsony történetében. Ingyenes, regisztráció nélkül. Érkezz bármikor a megadott időszakban.",
  },
  hero: {
    id: "csendut",
    title: "CSENDÚT",
    tagline: "AZ ADVENTBEN",
    band: "Hét állomás. Egy történet.",
    scrollCue: "Görgess",
  },
  invitation: {
    id: "meghivas",
    eyebrow: "Meghívás",
    headline: "Mi lenne, ha idén adventben nem sietnél tovább?",
    paragraphs: [
      "Ha megállnál egy kicsit. Ha egy órára kiléphetnél a teendők, a listák és az ünnepi készülődés forgatagából. Ha lenne egy órád, ami tényleg csak a tiéd.",
      "A Csendút az Adventben egy csendes séta hét állomáson át, amely végigvezet a karácsony történetén – talán úgy, ahogy még sosem láttad.",
      "Nem nézőként érkezel. Az installációk között te magad léphetsz be a történet egy-egy pillanatába: leülhetsz, körülnézhetsz, elidőzhetsz benne.",
      "Nincs színpad, nincs előadás, és nincs közönség sem. Nem kell megfelelned senkinek, és nem kell sietned. Jöhetsz egyedül, kettesben vagy a családdal – mindenki a saját tempójában halad.",
    ],
  },
  pause: {
    id: "megallas",
    eyebrow: "Megállás",
    title: "Van, amikor a legjobb, amit tehetünk, hogy megállunk.",
    paragraphs: [
      "Az év vége sokszor csupa rohanás: teendők, találkozások, elvárások. Adventben könnyű úgy készülődni, hogy éppen nem marad idő pont arra, amiről ez az ünnep szól. A Csendút erre egy szelíd meghívás: lassíts le, és maradj egy kicsit.",
    ],
    highlight: "Hét állomás, egy út – és valami, ami veled marad.",
  },
  path: {
    id: "az-ut",
    eyebrow: "Az út",
    title: "Hét állomáson át – egy út befelé, amely tovább kísér.",
    paragraphs: [
      "Az állomások egymás után következnek, és mindegyik a karácsonyi történet egy-egy pillanatát, kérdését vagy gondolatát tárja eléd. Olvashatsz, nézelődhetsz, elidőzhetsz – és ha készen állsz, továbbindulsz.",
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
        text: "„Íme az Isten Báránya!” Állj a pap helyére, akinek ki kell mondania a végső szót.",
      },
      {
        title: "Nagyhét eseményei",
        text: "A bevonulás, a kert csendje és a tenyér, amely átadja a terhet.",
      },
      {
        title: "Jézus és Barabás",
        text: "Két név, két „fiú”, egy választás. Figyeld meg, mi ragad meg benned.",
      },
      {
        title: "A kereszt",
        text: "A páskabárány ősi mintázata a Golgota csendjében.",
      },
      {
        title: "Betlehem jászol",
        text: "Ugyanaz a jászol. A történet ugyanaz – de te már nem vagy ugyanaz.",
      },
    ],
  },
  who: {
    id: "kivel",
    eyebrow: "Kivel",
    title: "Egyedül vagy szeretteiddel, a saját tempódban.",
    paragraphs: [
      "Van, aki szívesebben megy végig csendben, és van, aki egy-egy gondolatot megoszt a mellette lévővel. Mindkettő pont jó így. Úgy légy jelen, ahogy neked természetes – csak arra kérünk, vigyázz mások csendjére is.",
    ],
  },
  when: {
    id: "mikor",
    eyebrow: "Mikor és hol",
    title: "Találkozzunk Budaörsön, a PostArtban.",
    intro:
      "Válaszd ki a neked kedves alkalmat, és ajándékozd meg magad ezzel a sétával. A nyitvatartási időn belül bármikor érkezhetsz.",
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
      address: "Budaörs, Clementis László u. 2, 2040",
      mapUrl:
        "https://www.google.com/maps/place//data=!4m2!3m1!1s0x4741de229018ec63:0x1253e4d4c263e4d0?sa=X&ved=1t:8290&ictx=111",
    },
  },
  organizer: {
    label: "Szervező",
    name: "Kőszikla Baptista Gyülekezet Budaörs",
    url: "https://www.kosziklagyulekezet.hu",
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
        question: "Kell hozzá vallási háttér vagy előzetes tudás?",
        answer:
          "Nem. Nem szükséges hozzá vallási háttér vagy előzetes ismeret. Az állomások a karácsony jól ismert történetét járják körül, és mindenkit szeretettel várunk, bárhonnan érkezik is.",
      },
      {
        question: "Mennyibe kerül? Kell előre jelentkezni?",
        answer:
          "Ingyenes, regisztráció nélkül. Nem kell jegyet váltanod vagy időpontot foglalnod – egyszerűen csak gyere el.",
      },
      {
        question: "Mennyi ideig tart?",
        answer:
          "Nagyjából egy órát, de ez csak irány. Mindenki a saját tempójában halad: van, aki tovább időzik egy-egy állomásnál, és van, aki hamarabb továbbindul.",
      },
      {
        question: "Mi vár az állomásokon?",
        answer:
          "Hét installáció, amely a karácsony történetének egy-egy pillanatát idézi meg szalmával, kővel, tompa fénnyel és csenddel. Rövid szövegek segítenek elcsendesedni és elgondolkodni, és van, ahol le is ülhetsz.",
      },
      {
        question: "Kell beszélgetnem, vagy részt vennem valamiben?",
        answer:
          "Nem. Senki nem kér tőled semmit: nincs vezetés, nincs feladat, és nincs közönség. Végigmehetsz csendben, vagy halkan megoszthatod a gondolataidat azzal, akivel jöttél.",
      },
      {
        question: "Hány éves kortól ajánlott? Hozhatok gyereket?",
        answer:
          "A Csendút 12 éves kortól ajánlott. Ha nagyobb gyerekkel érkezel, járjátok végig együtt, a saját tempótokban.",
      },
    ],
    datesQuestion: "Mikor jöhetek?",
    datesAnswer:
      "Négy alkalommal várunk. A nyitvatartási időn belül bármikor érkezhetsz – mivel a séta nagyjából egy óra, érdemes legalább egy órával zárás előtt megérkezni.",
    venueQuestion: "Hol van a helyszín?",
    venueNote: "Budaörs régi belvárosában, a Templom tér közelében.",
    organizerQuestion: "Kik szervezik?",
    organizerAnswer:
      "A Csendút az Adventben a budaörsi Kőszikla Baptista Gyülekezet szervezésében jön létre.",
    contactPrompt: "Kérdésed van? Írj nekünk bátran:",
  },
  closing: {
    id: "varunk",
    headline: "Szeretettel hívunk erre a különleges adventi sétára a budaörsi PostArtba!",
    paragraphs: [
      "Csak gyere el – ajándékozz magadnak egy órát, és engedd, hogy megszólítson valami.",
    ],
  },
  footer: {
    line: "Csendút az Adventben · Budaörs, PostArt",
    privacy: "Ez az oldal nem használ sütiket, és nem követ téged.",
  },
};
