import type { SiteContent } from "../schema";

export const hu: SiteContent = {
  lang: "hu",
  meta: {
    title: "Csendút az Adventben",
    description:
      "Hét állomás, egy körülbelül egyórás út a karácsony történetében. Budaörs, PostArt.",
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
      "Ha egy kicsit megállnál. Ha kiszakadnál a mindennapok zajából, a teendők és az ünnepi készülődés forgatagából. Ha lenne egy órád, ami csak a tiéd.",
      "A Csendút az Adventben egy különleges, önálló élmény, ahol hét állomáson keresztül járhatod végig a karácsony történetét – talán egy egészen új szemszögből.",
      "Egy körülbelül egyórás útra hívunk, ahol nem csupán szemlélője leszel a karácsony történetének. Különleges installációkon keresztül léphetsz be annak egy-egy pillanatába, és fedezheted fel a történetet egy egészen új nézőpontból.",
      "Ez nem előadás, nincs színpad és nincs közönség. Nem kell senkihez igazodnod és nem kell megfelelned senkinek. Egyedül, párban vagy akár családdal is elindulhatsz, és a saját tempódban járhatod végig az állomásokat.",
    ],
  },
  pause: {
    id: "megallas",
    eyebrow: "Megállás",
    title: "Van, amikor a legjobb, amit tehetünk, hogy megállunk.",
    paragraphs: [
      "Az év vége gyakran tele van teendőkkel, találkozásokkal és elvárásokkal. Adventben különösen könnyű úgy készülődni, hogy közben éppen arra nem jut idő, ami igazán a lényeg. A Csendút egy meghívás: lassíts le és időzz!",
    ],
    highlight: "Hét állomás, egy út, mely tovább kísér.",
  },
  path: {
    id: "az-ut",
    eyebrow: "Az út",
    title: "Hét állomáson keresztül – egy út befelé, mely tovább kísér.",
    paragraphs: [
      "A Csendút egy végigjárható, hét állomásból álló adventi élmény. Minden állomás egy-egy gondolatot, kérdést vagy felismerést kínál. Lehet olvasni, figyelni, elidőzni, továbbindulni.",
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
      "Van, aki csendben szeret végigmenni az állomásokon. Más szívesen oszt meg egy gondolatot valakivel. Mindkettő rendben van. A Csendút teret ad annak, hogy úgy kapcsolódj, ahogyan számodra természetes. Kérjük tartsd tiszteletben, hogy mások esetleg csendre vágynak.",
    ],
  },
  when: {
    id: "mikor",
    eyebrow: "Mikor és hol",
    title: "Találkozzunk Budaörsön, a PostArtban.",
    intro: "Válaszd ki egy számodra megfelelő alkalmat, és engedd meg magadnak ezt a sétát.",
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
        question: "Kell hozzá vallási háttér?",
        answer: "Nem szükséges hozzá vallási háttér vagy előzetes ismeret.",
      },
      {
        question: "Hány éves kortól ajánlott?",
        answer: "12 éves kortól ajánlott.",
      },
      {
        question: "Mennyibe kerül, kell-e jelentkezni?",
        answer: "Ingyenes, regisztráció nélkül.",
      },
      {
        question: "Mikor érkezzek, és mennyi ideig tart?",
        answer:
          "Érkezz bármikor a megadott időszakban. Az út körülbelül egy óra, a saját tempódban.",
      },
    ],
    venueQuestion: "Hol van a helyszín?",
    organizerQuestion: "Kik szervezik?",
    organizerAnswer:
      "A Csendút az Adventben a Kőszikla Baptista Gyülekezet Budaörs szervezésében valósul meg.",
  },
  closing: {
    id: "varunk",
    headline: "Szeretettel hívunk egy különleges adventi sétára a budaörsi PostArtba!",
    paragraphs: ["Csak gyere, ajándékozz magadnak egy órát, és engedd, hogy megszólítson valami."],
  },
  footer: {
    line: "Csendút az Adventben · Budaörs, PostArt",
    privacy: "Ez az oldal nem használ sütiket, és nem követ téged.",
  },
};
