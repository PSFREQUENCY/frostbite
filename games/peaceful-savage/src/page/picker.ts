import { inHand, whenInHand } from "../in-hand.ts";

// A controller points at nothing, so a highlight goes from button to button for it, over whatever lies open (a share card, something held up
// close, the backpack), or over the page itself when nothing does; and the bottom button presses the one it is on.
export type Where = "film" | "over" | "pack" | "page";

export interface Picker {
  drop(): void;
  // Presses the one picked; false when none is.
  press(): boolean;
  // On to the next button (1), or back to the last (-1).
  step(by: number): void;
  // What the player has before them.
  where(): Where;
}

const open = (id: string): HTMLElement | null => {
  const box = document.getElementById(id);
  return box === null || box.hidden ? null : box;
};
// The one on top first: a card is opened over the backpack.
const lying = (): HTMLElement | null =>
  open("card-panel") ?? open("examine") ?? open("pack-panel");

// Only what a player can see: nothing hidden from the eye or from a screen reader.
const seen = (one: HTMLElement): boolean =>
  one.closest('[hidden], [aria-hidden="true"]') === null &&
  (!("checkVisibility" in one) ||
    one.checkVisibility({ visibilityProperty: true }));

export function createPicker(): Picker {
  let picked: HTMLElement | null = null;
  const where = (): Where => {
    if (open("film") !== null) return "film";
    const box = lying();
    return box === null ? "page" : box.id === "pack-panel" ? "pack" : "over";
  };
  const buttons = (): readonly HTMLElement[] => {
    const within =
      where() === "film" ? null : (lying() ?? document.getElementById("main"));
    if (within === null) return [];
    const all = [
      ...within.querySelectorAll<HTMLElement>(
        "button:not(:disabled), input[type=checkbox]",
      ),
    ].filter(seen);
    // The page's own buttons first (Start, or Resume), and the way out of the backpack after what is in it.
    const place = (one: HTMLElement): number =>
      one.closest(".actions") !== null ? 0 : one.id === "pack-close" ? 2 : 1;
    return all.sort((a, b) => place(a) - place(b));
  };
  const drop = (): void => {
    picked?.removeAttribute("data-picked");
    picked = null;
  };
  whenInHand(() => {
    if (inHand() === null) drop();
  });
  return {
    drop,
    press() {
      const one = picked;
      if (one === null || !buttons().includes(one)) return false;
      one.click();
      return true;
    },
    step(by) {
      const all = buttons();
      const at = picked === null ? -1 : all.indexOf(picked);
      const end = by > 0 ? 0 : all.length - 1;
      drop();
      picked = all[at < 0 ? end : at + by] ?? all[end] ?? null;
      if (picked === null) return;
      picked.dataset.picked = "true";
      if ("scrollIntoView" in picked)
        picked.scrollIntoView({ block: "nearest" });
      picked.dispatchEvent(new CustomEvent("picked", { bubbles: true }));
    },
    where,
  };
}
