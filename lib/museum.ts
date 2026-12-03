import type { SceneName } from "./scenes";

export type RoomId = "cosmos" | "vivant" | "numerique" | "matiere" | "planete";

export type Room = {
  id: RoomId;
  door: string;
  name: string;
  tagline: string;
  intro: string;
  color: string;
};

export type Img = { src: string; page: string; credit: string };

export type Item = {
  id: string;
  year: number;
  room: RoomId;
  title: string;
  text: string;
  why: string;
  source: { href: string; label: string };
  img?: Img;
};

export type Creation = {
  id: string;
  year: number;
  room: RoomId;
  title: string;
  text: string;
  seed: string;
};

/* ——— Images (Wikimedia Commons) ——— */
const C = "https://upload.wikimedia.org/wikipedia/commons/";
const page = (file: string) => `https://commons.wikimedia.org/wiki/File:${file}`;
/** Miniature 1280 px d'un fichier Commons (file = nom encodé, tel qu'il apparaît dans l'URL). */
const thumb = (path: string, file: string, credit: string): Img => ({
  src: `${C}thumb/${path}/${file}/1280px-${file}`,
  page: page(file),
  credit,
});
const full = (path: string, file: string, credit: string): Img => ({ src: `${C}${path}/${file}`, page: page(file), credit });

export const rooms: Room[] = [
  {
    id: "cosmos",
    door: "A",
    name: "Cosmos",
    tagline: "Regarder plus loin",
    intro:
      "Des robots sur Mars, une comète apprivoisée, un trou noir photographié : vingt ans où l’humanité a vu l’Univers comme jamais.",
    color: "#b48cff",
  },
  {
    id: "vivant",
    door: "B",
    name: "Vivant",
    tagline: "Comprendre et soigner",
    intro:
      "Reprogrammer une cellule, corriger un gène, prédire la forme d’une protéine : la biologie est devenue une science de l’ingénieur.",
    color: "#ff9fc4",
  },
  {
    id: "numerique",
    door: "C",
    name: "Numérique & IA",
    tagline: "Calculer, connecter, apprendre",
    intro:
      "Le smartphone, l’ordinateur à 35 dollars, les machines qui apprennent, les premiers qubits : l’informatique a changé d’échelle.",
    color: "#78edff",
  },
  {
    id: "matiere",
    door: "D",
    name: "Matière & Énergie",
    tagline: "Sonder l’infiniment petit",
    intro:
      "Du boson de Higgs au graphène, de la LED bleue à la fusion : comprendre la matière pour mieux produire et stocker l’énergie.",
    color: "#ffc981",
  },
  {
    id: "planete",
    door: "E",
    name: "Planète & Mobilité",
    tagline: "Habiter la Terre autrement",
    intro:
      "Des accords qui protègent l’ozone et l’océan, des fusées qui reviennent se poser, un avion solaire qui fait le tour du monde.",
    color: "#86f4b9",
  },
];

