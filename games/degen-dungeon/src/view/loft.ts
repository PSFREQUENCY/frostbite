import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Uint32BufferAttribute,
  Vector3,
} from "three";

// Curved shapes swept in code (`skyline.ts`): a closed section carried up through levels, each turned, scaled and moved, so a tower can
// twist, taper, lean and flare; ribbons laid on such a surface (fins, a diagrid, a neon line); a fan to cap a level; and a tube along a
// path (a sky bridge). Everything for one material goes into one geometry, its texture coordinates in metres of curtain wall.
export interface Level {
  readonly ox: number;
  readonly oz: number;
  readonly scale: number;
  readonly turn: number;
  readonly y: number;
}
// A point of a section, for an angle round it (radians).
export type Section = (angle: number) => readonly [number, number];

// A rounded square, a circle or an ellipse: |x/a|^n + |z/b|^n = 1.
export const superellipse =
  (a: number, b: number, n: number): Section =>
  (angle) => {
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    return [
      a * Math.sign(c) * Math.abs(c) ** (2 / n),
      b * Math.sign(s) * Math.abs(s) ** (2 / n),
    ];
  };

export interface Loft {
  // The surface of a section swept through the levels, about (x, z); `u` and `v` are the metres a texture repeats across and up.
  sweep(
    x: number,
    z: number,
    section: Section,
    levels: readonly Level[],
    colour: string,
    u: number,
    v: number,
    around?: number,
  ): void;
  // A strip `width` wide lying `out` metres off that surface along the angle `angleAt(level)`.
  ribbon(
    x: number,
    z: number,
    section: Section,
    levels: readonly Level[],
    angleAt: (level: number) => number,
    width: number,
    out: number,
    colour: string,
  ): void;
  // The flat top or bottom of one level, facing up (or down).
  cap(
    x: number,
    z: number,
    section: Section,
    level: Level,
    up: boolean,
    colour: string,
  ): void;
  // A round tube of radius `r` along a path of points (metres).
  tube(
    path: readonly Vector3[],
    r: number,
    colour: string,
    u: number,
    v: number,
  ): void;
  geometry(): BufferGeometry;
}

const pointAt = (
  x: number,
  z: number,
  section: Section,
  level: Level,
  angle: number,
): Vector3 => {
  const [px, pz] = section(angle);
  const c = Math.cos(level.turn);
  const s = Math.sin(level.turn);
  return new Vector3(
    x + level.ox + (px * c - pz * s) * level.scale,
    level.y,
    z + level.oz + (px * s + pz * c) * level.scale,
  );
};

