import { badgeWords } from "../script/badges.ts";
import { cardWords } from "../script/cards.ts";
import { emblemSvg, markOf } from "./emblems.ts";

// The badge book, opened from the tray: every badge of the game, struck in its metal if collected and grey if not, with how it is earned
// and how many times it has been, and for each a button to do it again (or for the first time): the badge chased shows under the tray
// until it is earned. While the book is open the run stands still, as it does under a card.
export interface BookEntry {
  readonly collected: boolean;
  readonly count: number;
  readonly how: string;
  readonly id: string;
  readonly title: string;
}
export interface BadgeBook {
  readonly close: () => void;
  readonly element: HTMLElement;
  readonly open: (entries: readonly BookEntry[]) => void;
  readonly shown: () => boolean;
}

export function createBadgeBook(
  stage: HTMLElement,
  chase: (id: string) => void,
): BadgeBook {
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
  const book = make("section", "badge-book");
  book.hidden = true;
  book.setAttribute("aria-label", badgeWords.book);
  const head = make("header", "book-head");
  const shut = make("button", "book-close", badgeWords.close);
  shut.type = "button";
  head.append(make("h2", "book-title", badgeWords.book), shut);
  const list = make("ul", "book-list");
  book.append(head, list);
  stage.append(book);
  const close = (): void => {
    book.hidden = true;
  };
  shut.addEventListener("click", close);
  book.addEventListener("keydown", (event) => {
    if (event.key === "Escape") close();
    event.stopPropagation();
  });
  return {
    close,
    element: book,
    open(entries) {
      list.replaceChildren(
        ...entries.map((entry) => {
          const [emblem, metal] = markOf(entry.id);
          const item = make(
            "li",
            `book-entry ${entry.collected ? `medal-${metal}` : "not-yet"}`,
          );
          const mark = make("span", "book-mark");
          mark.append(emblemSvg(page, emblem));
          const words = make("span", "book-words");
          words.append(
            make("strong", "book-name", entry.title),
            make("small", "book-how", entry.how),
          );
          const tally = make(
            "span",
            "book-count",
            entry.count > 0 ? badgeWords.times(entry.count) : badgeWords.notYet,
          );
          const again = make("button", "book-again", cardWords.again);
          again.type = "button";
          again.addEventListener("click", () => {
            chase(entry.id);
            close();
          });
          item.append(mark, words, tally, again);
          return item;
        }),
      );
      book.hidden = false;
      shut.focus({ preventScroll: true });
    },
    shown: () => !book.hidden,
  };
}