export const items: Item[] = [
  /* ——— Porte A · Cosmos ——— */
  {
    id: "stardust",
    year: 2006,
    room: "cosmos",
    title: "Les poussières de Wild 2",
    text: "En janvier 2006, la capsule de Stardust rapporte sur Terre des grains recueillis près de la comète Wild 2.",
    why: "Un échantillon conservé sur Terre peut être étudié de nouveau, avec des instruments qui n’existaient pas au départ de la sonde.",
    source: { href: "https://science.nasa.gov/mission/stardust/", label: "NASA" },
  },
  {
    id: "pluton",
    year: 2006,
    room: "cosmos",
    title: "Pluton devient planète naine",
    text: "L’Union astronomique internationale adopte une définition précise de « planète ». Pluton est reclassée planète naine.",
    why: "La science accepte de corriger ce qu’on apprenait à l’école quand les données changent.",
    source: { href: "https://www.iau.org/public/themes/pluto/", label: "UAI" },
    img: thumb("e/ef", "Pluto_in_True_Color_-_High-Res.jpg", "NASA / JHUAPL / SwRI · domaine public"),
  },
  {
    id: "kepler",
    year: 2009,
    room: "cosmos",
    title: "Kepler, chasseur d’exoplanètes",
    text: "Le télescope spatial Kepler fixe une même portion du ciel pour guetter les minuscules baisses de lumière des étoiles quand une planète passe devant.",
    why: "Il confirme plus de 2 600 planètes : on sait désormais que les étoiles ont presque toutes des planètes.",
    source: { href: "https://science.nasa.gov/mission/kepler/", label: "NASA" },
    img: full("4/45", "Kepler_Space_Telescope_spacecraft_model_2.png", "NASA · domaine public"),
  },
  {
    id: "curiosity",
    year: 2012,
    room: "cosmos",
    title: "Curiosity se pose sur Mars",
    text: "Un robot de 900 kg est descendu au sol par une « grue volante » dans le cratère Gale, et commence à analyser les roches martiennes.",
    why: "Il montre que Mars a jadis offert des conditions favorables à la vie microbienne.",
    source: { href: "https://science.nasa.gov/mission/msl-curiosity/", label: "NASA" },
    img: thumb("f/f3", "Curiosity_Self-Portrait_at_%27Big_Sky%27_Drilling_Site.jpg", "NASA / JPL-Caltech / MSSS · domaine public"),
  },
  {
    id: "philae",
    year: 2014,
    room: "cosmos",
    title: "Philae se pose sur une comète",
    text: "Après dix ans de voyage à bord de Rosetta, le module européen Philae atterrit sur la comète 67P/Tchourioumov-Guérassimenko.",
    why: "Une première : se poser sur un noyau de comète, à plus de 500 millions de km.",
    source: { href: "https://www.esa.int/Science_Exploration/Space_Science/Rosetta", label: "ESA" },
    img: full("9/95", "Philae_lander_%28transparent_bg%29.png", "ESA / ATG medialab · Wikimedia Commons"),
  },
  {
    id: "new-horizons",
    year: 2015,
    room: "cosmos",
    title: "New Horizons frôle Pluton",
    text: "Neuf ans après son lancement, la sonde survole Pluton et révèle un cœur de glace d’azote, des montagnes et une fine atmosphère bleue.",
    why: "Un point flou devient un monde, avec une géologie active.",
    source: { href: "https://science.nasa.gov/mission/new-horizons/", label: "NASA" },
    img: full("e/ee", "New_Horizons_spacecraft_model_1.png", "NASA · domaine public"),
  },
  {
    id: "trou-noir",
    year: 2019,
    room: "cosmos",
    title: "La première image d’un trou noir",
    text: "Le réseau Event Horizon Telescope relie des radiotélescopes du monde entier pour photographier l’ombre du trou noir de la galaxie M87.",
    why: "Une image impossible pour un seul télescope, obtenue en faisant de la Terre entière un instrument.",
    source: { href: "https://eventhorizontelescope.org/press-release-april-10-2019-astronomers-capture-first-image-black-hole", label: "EHT" },
    img: thumb("4/4f", "Black_hole_-_Messier_87_crop_max_res.jpg", "Event Horizon Telescope · CC BY 4.0"),
  },
  {
    id: "ingenuity",
    year: 2021,
    room: "cosmos",
    title: "Un hélicoptère vole sur Mars",
    text: "Ingenuity réussit le premier vol motorisé et contrôlé sur une autre planète, dans une atmosphère 100 fois moins dense que la nôtre.",
    why: "Prévu pour 5 vols, il en réalise 72.",
    source: { href: "https://science.nasa.gov/mission/mars-2020-perseverance/ingenuity-mars-helicopter/", label: "NASA" },
    img: thumb("c/c8", "NASA%27s_Ingenuity_helicopter_on_Mars_by_Perseverance_Mastcam-Z%2C_Sol_768_%2853475637956%29.jpg", "NASA / JPL-Caltech / ASU · CC BY 2.0"),
  },
  {
    id: "webb",
    year: 2022,
    room: "cosmos",
    title: "Les premières images de James Webb",
    text: "Le télescope spatial révèle en infrarouge les « Falaises cosmiques » de la nébuleuse de la Carène, une pouponnière d’étoiles.",
    why: "Regarder plus loin, c’est aussi regarder plus tôt dans l’histoire de l’Univers.",
    source: { href: "https://science.nasa.gov/mission/webb/webbs-first-images/", label: "NASA" },
    img: thumb("4/44", "NASA%E2%80%99s_Webb_Reveals_Cosmic_Cliffs%2C_Glittering_Landscape_of_Star_Birth.jpg", "NASA / ESA / CSA / STScI · domaine public"),
  },
  {
    id: "dart",
    year: 2022,
    room: "cosmos",
    title: "DART dévie un astéroïde",
    text: "Une sonde de la NASA percute volontairement le petit astéroïde Dimorphos et raccourcit son orbite d’une trentaine de minutes.",
    why: "Le premier test de défense planétaire : on sait désormais pousser un astéroïde.",
    source: { href: "https://science.nasa.gov/mission/dart/", label: "NASA" },
    img: full("f/f4", "Aftermath_of_DART_collision_with_Dimorphos_captured_by_LICIACube.png", "ASI / NASA · domaine public"),
  },
  {
    id: "rubin",
    year: 2025,
    room: "cosmos",
    title: "L’observatoire Vera C. Rubin ouvre les yeux",
    text: "Depuis le Chili, ses premières images montrent des millions de galaxies et des milliers d’astéroïdes jamais vus.",
    why: "Il va filmer tout le ciel austral pendant dix ans : un « film » de l’Univers.",
    source: { href: "https://rubinobservatory.org/news/first-look", label: "Rubin Observatory" },
    img: thumb("6/64", "Vera_C_Rubin_Observatory_in_the_Snow_%28IMG_0315-CC%29.jpg", "Rubin Observatory / NSF / AURA · CC BY 4.0"),
  },

  /* ——— Porte B · Vivant ——— */
  {
    id: "ips",
    year: 2006,
    room: "vivant",
    title: "Remonter le temps d’une cellule",
    text: "Shinya Yamanaka montre qu’avec quatre gènes, on peut reprogrammer une cellule adulte en cellule souche capable de tout devenir.",
    why: "Plus besoin d’embryons pour obtenir des cellules souches. Prix Nobel de médecine 2012.",
    source: { href: "https://www.nobelprize.org/prizes/medicine/2012/press-release/", label: "Prix Nobel" },
    img: full("3/3e", "Human_induced_pluripotent_stem_cell_colony_%2851816035910%29.jpg", "NIH · Wikimedia Commons"),
  },
  {
    id: "synthetique",
    year: 2010,
    room: "vivant",
    title: "Une cellule pilotée par un génome synthétique",
    text: "L’équipe de Craig Venter fabrique chimiquement le génome complet d’une bactérie et le transplante dans une cellule, qui se met à vivre selon ce code.",
    why: "On sait désormais écrire de l’ADN, pas seulement le lire.",
    source: { href: "https://www.science.org/doi/10.1126/science.1190719", label: "Science" },
  },
  {
    id: "crispr",
    year: 2012,
    room: "vivant",
    title: "Les ciseaux génétiques CRISPR",
    text: "Emmanuelle Charpentier et Jennifer Doudna montrent qu’on peut programmer CRISPR-Cas9 pour couper l’ADN à un endroit choisi.",
    why: "Un outil précis et peu coûteux pour la recherche médicale. Prix Nobel de chimie 2020.",
    source: { href: "https://www.nobelprize.org/prizes/chemistry/2020/press-release/", label: "Prix Nobel" },
    img: full("f/f0", "Streptococcus_pyogenes_Cas9-DNA-RNA_complex_PDB_4OO8.png", "Structure PDB 4OO8 · Wikimedia Commons"),
  },
  {
    id: "arnm",
    year: 2020,
    room: "vivant",
    title: "Les vaccins à ARN messager",
    text: "Moins d’un an après l’apparition du Covid-19, les premiers vaccins à ARNm sont autorisés, fruit de décennies de recherche.",
    why: "Katalin Karikó et Drew Weissman reçoivent le prix Nobel de médecine 2023 pour ces travaux.",
    source: { href: "https://www.nobelprize.org/prizes/medicine/2023/press-release/", label: "Prix Nobel" },
    img: thumb("b/b0", "Moderna_COVID-19_vaccine.jpg", "Wikimedia Commons"),
  },
  {
    id: "xeno",
    year: 2022,
    room: "vivant",
    title: "Un cœur de porc greffé à un humain",
    text: "À l’université du Maryland, des chirurgiens greffent pour la première fois un cœur de porc génétiquement modifié à un patient, qui vit deux mois.",
    why: "Une piste pour répondre à la pénurie d’organes à greffer.",
    source: { href: "https://www.medschool.umaryland.edu/news/2022/um-medicine-faculty-scientists-and-clinicians-perform-historic-first-successful-transplant-of-porcine-heart-into-adult-human-with-end-stage-heart-disease.html", label: "Univ. du Maryland" },
  },
  {
    id: "casgevy",
    year: 2023,
    room: "vivant",
    title: "Le premier traitement CRISPR autorisé",
    text: "Le Royaume-Uni autorise Casgevy, qui corrige les cellules sanguines de patients atteints de drépanocytose ou de bêta-thalassémie.",
    why: "Onze ans seulement entre une découverte de laboratoire et un traitement.",
    source: { href: "https://www.gov.uk/government/news/mhra-authorises-world-first-gene-therapy-that-aims-to-cure-sickle-cell-disease-and-transfusion-dependent-thalassemia", label: "MHRA" },
    img: full("a/ac", "Sickle_cell_01.jpg", "Globules rouges falciformes · Wikimedia Commons"),
  },
  {
    id: "alphafold",
    year: 2024,
    room: "vivant",
    title: "Prédire la forme des protéines",
    text: "Le prix Nobel de chimie récompense David Baker, Demis Hassabis et John Jumper pour la conception et la prédiction des structures des protéines.",
    why: "Un problème vieux de 50 ans, ouvert grâce à l’intelligence artificielle.",
    source: { href: "https://www.nobelprize.org/prizes/chemistry/2024/press-release/", label: "Prix Nobel" },
    img: thumb("4/48", "TriosePhosphateIsomerase_Ribbon_pastel_photo.png", "Wikimedia Commons · CC BY 3.0"),
  },

  /* ——— Porte C · Numérique & IA ——— */
  {
    id: "iphone",
    year: 2007,
    room: "numerique",
    title: "Internet entre dans la poche",
    text: "La présentation de l’iPhone lance la généralisation des smartphones tactiles : cartes, photos et web tiennent dans une main.",
    why: "Des milliards de personnes accèdent au savoir et aux autres depuis un seul objet.",
    source: { href: "https://www.apple.com/newsroom/2007/01/09Apple-Reinvents-the-Phone-with-iPhone/", label: "Apple Newsroom" },
    img: thumb("6/6d", "First_iPhone_Macworld_2007_DSCF1286.agr.jpg", "Wikimedia Commons · CC BY-SA 4.0"),
  },
  {
    id: "raspberry",
    year: 2012,
    room: "numerique",
    title: "Un ordinateur à 35 dollars",
    text: "Le Raspberry Pi, carte de la taille d’une carte bancaire, est conçu pour que tous les élèves puissent apprendre à programmer.",
    why: "Des dizaines de millions d’exemplaires, dans les classes, les labos et les ateliers.",
    source: { href: "https://www.raspberrypi.org/about/", label: "Raspberry Pi Foundation" },
    img: thumb("f/f1", "Raspberry_Pi_4_Model_B_-_Side.jpg", "Wikimedia Commons · CC BY-SA 4.0"),
  },
  {
    id: "alexnet",
    year: 2012,
    room: "numerique",
    title: "Les réseaux de neurones s’imposent",
    text: "Le réseau AlexNet écrase la compétition ImageNet de reconnaissance d’images, grâce à l’apprentissage profond et aux cartes graphiques.",
    why: "Le point de départ de la vague d’intelligence artificielle des années 2010.",
    source: { href: "https://proceedings.neurips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html", label: "NeurIPS" },
  },
  {
    id: "alphago",
    year: 2016,
    room: "numerique",
    title: "AlphaGo bat Lee Sedol",
    text: "Le programme de DeepMind bat l’un des meilleurs joueurs de go du monde, 4 parties à 1, à Séoul.",
    why: "Le go passait pour hors de portée des machines pour encore une décennie.",
    source: { href: "https://deepmind.google/research/breakthroughs/alphago/", label: "Google DeepMind" },
    img: thumb("6/6d", "Go_%2813%C3%9713%29_--_2021_--_6741.jpg", "Wikimedia Commons · CC BY-SA 4.0"),
  },
  {
    id: "sycamore",
    year: 2019,
    room: "numerique",
    title: "Un processeur quantique dépasse les supercalculateurs",
    text: "La puce Sycamore de Google, 53 qubits, réalise en 200 secondes un calcul présenté comme hors de portée des supercalculateurs classiques. Le chiffre est discuté.",
    why: "Le calcul quantique passe de la théorie aux premières démonstrations.",
    source: { href: "https://www.nature.com/articles/s41586-019-1666-5", label: "Nature" },
    img: thumb("e/ee", "Sycamore_Quantum_Chip.jpg", "Wikimedia Commons"),
  },
  {
    id: "chatgpt",
    year: 2022,
    room: "numerique",
    title: "Les IA qui conversent",
    text: "ChatGPT est ouvert au public fin novembre. En quelques semaines, des dizaines de millions de personnes discutent avec un modèle de langage.",
    why: "L’IA générative sort des laboratoires et entre dans la vie de tous les jours, avec ses promesses et ses questions.",
    source: { href: "https://openai.com/index/chatgpt/", label: "OpenAI" },
    img: thumb("e/eb", "Racks_Amravati_Data_Center.jpg", "Centre de données · Wikimedia Commons · CC BY-SA 4.0"),
  },
  {
    id: "nuit",
    year: 2026,
    room: "numerique",
    title: "La 20ᵉ Nuit de l’Info",
    text: "Des milliers d’étudiantes et d’étudiants codent toute une nuit, du coucher au lever du soleil. Vous êtes ici.",
    why: "La suite du musée dépend de ce que vous allez construire.",
    source: { href: "https://www.nuitdelinfo.com/", label: "Nuit de l’Info" },
  },

  /* ——— Porte D · Matière & Énergie ——— */
  {
    id: "lhc",
    year: 2008,
    room: "matiere",
    title: "Le LHC s’allume",
    text: "Le Grand collisionneur de hadrons du CERN fait circuler son premier faisceau dans un anneau de 27 km sous la frontière franco-suisse.",
    why: "Des milliers de chercheurs de plus de 100 pays construisent ensemble la plus grande machine du monde.",
    source: { href: "https://home.cern/science/accelerators/large-hadron-collider", label: "CERN" },
    img: thumb("4/46", "Views_of_the_LHC_tunnel_sector_3-4%2C_tirage_2.jpg", "CERN · CC BY-SA 3.0"),
  },
  {
    id: "graphene",
    year: 2010,
    room: "matiere",
    title: "Le graphène, matériau d’un atome d’épaisseur",
    text: "Andre Geim et Konstantin Novoselov reçoivent le prix Nobel de physique pour le graphène, isolé… avec du ruban adhésif.",
    why: "Plus résistant que l’acier, ultra-conducteur, transparent : un nouveau monde de matériaux 2D.",
    source: { href: "https://www.nobelprize.org/prizes/physics/2010/press-release/", label: "Prix Nobel" },
    img: thumb("c/c9", "GrapheneLattice.png", "Wikimedia Commons · CC BY-SA 3.0"),
  },
  {
    id: "higgs",
    year: 2012,
    room: "matiere",
    title: "Le boson de Higgs est observé",
    text: "Le 4 juillet, les expériences ATLAS et CMS annoncent la découverte d’une particule prédite près de 50 ans plus tôt.",
    why: "Une idée posée au tableau en 1964 est confirmée par l’expérience.",
    source: { href: "https://home.cern/science/physics/higgs-boson", label: "CERN" },
    img: full("1/1c", "CMS_Higgs-event.jpg", "CERN / CMS · CC BY-SA 3.0"),
  },
  {
    id: "led",
    year: 2014,
    room: "matiere",
    title: "La LED bleue éclaire le monde",
    text: "Le prix Nobel de physique récompense Akasaki, Amano et Nakamura pour la LED bleue, la pièce manquante de la lumière blanche à LED.",
    why: "Des lampes bien plus sobres que les ampoules à incandescence, partout sur la planète.",
    source: { href: "https://www.nobelprize.org/prizes/physics/2014/press-release/", label: "Prix Nobel" },
    img: thumb("6/6a", "Blue_LED_light.jpg", "Wikimedia Commons · CC BY-SA 4.0"),
  },
  {
    id: "ondes",
    year: 2016,
    room: "matiere",
    title: "On entend l’Univers vibrer",
    text: "Les détecteurs LIGO et Virgo annoncent la première détection d’ondes gravitationnelles, produites par la fusion de deux trous noirs.",
    why: "Un siècle après la prédiction d’Einstein, un nouveau sens pour observer le cosmos.",
    source: { href: "https://www.ligo.caltech.edu/page/press-release-gw150914", label: "LIGO" },
    img: thumb("9/9a", "LLO_Control_Room.jpg", "Salle de contrôle LIGO · Wikimedia Commons"),
  },
  {
    id: "lithium",
    year: 2019,
    room: "matiere",
    title: "La batterie lithium-ion couronnée",
    text: "Goodenough, Whittingham et Yoshino reçoivent le prix Nobel de chimie pour la batterie qui alimente téléphones, ordinateurs et voitures électriques.",
    why: "Sans elle, ni smartphones, ni stockage de l’électricité solaire à grande échelle.",
    source: { href: "https://www.nobelprize.org/prizes/chemistry/2019/press-release/", label: "Prix Nobel" },
    img: thumb("5/56", "18650_and_21700_lithium_ion_battery_cell.jpg", "Wikimedia Commons · CC0"),
  },
  {
    id: "fusion",
    year: 2022,
    room: "matiere",
    title: "La fusion produit plus qu’elle ne reçoit",
    text: "Au laboratoire national de Livermore, une expérience de fusion libère plus d’énergie que celle apportée par les lasers à la cible.",
    why: "Une étape longtemps attendue, même si une centrale reste encore lointaine.",
    source: { href: "https://www.llnl.gov/article/49306/lawrence-livermore-national-laboratory-achieves-fusion-ignition", label: "LLNL" },
    img: thumb("7/7c", "National_Ignition_Facility%27s_target_chamber.jpg", "LLNL · CC BY-SA 3.0"),
  },

  /* ——— Porte E · Planète & Mobilité ——— */
  {
    id: "paris",
    year: 2015,
    room: "planete",
    title: "L’Accord de Paris",
    text: "Les États s’engagent à contenir le réchauffement bien en dessous de 2 °C et à poursuivre les efforts pour le limiter à 1,5 °C.",
    why: "Un cap commun pour presque tous les pays du monde. Ce n’est pas une garantie qu’il sera atteint.",
    source: { href: "https://unfccc.int/process-and-meetings/the-paris-agreement", label: "ONU Climat" },
    img: thumb("6/67", "COP21_2015_Paris_Le_Bourget_-_Conference_Center_-_United_nations_conference_on_climate_change.jpg", "Wikimedia Commons · CC BY-SA 4.0"),
  },
  {
    id: "falcon",
    year: 2015,
    room: "planete",
    title: "Une fusée revient se poser",
    text: "Le 21 décembre, le premier étage d’une Falcon 9 revient atterrir verticalement après avoir envoyé des satellites en orbite.",
    why: "La réutilisation divise le coût d’accès à l’espace et change toute l’industrie spatiale.",
    source: { href: "https://www.spacex.com/launches/", label: "SpaceX" },
    img: thumb("b/b5", "ORBCOMM-2_First-Stage_Landing_%2823604164970%29.jpg", "SpaceX · CC0"),
  },
  {
    id: "kigali",
    year: 2016,
    room: "planete",
    title: "L’amendement de Kigali",
    text: "Le protocole de Montréal, qui a sauvé la couche d’ozone, s’étend aux HFC, des gaz de climatisation au fort effet de serre.",
    why: "La preuve qu’un traité mondial peut réparer l’atmosphère : le trou d’ozone se résorbe.",
    source: { href: "https://www.unep.org/ozonaction/who-we-are/about-montreal-protocol", label: "PNUE" },
    img: thumb("b/b6", "Hole_in_the_Ozone_Layer_Over_Antarctica_-_GPN-2002-000117.jpg", "NASA · domaine public"),
  },
  {
    id: "solar-impulse",
    year: 2016,
    room: "planete",
    title: "Le tour du monde sans carburant",
    text: "Bertrand Piccard et André Borschberg bouclent le tour du monde à bord de Solar Impulse 2, un avion qui vole uniquement à l’énergie solaire.",
    why: "Il démontre jour et nuit ce que permettent déjà les technologies propres.",
    source: { href: "https://aroundtheworld.solarimpulse.com/", label: "Solar Impulse" },
    img: thumb("7/73", "SolarImpulse_HB-SIA_landing_Brussels_Airport_3-crop.jpg", "Wikimedia Commons"),
  },
  {
    id: "solaire",
    year: 2020,
    room: "planete",
    title: "Le solaire devient imbattable",
    text: "L’Agence internationale de l’énergie estime que les meilleures centrales solaires produisent l’électricité la moins chère de l’histoire.",
    why: "En dix ans, le prix des panneaux s’est effondré : la transition devient aussi une affaire d’économie.",
    source: { href: "https://www.iea.org/reports/world-energy-outlook-2020", label: "AIE" },
    img: thumb("e/e0", "Solar_farm_at_Krishnapuram_Tatipudi_Water_Works_aerial_view_01.jpg", "Wikimedia Commons · CC BY-SA 4.0"),
  },
  {
    id: "haute-mer",
    year: 2023,
    room: "planete",
    title: "Un traité pour la haute mer",
    text: "Après près de vingt ans de négociations, l’ONU adopte un traité pour protéger la biodiversité des eaux internationales.",
    why: "La haute mer couvre près de la moitié de la planète et n’appartenait à personne.",
    source: { href: "https://www.un.org/bbnj/", label: "ONU" },
    img: thumb("3/35", "Cloudscape_Over_the_Philippine_Sea.jpg", "NASA · domaine public"),
  },
];

