import { registered } from "../card/fine-print.ts";
import { issue } from "../card/issue.ts";
import { paintCard, type CardFacts } from "../card/paint.ts";
import { cardWords } from "../script/cards.ts";
import { lettered } from "../view/signs/fonts.ts";
import { saveCard, shareCard, type Passed } from "./card-pass.ts";

// A badge's share card, held up the moment the badge is won, every time and in every run: it whirls in over the picture with Share and
// Save beside it, then Collect (keep playing) and Do it again (chase the badge on a later day). While it is up the run stands exactly
// where it was (`holding`), and none of the game's keys reach it: Enter collects, and for the first 0.9 seconds no press counts. Each
// showing, and each passing on, is a new copy with a number of its own in fine print (`card/register.ts`), in its file's name and its
// picture's words too, for a picture saved by hand is saved without the page knowing.
export interface Won extends CardFacts {
  readonly card: number;
  readonly who: number;
  readonly kicker: string;
}
export interface Dealer {
  readonly deal: (
    won: Won,
    photo: CanvasImageSource | null,
    done: (again: boolean) => void,
  ) => void;
  readonly holding: () => boolean;
}
const settleMs = 900;

export function createDealer(stage: HTMLElement): Dealer {
  const page = stage.ownerDocument;
  const make = <K extends keyof HTMLElementTagNameMap>(
    tag: K,
    name: string,
    text = "",
  ): HTMLElementTagNameMap[K] => {
    const made = page.createElement(tag);
    made.className = name;
    made.textContent = text;
    return made;
  };
  const front = page.createElement("canvas");
  const copy = page.createElement("canvas");
  let up: {
    readonly done: (again: boolean) => void;
    readonly shell: HTMLElement;
  } | null = null;
  let since = 0;

  const close = (again: boolean): void => {
    if (up === null || Date.now() - since < settleMs) return;
    const { done, shell } = up;
    up = null;
    shell.classList.add("dealt");
    setTimeout(() => shell.remove(), 450);
    done(again);
  };
  page.addEventListener(
    "keydown",
    (event) => {
      if (up === null) return;
      const onButton =
        event.target instanceof HTMLButtonElement &&
        up.shell.contains(event.target);
      if (event.key === "Enter" && !onButton) close(false);
      if (event.key === "Escape") close(false);
      if (!onButton || event.key === "Escape") {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    },
    true,
  );

  return {
    deal(won, photo, done) {
      paintCard(front, won, photo);
      const shell = make("div", "deal");
      shell.setAttribute("role", "dialog");
      shell.setAttribute("aria-label", won.title);
      const image = page.createElement("img");
      image.className = "deal-card";
      // It turns a little toward the pointer, or the finger on it.
      const turn = make("div", "deal-turn");
      turn.append(image, make("span", "deal-shine"));
      const hold = make("div", "deal-hold");
      hold.append(turn);
      hold.addEventListener("pointermove", ({ clientX, clientY }) => {
        const box = turn.getBoundingClientRect();
        if (box.width === 0 || box.height === 0) return;
        const part = (at: number, from: number, size: number): number =>
          Math.max(-1, Math.min(1, ((at - from) / size - 0.5) * 2));
        const across = part(clientX, box.left, box.width);
        const down = part(clientY, box.top, box.height);
        turn.style.setProperty("--turn", `${(across * 11).toFixed(1)}deg`);
        turn.style.setProperty("--tip", `${(down * -8).toFixed(1)}deg`);
      });
      hold.addEventListener("pointerleave", () => {
        turn.style.removeProperty("--turn");
        turn.style.removeProperty("--tip");
      });
      const said = make("p", "deal-said");
      const show = (): string => {
        const number = issue({
          card: won.card,
          day: won.day,
          hero: won.who,
          score: won.pocket,
          times: won.times,
        });
        lettered(() => {
          const shown = registered(copy, front, number, won.metal);
          image.src = shown.toDataURL("image/png");
        });
        image.alt = `${won.title}. ${cardWords.number} ${number}`;
        return number;
      };
      let number = show();
      const answer = (passed: Passed): void => {
        said.textContent =
          passed === "shared"
            ? cardWords.shared
            : passed === "saved"
              ? cardWords.copied
              : passed === "blocked"
                ? cardWords.hold
                : "";
      };
      const button = (
        name: string,
        text: string,
        act: () => void,
      ): HTMLButtonElement => {
        const made = make("button", `deal-button ${name}`, text);
        made.type = "button";
        made.addEventListener("click", act);
        return made;
      };
      const share = button("deal-share", cardWords.share, () => {
        number = show();
        void shareCard(copy, won.title, number).then(answer);
      });
      const save = button("deal-save", cardWords.save, () => {
        number = show();
        answer(saveCard(image.src, won.title, number));
      });
      const keep = button("deal-collect", cardWords.collect, () =>
        close(false),
      );
      const again = button("deal-again", cardWords.again, () => close(true));
      const actions = make("div", "deal-actions");
      actions.append(share, save, keep, again);
      shell.append(make("p", "deal-kicker", won.kicker), hold, actions, said);
      stage.append(shell);
      up = { done, shell };
      since = Date.now();
      keep.focus({ preventScroll: true });
    },
    holding: () => up !== null,
  };
}
