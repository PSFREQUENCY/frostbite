// The colours signs are lit in.
export const neonOf = [
  "#ff4fa3",
  "#2fe0c4",
  "#ffc94d",
  "#5aa8ff",
  "#ff7a45",
  "#a6ee5a",
  "#b48cff",
] as const;
// One for a name, the same every time.
export const inkOf = (name: string): string => {
  const sum = [...name].reduce((all, one) => all * 7 + one.charCodeAt(0), 3);
  return neonOf[Math.abs(sum) % neonOf.length] ?? "#ffc94d";
};