/** Aile II : créations imaginées pour 2046 (fiction prospective). */
export const creations: Creation[] = [
  {
    id: "filet",
    year: 2039,
    room: "cosmos",
    title: "Le filet à débris orbital",
    text: "Des petits satellites tissent des filets pour ramener les vieux débris dans l’atmosphère, où ils brûlent. L’orbite basse redevient un bien commun.",
    seed: "Suivre en direct les satellites au-dessus de chez soi avec une carte ouverte.",
  },
  {
    id: "ciel",
    year: 2043,
    room: "cosmos",
    title: "L’observatoire partagé des écoles",
    text: "Chaque classe réserve une heure sur un télescope en orbite et publie ses découvertes. Des élèves de 4ᵉ ont trouvé trois comètes.",
    seed: "Participer à un projet de science citoyenne comme Zooniverse.",
  },
  {
    id: "pharma",
    year: 2040,
    room: "vivant",
    title: "Le vaccin imprimé à la pharmacie",
    text: "Une petite machine synthétise des vaccins à ARN sur place en quelques heures. Une épidémie locale n’attend plus les livraisons.",
    seed: "Comprendre comment un vaccin est testé avant d’être autorisé.",
  },
  {
    id: "organes",
    year: 2045,
    room: "vivant",
    title: "La greffe sans liste d’attente",
    text: "Des organes cultivés à partir des propres cellules du patient : plus de rejet, plus d’attente.",
    seed: "S’inscrire comme donneur, et en parler à ses proches.",
  },
  {
    id: "signes",
    year: 2031,
    room: "numerique",
    title: "Les lunettes qui sous-titrent les signes",
    text: "Des lunettes légères affichent en direct la traduction de la langue des signes, et l’inverse. Elles ont été conçues avec des personnes sourdes, pas pour elles.",
    seed: "Apprendre dix signes de base et tester une appli avec une association locale.",
  },
  {
    id: "archive",
    year: 2046,
    room: "numerique",
    title: "L’archive qui ne s’efface pas",
    text: "Un format ouvert, lisible sans logiciel propriétaire, garde les savoirs du siècle. Il a été conçu pour être relu dans 500 ans.",
    seed: "Sauvegarder ses projets dans des formats ouverts, avec une notice lisible par un humain.",
  },
  {
    id: "sel",
    year: 2044,
    room: "matiere",
    title: "La batterie de sel du quartier",
    text: "Une grande batterie au sodium, sans métaux rares, stocke le soleil de midi pour éclairer les rues le soir. Les habitants en sont copropriétaires.",
    seed: "Comprendre d’où vient l’électricité de son bâtiment, et à quelle heure on en consomme le plus.",
  },
  {
    id: "toit-eau",
    year: 2037,
    room: "matiere",
    title: "Le toit qui fabrique de l’eau",
    text: "Un matériau poreux capte l’humidité de l’air la nuit et la libère au soleil : quelques litres d’eau potable par jour, même dans le désert.",
    seed: "Mesurer sa propre consommation d’eau pendant une semaine.",
  },
  {
    id: "pluie",
    year: 2041,
    room: "planete",
    title: "Les cours qui boivent la pluie",
    text: "Les cours d’école goudronnées sont devenues des jardins creux. Les jours d’orage, l’eau s’y accumule puis s’infiltre lentement dans le sol.",
    seed: "Repérer où l’eau stagne dans son quartier et en parler à la mairie.",
  },
  {
    id: "refuges",
    year: 2038,
    room: "planete",
    title: "La carte des refuges frais",
    text: "Pendant les canicules, bibliothèques, églises et caves deviennent des refuges. Une carte en ligne et sa version papier donnent horaires et accès.",
    seed: "Recenser avec les habitants les lieux frais vraiment accessibles.",
  },
  {
    id: "passeport",
    year: 2034,
    room: "planete",
    title: "Le passeport des objets",
    text: "Chaque appareil porte une étiquette qui donne ses pièces, sa notice de réparation et son histoire. Jeter un grille-pain est devenu un geste rare.",
    seed: "Documenter la réparation d’un objet simple avec des photos, et la publier.",
  },
];

