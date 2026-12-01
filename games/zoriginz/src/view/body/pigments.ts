import {
  type Color,
  DataTexture,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  SRGBColorSpace,
} from "three";

// Small helpers the painted faces and the hair share: a seeded roll, a colour as the bytes a picture stores, and a picture painted pixel
// by pixel.
export function noise(seed: number): () => number {
  let state = seed >>> 0 || 7;
  return () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 4_294_967_296;
  };
}

const byte = (value: number): number =>
  Math.max(0, Math.min(255, Math.round(value)));

// Colours are kept linear in the scene; pictures are sRGB.
const spare = { b: 0, g: 0, r: 0 };
export function srgb(colour: Color): [number, number, number] {
  colour.getRGB(spare, SRGBColorSpace);
  return [byte(spare.r * 255), byte(spare.g * 255), byte(spare.b * 255)];
}

export function texture(
  size: number,
  paintPixel: (
    x: number,
    y: number,
  ) => readonly [number, number, number, number],
): DataTexture {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1)
    for (let x = 0; x < size; x += 1)
      data.set(paintPixel(x, y), (y * size + x) * 4);
  const made = new DataTexture(data, size, size, RGBAFormat);
  made.colorSpace = SRGBColorSpace;
  made.wrapS = RepeatWrapping;
  made.wrapT = RepeatWrapping;
  made.magFilter = LinearFilter;
  made.minFilter = LinearMipmapLinearFilter;
  made.generateMipmaps = true;
  made.needsUpdate = true;
  return made;
}
