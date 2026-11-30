import { moodOf, type Mood } from "../agents/speech.ts";
import {
  hasSettlement,
  peaks,
  terrainAt,
  type Terrain,
} from "../rules/chunks.ts";
import { bandsPerPeak, directions } from "../rules/constants.ts";
import { seasonOf } from "../rules/economy.ts";
import { hash } from "../rules/noise.ts";
import { here, living } from "../rules/settlements.ts";
import type { Role, World } from "../rules/types.ts";
import { archonLight, ashSky, skies, type Sky } from "./palette.ts";

// The scene: what the diorama shows, worked out from the chronicle and the player's selection as plain data, so drawing is a pure function
// of it and hit-testing reads the same places the painter drew. The screen is a stage 1600 by 900 units; the horizon, the ground and the
// six slots of a settlement's works are fixed on it.
export const sceneWidth = 1600;
export const sceneHeight = 900;
export const horizonY = 470;
export const groundY = 720;
export const workSlots = [250, 470, 690, 910, 1130, 1350] as const;

export type Mode = "mountain" | "settlement" | "summit" | "wild";
export type Weather =
  "ash" | "clear" | "embers" | "mist" | "rain" | "snow" | "spores" | "storm";

export interface Figure {
  readonly child: boolean;
  readonly id: number;
  readonly leader: boolean;
  readonly mood: Mood;
  readonly name: string;
  readonly role: Role;
  readonly selected: boolean;
  readonly x: number;
  readonly y: number;
}

export interface Building {
  readonly built: number;
  readonly index: number;
  readonly level: number;
  readonly selected: boolean;
  readonly x: number;
}

export interface PeakMark {
  readonly height: number;
  readonly peak: number;
  readonly x: number;
}

export interface SceneModel {
  readonly ahead: readonly {
    readonly settlement: boolean;
    readonly terrain: Terrain;
  }[];
  readonly archon: number;
  readonly band: number;
  readonly banditry: number;
  readonly buildings: readonly Building[];
  readonly focus: { readonly x: number; readonly y: number };
  readonly mode: Mode;
  readonly peak: number;
  readonly peaks: readonly PeakMark[];
  readonly people: readonly Figure[];
  readonly place: string;
  readonly prosperity: number;
  readonly relics: number;
  readonly season: number;
  readonly sky: Sky;
  readonly terrain: Terrain;
  readonly troubled: boolean;
  readonly wanderer: { readonly x: number; readonly y: number };
  readonly weather: Weather;
}

const roleSlot: Readonly<Record<Role, number>> = {
  apprentice: 560,
  baker: workSlots[1],
  bandit: 1510,
  builder: 800,
  child: 600,
  elder: 1020,
  farmer: 140,
  guard: workSlots[5],
  keeper: workSlots[4],
  merchant: workSlots[3],
  miller: workSlots[0],
  smith: workSlots[2],
};

const angleOf = (dir: number): number => -Math.PI / 2 + (dir * Math.PI) / 4;

// How steep the mountainside is at a band (the rise of the slope for each unit across).
export const slopeOf = (band: number): number => 0.25 + band * 0.09;

// Where each Archon Peak stands on the horizon as seen facing the wanderer's heading: half a turn fills the screen's width.
export function peakMarks(world: World): readonly PeakMark[] {
  return peaks(world.seed).flatMap((base, peak) => {
    const dx = base.x - world.x;
    const dy = base.y - world.y;
    const reach = Math.max(Math.abs(dx), Math.abs(dy));
    if (reach === 0) return [];
    let turn = Math.atan2(dy, dx) - angleOf(world.heading);
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn <= -Math.PI) turn += 2 * Math.PI;
    if (Math.abs(turn) > Math.PI * 0.6) return [];
    const x = sceneWidth / 2 + (turn / (Math.PI / 2)) * (sceneWidth / 2);
    return [
      { height: Math.max(140, Math.min(400, 420 - reach * 10)), peak, x },
    ];
  });
}

