import type { Guide } from "@frostbite/game-sdk/guide";

// What the first screen says before the first chronicle: the game, what the player does, and how to begin. The SDK draws it over the
// idle diorama at the display's pixels.
export const guide: Guide = {
  lines: [
    "EVERY DEED ECHOES DOWN THE GENERATIONS",
    "WALK WITH WASD. CLICK A SOUL, OR TYPE AN INTENT",
    "J K L TURN THE WHEEL. G DIGS THE VILLAGE TUNNEL",
  ],
  start: "ENTER TO BEGIN A CHRONICLE",
  title: "ZORIGINZ",
  touchLines: [
    "EVERY DEED ECHOES DOWN THE GENERATIONS",
    "TAP THE GROUND TO WALK, A SOUL TO MEET THEM",
    "DIG A TUNNEL. CLIMB THE THREE PEAKS",
  ],
  touchStart: "TAP TO BEGIN A CHRONICLE",
};
