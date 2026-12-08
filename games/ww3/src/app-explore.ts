import { enterFront } from "./app-doors.ts";
import { createGuide, goalsFor } from "./app-goals.ts";
import type { AppOptions, Shared } from "./app-live.ts";
import { createCallOut, walkScene } from "./app-contender.ts";
import { createNews, questOf, weekBanner } from "./app-news.ts";
import { createRoute, onMapTap } from "./app-route.ts";
import { homeOf, neighbourName, promptFor } from "./app-spots.ts";
import { noStick } from "./rules/constants.ts";
import { danceCount } from "./rules/road/dance.ts";
import { sleep } from "./rules/road/flow.ts";
import { phase, type RoadState } from "./rules/road/types.ts";
import type { Session } from "./session.ts";
import { counterCard, createOverlay, metroCard } from "./ui/explore.ts";
import { chatter, tips, townWords } from "./ui/town-words.ts";
import { routeTo } from "./world/paths.ts";
import { pick } from "./world/pick.ts";
import { doorAt, frontOf, fronts, rooms, spotAt } from "./world/street.ts";
import { courts } from "./world/town-map.ts";
import {
  arrive,
  createWalker,
  north,
  outside,
  riding,
  walk,
} from "./world/walker.ts";

// The town as a place to walk, for the Road's walking screens (the week's story, the stores, picking a gym): the stick walks the player
// about, the use button goes through the door or talks to the neighbour in front of them (going through a door makes the choice the Road
// records: see `app-doors.ts`), and the quest box lists the places worth going, numbered, with the way to the one being headed for
// glowing on the small map and on the ground. Walking itself decides nothing and is not recorded.

export interface Explorer {
  // Runs a frame if the Road is on a walking screen; false if it is not.
  frame(running: Session, road: RoadState, dt: number, time: number): boolean;
  // While a meditation is live: the player sitting in the park.
  sit(road: RoadState, time: number): void;
  use(): void;
  back(): void;
  // Rides the player to where they are heading (the hint at the foot, or G); or to goal `n` in the quest box (1 to 9).
  go(n?: number): void;
  // Steps on or off the hoverboard (K).
  board(): void;
  // Dances where the player stands (L): their newest dance, or a groove of their own before they have learned one.
  dance(time: number): void;
  reset(): void;
}

const walking: readonly number[] = [phase.story, phase.shop, phase.gym];