function weatherOf(
  world: World,
  mode: Mode,
  archon: number,
  troubled: boolean,
): Weather {
  if (mode === "summit")
    return (["mist", "embers", "spores"] as const)[archon] ?? "mist";
  const roll =
    hash(world.seed, Math.floor(world.week / 4), world.x * 31 + world.y, 41) %
    100;
  if (mode === "mountain" && roll < 35) return "storm";
  if (troubled && roll < 60) return "ash";
  const season = seasonOf(world.week);
  if (season === 3 && roll < 70) return "snow";
  if ((season === 0 || season === 2) && roll < 35) return "rain";
  return roll >= 92 ? "mist" : "clear";
}

export function sceneOf(world: World, selected: number | null): SceneModel {
  const place = here(world);
  const band = world.climb.band;
  const archon =
    world.communion?.archon ?? (band === bandsPerPeak ? world.climb.peak : -1);
  const mode: Mode =
    archon >= 0
      ? "summit"
      : band > 0
        ? "mountain"
        : place === undefined
          ? "wild"
          : "settlement";
  const prosperity = place?.prosperity ?? 50;
  const troubled =
    place !== undefined && (prosperity < 30 || place.banditry >= 50);
  const season = seasonOf(world.week);
  const sky =
    archon >= 0
      ? (archonLight[archon] ?? ashSky)
      : troubled
        ? ashSky
        : (skies[season] ?? ashSky);
  const step = directions[world.heading] ?? [0, -1];
  const ahead = [1, 2, 3].map((far) => {
    const x = world.x + step[0] * far;
    const y = world.y + step[1] * far;
    return {
      settlement: hasSettlement(world.seed, x, y),
      terrain: terrainAt(world.seed, x, y),
    };
  });
  const crowd = new Map<number, number>();
  const people = (
    place === undefined || mode !== "settlement" ? [] : living(place)
  )
    .slice(0, 10)
    .map((one) => {
      const slot = one.leader ? roleSlot.bandit : roleSlot[one.role];
      const count = crowd.get(slot) ?? 0;
      crowd.set(slot, count + 1);
      return {
        child: one.role === "child",
        id: one.id,
        leader: one.leader,
        mood: moodOf(one),
        name: one.name,
        role: one.role,
        selected: selected === one.id,
        x: slot + (count % 2 === 0 ? 1 : -1) * Math.ceil(count / 2) * 46,
        y: groundY,
      };
    });
  const buildings =
    place === undefined || mode !== "settlement"
      ? []
      : workSlots.flatMap((x, index) => {
          const level = place.works[index] ?? 0;
          const built = place.built[index] ?? 0;
          return level === 0 && built === 0
            ? []
            : [{ built, index, level, selected: selected === -index - 1, x }];
        });
  const wanderer =
    mode === "mountain"
      ? { x: 640, y: Math.round(760 - 640 * slopeOf(band)) }
      : {
          x: mode === "settlement" ? 800 : mode === "wild" ? 620 : 700,
          y: groundY + 40,
        };
  const chosen =
    people.find((one) => one.selected) ?? buildings.find((one) => one.selected);
  const focus =
    mode === "summit"
      ? { x: 800, y: 400 }
      : chosen === undefined
        ? { x: wanderer.x, y: wanderer.y - 60 }
        : { x: chosen.x, y: groundY - 80 };
  return {
    ahead,
    archon,
    band,
    banditry: place?.banditry ?? 0,
    buildings,
    focus,
    mode,
    peak: world.climb.peak,
    peaks: mode === "wild" || mode === "settlement" ? peakMarks(world) : [],
    people,
    place: place?.name ?? "",
    prosperity,
    relics: world.relics.filter(
      (one) => one.peak === world.climb.peak && one.band > band,
    ).length,
    season,
    sky,
    terrain: terrainAt(world.seed, world.x, world.y),
    troubled,
    wanderer,
    weather: weatherOf(world, mode, archon, troubled),
  };
}
