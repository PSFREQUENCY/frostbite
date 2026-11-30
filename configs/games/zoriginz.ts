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

// ZoriginZ: a living history with no script. A lone wanderer walks an endless seeded world of villages whose people remember, and every
// deed (four that build, five that take) sets consequences moving that the chronicle follows for up to 240 years, through the wanderer's
// heirs. The village tunnel is after the defence tunnels dug under the plains in the last century (Ranzhuang's is the best known): it grows
// a stretch a season and turns raids away once it is deep. The three Archon Peaks are climbed with skill and gear, and on each summit an
// Archon asks about the life lived and may set a new age. The title, the words and every milestone are a draft for the owner; a milestone's
// id is one the game's rules decide (`games/zoriginz/src/rules/milestones.ts`).
export const zoriginzGame = defineGame({
  capabilities: ["milestone:claim", "run:submit"],
  description:
    "Begin a chronicle as a lone wanderer in an endless, living world, and carry it on through your children and grandchildren for up to 240 years. Villages of named people farm, trade, teach, have children, grow old and remember. Walk among them, click a soul to meet them, or type what you mean to do. Trade, offer, teach and protect, or bribe, threaten, steal and sabotage: every deed is written in the ledger and sets things moving. A burned mill means a hungry winter; a lesson taught raises a builder years later; a wrong your house did can come back to the gate as a band led by the wronged one's heir. Turn the wheel a season, a year or a decade at a time and see what your choices became, then read it all in the History Tapestry. Dig your village a defence tunnel, one stretch a season, from a hiding hole under the well to a long way out to the fields: the deeper it runs, the less raiders find, until they find empty houses and give up. Leave it ten years and it starts to cave in. Far off stand the three Archon Peaks, Obsidian Echoes, Solar Ash and Verdant Whisper. Build your composure, endurance and navigation, buy rope, pitons, lanterns, warmth and food in the markets, and climb through the clouds. Fall, and the gear you drop waits on the mountain for whoever of your line climbs back. On a summit the peak's Archon asks three questions about the life you lived; answer well and it sets a new age for the world. Every person, village and mountain grows from the seed of your chronicle, and every milestone is checked by replaying it.",
  id: "zoriginz",
  launch: { mode: "embedded" },
  milestones: [
    // The first steps: a deed, a season, a kindness, a broken work, a pupil, a name that travels ahead.
    once(
      "first-deed",
      "First Deed",
      "Do any deed in a village.",
      "The first thing your house did. The world will remember it.",
    ),
    once(
      "wheel-turns",
      "The Wheel Turns",
      "Let a season pass.",
      "Thirteen weeks went by, and the world kept living.",
    ),
    once(
      "kind-hand",
      "A Kind Hand",
      "Meet someone's need with an offer.",
      "Someone needed help, and you gave it.",
    ),
    once(
      "ash-on-the-wind",
      "Ash on the Wind",
      "Sabotage one of a village's works.",
      "You broke something a village needed. It will feel it for years.",
    ),
    once(
      "pupil-rising",
      "The Pupil Rises",
      "See an apprentice you taught become a builder.",
      "Your lessons outgrew you.",
    ),
    once(
      "name-travels",
      "Your Name Travels",
      "Meet someone who heard of your house before you arrived.",
      "A stranger knew your family's name before you said it.",
    ),
    // What deeds come back as: grudges that outlive the wronged, a band at the gate, a wrong made right, a village in its golden hour, and a
    // hundred different things set moving.
    once(
      "blood-remembers",
      "Blood Remembers",
      "See a grudge against your house passed down to the wronged one's heir.",
      "A wrong your house did outlived the one who suffered it.",
    ),
    once(
      "old-debts",
      "Old Debts",
      "See someone your house wronged rise to lead the bandits.",
      "An old wrong came back to the gate with a band behind it.",
    ),
    once(
      "debt-repaid",
      "Debt Repaid",
      "Mend a grudge someone holds against your house.",
      "You made right what your house had made wrong.",
    ),
    once(
      "golden-hour",
      "Golden Hour",
      "See a village reach a golden age of plenty.",
      "Full barns, busy roads and a village at its best.",
    ),
    once(
      "hundred-echoes",
      "A Hundred Echoes",
      "Set a hundred different consequences moving with your deeds.",
      "A hundred things happened because of what your house did.",
    ),
    // Time and the line.
    once(
      "decade-gone",
      "A Decade Gone",
      "Let ten years pass.",
      "Ten years of the world's own life, with you in it.",
    ),
    once(
      "long-count",
      "The Long Count",
      "Let a hundred years pass.",
      "A century of history, and the ledger to show it.",
    ),
    once(
      "line-continues",
      "The Line Continues",
      "Play on as your heir, the second of your line.",
      "One journey ended; their child picked up the road.",
    ),
    once(
      "third-of-the-line",
      "Third of the Line",
      "Play as the third generation of your house.",
      "A grandchild walks a world their grandparent shaped.",
    ),
    once(
      "known-world",
      "The Known World",
      "Visit five villages.",
      "Five villages know your face.",
    ),
    // The village tunnel.
    once(
      "first-stretch",
      "First Stretch",
      "Dig the first stretch of a village tunnel.",
      "A hiding hole under the well: the start of a way out.",
    ),
    once(
      "the-long-way",
      "The Long Way Out",
      "Dig a village tunnel all eight stretches long.",
      "From the well to the far fields, under everything.",
    ),
    once(
      "empty-houses",
      "Empty Houses",
      "Have a village hide in its tunnel and turn a raid away.",
      "The raiders found empty houses and left with nothing.",
    ),
    once(
      "old-tunnel",
      "The Old Tunnel",
      "Dig on in a tunnel an earlier generation of your house began.",
      "You took up the spade where your elders stopped.",
    ),
    // The three Archon Peaks and their Archons.
    once(
      "base-camp",
      "Base Camp",
      "Reach the foot of an Archon Peak.",
      "You made camp below one of the three peaks.",
    ),
    once(
      "above-the-clouds",
      "Above the Clouds",
      "Climb to the fourth band of an Archon Peak.",
      "The villages lie under a sea of cloud.",
    ),
    once(
      "frozen-relic",
      "The Frozen Relic",
      "Find gear a climber of your line left on a peak.",
      "Iced over, right where it fell, waiting for you.",
    ),
    once(
      "obsidian-echoes",
      "Obsidian Echoes",
      "Stand on the summit of Obsidian Echoes.",
      "The dark peak, climbed to its crown.",
    ),
    once(
      "solar-ash",
      "Solar Ash",
      "Stand on the summit of Solar Ash.",
      "The ember peak, climbed to its crown.",
    ),
    once(
      "verdant-whisper",
      "Verdant Whisper",
      "Stand on the summit of Verdant Whisper.",
      "The green peak, climbed to its crown.",
    ),
    once(
      "new-age",
      "A New Age",
      "Move an Archon to set an age.",
      "An Archon weighed your life and changed the world's law.",
    ),
    once(
      "three-ages",
      "Three Ages",
      "Have each of the three Archons set an age.",
      "Every peak's Archon has spoken for your chronicle.",
    ),
  ],
  network: betaTarget.chainId,
  rewards: { templateId: "game-rewards", templateVersion: "1.0.0" },
  schemaVersion: 1,
  summary:
    "A living history: every deed echoes down your house's generations, through villages that remember, a tunnel you dig and three peaks whose Archons set the age.",
  tags: ["strategy", "endless"],
  title: "ZoriginZ",
  verification: {
    replay: {
      id: "zoriginz",
      sha256:
        "9a238ba9de8137371be892a4759f72a5b97a5f0aa993475e983422e72b5575ed",
      version: 1,
    },
  },
  version: "0.1.0",
});
