import type { AppOptions, Shared } from "./app-live.ts";
import { daysLine, homeOf, neighbourName, promptFor } from "./app-spots.ts";
import { homeNames, roster } from "./roster/index.ts";
import { noStick } from "./rules/constants.ts";
import { homes } from "./rules/fighter-types.ts";
import { calmFrom, flowDays, meditate, sleep } from "./rules/road/flow.ts";
import { enterShop, shopping } from "./rules/road/shop.ts";
import { phase, type RoadState } from "./rules/road/types.ts";
import type { Session } from "./session.ts";
import { createOverlay, counterCard, rankOf } from "./ui/explore.ts";
import { blingOn } from "./ui/road.ts";
import { chatter, tips, townWords, weekBeats } from "./ui/town-words.ts";
import { words } from "./ui/words.ts";
import {
  doorAt,
  frontAngle,
  frontOf,
  fronts,
  rooms,
  spotAt,
  turnTo,
} from "./world/street.ts";
import {
  createWalker,
  inside,
  lookOf,
  outside,
  walk,
  walkTo,
} from "./world/walker.ts";

// The hometown as a place to walk, for the Road's walking screens (the week's story, the high street, picking a gym): the stick walks
// the player round the ring, the use button goes through the door or talks to the neighbour in front of them, and going through a door
// makes the choice the Road records (into a store opens the high street, into a gym moves the week on and picks the gym, the shuttle
// goes to Genesis Mania, the park's stones start a meditation, the bed at home ends the day). Walking itself decides nothing and is not
// recorded. A small map in the corner and a line at the foot show where to go next.

export interface Explorer {
  // Runs a frame if the Road is on a walking screen; false if it is not.
  frame(running: Session, road: RoadState, dt: number, time: number): boolean;
  // While a meditation is live: the player sitting in the park.
  sit(road: RoadState, time: number): void;
  use(): void;
  back(): void;
  // Walks the player to the next place to go (the hint at the foot, or G).
  go(): void;
  reset(): void;
}

const walking: readonly number[] = [phase.story, phase.shop, phase.gym];

