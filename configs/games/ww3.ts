import { defineGame } from "@frostbite/shared/games";

import { targetChains } from "../chains.ts";

const [betaTarget] = targetChains;
if (betaTarget === undefined) throw new Error("No target chain is configured.");

const once = (
  id: string,
  title: string,
  criteria: string,
  description: string,
) =>
  ({
    claimPolicy: "once",
    criteria,
    description,
    id,
    title,
    verification: "replay-verified",
  }) as const;

// WW3: Crypto Championship Wrestling, started from the template. Replace the description, summary, tags and milestones; a milestone's id
// must be one the game's code asks the platform to unlock.
export const ww3Game = defineGame({
  capabilities: ["milestone:claim", "run:submit"],
  description:
    "Catch the marker as it sweeps the lane. Every catch scores and speeds it up; a miss ends the run. Every milestone is checked by replaying your run.",
  id: "ww3",
  launch: { mode: "embedded" },
  milestones: [
    once("first-catch", "First catch", "Catch 1.", "You caught the marker."),
    once("first-five", "First five", "Catch 5.", "Five catches in one run."),
    once("ten-catches", "Ten catches", "Catch 10.", "Ten catches in one run."),
    once(
      "twenty-five",
      "Twenty-five catches",
      "Catch 25.",
      "Twenty-five catches in one run.",
    ),
  ],
  network: betaTarget.chainId,
  rewards: { templateId: "game-rewards", templateVersion: "1.0.0" },
  schemaVersion: 1,
  summary: "Catch the marker in the zone, again and again, as it speeds up.",
  tags: ["arcade"],
  title: "WW3: Crypto Championship Wrestling",
  verification: {
    replay: {
      id: "ww3",
      sha256:
        "b5a6d9fc8016a5f37a0ff602684cb3fba53ec8cfde5829f455a941d5b0a21353",
      version: 1,
    },
  },
  version: "0.1.0",
});