export const roomById = (id: RoomId) => rooms.find((r) => r.id === id)!;
export const itemsSorted = [...items].sort((a, b) => a.year - b.year);
export const itemsOf = (id: RoomId) => itemsSorted.filter((i) => i.room === id);
export const creationsOf = (id: RoomId) => creations.filter((c) => c.room === id);
export const YEARS = Array.from({ length: 21 }, (_, i) => 2006 + i);

/* ——— Vitrines animées (scènes Canvas de Rayane) ——— */
export type Vitrine = {
  scene: SceneName;
  objet: string;
  question?: string;
  complement?: string;
  geste: string;
  legende: string;
  etapes: [string, string, string];
};

export const vitrines: Record<string, Vitrine> = {
  stardust: { scene: "stardust", objet: "Grain cométaire", question: "Pourquoi conserver ces grains ?", complement: "Un échantillon conservé sur Terre peut être étudié de nouveau, avec des instruments que personne n’avait encore inventés au départ de la sonde.", geste: "Capturer un grain", legende: "Le grain ralentit dans l’aérogel et laisse une trace qui permet de le retrouver.", etapes: ["Approche", "Capture", "Trace du grain"] },
  paris: { scene: "paris", objet: "Feuillet diplomatique", geste: "Réunir les engagements", legende: "Les trajectoires convergent vers un objectif commun. Sa mise en œuvre dépend des politiques menées.", etapes: ["Négociations", "Convergence", "Objectif commun"] },
  "solar-impulse": { scene: "solar", objet: "Avion solaire", question: "Comment voler après le coucher du soleil ?", complement: "Le jour, les cellules solaires fournissent aussi de quoi charger les batteries. L’énergie stockée permet à l’avion de poursuivre son vol la nuit.", geste: "Passer du jour à la nuit", legende: "Le soleil alimente les moteurs et charge les batteries. La nuit, les réserves prennent le relais.", etapes: ["Ensoleillement", "Recharge", "Vol sur batterie"] },
  "trou-noir": { scene: "blackHole", objet: "Réseau de radiotélescopes", question: "Comment observer quelque chose d’aussi petit dans le ciel ?", complement: "Les équipes synchronisent des radiotélescopes éloignés les uns des autres, puis combinent leurs mesures. La distance entre les instruments permet de distinguer de très fins détails.", geste: "Combiner les observations", legende: "Les astronomes combinent les signaux des radiotélescopes pour reconstruire une image à haute résolution.", etapes: ["Mesures radio", "Combinaison", "Anneau lumineux"] },
  webb: { scene: "webb", objet: "Miroir segmenté", geste: "Aligner les miroirs", legende: "Les dix-huit segments travaillent ensemble pour former une seule image.", etapes: ["Segments séparés", "Alignement", "Image au foyer"] },
  passeport: { scene: "repair", objet: "Étiquette de réparation", geste: "Réparer la bouilloire", legende: "Le passeport identifie la pièce défaillante. Une pièce compatible prend sa place.", etapes: ["Diagnostic", "Pièce compatible", "Pièce remplacée"] },
  pluie: { scene: "garden", objet: "Coupe du jardin", geste: "Faire tomber la pluie", legende: "Le creux recueille le ruissellement. L’eau traverse ensuite les couches du sol.", etapes: ["Averse", "Rétention", "Infiltration"] },
  refuges: { scene: "refuge", objet: "Carte pliée", geste: "Trouver un refuge", legende: "Le trajet relie le domicile à la bibliothèque, un lieu frais accessible dans ce quartier fictif.", etapes: ["Départ du domicile", "Trajet à pied", "Arrivée à la bibliothèque"] },
};

