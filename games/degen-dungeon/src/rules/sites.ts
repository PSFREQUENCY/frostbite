import { eras } from "./calendar.ts";
import { dashArch, dashCar, dashDesk } from "./course.ts";
import { kerbAt as side } from "./kerbs.ts";
import { insideAt, rooms } from "./rooms.ts";
import { days, type Spot } from "./spot.ts";
import type { Point } from "./types.ts";
import { at, dockWater, helipad, saucerPad } from "./world.ts";

// The island's fixed places: the Faucet, gigs and their drops, offers and scams, loot, the fence and the freezer, tools, street words,
// talks (Frost, the Exchange floor, MAXX and the shops) and rides.
const offer = (
  where: Point,
  id: string,
  label: string,
  terms: {
    readonly cost: number;
    readonly crooked: boolean | null;
    readonly effect?: "drain" | "leak";
    readonly on?: number;
    readonly pay?: number;
  },
): Spot => ({
  ...where,
  id: `offer-${id}`,
  kind: "offer",
  label,
  pay: 0,
  ...terms,
});
const talk = (where: Point, node: string, label: string, on?: number): Spot =>
  on === undefined
    ? { ...where, id: node, kind: "talk", label, node }
    : { ...where, id: node, kind: "talk", label, node, on };
const gig = (
  where: Point,
  id: string,
  label: string,
  pay: number,
  to: string,
) => ({ ...where, id: `gig-${id}`, kind: "gig", label, pay, to }) as const;
const drop = (where: Point, id: string, label: string) =>
  ({ ...where, id: `drop-${id}`, kind: "drop", label }) as const;

export const sites: readonly Spot[] = [
  { ...side(4, -1_000, 0), id: "faucet", kind: "faucet", label: "The Faucet" },
  gig(side(4, -2_000, 500), "exchange", "Courier desk", 200, "drop-marina"),
  gig(side(3, 2_500, 0), "neon", "Arcade parts", 180, "drop-exchange"),
  gig(side(8, -4_000, 0), "street", "Dispatch", 220, "drop-shaft"),
  drop(side(1, 0, 4_000), "marina", "Yacht club door"),
  drop(side(4, 0, -2_500), "exchange", "Trading floor"),
  drop(side(7, 2_500, 0), "shaft", "Mine office"),
  offer(side(5, -4_500, 0), "kiki", "Kiki", {
    cost: 400,
    crooked: true,
    effect: "drain",
  }),
  offer(side(6, 2_500, 0), "scruff", "Scruff", {
    cost: 0,
    crooked: false,
    pay: 400,
  }),
  offer(side(4, -4_500, -100), "yield", "Yield stall", {
    cost: 300,
    crooked: null,
    pay: 300,
  }),
  offer(side(4, -5_500, 0), "double", "A famous face on a screen", {
    cost: 500,
    crooked: true,
    on: eras(2, 5),
  }),
  offer(side(7, 4_500, 0), "recovery", "Recovery expert", {
    cost: 400,
    crooked: true,
    on: eras(3, 4),
  }),
  offer(side(8, 4_500, 0), "job", "Recruiter", {
    cost: 0,
    crooked: true,
    effect: "drain",
    on: eras(4),
  }),
  offer(side(0, 0, 4_500), "fed", "Agent at a booth", {
    cost: 1_000_000,
    crooked: true,
    on: eras(3),
  }),
  offer(side(5, 0, 4_500), "slip", "Permission slip", {
    cost: 0,
    crooked: true,
    effect: "leak",
    on: eras(2),
  }),
  offer(side(1, -4_500, 0), "meter", "Parking meter", {
    cost: 200,
    crooked: true,
    on: eras(4),
  }),
  offer(side(6, 0, 4_500), "honeypot", "A coin everyone is buying", {
    cost: 600,
    crooked: true,
    on: eras(5),
  }),
  {
    // Moored at the marina's quay, east of the dock.
    x: 20_500,
    z: 150,
    id: "loot-yacht",
    kind: "loot",
    label: "Unwatched yacht",
    value: 300,
  },
  {
    ...side(5, 0, -4_500),
    id: "loot-stall",
    kind: "loot",
    label: "Market stall",
    value: 240,
  },
  {
    ...side(4, 0, 3_000),
    id: "loot-vault",
    kind: "loot",
    label: "MAXX side door",
    value: 600,
  },
  { ...side(6, 0, -4_500), id: "fence", kind: "fence", label: "The fence" },
  {
    ...side(7, -4_500, 0),
    id: "freezer",
    kind: "freezer",
    label: "Hideout freezer",
  },
  {
    ...side(0, 2_500, 0),
    id: "tool-magnet",
    kind: "tool",
    label: "Building site crane",
    tool: 1,
  },
  {
    // On the forecourt of the Silky station on Gig Street's south avenue (`rooms.ts`).
    x: 35_100,
    z: 23_360,
    id: "tool-vacuum",
    kind: "tool",
    label: "Gas station vacuum",
    tool: 2,
  },
  {
    ...side(4, 0, -4_500),
    id: "word-a",
    kind: "word",
    label: "A scrap of paper",
  },
  { ...side(4, 5_500, 0), id: "word-b", kind: "word", label: "A torn flyer" },
  { ...side(4, 0, 5_000), id: "word-c", kind: "word", label: "A takeout menu" },
  {
    ...side(4, 0, -5_500),
    id: "locker",
    kind: "locker",
    label: "A dead locker",
  },
  {
    ...side(6, -4_500, 0),
    hidden: true,
    id: "plug",
    kind: "plug",
    label: "A humming basement",
    on: eras(2, 3, 4, 5),
  },
  {
    ...side(4, 4_500, 0),
    cost: 150,
    id: "rebrand",
    kind: "rebrand",
    label: "Rebrand booth",
  },
  // Frost speaks from the Global DEX's steps, beside its vault door.
  talk(at(4, -3_800, 850), "frost", "Frost", eras(1, 2, 3, 4)),
  talk(side(4, 0, -3_500), "chart", "The Exchange floor"),
  talk(side(4, 0, 4_000), "maxx", "MAXX window", eras(2, 3, 4, 5)),
  talk(side(3, 4_500, 0), "fits", "Fit shop"),
  talk(side(8, 0, 4_500), "realtor", "Realtor", eras(2, 3, 4, 5)),
  talk(side(3, 0, 4_500), "garage", "Garage", eras(2, 3, 4, 5)),
  {
    ...side(8, 0, -4_500),
    id: "ride-scooter",
    kind: "ride",
    label: "Scooter stand",
    rank: 1,
    ride: "scooter",
  },
  {
    ...side(3, 0, -4_500),
    id: "ride-car",
    kind: "ride",
    label: "Car lot",
    rank: 2,
    ride: "car",
  },
  {
    x: dockWater.x,
    z: -100,
    id: "ride-boat",
    kind: "ride",
    label: "The dock",
    rank: 3,
    ride: "boat",
  },
  {
    ...helipad,
    id: "ride-heli",
    kind: "ride",
    label: "Helipad",
    rank: 4,
    ride: "heli",
  },
  {
    ...saucerPad,
    id: "ride-saucer",
    kind: "ride",
    label: "The visitors' saucer",
    rank: 0,
    ride: "saucer",
    saucer: true,
  },
];

