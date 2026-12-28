import { lastDay } from "../rules/calendar.ts";

// The seven story days by name, for the strip over the picture (`page/days.ts`), and the line under it. Names are a draft for the owner.
export const dayNames = [
  "Riot Morning",
  "Honest Hustle",
  "The Mania",
  "The Airdrop",
  "Launch Day",
  "Moon Night",
  "Morning After",
] as const;
export const daysLeftLine = (day: number): string =>
  day >= lastDay
    ? "Last day"
    : `Day ${String(day)} of ${String(lastDay)}, ${String(lastDay - day)} to go`;