export function createLoft(): Loft {
  const position: number[] = [];
  const normal: number[] = [];
  const uv: number[] = [];
  const colour: number[] = [];
  const index: number[] = [];
  const tint = new Color();
  const vertex = (p: Vector3, n: Vector3, u: number, v: number): void => {
    position.push(p.x, p.y, p.z);
    normal.push(n.x, n.y, n.z);
    uv.push(u, v);
    colour.push(tint.r, tint.g, tint.b);
  };
  // Stitches a grid of `rows` by `columns` vertices, the last added, into triangles facing out.
  const stitch = (rows: number, columns: number): void => {
    const first = position.length / 3 - rows * columns;
    for (let row = 0; row + 1 < rows; row += 1)
      for (let column = 0; column + 1 < columns; column += 1) {
        const a = first + row * columns + column;
        const b = a + columns;
        index.push(a, b, a + 1, a + 1, b, b + 1);
      }
  };
  // Which way a point of a grid faces: across its row and up its column, turned away from the middle of its level.
  const facing = (
    grid: readonly (readonly Vector3[])[],
    row: number,
    column: number,
    middle: Vector3,
    closed: boolean,
  ): Vector3 => {
    const line = grid[row] ?? [];
    const count = line.length - (closed ? 1 : 0);
    const before =
      line[closed ? (column - 1 + count) % count : Math.max(0, column - 1)] ??
      middle;
    const after =
      line[
        closed ? (column + 1) % count : Math.min(line.length - 1, column + 1)
      ] ?? middle;
    const below = grid[Math.max(0, row - 1)]?.[column] ?? middle;
    const above = grid[Math.min(grid.length - 1, row + 1)]?.[column] ?? middle;
    const n = new Vector3()
      .subVectors(after, before)
      .cross(new Vector3().subVectors(above, below))
      .normalize();
    const here = line[column] ?? middle;
    const away = new Vector3(here.x - middle.x, 0, here.z - middle.z);
    return n.dot(away) < 0 ? n.negate() : n;
  };
  return {
    cap(x, z, section, level, up, shade) {
      tint.set(shade);
      const n = new Vector3(0, up ? 1 : -1, 0);
      const middle = new Vector3(x + level.ox, level.y, z + level.oz);
      const first = position.length / 3;
      vertex(middle, n, 0, 0);
      const count = 32;
      for (let k = 0; k <= count; k += 1) {
        const p = pointAt(x, z, section, level, (k / count) * Math.PI * 2);
        vertex(p, n, (p.x - middle.x) / 8, (p.z - middle.z) / 8);
      }
      for (let k = 0; k < count; k += 1)
        index.push(
          first,
          first + (up ? k + 2 : k + 1),
          first + (up ? k + 1 : k + 2),
        );
    },
    geometry() {
      const shape = new BufferGeometry();
      shape.setAttribute("position", new Float32BufferAttribute(position, 3));
      shape.setAttribute("normal", new Float32BufferAttribute(normal, 3));
      shape.setAttribute("uv", new Float32BufferAttribute(uv, 2));
      shape.setAttribute("color", new Float32BufferAttribute(colour, 3));
      shape.setIndex(new Uint32BufferAttribute(index, 1));
      shape.computeBoundingSphere();
      return shape;
    },
    ribbon(x, z, section, levels, angleAt, width, out, shade) {
      tint.set(shade);
      levels.forEach((level, row) => {
        const angle = angleAt(row);
        const here = pointAt(x, z, section, level, angle);
        const along = pointAt(x, z, section, level, angle + 0.01)
          .sub(pointAt(x, z, section, level, angle - 0.01))
          .normalize();
        const n = new Vector3(along.z, 0, -along.x);
        if (
          n.dot(new Vector3(here.x - x - level.ox, 0, here.z - z - level.oz)) <
          0
        )
          n.negate();
        for (const side of [-1, 1])
          vertex(
            here
              .clone()
              .addScaledVector(n, out)
              .addScaledVector(along, (side * width) / 2),
            n,
            side,
            level.y,
          );
      });
      stitch(levels.length, 2);
    },
    sweep(x, z, section, levels, shade, u, v, around = 32) {
      tint.set(shade);
      const grid = levels.map((level) =>
        Array.from({ length: around + 1 }, (_, k) =>
          pointAt(x, z, section, level, (k / around) * Math.PI * 2),
        ),
      );
      // Metres round the bottom level, so the panes keep their width up a tower that tapers or flares.
      const ring = grid[0] ?? [];
      const round = ring.reduce(
        (sum, p, k) => sum + (k > 0 ? p.distanceTo(ring[k - 1] ?? p) : 0),
        0,
      );
      grid.forEach((line, row) => {
        const level = levels[row];
        if (level === undefined) return;
        const middle = new Vector3(x + level.ox, level.y, z + level.oz);
        line.forEach((p, column) =>
          vertex(
            p,
            facing(grid, row, column, middle, true),
            ((column / around) * round) / u,
            level.y / v,
          ),
        );
      });
      stitch(levels.length, around + 1);
    },
    tube(path, r, shade, u, v) {
      tint.set(shade);
      const around = 12;
      const up = new Vector3(0, 1, 0);
      let along = 0;
      path.forEach((p, row) => {
        const next = path[Math.min(path.length - 1, row + 1)] ?? p;
        const last = path[Math.max(0, row - 1)] ?? p;
        const tangent = new Vector3().subVectors(next, last).normalize();
        const side = new Vector3().crossVectors(tangent, up).normalize();
        const over = new Vector3().crossVectors(side, tangent);
        if (row > 0) along += p.distanceTo(last);
        for (let k = 0; k <= around; k += 1) {
          const a = (k / around) * Math.PI * 2;
          const n = side
            .clone()
            .multiplyScalar(Math.cos(a))
            .addScaledVector(over, Math.sin(a));
          vertex(
            p.clone().addScaledVector(n, r),
            n,
            (k / around) * ((Math.PI * 2 * r) / u),
            along / v,
          );
        }
      });
      stitch(path.length, around + 1);
    },
  };
}
