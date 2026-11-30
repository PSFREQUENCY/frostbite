import { peakAt } from "./chunks.ts";
import { bandsPerPeak, peakNames, weeksPerBand } from "./constants.ts";
import { startCommunion } from "./communion.ts";
import { roll } from "./dice.ts";
import { record } from "./ledger.ts";
import type { Good, World } from "./types.ts";
import { improve, succeed, type Skill } from "./wanderer.ts";
import { advance } from "./world.ts";

// The Archon Peaks are climbed a band of altitude at a time. Each band drains provisions and (higher up) warmth; the third needs a rope,
// the fourth and fifth a piton each, the fifth and the summit a spirit-lantern; and each peak tests one skill above all (Obsidian
// Echoes composure, Solar Ash endurance, Verdant Whisper navigation). A wanderer who goes up short of any of it is driven back to the
// foot, leaving their best gear frozen in the band where they turned back, for a later climb (theirs, or an heir's) to find. High in a
// storm, a wanderer without composure is lost to the mountain, and their heir takes up the road.
export const primary: readonly Skill[] = [
  "composure",
  "endurance",
  "navigation",
];

export interface Need {
  readonly lantern: boolean;
  readonly pitons: number;
  readonly provisions: number;
  readonly rope: boolean;
  readonly skill: number;
  readonly others: number;
  readonly warmth: number;
}

export function needFor(band: number): Need {
  return {
    lantern: band >= 5,
    others: band === 6 ? 30 : band === 5 ? 20 : 0,
    pitons: band === 4 || band === 5 ? 1 : 0,
    provisions: 1 + Math.trunc(band / 2),
    rope: band >= 3,
    skill: band === 6 ? 60 : band === 5 ? 45 : band === 4 ? 30 : 0,
    warmth: Math.max(0, band - 2),
  };
}

// What the wanderer lacks for a band on a peak, with a storm's extra cost, or null if nothing.
export function lackFor(
  world: World,
  peak: number,
  band: number,
  storm: boolean,
): string | null {
  const need = needFor(band);
  const w = world.wanderer;
  const skill = primary[peak] ?? "composure";
  if (w.provisions < need.provisions + (storm ? 1 : 0)) return "provisions";
  if (w.warmth < need.warmth + (storm ? 1 : 0)) return "warmth";
  if (need.rope && w.rope < 1) return "rope";
  if (w.pitons < need.pitons) return "pitons";
  if (need.lantern && w.lanterns < 1) return "lantern";
  if (w[skill] < need.skill) return skill;
  if (primary.some((other) => other !== skill && w[other] < need.others))
    return "skill";
  return null;
}

// The gear a wanderer leaves behind when driven back: the most precious they carry.
function dropped(world: World): Good | null {
  const w = world.wanderer;
  if (w.lanterns > 0) return "lantern";
  if (w.pitons > 0) return "pitons";
  if (w.rope > 0) return "rope";
  if (w.warmth > 0) return "warmth";
  return w.provisions > 0 ? "provisions" : null;
}

function driveBack(
  world: World,
  peak: number,
  band: number,
  storm: boolean,
): void {
  const w = world.wanderer;
  const item = dropped(world);
  const id = record(world, {
    kind: "climb-fail",
    size: band,
    what: peakNames[peak] ?? "",
    who: w.name,
  });
  if (item !== null) {
    if (item === "lantern") w.lanterns -= 1;
    else w[item] -= 1;
    world.relics.push({ band, entry: id, item, owner: w.name, peak });
  }
  w.provisions = Math.max(0, w.provisions - 2);
  improve(world, "endurance", -3);
  world.climb = { band: 0, peak: -1 };
  if (storm && band >= 5 && w.composure < 40) {
    record(world, {
      kind: "lost",
      size: band,
      what: peakNames[peak] ?? "",
      who: w.name,
    });
    succeed(world, peakNames[peak] ?? "");
  }
}

function recover(world: World, peak: number, band: number): void {
  const found = world.relics.filter(
    (one) => one.peak === peak && one.band === band,
  );
  if (found.length === 0) return;
  world.relics = world.relics.filter((one) => !found.includes(one));
  for (const relic of found) {
    if (relic.item === "lantern") world.wanderer.lanterns += 1;
    else world.wanderer[relic.item] += 1;
    world.counters.relics += 1;
    improve(world, "composure", 5);
    record(world, {
      cause: relic.entry,
      kind: "relic",
      size: band,
      what: relic.item,
      who: relic.owner,
    });
  }
}

export function climb(world: World, dir: number): string | null {
  if (world.communion !== null) return "the Archon is speaking: answer it";
  if (world.standoff >= 0) return "a standoff must be answered first";
  const peak =
    world.climb.band > 0
      ? world.climb.peak
      : peakAt(world.seed, world.x, world.y);
  if (peak < 0) return "there is no mountain here to climb";
  if (dir < 0) {
    if (world.climb.band === 0) return "you are at the foot already";
    const band = world.climb.band - 1;
    world.climb = { band, peak: band === 0 ? -1 : peak };
    world.wanderer.provisions = Math.max(0, world.wanderer.provisions - 1);
    advance(world, 1, false);
    return null;
  }
  const band = world.climb.band + 1;
  if (band > bandsPerPeak) return "there is nowhere higher to climb";
  const storm = roll(world, 100) >= 80;
  if (lackFor(world, peak, band, storm) !== null)
    driveBack(world, peak, band, storm);
  else {
    const need = needFor(band);
    const w = world.wanderer;
    w.provisions -= need.provisions + (storm ? 1 : 0);
    w.warmth -= need.warmth + (storm ? 1 : 0);
    w.pitons -= need.pitons;
    world.climb = { band, peak };
    improve(world, "endurance", 1);
    if (storm) improve(world, "composure", 3);
    world.counters.highestBand = Math.max(world.counters.highestBand, band);
    recover(world, peak, band);
    if (band === bandsPerPeak) {
      world.counters.summits |= 1 << peak;
      record(world, {
        kind: "summit",
        what: peakNames[peak] ?? "",
        who: w.name,
      });
      startCommunion(world, peak);
    }
  }
  advance(world, weeksPerBand, false);
  return null;
}
