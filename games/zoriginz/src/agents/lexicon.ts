import type { EntryKind, Good, Role, Verb, Work } from "../rules/types.ts";

// The words the game speaks with: what each role, work, good, deed and season is called, and the Archons' names and domains. Every
// sentence the local voice builds takes its nouns from here, so the voice and the screen never disagree about what a thing is called.
export const roleTitle: Readonly<Record<Role, string>> = {
  apprentice: "the apprentice",
  baker: "the baker",
  bandit: "the bandit",
  builder: "the master builder",
  child: "the child",
  elder: "the elder",
  farmer: "the farmer",
  guard: "the guard",
  keeper: "the shrine keeper",
  merchant: "the merchant",
  miller: "the miller",
  smith: "the smith",
};

export const workTitle: Readonly<Record<Work, string>> = {
  forge: "forge",
  granary: "granary",
  market: "market",
  mill: "mill",
  shrine: "shrine",
  watch: "watchtower",
};

export const goodTitle: Readonly<Record<Good, string>> = {
  lantern: "a spirit-lantern",
  pitons: "pitons",
  provisions: "provisions",
  rope: "climbing rope",
  warmth: "furs and fuel",
};

export const verbTitle: Readonly<Record<Verb, string>> = {
  bribe: "Bribe",
  observe: "Observe",
  offer: "Offer",
  protect: "Protect",
  sabotage: "Sabotage",

  steal: "Steal",
  teach: "Teach",
  threaten: "Threaten",
  trade: "Trade",
};

export const seasonTitle = ["Spring", "Summer", "Autumn", "Winter"] as const;

export const archons = [
  {
    domain: "Memory and Law",
    peak: "the Peak of Obsidian Echoes",
    title: "the Archon of Memory and Law",
    weighs: "causality, oaths and what is never forgotten",
  },
  {
    domain: "Will and Entropy",
    peak: "the Peak of Solar Ash",
    title: "the Archon of Will and Entropy",
    weighs: "ambition, upheaval, invention and ruin",
  },
  {
    domain: "Emptiness and Flux",
    peak: "the Peak of Verdant Whisper",
    title: "the Archon of Emptiness and Flux",
    weighs: "empathy, change, rebirth and letting go",
  },
] as const;

// The four stances as the Archon's sigils name them.
export const stanceTitle = ["Hold", "Burn", "Release", "Offer"] as const;

// The bands of altitude on each peak, the foot first.
export const bandTitle: readonly (readonly string[])[] = [
  [
    "the foot",
    "the black foothills",
    "the glass treeline",
    "the echoing scree",
    "the ice wall",
    "the silver thin air",
    "the summit",
  ],
  [
    "the foot",
    "the cinder foothills",
    "the charred treeline",
    "the ash fields",
    "the ember wall",
    "the burning thin air",
    "the summit",
  ],
  [
    "the foot",
    "the mossed foothills",
    "the spore treeline",
    "the mirror terraces",
    "the falling-water wall",
    "the aurora thin air",
    "the summit",
  ],
];

// What a happening is called in a line of the tapestry.
export const kindTitle: Readonly<Record<EntryKind, string>> = {
  age: "An age begins",
  arrive: "Arrival",
  "bandit-rise": "A bandit leader rises",
  "base-camp": "Base camp",
  birth: "A birth",
  bribe: "A bribe",
  caught: "Caught stealing",
  "climb-fail": "Driven back",
  death: "A death",
  defection: "A guard defects",
  "drove-out": "Driven out",
  dug: "The tunnel grows",
  famine: "Famine",
  fire: "Fire",
  fled: "Fled",
  golden: "A golden hour",
  "inherit-grudge": "A grudge inherited",
  lost: "Lost to the mountain",
  mended: "A debt repaid",
  "need-met": "A need met",
  offer: "A gift",
  "paid-off": "Paid off",
  protect: "Protection",
  "pupil-rise": "A pupil rises",
  raid: "A raid",
  raised: "Raised higher",
  rebuilt: "Rebuilt",
  relic: "A relic found",
  robbed: "Robbed",
  sabotage: "Sabotage",
  sheltered: "The village went under",
  silence: "Silence",
  steal: "A theft",
  stranger: "A stranger knew your name",
  succession: "The line continues",
  summit: "A summit",
  teach: "A lesson",
  threaten: "A threat",
  trade: "A trade",
};

// The year and season of a week, as a line of the chronicle writes it.
export function dateOf(week: number): string {
  const year = Math.floor(week / 52) + 1;
  const season = seasonTitle[Math.floor((week % 52) / 13)] ?? "Spring";
  return `Year ${String(year)}, ${season}`;
}
