import { dashTalks } from "./dash.ts";
import { shopTalks } from "./shops.ts";
import { mallTalks } from "./ador.ts";
import { storeTalks } from "./stores.ts";
import { errandTalks } from "./errands.ts";
import { loftTalks } from "./lofts.ts";
import { concertTalks } from "./concert.ts";
import { foodTalks } from "./food.ts";
import { caveTalks } from "./caves.ts";
import { airportTalks } from "./airport.ts";
import { hausTalks } from "./haus.ts";
import { venueTalks } from "./venues.ts";

// What the talks say and the answers they offer, in the order of the rules' `nodes`, and the words for the day's goals. Each line is
// written once. A draft for the owner.
export const talks: Readonly<
  Record<string, { readonly answers: readonly string[]; readonly say: string }>
> = {
  chart: {
    answers: ["Buy 100 DUN worth", "Sell the bag", "Go all in", "Walk away"],
    say: "The Exchange floor. The coin is at {price} DUN.",
  },
  fits: {
    answers: [
      "Diamond-hand gloves, 300",
      "Laser-eye shades, 200",
      "Hooded parka, 400",
      "Walk away",
    ],
    say: "Floe and Co. fits: wear your rank.",
  },
  frost: {
    answers: ["Report a scam you spotted", "Ask about S", "Leave"],
    say: "Frost, on the steps of the Global DEX: seen anything I should know about?",
  },
  garage: {
    answers: ["Tune the engine, 500", "New paint, 200", "Walk away"],
    say: "The garage: wen car? Now leasing.",
  },
  hideout: {
    answers: [
      "Stash the pocket in the freezer",
      "Check the terminal",
      "Lie low a while",
      "Back up to the street",
    ],
    say: "The hideout: a freezer, a terminal, a board full of string, and nobody watching.",
  },
  home: {
    answers: ["Sleep", "Down to the hideout", "Not yet"],
    say: "Home: the bunk, the door, and the hatch down to the hideout.",
  },
  lying: {
    answers: ["Get up"],
    say: "You lie low. Upstairs, the heat goes looking for somebody else.",
  },
  maxx: {
    answers: ["Deposit the pocket", "Withdraw everything", "Walk away"],
    say: "The MAXX window. The sign says twenty percent a day.",
  },
  paper: {
    answers: [
      "In my pocket",
      "Under the mattress",
      "A photo on my phone",
      "In the freezer",
    ],
    say: "Pip, your new phone, says: write your seed words down. Where does the paper live?",
  },
  realtor: {
    answers: [
      "Studio apartment, 2,000",
      "Rowhouse, 6,000",
      "House with a yard, 20,000",
      "Walk away",
    ],
    say: "The realtor jingles a key ring: moving up?",
  },
  speech: {
    answers: ["Listen"],
    say: "Frost, thawed, on the steps of the Global DEX, the crowd hushed below: first, keep your own keys.",
  },
  "speech-2": {
    answers: ["Keep listening"],
    say: "Second: check everything, twice, and then once more.",
  },
  "speech-3": {
    answers: ["Got it"],
    say: "Third: look after each other. That is the whole game.",
  },
  ...shopTalks,
  ...venueTalks,
  ...dashTalks,
  ...storeTalks,
  ...mallTalks,
  ...errandTalks,
  ...loftTalks,
  ...concertTalks,
  ...foodTalks,
  ...caveTalks,
  ...hausTalks,
  ...airportTalks,
};

// What Frost says about S, a different hint each day.
export const frostOnS: readonly string[] = [
  "S? Ask the letters, not me. They argue with each other.",
  "S laid the first block and left a newspaper in it. Then nothing.",
  "Some say S is a crowd. Some say a machine. I say read the handwriting.",
  "Nine screens, nine first mornings. Somebody was watching all of us.",
];

// What the street days' quests ask (`story.ts`), Moon Night's Degen Dash and the last morning's crew; and, once the first morning's two
// are done, home to sleep.
export const questLines: Readonly<Record<string, string>> = {
  crew: "Gather two of your crew: with yours, their words make three.",
  dash: "Get a ticket from Miss Mirinda at the Degen Dash arch, north of Ticker Square, and run all nine stages to the finish.",
  gig: "Take one honest gig and deliver it.",
  home: "Go home and sleep. Tomorrow the hustle starts.",
  paper: "Get your first DUN at the Faucet and write down your words.",
  ride: "Ride the Green Line Express to the next stop.",
  speech: "Hear Frost's speech on the steps of the Global DEX.",
  trade: "Buy some of the coin of the day on the Exchange floor.",
  wallet:
    "Find the wallet dropped where the riot stood, and give it back to Pearl in ADOR, across the street.",
};

// After the Genesis Room: the oldest tunnel, and the beach at its end.
export const tunnelLine =
  "Run the oldest tunnel north to SHA Beach before the Vests catch up.";
export const gmLine = "Unknown number, two letters: gm.";
