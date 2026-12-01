import { toon } from "./toon.ts";

// One material draws every body and every piece a person wears, painted as Peaceful Savage paints its family: light in soft bands and a
// warm gold rim, each vertex carrying the colour of the skin or the cloth it is.
export const bodyMaterial = toon({
  color: "#ffffff",
  rim: 0.22,
  vertexColors: true,
});
