// The bytes of something kept as text, for the frame may load no files: models, people, movements and lettering. Plain loops, since the
// city's models are some five million letters, read while the player waits.
export function bytesOf(text: string): Uint8Array<ArrayBuffer> {
  const letters = atob(text);
  const bytes = new Uint8Array(new ArrayBuffer(letters.length));
  for (let k = 0; k < letters.length; k += 1) bytes[k] = letters.charCodeAt(k);
  return bytes;
}

// As many decimals as there are numbers, each made from its own.
export function decimals(
  values: ArrayLike<number>,
  make: (value: number, k: number) => number,
): Float32Array {
  const made = new Float32Array(values.length);
  for (let k = 0; k < values.length; k += 1) made[k] = make(values[k] ?? 0, k);
  return made;
}
