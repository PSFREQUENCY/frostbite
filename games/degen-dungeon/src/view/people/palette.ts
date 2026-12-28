// What the people's materials share (after Peaceful Savage's palette): how solid a person is drawn (they thin out in front of the
// camera), and a small seeded noise for their pictures.
export interface Tone {
  // How solid what is painted with it is (1, or less for someone who would stand between the camera and the hero).
  readonly fade?: { value: number };
  value: number;
}

// A small seeded noise for textures (the view's own; the rules never use it).
export function noise(seed: number): () => number {
  let state = seed >>> 0 || 7;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4_294_967_296;
  };
}
