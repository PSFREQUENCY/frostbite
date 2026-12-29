import {
  Group,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type CanvasTexture,
} from "three";

import { eraOf } from "../rules/calendar.ts";
import { many, type Placed } from "./kit/kit.ts";
import { matte, softBox } from "./kit/matte.ts";
import { ringOf } from "./lots.ts";
import { adOf } from "./signs/ads.ts";
import { neonOf } from "./signs/inks.ts";

// The billboards on the rooftops. They change with the era, so the skyline tells the mood of the market: the riot morning, the mania,
// the winter, Launch Day and Moon Night (the WAGMI letters on Mount WAGMI are `wagmi.ts`). Each is an advertisement painted for its line (`signs/ads.ts`). Every line is an original gag, and none names a real person, project or brand.
export const boardLines: readonly (readonly string[])[] = [
  [
    "FREE FROST",
    "HODL",
    "GM COFFEE: SAY IT BACK",
    "SHA BEACH",
    "KEEP YOUR KEYS",
    "THE NAKASATO BLOCK",
  ],
  [
    "MAXX: 20% A DAY. DON'T ASK HOW.",
    "NFTS ARE A SCAM (BUY MY NFT ABOUT IT)",
    "THIS BILLBOARD IS AN NFT",
    "WEN CAR? NOW LEASING",
    "HODL HOTEL: CHECK IN, NEVER CHECK OUT",
    "RALLY'S GYM: EVERY DAY IS UP DAY",
  ],
  [
    "WE ARE STILL EARLY",
    "LIQUIDATION SALE: EVERYTHING",
    "FUNDS ARE SAFE*",
    "MAXX: BACK AFTER MAINTENANCE",
    "DIP'S BAIT AND TACKLE: BUY THE DIP",
    "HODL",
  ],
  [
    "YOUR JOB, BUT TIRELESS",
    "I AM NOT A ROBOT (I AM)",
    "NOT FINANCIAL ADVICE",
    "GM COFFEE: SAY IT BACK",
    "BIT IS LISTENING",
    "SHA BEACH",
  ],
  [
    "MOON NIGHT",
    "PROBABLY NOTHING",
    "WAGMI",
    "YOU REMEMBER IT, DON'T YOU?",
    "SHA BEACH",
    "LOOK AFTER EACH OTHER",
  ],
];
// Where the boards stand (metres): on the widest roof of the south side of every other lot, on short legs, facing south so the camera that
// follows from the south reads them.
const size = 1.1;
const spots: readonly (readonly [number, number, number])[] = Array.from(
  { length: 36 },
  (_, lot) => {
    const row = ringOf(Math.floor(lot / 4), lot % 4).filter(
      ({ box: [x0, x1], face }) => face === 2 && x1 - x0 > 7,
    );
    return [...row].sort(
      (a, b) => b.box[1] - b.box[0] - (a.box[1] - a.box[0]),
    )[0];
  },
)
  .filter((piece) => piece !== undefined)
  .filter((_, index) => index % 2 === 0)
  .map(
    ({ box: [x0, x1, , z1], height }) =>
      [(x0 + x1) / 2, height + 4.4, z1 - 1.4] as const,
  );

export interface Boards {
  readonly root: Group;
  // Paints the boards for a story day.
  era(day: number): void;
}

const blank = matte({ color: "#1a1c24" });
// A picture lit by its own lamps, day and night.
export const lit = (picture: CanvasTexture | null): MeshStandardMaterial =>
  picture === null
    ? blank
    : new MeshStandardMaterial({
        emissive: "#ffffff",
        emissiveIntensity: 0.55,
        emissiveMap: picture,
        map: picture,
        roughness: 0.5,
      });

export function buildBoards(): Boards {
  const root = new Group();
  root.name = "boards";
  // Each a modelled frame with a walkway and lamps (`kit/`), its picture lit from below.
  root.add(
    many(
      "billboard",
      spots.map(([x, y, z], index): Placed => [
        new Matrix4().compose(
          new Vector3(x, y, z),
          new Quaternion(),
          new Vector3(size, size, size),
        ),
        neonOf[index % neonOf.length] ?? "#ffc94d",
      ]),
      false,
      900,
    ),
  );
  const post = matte({ color: "#2b2f36", metalness: 0.5 });
  const faces = spots.map(([x, y, z], index) => {
    const face = new Mesh(new PlaneGeometry(10 * size, 4 * size), blank);
    face.name = `board-${String(index)}`;
    face.position.set(x, y, z + 0.1);
    root.add(face);
    for (const side of [-3.2, 3.2]) {
      const leg = new Mesh(softBox(0.22, 2.4, 0.22), post);
      leg.position.set(x + side * size, y - 3.3, z - 0.35);
      root.add(leg);
    }
    return face;
  });
  const cache = new Map<string, MeshStandardMaterial>();
  const picture = (text: string, salt: number): MeshStandardMaterial => {
    const known = cache.get(text) ?? lit(adOf(text, salt));
    cache.set(text, known);
    return known;
  };
  return {
    era(day) {
      const era = eraOf(day);
      const lines = boardLines[era - 1] ?? boardLines[0] ?? [];
      faces.forEach((face, index) => {
        face.material = picture(lines[index % lines.length] ?? "", index + era);
      });
    },
    root,
  };
}
