import { aboardFloor } from "../rules/constants.ts";
import { storeyHeight } from "./haus-floors.ts";
import { deckHeight } from "./saucer-deck.ts";

// How high a floor of the rules stands over the street, in metres: a storey a floor in Haus De Savage and ADOR, and a saucer's deck.
export const floorHeight = (floor: number): number =>
  floor === aboardFloor ? deckHeight : floor * storeyHeight;
