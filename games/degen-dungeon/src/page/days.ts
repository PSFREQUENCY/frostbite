import { lastDay } from "../rules/calendar.ts";
import { dayNames, daysLeftLine } from "../script/days.ts";

// The strip of the seven story days over the picture, so the player always sees how far the story has come and when it ends: each day a
// pip, done (lived through), today (filling as the day's clock runs), opened (reached but not the one played) or ahead, the seventh with a
// flag, and a line under it saying how many are left. It reads nothing but the day's number and clock.
export interface Days {
  readonly render: (day: number, opened: number, share?: number) => void;
}

export function createDays(list: HTMLOListElement): Days {
  const page = list.ownerDocument;
  const pips = dayNames.map((name, index) => {
    const item = page.createElement("li");
    item.className = "day";
    const fill = page.createElement("b");
    const label = page.createElement("span");
    label.textContent = String(index + 1);
    item.title = name;
    item.append(fill, label);
    list.append(item);
    return { fill, item };
  });
  const left = page.createElement("li");
  left.className = "days-left";
  list.append(left);
  let key = "";
  return {
    render(day, opened, share = 0) {
      const today = Math.max(1, Math.min(lastDay, day));
      const filled = Math.round(Math.max(0, Math.min(1, share)) * 20) * 5;
      const next = `${String(today)}|${String(opened)}|${String(filled)}`;
      if (next === key) return;
      key = next;
      pips.forEach(({ fill, item }, index) => {
        const number = index + 1;
        item.dataset.state =
          number === today
            ? "today"
            : number < today
              ? "done"
              : number <= opened
                ? "open"
                : "ahead";
        fill.style.width = `${String(number < today ? 100 : number === today ? filled : 0)}%`;
      });
      left.textContent = `${dayNames[today - 1] ?? ""} · ${daysLeftLine(today)}`;
    },
  };
}
