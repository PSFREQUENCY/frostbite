import type { Hands } from "../../src/page/controls.ts";

// The player's hands, noting what they are asked to do.
export function noted(more: Partial<Hands> = {}): {
  readonly calls: string[];
  readonly made: Hands;
} {
  const calls: string[] = [];
  const note =
    (name: string) =>
    (...about: readonly unknown[]): void => {
      calls.push([name, ...about.map(String)].join(" "));
    };
  return {
    calls,
    made: {
      act: note("act"),
      cards: note("cards"),
      choose: note("choose"),
      choosing: () => false,
      end: note("end"),
      hug: note("hug"),
      inMoment: () => false,
      jump: note("jump"),
      pack: note("pack"),
      pause: note("pause"),
      practise: note("practise"),
      running: () => true,
      start: note("start"),
      steer(push, fast) {
        calls.push(
          push === null
            ? "stand"
            : `walk ${push.x.toFixed(1)},${push.y.toFixed(1)}${fast ? " fast" : ""}`,
        );
      },
      turn: note("turn"),
      vision: note("vision"),
      ...more,
    },
  };
}
