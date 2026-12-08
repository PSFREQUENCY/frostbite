import { homeOf } from "./app-spots.ts";
import { climb } from "./rules/road/climb.ts";
import { meditate } from "./rules/road/flow.ts";
import { enterShop, shopping } from "./rules/road/shop.ts";
import { spar } from "./rules/road/spar.ts";
import { phase, type RoadState } from "./rules/road/types.ts";
import { townWords } from "./ui/town-words.ts";
import { pick } from "./world/pick.ts";
import { fronts } from "./world/town-map.ts";
import { inside, type Walker } from "./world/walker.ts";

// Going through a door in town, which makes the choice the Road records: the player's own start pad lets them in (someone else's does
// not); Hodl Park's stones start a meditation, the Sparring Grounds a spar, the Hover Park puts them on the board; the WAGMI trail starts
// the day's climb; the stairs take them down to the Underground; a store opens the high street; a gym moves the week on and picks the gym
// (after the inspection, once it is passed); the shuttle goes to Genesis Mania.

export interface Doors {
  readonly walker: Walker;
  choose(choice: number): boolean;
  // The Road's screen now, after a choice.
  phaseNow(): number | undefined;
  banner(big: string, small: string, seconds: number): void;
  sparring(xp: number): void;
  climbing(summit: number): void;
  store(which: number): void;
  // A gym to pick once the inspection's card is done.
  pending(gym: number): void;
}

export function enterFront(doors: Doors, now: RoadState, at: number): void {
  const { choose, walker } = doors;
  const front = pick(fronts, at);
  switch (front.kind) {
    case "home":
      if (front.which === homeOf(now)) inside(walker, "home");
      return;
    case "park":
      if (front.which === 1) {
        doors.sparring(now.xp);
        choose(spar);
      } else if (front.which === 2) {
        walker.board = true;
        doors.banner(townWords.hoverPark, townWords.hoverLine, 4);
      } else choose(meditate);
      return;
    case "trail":
      if (choose(climb)) doors.climbing(now.summit);
      return;
    case "metro":
      inside(walker, "under");
      return;
    case "store":
      if (now.phase === phase.gym) return;
      if (now.phase === phase.story && !choose(enterShop)) return;
      doors.store(front.which);
      inside(walker, "store", front.which);
      return;
    default:
      break;
  }
  const finale = now.week >= 5;
  if (front.kind === "shuttle" ? !finale : finale) return;
  const onward =
    now.phase === phase.gym ||
    choose(now.phase === phase.shop ? shopping.leave : 0);
  if (!onward || front.kind !== "gym") return;
  // The Road has moved on (to the gym, or to the inspection first): one walk through the door starts the training.
  const moved = doors.phaseNow();
  if (moved === phase.gym) choose(front.which);
  else if (moved === phase.inspect) doors.pending(front.which);
}
