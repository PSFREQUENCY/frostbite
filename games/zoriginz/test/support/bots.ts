import { zoriginzRules as rules } from "../../src/rules/index.ts";
import { sells } from "../../src/rules/people.ts";
import { here, living } from "../../src/rules/settlements.ts";
import type { Good, World } from "../../src/rules/types.ts";
import { climber } from "./climber.ts";

// Players the tests can run: each plays a whole chronicle through the rules alone, choosing by what it can see, and is kept to the
// rules' move limit. Together they earn every milestone. The climber builds its skills and gear and stands on all three summits; the
// rogue digs a tunnel, sets the village's bandits against it and holds grudges against the old; the keeper lives long and kindly, digs,
// mends what it broke and leaves its tunnel to an heir. The idler only ever waits, and the wanderer walks without stopping.
export interface Input {
  readonly data: Record<string, number | string>;
  readonly type: string;
}

export interface Played {
  readonly earned: ReadonlyMap<string, number>;
  readonly inputs: readonly Input[];
  readonly world: World;
}

export type Style = "climber" | "idler" | "keeper" | "rogue" | "wanderer";

const toward = (world: World, x: number, y: number): number => {
  const dx = Math.sign(x - world.x);
  const dy = Math.sign(y - world.y);
  return (
    [
      [7, 0, 1],
      [6, 0, 2],
      [5, 4, 3],
    ][dy + 1]?.[dx + 1] ?? 0
  );
};

export function play(seed: number, style: Style, limit = 3_990): Played {
  const started = rules.init(seed, {});
  if (!started.ok) throw new Error(started.reason);
  let world = started.state;
  const inputs: Input[] = [];
  const earned = new Map<string, number>();
  const go = (input: Input): boolean => {
    const stepped = rules.step(world, { data: input.data, type: input.type });
    if (!stepped.ok) return false;
    world = stepped.state;
    inputs.push(input);
    for (const id of rules.earned(world))
      if (!earned.has(id)) earned.set(id, inputs.length);
    return true;
  };
  const act = (verb: string, target: number, good = ""): boolean =>
    go({ data: { good, target, verb }, type: "act" });
  const wait = (span: "decade" | "season" | "year"): boolean =>
    go({ data: { span }, type: "wait" });
  const walk = (dir: number): boolean => go({ data: { dir }, type: "travel" });
  const climb = (dir: 1 | -1): boolean => go({ data: { dir }, type: "climb" });
  const dig = (): boolean => go({ data: {}, type: "dig" });
  const home = { x: world.x, y: world.y };
  const markets: {
    readonly goods: ReadonlySet<Good>;
    readonly x: number;
    readonly y: number;
  }[] = [];
  let spiral = 0;
  for (
    let turn = 0;
    turn < limit && !world.ended && inputs.length < limit;
    turn += 1
  ) {
    const w = world.wanderer;
    const place = here(world);
    if (
      place !== undefined &&
      !markets.some((one) => one.x === world.x && one.y === world.y)
    )
      markets.push({
        goods: new Set(living(place).flatMap((one) => sells[one.role] ?? [])),
        x: world.x,
        y: world.y,
      });
    if (world.communion !== null) {
      if (go({ data: { answer: answerFor(world) }, type: "commune" })) continue;
    }
    if (
      world.standoff >= 0 &&
      ["offer", "observe", "protect", "threaten"].some((verb) =>
        act(verb, world.standoff),
      )
    )
      continue;
    if (world.climb.band > 0) {
      const done = (world.counters.summits & (1 << world.climb.peak)) !== 0;
      if ((!done && climb(1)) || climb(-1)) continue;
    }
    if (style === "idler") {
      if (wait(turn % 3 === 0 ? "decade" : "year")) continue;
      break;
    }
    if (style === "wanderer") {
      if (
        walk(Math.floor(turn / 25) % 8) ||
        walk((turn + 3) % 8) ||
        wait("season")
      )
        continue;
      break;
    }
    const people =
      place === undefined
        ? []
        : living(place).filter((one) => one.role !== "child");
    const buy = (good: Good): boolean =>
      people.some((one) => act("trade", one.id, good));
    const atHome = world.x === home.x && world.y === home.y;
    if (style === "climber") {
      if (
        climber(
          world,
          place,
          people,
          { act, buy, climb, walk },
          markets,
          () => (spiral += 1),
        )
      )
        continue;
      if (place !== undefined && wait("season")) continue;
    } else if (place !== undefined) {
      if (atHome && place.tunnel < 8 && w.coin >= 10 && dig()) continue;
      if (
        style === "keeper" &&
        w.generation >= 2 &&
        place.tunnel > 0 &&
        world.counters.reopened === 0 &&
        w.coin >= 10 &&
        dig()
      )
        continue;
      if (place.tunnel < 8 && atHome && act("protect", -7)) continue;
      if (style === "rogue" && rogue(world, place, people, act, wait, turn))
        continue;
      if (style === "keeper" && keeper(world, people, act, wait, turn))
        continue;
    }
    if (place === undefined && walk(toward(world, home.x, home.y))) continue;
    if (!wait("season")) break;
  }
  return { earned, inputs, world };
}

// The answer to give an Archon now: the first of the orders of three answers that moves it to set an age, tried ahead on copies.
function answerFor(world: World): number {
  const before = world.directives.join(",");
  for (let code = 0; code < 64; code += 1) {
    const answers = [code % 4, Math.floor(code / 4) % 4, Math.floor(code / 16)];
    let state = world;
    for (const answer of answers) {
      if (state.communion === null) break;
      const stepped = rules.step(state, { data: { answer }, type: "commune" });
      if (!stepped.ok) break;
      state = stepped.state;
    }
    if (state.communion === null && state.directives.join(",") !== before)
      return answers[0] ?? 0;
  }
  return 0;
}

type Act = (verb: string, target: number, good?: string) => boolean;
type Wait = (span: "decade" | "season" | "year") => boolean;

function rogue(
  world: World,
  place: NonNullable<ReturnType<typeof here>>,
  people: readonly {
    readonly born: number;
    readonly grudge: number;
    readonly id: number;
    readonly role: string;
  }[],
  act: Act,
  wait: Wait,
  turn: number,
): boolean {
  if (
    world.counters.sabotages === 0 &&
    [1, 2, 3, 4, 5, 6].some((work) => act("sabotage", -work))
  )
    return true;
  if (place.tunnel >= 7 && world.counters.sheltered === 0) {
    const victim = people[turn % Math.max(1, people.length)];
    if (
      turn % 4 !== 0 &&
      victim !== undefined &&
      (act("threaten", victim.id) || act("steal", victim.id))
    )
      return true;
    return wait("season");
  }
  return wait("decade");
}

function keeper(
  world: World,
  people: readonly {
    readonly grudge: number;
    readonly id: number;
    readonly need: string;
    readonly role: string;
  }[],
  act: Act,
  wait: Wait,
  turn: number,
): boolean {
  if (world.counters.mended === 0) {
    const sworn = people.find((one) => one.grudge >= 40);
    if (sworn !== undefined) return act("offer", sworn.id);
    const mark = people.find((one) => one.role !== "guard");
    if (
      mark !== undefined &&
      (act("threaten", mark.id) || act("steal", mark.id))
    )
      return true;
  }
  const needy = people.find((one) => one.need !== "none");
  if (needy !== undefined && act("offer", needy.id)) return true;
  if (turn % 4 === 0 && people.some((one) => act("teach", one.id))) return true;
  if (turn % 3 === 0 && act("protect", -7)) return true;
  return wait(turn % 9 === 0 ? "decade" : "year");
}
