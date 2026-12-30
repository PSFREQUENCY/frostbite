// Takes a real brand's marks off a partner's picture, for the game's own copy: the arcade shows none. What is under a mark is filled from
// what is next to it, so the seams, the panels and the colours stay as the partner made them.
import { Buffer } from "node:buffer";
import sharp from "sharp";

// CHAOS's shoes as one picture, in points of the 1,024 it is wide: the two stripes on the sides by their gold, and the boxes the words are in.
const stripes = [
  [515, 60, 980, 212],
  [44, 415, 505, 565],
  [382, 832, 424, 849],
  [629, 832, 671, 849],
];
const words = [
  [888, 648, 980, 716],
  [391, 865, 578, 980],
];
// The winged badge on each ankle: what is dark or bright on the blue, inside these corners.
const wings = [
  [434, 737],
  [471, 731],
  [471, 712],
  [503, 698],
  [558, 701],
  [562, 716],
  [594, 706],
  [594, 720],
  [532, 774],
  [508, 783],
  [476, 779],
  [436, 758],
];
const ankles = [0, 247];
const inside = (corners, x, y) =>
  corners.reduce((odd, [x1, y1], k) => {
    const [x0, y0] = corners.at(k - 1);
    return y1 > y !== y0 > y && x < ((x0 - x1) * (y - y1)) / (y0 - y1) + x1
      ? !odd
      : odd;
  }, false);

const raw = async (image) => {
  const { data, info } = await sharp(Buffer.from(image))
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data, info };
};

// Which points of the picture are marks (a point of the 1,024 to a byte), read off the colours.
export async function marksOf(colour) {
  const { data, info } = await raw(colour);
  const side = info.width;
  const marks = new Uint8Array(side * side);
  // A mark, with so much round it (the stitches down the middle of a stripe, and its dark edge).
  const mark = (x, y, round) => {
    for (let j = -round; j <= round; j += 1)
      for (let i = -round; i <= round; i += 1) {
        const [u, v] = [x + i, y + j];
        if (
          i * i + j * j <= round * round &&
          u >= 0 &&
          v >= 0 &&
          u < side &&
          v < side
        )
          marks[v * side + u] = 1;
      }
  };
  const at = (x, y) =>
    data.subarray((y * side + x) * 3, (y * side + x) * 3 + 3);
  for (const [x0, y0, x1, y1] of stripes)
    for (let y = y0; y < y1; y += 1)
      for (let x = x0; x < x1; x += 1) {
        const [r, g, b] = at(x, y);
        if (r > 120 && r - b > 70 && g - b > 30) mark(x, y, 7);
      }
  for (const over of ankles)
    for (let y = 698; y < 784; y += 1)
      for (let x = 434; x < 594; x += 1) {
        const [, g, b] = at(x + over, y);
        if (inside(wings, x, y) && (b < 190 || g > 120)) mark(x + over, y, 4);
      }
  for (const [x0, y0, x1, y1] of words)
    for (let y = y0; y < y1; y += 1)
      for (let x = x0; x < x1; x += 1) mark(x, y, 0);
  return { marks, side };
}

// The picture with its marks filled: a stripe from the nearest point beside it, a badge from the plain cloth round its box.
export async function plain(image, { marks, side }) {
  const { data, info } = await raw(image);
  const [wide, high] = [info.width, info.height];
  const under = (x, y) =>
    marks[
      Math.floor((y * side) / high) * side + Math.floor((x * side) / wide)
    ] === 1;
  // From the edge of each mark inward, a point at a time.
  let edge = [];
  const from = new Int32Array(wide * high).fill(-1);
  const beside = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  for (let y = 0; y < high; y += 1)
    for (let x = 0; x < wide; x += 1)
      if (!under(x, y)) {
        from[y * wide + x] = y * wide + x;
        if (
          beside.some(
            ([i, j]) =>
              x + i >= 0 &&
              x + i < wide &&
              y + j >= 0 &&
              y + j < high &&
              under(x + i, y + j),
          )
        )
          edge.push(y * wide + x);
      }
  while (edge.length > 0) {
    const next = [];
    for (const at of edge)
      for (const [i, j] of beside) {
        const [x, y] = [(at % wide) + i, Math.floor(at / wide) + j];
        const to = y * wide + x;
        if (x < 0 || y < 0 || x >= wide || y >= high || from[to] !== -1)
          continue;
        from[to] = from[at];
        next.push(to);
      }
    edge = next;
  }
  const out = Buffer.from(data);
  from.forEach((source, to) => {
    if (source !== to) data.copy(out, to * 3, source * 3, source * 3 + 3);
  });
  return sharp(out, { raw: { channels: 3, height: high, width: wide } })
    .png()
    .toBuffer();
}
