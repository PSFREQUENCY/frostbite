// A panel that folds away to its title (the world feed, the stat bars, the quest box, the $DUN readout): its title becomes a button that
// hides and shows the rest, so the picture can be cleared. On a small screen (a phone, or a short window) the bigger panels start folded.

export const smallScreen = (page: Document): boolean =>
  page.defaultView?.matchMedia?.("(max-width: 760px), (max-height: 520px)")
    .matches === true;

export function foldable(
  panel: HTMLElement,
  title: string,
  folded = false,
): HTMLButtonElement {
  const toggle = panel.ownerDocument.createElement("button");
  toggle.type = "button";
  toggle.className = "fold";
  toggle.textContent = title;
  const show = (shut: boolean): void => {
    panel.classList.toggle("folded", shut);
    toggle.setAttribute("aria-expanded", String(!shut));
  };
  show(folded);
  toggle.addEventListener("click", () => {
    show(!panel.classList.contains("folded"));
  });
  return toggle;
}