/** Une pièce du musée, réelle ou imaginée : format commun aux vitrines, au carnet, au quiz et à l’API. */
export type Piece = {
  id: string;
  year: number;
  room: RoomId;
  fiction: boolean;
  title: string;
  text: string;
  question: string;
  complement: string;
  source?: { href: string; label: string };
  img?: Img;
  vitrine?: Vitrine;
};

export const pieces: Piece[] = [
  ...itemsSorted.map((i) => ({
    id: i.id,
    year: i.year,
    room: i.room,
    fiction: false,
    title: i.title,
    text: i.text,
    question: vitrines[i.id]?.question ?? "Pourquoi c’est une réussite",
    complement: vitrines[i.id]?.complement ?? i.why,
    source: i.source,
    img: i.img,
    vitrine: vitrines[i.id],
  })),
  ...[...creations]
    .sort((a, b) => a.year - b.year)
    .map((c) => ({
      id: c.id,
      year: c.year,
      room: c.room,
      fiction: true,
      title: c.title,
      text: c.text,
      question: "Ce qu’on pourrait faire dès aujourd’hui",
      complement: c.seed,
      vitrine: vitrines[c.id],
    })),
];
export const pieceById = (id: string) => pieces.find((p) => p.id === id);

/** Parcours conseillé : trois objets, une traversée. */
export const guide = ["webb", "paris", "refuges"];
