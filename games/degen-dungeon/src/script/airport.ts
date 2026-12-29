// The words of Nakasato Airport (`rules/airport.ts`): the desk's sightseeing flight. A draft for the owner.
export const airportTalks: Readonly<
  Record<string, { readonly answers: readonly string[]; readonly say: string }>
> = {
  "do-flight": {
    answers: ["A sightseeing flight, 400", "Leave"],
    say: "Nakasato Air: twenty minutes over the island in a little prop plane, the towers below and the moon above. The window seat is yours.",
  },
};
