import { stages } from "../rules/course.ts";
import { saucerBeamups } from "../rules/invasion.ts";
import { questDone, questsOn } from "../rules/story.ts";
import type { DayState } from "../rules/types.ts";
import { sidesOf } from "../sides.ts";
import { dashCheers, keptLine, masteryLine, masters } from "../script/dash.ts";
import { dashLine, questLineOf } from "./words.ts";

// A cheer over the picture when a quest or a side quest is done: which one, and how many of today's are done, for a few seconds. The
// first look at a day only notes what is already done, so waking up cheers nothing, and a new day starts the count again.
const shown = 3_500;
const saucerWords = "A saucer of your own waits on the Old Floe lawn.";

// Today's finished quests and side quests by key, with what the cheer says for each.
type Cheer = readonly [key: string, words: readonly [string, string]];
function finished(
  day: DayState,
): ReadonlyMap<string, readonly [string, string]> {
  const quests = day.loop > 0 ? [] : questsOn(day.day);
  const sides = sidesOf(day);
  const questsDone = quests.filter((quest) => questDone(day, quest)).length;
  const sidesDone = sides.filter((side) => side.done).length;
  const cheers: Cheer[] = [
    ...quests
      .filter((quest) => questDone(day, quest))
      .map((quest): Cheer => [
        quest,
        [
          `QUEST ${String(questsDone)} OF ${String(quests.length)} DONE`,
          questLineOf(day, quest),
        ],
      ]),
    ...sides.flatMap((side, index): Cheer[] =>
      side.done
        ? [
            [
              `side-${String(index)}`,
              [
                `SIDE QUEST ${String(sidesDone)} OF ${String(sides.length)} DONE`,
                side.label,
              ],
            ],
          ]
        : [],
    ),
  ];
  // Each beam-up today, counted with the earlier days'; the thirteenth leaves the hero a saucer.
  day.done
    .filter((id) => id.startsWith("beamup-"))
    .forEach((id, index) => {
      const total = day.beamups + index + 1;
      cheers.push([
        id,
        total === saucerBeamups
          ? ["SAUCER UNLOCKED", saucerWords]
          : [
              `BEAM-UP ${String(total)} OF ${String(saucerBeamups)}`,
              "The visitors wave you off.",
            ],
      ]);
    });
  // Each skill mastered today, and from the second day the Dash ticket its teacher hands over (`rules/mastery.ts`).
  const mastered = day.done
    .filter((id) => id.startsWith("mastered-"))
    .map((id): Cheer => [
      id,
      [
        "SKILL MASTERED",
        day.day < 2
          ? keptLine
          : masteryLine(masters[id.slice(9)] ?? "A master"),
      ],
    ]);
  return new Map([...cheers, ...dashCheered(day), ...mastered]);
}

// The Degen Dash: a ticket in hand, the clock started, each gate cleared on a run, and the finish (a win cheered over the finish).
function dashCheered(day: DayState): readonly Cheer[] {
  const of = `OF ${String(stages.length)}`;
  const gates = Array.from(
    { length: Math.max(0, day.dash - 1) },
    (_, gate) => gate + 1,
  ).map((gate): Cheer => [
    `dash-gate-${String(gate)}`,
    [`STAGE ${String(gate)} ${of} CLEARED`, dashLine(day) ?? ""],
  ]);
  return [
    ...(day.tickets > 0
      ? [["dash-ticket", ["TICKET IN HAND", dashCheers.ticket]] as const]
      : []),
    ...(day.dash > 0
      ? [["dash-go", ["THE DEGEN DASH IS ON", dashCheers.go]] as const]
      : []),
    ...gates,
    ...(day.done.includes("dash-finished")
      ? [["dash-finished", ["DASH FINISHED", dashCheers.finished]] as const]
      : []),
    ...(day.done.includes("dash-won")
      ? [["dash-won", ["DEGEN DASH CHAMPION", dashCheers.champion]] as const]
      : []),
  ];
}

export function createToasts(card: HTMLElement) {
  let seen: ReadonlySet<string> | null = null;
  let last = { day: 0, tick: 0 };
  let since = -Infinity;
  return {
    show(day: DayState | null, now: number): void {
      card.hidden = now - since > shown;
      if (day === null) {
        seen = null;
        return;
      }
      const done = finished(day);
      const fresh =
        seen === null || day.day !== last.day || day.tick < last.tick;
      const known = seen ?? new Set<string>();
      seen = new Set(done.keys());
      last = { day: day.day, tick: day.tick };
      if (fresh) return;
      const news = [...done].filter(([key]) => !known.has(key));
      const [, words] = news.at(-1) ?? [];
      if (words === undefined) return;
      card.replaceChildren(
        ...words.map((text, index) => {
          const line = card.ownerDocument.createElement("p");
          line.textContent = text;
          if (index === 0) line.className = "head";
          return line;
        }),
      );
      card.hidden = false;
      since = now;
    },
  };
}