export function createExplorer(options: AppOptions, shared: Shared): Explorer {
  const walker = createWalker();
  let session: Session | null = null;
  let road: RoadState | null = null;
  let week = 0;
  let pendingGym = -1;
  let talked = -1;
  let arrived = -99;
  let dancing: { id: number; started: number } | null = null;
  let heading = 0;
  const route = createRoute();
  const guide = createGuide();
  const homeFront = (now: RoadState): number => frontOf("home", homeOf(now));
  const overlay = createOverlay(
    () => explorer.use(),
    () => explorer.go(),
    (n) => explorer.go(n),
  );
  const news = createNews(overlay, () => {
    // After a quest, the outdoor rings are next, if there is a spar to be had today.
    const spar = frontOf("park", 1);
    if (road !== null && road.sparred !== road.day) guide.set(spar);
  });
  const callOut = createCallOut(overlay, (choice) => choose(choice));
  // Tapping the small map heads for the door nearest where it was tapped.
  onMapTap(overlay.map.root, walker, (at) => {
    if (road === null) return;
    guide.set(at);
    route.to(walker, at);
  });
  const choose = (choice: number): boolean =>
    session?.choose(choice).ok === true;
  const doors = {
    banner: overlay.banner,
    choose,
    climbing: news.climbing,
    pending: (gym: number) => {
      pendingGym = gym;
    },
    phaseNow: () => session?.road()?.phase,
    sparring: news.sparring,
    store: (which: number) => {
      shared.storeAt = which;
    },
    walker,
  };
  // The beacons: the doors that move the week on.
  const litFor = (now: RoadState): number[] =>
    goalsFor(now, homeOf(now))
      .filter((goal) => goal.main)
      .map((goal) => goal.at);
  const leave = (): void =>
    outside(
      walker,
      walker.where === "home" && road !== null
        ? homeFront(road)
        : walker.where === "under"
          ? frontOf("metro", 0)
          : frontOf("store", walker.store),
    );
  // Off the metro in a district: in the middle of its court, facing south.
  const rideTo = (court: number): void => {
    const where = pick(courts, court);
    overlay.counter(null);
    arrive(walker, "town", where.x, where.z, 0);
    overlay.banner(townWords.metro, `${townWords.arrivedAt} ${where.name}`, 3);
  };
  const show = (now: RoadState, sitting: boolean, time: number): void => {
    const goals = goalsFor(now, homeOf(now));
    const way = guide.heading(goals, walker.x, walker.z);
    heading = way.at;
    const town = walker.where === "town";
    overlay.hint(town ? `${way.arrow} ${pick(fronts, way.at).sign} · G` : "");
    overlay.goals(
      goals.map((goal) => ({
        distance: town
          ? Math.round(routeTo([walker.x, walker.z], goal.at).length)
          : 0,
        label: goal.label,
        next: goal.at === way.at,
      })),
    );
    const trail = town && !sitting ? way.points : [];
    const stroll = {
      board: riding(walker),
      ...(dancing === null ? {} : { dance: dancing }),
      look: north,
      moving: walker.moving,
      sitting,
      trail,
      x: walker.x,
      yaw: walker.yaw,
      z: walker.z,
    };
    const lit = litFor(now);
    overlay.map.draw(
      walker.where,
      walker.x,
      walker.z,
      walker.yaw,
      lit,
      time,
      trail,
    );
    options.show?.set(walkScene(now, walker, stroll, arrived, lit));
  };
  const explorer: Explorer = {
    back() {
      overlay.counter(null);
    },
    board() {
      route.stop();
      walker.board = !walker.board;
    },
    dance(time) {
      const newest = road?.moves.at(-1);
      dancing = {
        id:
          newest === undefined
            ? (road?.fighter ?? 0) % danceCount
            : newest >> 2,
        started: time,
      };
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
      news.after(now);
      if (now.week !== week) {
        week = now.week;
        route.stop();
        guide.reset();
        outside(walker, homeFront(now));
        if (week === 1) arrived = time;
        weekBanner(overlay, now);
      }
      overlay.tick(dt);
      if (!overlay.open() && !options.paused()) {
        const stick = options.hands.stick();
        if (stick !== noStick || walker.where !== "town") route.stop();
        if (!route.step(walker, dt)) walk(walker, stick, dt);
        if (walker.moving) dancing = null;
        const room = walker.where === "town" ? null : rooms[walker.where];
        const out =
          walker.z >= (room?.maxZ ?? Infinity) - 0.01 &&
          walker.moving &&
          Math.cos(walker.yaw) > 0.5;
        if (out) leave();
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
      questOf(overlay, now);
      callOut.frame(now);
      shared.draw("explore", () => overlay.root);
      show(now, false, time);
      shared.mode = overlay.open() ? "off" : "walk";
      return true;
    },
    go(n) {
      if (road === null) return;
      if (n !== undefined) {
        if (!guide.choose(n)) return;
        heading = guide.heading(
          goalsFor(road, homeOf(road)),
          walker.x,
          walker.z,
        ).at;
      }
      if (walker.where === "town") route.to(walker, heading);
    },
    reset() {
      dancing = null;
      news.reset();
      callOut.reset();
      route.stop();
      guide.reset();
      walker.board = false;
      week = 0;
      pendingGym = -1;
      overlay.counter(null);
    },
    sit(now, time) {
      news.meditating();
      const [x, z] = doorAt(frontOf("park", 0));
      arrive(walker, "town", x, z, Math.atan2(-x, -z));
      show(now, true, time);
    },
    use() {
      const now = road;
      if (now === null || overlay.open()) return;
      const spot = spotAt(walker.where, walker.x, walker.z);
      const offered = promptFor(spot, now);
      if (spot === null || offered === null || !offered[1]) return;
      options.sfx("pick");
      if (spot.kind === "front") return enterFront(doors, now, spot.at);
      if (spot.kind === "neighbour") {
        talked = spot.at;
        return overlay.say(
          `${neighbourName(now, spot.at)}: ${tips[spot.at] ?? ""}`,
          5,
        );
      }
      if (spot.kind === "tv") return overlay.say(townWords.tvLine, 4);
      if (spot.kind === "bed") return void choose(sleep);
      if (spot.kind === "exit") return leave();
      if (spot.kind === "train")
        return overlay.counter(metroCard(rideTo, () => overlay.counter(null)));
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
