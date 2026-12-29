// The words of the badges' tray, their book and the card's kicker (`page/badges.ts`, `page/badge-book.ts`).
export const badgeWords = {
  book: "Badge book",
  chasing: "Chasing",
  close: "Close",
  doneAgain: (times: number): string => `Done again ×${String(times)}`,
  earnedAgain: (times: number): string => `Earned again ×${String(times)}`,
  fresh: "New badge",
  notYet: "Not yet",
  times: (times: number): string => `×${String(times)}`,
} as const;
