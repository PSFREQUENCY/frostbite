// The sixteen headings as whole-number steps (a unit is 1,024), so the rules never take a sine: 0 is east, 4 south, 8 west, 12 north.
export const units = [
  [1_024, 0],
  [946, 392],
  [724, 724],
  [392, 946],
  [0, 1_024],
  [-392, 946],
  [-724, 724],
  [-946, 392],
  [-1_024, 0],
  [-946, -392],
  [-724, -724],
  [-392, -946],
  [0, -1_024],
  [392, -946],
  [724, -724],
  [946, -392],
] as const;
