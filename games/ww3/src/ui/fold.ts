// A panel that folds away to its title (the world feed, the stat bars): its title becomes a button that hides and shows the rest, so
// the picture can be cleared. The panel starts open.
export function foldable(panel: HTMLElement, title: string): HTMLButtonElement {
  const toggle = panel.ownerDocument.createElement("button");
  toggle.type = "button";
  toggle.className = "fold";
  toggle.textContent = title;
  toggle.setAttribute("aria-expanded", "true");
  toggle.addEventListener("click", () => {
    const folded = panel.classList.toggle("folded");
    toggle.setAttribute("aria-expanded", String(!folded));
  });
  return toggle;
}
