import type { Choice } from "../screen/rings.ts";
import type { Outcome, RunSession } from "../session.ts";
import { journeyTo } from "./journey.ts";

// Carries a choice to the session, which asks the rules. Choices that only change the page (a goods ring, the tapestry) never get here.
export function perform(session: RunSession, choice: Choice): Outcome {
  switch (choice.kind) {
    case "act":
      return session.act({
        good: choice.good,
        target: choice.target,
        verb: choice.verb,
      });
    case "climb":
      return session.climb(choice.dir);
    case "commune":
      return session.commune(choice.answer);
    case "dig":
      return session.dig();
    case "journey":
      return journeyTo(session, choice.peak);
    case "seal":
      return session.seal();
    case "travel":
      return session.travel(choice.dir);
    case "wait":
      return session.wait(choice.span);
    case "goods":
    case "history":
      return { ok: false, reason: "that is not a choice the world can make" };
  }
}
