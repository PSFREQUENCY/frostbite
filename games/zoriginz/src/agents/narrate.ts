import { peakNames } from "../rules/constants.ts";
import { goods, works, type Entry, type World } from "../rules/types.ts";
import { archons, goodTitle, workTitle } from "./lexicon.ts";

// One plain sentence for each kind of ledger entry, in the chronicle's voice. These are the lines of the History Tapestry and the facts a
// model is given to speak from: nothing is said that the ledger does not hold.
export function work(what: string): string {
  const known = works.find((one) => one === what);
  return known === undefined ? what : workTitle[known];
}

export function good(what: string): string {
  const known = goods.find((one) => one === what);
  return known === undefined ? what : goodTitle[known];
}

function sentenceOf(world: World, entry: Entry): string {
  const at = entry.place === "" ? "" : ` in ${entry.place}`;
  const you = world.house;
  switch (entry.kind) {
    case "age":
      return `${archons[entry.size]?.title ?? "An Archon"} woke, and the ${entry.what} began.`;
    case "arrive":
      return `${you} came to ${entry.place}.`;
    case "bandit-rise":
      return `${entry.who} took up arms against ${you} and leads the bandits${at}.`;
    case "base-camp":
      return `${you} reached the foot of ${entry.what}.`;
    case "birth":
      return `${entry.what} had a child${at}: ${entry.who}.`;
    case "bribe":
      return entry.what === "refused"
        ? `${entry.who} refused a bribe${at}.`
        : `${you} bribed ${entry.who}${at}.`;
    case "caught":
      return `${you} was caught stealing${at}${entry.who === "" ? "" : `, and ${entry.who} saw`}.`;
    case "climb-fail":
      return `${entry.who} was driven back on ${entry.what}, at band ${String(entry.size)}.`;
    case "death":
      return `${entry.who} died${at}.`;
    case "defection":
      return `${entry.who}, a guard${at}, went over to the bandits.`;
    case "drove-out":
      return `${you} drove ${entry.who} out of ${entry.place}.`;
    case "dug":
      return `${you} dug the ${entry.what} of the tunnel under ${entry.place}.`;
    case "famine":
      return `Famine${at}.`;
    case "fire":
      return `Fire took the ${work(entry.what)}${at}.`;
    case "fled":
      return `${you} walked away from a standoff${at}.`;
    case "golden":
      return `${entry.place} knew a golden hour.`;
    case "inherit-grudge":
      return `${entry.who} inherited the grudge of ${entry.what}${at}.`;
    case "lost":
      return `${entry.who} was lost to the storm on ${entry.what}.`;
    case "mended":
      return `${entry.who} made peace with ${you}${at}.`;
    case "need-met":
      return `${you} met the need of ${entry.who}${at}${entry.what === "heirloom" ? ", and was given an heirloom" : ""}.`;
    case "offer":
      return `${you} gave ${entry.who} a gift${at}.`;
    case "paid-off":
      return `${you} paid off the blades of ${entry.who}${at}.`;
    case "protect":
      return `${you} stood watch${at}.`;
    case "pupil-rise":
      return `${entry.who} became a master builder${at}.`;
    case "raid":
      return `Bandits raided ${entry.place}${entry.who === "" ? "" : `, led by ${entry.who}`}.`;
    case "raised":
      return `${entry.place} raised its ${work(entry.what)} higher.`;
    case "rebuilt":
      return `${entry.place} rebuilt its ${work(entry.what)}.`;
    case "relic":
      return `${world.wanderer.name} found ${good(entry.what)} left by ${entry.who}, frozen in the ice.`;
    case "robbed":
      return `${entry.who}'s blades robbed ${you}${at}.`;
    case "sabotage":
      return `${you} brought down the ${work(entry.what)}${at}.`;
    case "sheltered":
      return `Raiders came to ${entry.place}${entry.who === "" ? "" : ` behind ${entry.who}`} and found it empty: the village had gone into its tunnel.`;
    case "silence":
      return `${archons[Number(entry.what)]?.title ?? "The Archon"} kept its silence.`;
    case "steal":
      return `${you} stole ${entry.what === "coin" ? "coin" : good(entry.what)}${at}.`;
    case "stranger":
      return `${entry.who}${at} already knew the name of ${you}.`;
    case "succession":
      return `${entry.what} passed, and ${entry.who} took up the road for ${you}.`;
    case "summit":
      return `${entry.who} stood on the summit of ${entry.what}.`;
    case "teach":
      return `${you} taught ${entry.who}${at}.`;
    case "threaten":
      return `${you} threatened ${entry.who}${at}.`;
    case "trade":
      return `${you} traded with ${entry.who}${at} for ${good(entry.what)}.`;
  }
}

// The line for an entry, begun with a capital whatever its first word (an Archon's title begins with "the").
export function lineOf(world: World, entry: Entry): string {
  const line = sentenceOf(world, entry);
  return line.charAt(0).toUpperCase() + line.slice(1);
}

export const peakName = (peak: number): string =>
  peakNames[peak] ?? "the mountain";