// The Degen Dash (`dash.ts`): Miss Mirinda's arch from the second day on, and her desk and the Dash car while a run is on. They are listed
// after the rides parked at the kerbs, which keep clear of the places above, so that the kerbs stay as they were before the Dash came to
// town.
export const dashSites: readonly Spot[] = [
  {
    ...dashArch,
    id: "dash",
    kind: "talk",
    label: "The Degen Dash arch",
    node: "dash",
    on: days(2, 3, 4, 5, 6, 7),
  },
  {
    ...dashDesk,
    dash: true,
    id: "dash-desk",
    kind: "talk",
    label: "Miss Mirinda's desk",
    node: "quiz",
  },
  {
    ...dashCar,
    dash: true,
    id: "ride-dash",
    kind: "ride",
    label: "The Dash car",
    rank: 0,
    ride: "car",
  },
];

// Inside every corner store a freezer by the front window (Cold Harbor Deli's holds the freeze ray, `freeze.ts`), and inside every Silky
// station a coin ATM; and the ID kiosk beside the Silky on The Shaft's north street (`stores.ts`). Listed after the kerbs' rides too.
export const rayStore = "room-0-0-out";
export const storeSites: readonly Spot[] = [
  ...rooms.flatMap((room): Spot[] =>
    room.kind === "bodega"
      ? [
          {
            ...insideAt(room, 100, 900),
            id: `freezer-${room.id}`,
            kind: "talk",
            label:
              room.id === rayStore
                ? "The freezer, frosted over"
                : "The freezer",
            node: room.id === rayStore ? "freezer-ray" : "freezer",
          },
        ]
      : room.kind === "gas"
        ? [
            {
              ...insideAt(room, 1_020, 900),
              id: `atm-${room.id}`,
              kind: "talk",
              label: "Coin ATM",
              node: "atm",
            },
          ]
        : [],
  ),
  {
    id: "id-kiosk",
    kind: "talk",
    label: "ID kiosk",
    node: "id",
    x: 13_250,
    z: 23_500,
  },
];
