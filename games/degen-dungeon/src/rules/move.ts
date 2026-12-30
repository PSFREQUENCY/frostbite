import { units } from "./headings.ts";
import { inSkatePark, parkWall } from "./skate-park.ts";
import { rolled } from "./skate.ts";
import { underground } from "./caves.ts";
import { clinging, onTheRoof } from "./climb.ts";
import {
  aboardFloor,
  boostPace,
  fizzTenths,
  fogLine,
  gaitTenths,
  tankPace,
} from "./constants.ts";
import { hoverStand } from "./deal.ts";
import { flightPace, flying, skyOf } from "./flight.ts";
import { adorGallery, adorGround, gallery } from "./ador.ts";
import { onFloor } from "./haus.ts";
import { onFlat } from "./flats.ts";
import { onDeck } from "./saucer-deck.ts";
import { onFurniture } from "./furniture.ts";
import { heroes } from "./heroes.ts";
import { swims, swimming, swimTenths } from "./swim.ts";
import { strideTenths } from "./statues.ts";
import {
  flies,
  motors,
  type DayState,
  type Draft,
  type Ride,
} from "./types.ts";
import {
  dockWater,
  helipad,
  hoverable,
  inSky,
  inTunnel,
  onBeach,
  onLand,
  onMoon,
  onRoof,
  onStreet,
  onWater,
  saucerPad,
} from "./world.ts";

export { units } from "./headings.ts";

// Centimetres a tick: on foot it is the hero's own speed, on a ride the ride's.
const ridePace: Readonly<Record<Ride, number>> = {
  bike: 18,
  board: 20,
  boat: 28,
  car: 32,
  foot: 10,
  heli: 36,
  hover: 40,
  moto: 30,
  saucer: 54,
  scooter: 22,
  semi: 20,
  truck: 24,
  van: 26,
};
// On foot the gait changes the pace (running, crouching, crawling), and a statue's mask and a Fuzzy's fizz lengthen the stride; a tuned
// car is quicker, and a full tank makes anything with an engine a little quicker (`stores.ts`).
export const paceOf = (
  state: Pick<
    DayState,
    | "boostUntil"
    | "done"
    | "fizz"
    | "floor"
    | "flyUntil"
    | "form"
    | "gait"
    | "hero"
    | "level"
    | "ride"
    | "roll"
    | "tick"
    | "x"
    | "z"
  >,
): number =>
  flying(state)
    ? flightPace(state)
    : swimming(state)
      ? Math.max(
          1,
          Math.floor(
            ((ridePace.foot + (heroes[state.hero]?.speed ?? 1)) * swimTenths) /
              10,
          ),
        )
      : state.ride === "foot"
        ? Math.max(
            1,
            Math.floor(
              ((ridePace.foot + (heroes[state.hero]?.speed ?? 1)) *
                ((gaitTenths[state.gait] ?? 10) +
                  (state.form >= 0 ? strideTenths : 0) +
                  (state.fizz > 0 ? fizzTenths : 0))) /
                10,
            ),
          ) + (state.tick < state.boostUntil ? boostPace : 0)
        : state.ride === "board"
          ? Math.trunc(state.roll / 10)
          : ridePace[state.ride] +
            (state.ride === "car" && state.done.includes("tune") ? 8 : 0) +
            (motors.some((ride) => ride === state.ride) &&
            state.done.includes("tank")
              ? tankPace
              : 0);
// Where a body may be: the moon's ground once the shuttle sets down, a boat on the water, a helicopter in the sky, wheels on the streets,
// and feet on the island and in the shops (and in the oldest tunnel and on SHA Beach once the Genesis Room is open).
function free(day: Draft): (x: number, z: number) => boolean {
  if (day.flat !== null) return onFlat(day.flat);
  if (day.floor === aboardFloor) return onDeck;
  if (day.floor > 0)
    return (x, z) =>
      onFloor(day.floor, x, z) || (day.floor === gallery && adorGallery(x, z));
  if (onMoon(day.x, day.z)) return onMoon;
  if (underground(day.x, day.z)) return underground;
  if (flying(day)) return skyOf(day);
  if (onTheRoof(day)) return onRoof;
  if (day.ride === "boat") return onWater;
  if (day.ride === "hover") return hoverable;
  if (flies(day.ride)) return inSky;
  // A board goes over anything in the skate park but the backs of its pipes; what is too big for it stays outside.
  if (day.ride === "board") return (x, z) => onStreet(x, z) && !parkWall(x, z);
  if (day.ride !== "foot") {
    const inside = inSkatePark(day.x, day.z);
    return (x, z) => onStreet(x, z) && (inside || !inSkatePark(x, z));
  }
  // Inside ADOR, clear of its walls, counters and escalators' sides (`ador.ts`).
  // Round what stands on a floor and never through it (`furniture.ts`), unless a story put them in the middle of it; and off the edge
  // into the sea (`swim.ts`).
  const stuck = onFurniture(day.x, day.z);
  const ground = (x: number, z: number): boolean =>
    (onLand(x, z) && adorGround(x, z) && (stuck || !onFurniture(x, z))) ||
    swims(x, z);
  if (day.gate === 0) return ground;
  return (x, z) => ground(x, z) || inTunnel(x, z) || onBeach(x, z);
}

// One tick of travel on the heading held. Each axis moves on its own, so a body slides along a wall instead of sticking to it. Nobody
// moves while an offer waits for an answer or while up a wall, and a helicopter on the ground stays there. A boat or a helicopter that crosses the fog line
// toward SHA Beach is back where it set out from.
export function moved(day: Draft): void {
  if (day.line !== null || day.elevator !== null) return;
  if (day.ride === "board") {
    rolled(day, free(day));
    return;
  }
  const unit = units[day.dir];
  if (unit === undefined || day.talk !== null) return;
  if (flies(day.ride) ? day.level === 0 : clinging(day)) return;
  const pace = paceOf(day);
  const open = free(day);
  const x = day.x + Math.trunc((unit[0] * pace) / 1_024);
  if (open(x, day.z)) day.x = x;
  const z = day.z + Math.trunc((unit[1] * pace) / 1_024);
  if (open(day.x, z)) day.z = z;
  if (day.z >= fogLine || day.ride === "foot") return;
  const back =
    day.ride === "heli"
      ? helipad
      : day.ride === "saucer"
        ? saucerPad
        : day.ride === "hover"
          ? hoverStand
          : dockWater;
  day.x = back.x;
  day.z = back.z;
  day.level = 0;
  day.dir = -1;
}
