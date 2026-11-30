import type { World } from "./types.ts";

// The Archon Directives: the global laws an Archon sets when it wakes. Each peak's Archon holds one slot (0 none, 1 its greater age, 2
// its lesser), and the laws of the slots that are set add together. Every effect is a whole-number change to one parameter of the world
// simulation, so an age changes how the world turns, not what has already happened.
export interface Laws {
  // Percent of the usual: food grown, coin made, how hard unrest swings, how fast banditry grows, what rebuilding costs.
  readonly bandit: number;
  readonly coin: number;
  readonly food: number;
  readonly rebuild: number;
  readonly unrest: number;
  // Added to every settlement's order.
  readonly order: number;
  // How much of a grudge fades each year, and the percent of it a child inherits.
  readonly grudgeFade: number;
  readonly grudgeInherit: number;
  // Percent chance a year that a grown person has a child; percent of the usual that rumour carries.
  readonly births: number;
  readonly rumour: number;
  // Percent of the usual price of gear.
  readonly gear: number;
  // Famine never strikes (famineFloor); a standing work may catch fire by itself each year (fires); natures and harvests swing at random
  // (mutation); a bribe is refused and its coin lost (oaths); works rise a level without a builder (upgrades).
  readonly famineFloor: boolean;
  readonly fires: boolean;
  readonly mutation: boolean;
  readonly oaths: boolean;
  readonly upgrades: boolean;
}

export const baseLaws: Laws = {
  bandit: 100,
  births: 20,
  coin: 100,
  famineFloor: false,
  fires: false,
  food: 100,
  gear: 100,
  grudgeFade: 2,
  grudgeInherit: 75,
  mutation: false,
  oaths: false,
  order: 0,
  rebuild: 100,
  rumour: 100,
  unrest: 100,
  upgrades: false,
};

export interface Directive {
  readonly name: string;
  readonly laws: Partial<Laws>;
}

// For each Archon: its greater age, then its lesser.
export const directives: readonly (readonly [Directive, Directive])[] = [
  [
    {
      laws: {
        grudgeFade: -2,
        grudgeInherit: 25,
        oaths: true,
        order: 15,
        rumour: 100,
        unrest: -10,
      },
      name: "Age of Oaths",
    },
    { laws: { grudgeFade: -1, order: 5, rumour: 50 }, name: "Age of Ledgers" },
  ],
  [
    {
      laws: {
        bandit: 30,
        coin: 50,
        food: 20,
        gear: -20,
        rebuild: -50,
        unrest: 50,
        upgrades: true,
      },
      name: "Age of Discovery and Wildfire",
    },
    {
      laws: { coin: 10, fires: true, rebuild: -50, upgrades: true },
      name: "Age of Embers",
    },
  ],
  [
    {
      laws: {
        bandit: -30,
        famineFloor: true,
        food: 40,
        grudgeFade: 18,
        grudgeInherit: -50,
        unrest: -30,
      },
      name: "Age of Quiet Bloom",
    },
    { laws: { births: 15, food: 10, mutation: true }, name: "Age of Mutation" },
  ],
];

export function directiveName(archon: number, slot: number): string {
  const pair = directives[archon];
  if (pair === undefined || slot < 1 || slot > 2) return "";
  return pair[slot - 1]?.name ?? "";
}

// The laws the world lives under now: the base, with every set slot's changes added (numbers add, a flag is on if any age sets it).
export function lawsOf(world: World): Laws {
  let laws = baseLaws;
  world.directives.forEach((slot, archon) => {
    const directive = slot > 0 ? directives[archon]?.[slot - 1] : undefined;
    if (directive === undefined) return;
    const change = directive.laws;
    laws = {
      bandit: laws.bandit + (change.bandit ?? 0),
      births: laws.births + (change.births ?? 0),
      coin: laws.coin + (change.coin ?? 0),
      famineFloor: laws.famineFloor || change.famineFloor === true,
      fires: laws.fires || change.fires === true,
      food: laws.food + (change.food ?? 0),
      gear: laws.gear + (change.gear ?? 0),
      grudgeFade: laws.grudgeFade + (change.grudgeFade ?? 0),
      grudgeInherit: laws.grudgeInherit + (change.grudgeInherit ?? 0),
      mutation: laws.mutation || change.mutation === true,
      oaths: laws.oaths || change.oaths === true,
      order: laws.order + (change.order ?? 0),
      rebuild: laws.rebuild + (change.rebuild ?? 0),
      rumour: laws.rumour + (change.rumour ?? 0),
      unrest: laws.unrest + (change.unrest ?? 0),
      upgrades: laws.upgrades || change.upgrades === true,
    };
  });
  return laws;
}