export function createExplorer(options: AppOptions, shared: Shared): Explorer {
  const walker = createWalker();
  let session: Session | null = null;
  let road: RoadState | null = null;
  let week = 0;
  let day = 1;
  let pendingGym = -1;
  let talked = -1;
  let wasMeditating = false;
  let heading = -1;
  const overlay = createOverlay(
    () => explorer.use(),
    () => explorer.go(),
  );
  const choose = (choice: number): boolean =>
    session?.choose(choice).ok === true;
  // The fronts with a beacon: the gyms all week, the shuttle on Genesis Mania night.
  const litFor = (now: RoadState): number[] =>
    now.week >= 5
      ? [frontOf("shuttle", 0)]
      : [0, 1, 2, 3].map((gym) => frontOf("gym", gym));
  const goOn = (now: RoadState): boolean =>
    now.phase === phase.gym ||
    choose(now.phase === phase.shop ? shopping.leave : 0);
  const leave = (): void =>
    outside(
      walker,
      walker.where === "home"
        ? frontOf("home", 0)
        : frontOf("store", walker.store),
    );
  const enterFront = (now: RoadState, at: number): void => {
    const front = fronts[at];
    if (front === undefined) return;
    if (front.kind === "home") return inside(walker, "home");
    if (front.kind === "park") {
      choose(meditate);
      return;
    }
    if (front.kind === "store") {
      if (now.phase === phase.gym) return;
      if (now.phase === phase.story && !choose(enterShop)) return;
      shared.storeAt = front.which;
      return inside(walker, "store", front.which);
    }
    const finale = now.week >= 5;
    if (front.kind === "shuttle" ? !finale : finale) return;
    if (!goOn(now)) return;
    // The Road has moved on (to the gym, or to the inspection first): one walk through the door starts the training.
    const moved = session?.road()?.phase;
    if (front.kind === "gym") {
      if (moved === phase.gym) choose(front.which);
      else if (moved === phase.inspect) pendingGym = front.which;
    }
  };
  const show = (now: RoadState, sitting: boolean, time: number): void => {
    const stroll = {
      look: lookOf(walker),
      moving: walker.moving,
      sitting,
      x: walker.x,
      yaw: walker.yaw,
      z: walker.z,
    };
    const base = { bling: blingOn(now), fighter: now.fighter, walker: stroll };
    const lit = litFor(now);
    overlay.map.draw(walker.where, walker.x, walker.z, walker.yaw, lit, time);
    options.show?.set(
      walker.where === "store"
        ? { ...base, kind: "store", store: walker.store }
        : walker.where === "home"
          ? { ...base, kind: "home", tier: now.home }
          : { ...base, home: homeOf(now), kind: "town", lit },
    );
  };
  // The nearest place to head for.
  const nearestLit = (now: RoadState): number => {
    const here = Math.atan2(walker.z, walker.x);
    return litFor(now).reduce((best, at) =>
      Math.abs(turnTo(here, frontAngle(at))) <
      Math.abs(turnTo(here, frontAngle(best)))
        ? at
        : best,
    );
  };
  // Which way round the ring the next place is (right on the screen goes round one way), and the key that walks there.
  const hintFor = (now: RoadState): string => {
    if (walker.where !== "town") return "";
    const at = nearestLit(now);
    const turn = turnTo(Math.atan2(walker.z, walker.x), frontAngle(at));
    return `${turn < 0 ? "←" : "→"} ${fronts[at]?.sign ?? ""} · G`;
  };
  // News after a meditation or a night's sleep.
  const afterwards = (now: RoadState): void => {
    if (wasMeditating && now.drill !== null)
      overlay.banner(
        calmFrom(now.drill) ? townWords.calm : townWords.restless,
        daysLine(now),
        3,
      );
    wasMeditating = false;
    if (now.day === day) return;
    day = now.day;
    if (now.flow === 1 && now.streak === flowDays)
      overlay.banner(townWords.flowEarned, townWords.flowLine, 6);
    else
      overlay.banner(
        `${townWords.day} ${String(now.day)}`,
        now.streak > 0
          ? `${String(now.streak)} ${townWords.streakKept}`
          : townWords.streakLost,
        3,
      );
  };
  const explorer: Explorer = {
    back() {
      overlay.counter(null);
    },
    frame(running, now, dt, time) {
      session = running;
      road = now;
      if (now.phase === phase.gym && pendingGym >= 0) {
        const gym = pendingGym;
        pendingGym = -1;
        if (choose(gym)) return false;
      }
      if (!walking.includes(now.phase)) return false;
      afterwards(now);
      if (now.week !== week) {
        week = now.week;
        outside(walker, frontOf("home", 0));
        const me = roster[now.fighter]?.name ?? "";
        const town = homeNames[homes[homeOf(now)] ?? ""] ?? "";
        if (week === 1)
          overlay.banner(rankOf(now), `${me} ${townWords.arrives} ${town}`, 5);
        else
          overlay.banner(`${words.week(week)}`, weekBeats[week - 1] ?? "", 4);
      }
      overlay.tick(dt);
      if (!overlay.open() && !options.paused()) {
        const stick = options.hands.stick();
        if (stick !== noStick || walker.where !== "town") heading = -1;
        if (heading < 0) walk(walker, stick, dt);
        else if (walkTo(walker, frontAngle(heading), dt)) heading = -1;
        const room = walker.where === "town" ? null : rooms[walker.where];
        if (
          room !== null &&
          walker.z >= room.maxZ - 0.01 &&
          walker.moving &&
          Math.cos(walker.yaw) > 0.5
        )
          leave();
      }
      const spot = spotAt(walker.where, walker.x, walker.z);
      if (spot?.kind !== "neighbour") talked = -1;
      else if (talked !== spot.at)
        overlay.say(
          `${neighbourName(now, spot.at)}: ${chatter[Math.max(0, now.week - 1)]?.[spot.at] ?? ""}`,
          4,
        );
      const offered = overlay.open() ? null : promptFor(spot, now);
      overlay.prompt(offered?.[0] ?? null, offered?.[1] ?? false);
      overlay.hint(hintFor(now));
      overlay.quest(
        `${words.week(Math.max(1, now.week))} · ${weekBeats[Math.max(0, now.week - 1)] ?? ""}`,
        rankOf(now),
        now.phase === phase.gym
          ? townWords.gymOnly
          : now.week >= 5
            ? townWords.genesis
            : now.week === 4
              ? townWords.inspect
              : townWords.train,
        daysLine(now),
      );
      shared.draw("explore", () => overlay.root);
      show(now, false, time);
      shared.mode = overlay.open() ? "off" : "walk";
      return true;
    },
    go() {
      if (road !== null && walker.where === "town") heading = nearestLit(road);
    },
    reset() {
      heading = -1;
      week = 0;
      day = 1;
      pendingGym = -1;
      overlay.counter(null);
    },
    sit(now, time) {
      wasMeditating = true;
      const [x, z] = doorAt(frontOf("park", 0));
      walker.where = "town";
      walker.x = x;
      walker.z = z;
      walker.yaw = Math.atan2(-x, -z);
      walker.moving = false;
      show(now, true, time);
    },
    use() {
      const now = road;
      if (now === null || overlay.open()) return;
      const spot = spotAt(walker.where, walker.x, walker.z);
      const offered = promptFor(spot, now);
      if (spot === null || offered === null || !offered[1]) return;
      options.sfx("pick");
      if (spot.kind === "front") return enterFront(now, spot.at);
      if (spot.kind === "neighbour") {
        talked = spot.at;
        return overlay.say(
          `${neighbourName(now, spot.at)}: ${tips[spot.at] ?? ""}`,
          5,
        );
      }
      if (spot.kind === "tv") return overlay.say(townWords.tvLine, 4);
      if (spot.kind === "bed") {
        choose(sleep);
        return;
      }
      if (spot.kind === "exit") return leave();
      const order = (): void =>
        overlay.counter(
          counterCard(
            session?.road() ?? now,
            walker.store,
            (choice) => {
              choose(choice);
              order();
            },
            () => overlay.counter(null),
          ),
        );
      order();
    },
  };
  return explorer;
}
