"""The bigger things of the city: the Green Line's track, stations and trains, the parks' trees and grass, and the market's stalls."""
import math

from mathutils import Vector

from forge import BLACK, CHROME, GLASS, GLOSS, LAMP, RUBBER, STEEL, TAIL, Kit, finish, smooth_path
from home import BRASS, CLEAR, CREAM, GLOW, LEAF, LEAF2, LINEN, OAK, SOIL, WALNUT, WHITE, mix
from shops import GOODS, PAINTED
from street import IRON, STONE

TAU = math.tau
CONCRETE = finish("#c4c1ba", 0.75, weave="stone")
SHELL = finish("#f1f3f3", 0.25, 0.1)
GREEN = finish("#16a34a", 0.25, 0.2)
GREENLIT = finish("#4dff9a", 0.4, glow=1.2)
BARK = finish("#5a4433", 0.95, weave="wood")
DECK = 22.0


def ring_(n, rx, rz, y, e=2.0, cx=0.0, cz=0.0):
    out = []
    for a in range(n):
        c, s = math.cos(a / n * TAU), math.sin(a / n * TAU)
        q = (abs(c) ** e + abs(s) ** e) ** (-1 / e)
        out.append((cx + c * q * rx, y, cz + s * q * rz))
    return out


def pylon():
    """A white concrete tree of a post, 21 metres to the girder it carries, its arms across the track (x)."""
    k = Kit("pylon")
    k.skin([ring_(20, a, b, y, 3) for y, a, b in ((0, 0.8, 0.8), (0.12, 0.8, 0.8), (0.3, 0.62, 0.56), (6, 0.46, 0.42), (14, 0.42, 0.4), (17.2, 0.5, 0.42), (18.6, 0.85, 0.5), (19.8, 1.5, 0.55), (20.9, 1.95, 0.55), (21.35, 1.95, 0.55))], CONCRETE, caps=(True, True))
    for y in (3.2,):
        k.skin([ring_(20, 0.585, 0.53, y + d, 3) for d in (0, 0.07)], GREENLIT)
    return k


def track():
    """Ten metres of the line along z, its rails at 22 metres."""
    k = Kit("track")
    k.skin([[(x, DECK + y, z) for x, y in ((-1.5, 0.22), (-1.5, -0.05), (-0.8, -0.62), (0.8, -0.62), (1.5, -0.05), (1.5, 0.22), (1.3, 0.22), (1.3, 0.05), (-1.3, 0.05), (-1.3, 0.22))] for z in (-5, 0, 5)], CONCRETE)
    for x in (0.75, -0.75):
        k.box((0.09, 0.12, 10), (x, DECK + 0.14, 0), STEEL, 0.015)
    for q in range(12):
        k.box((2.2, 0.06, 0.22), (0, DECK + 0.07, -4.6 + q * 0.835), finish("#6d6a65", 0.85, weave="stone"), 0.01, segments=1)
    k.box((0.03, 0.06, 10), (1.515, DECK + 0.02, 0), GREENLIT, 0, mirror=True)
    for q in range(5):
        k.box((0.05, 0.62, 0.05), (1.42, DECK + 0.5, -4 + q * 2), SHELL, 0.008, mirror=True)
    k.tube([(1.42, DECK + 0.82, -5), (1.42, DECK + 0.82, 5)], 0.025, SHELL, 6, mirror=True)
    return k


def carbody(k, open_):
    """A coach nine metres long, its floor at 0; with `open_`, cut down to a rail so a rider can be seen in it."""
    zs = [-4.5, -4.42, -4.2, -3.9, -3.4, -2.6, -1.3, 0, 1.3, 2.6, 3.4, 3.9, 4.2, 4.42, 4.5]
    n = 40
    rows = []
    for z in zs:
        end = max(0, (abs(z) - 3.4) / 1.1)
        w, h = 1.32 - 0.34 * end ** 2.2, 1.36 - 0.42 * end ** 2.4
        rows.append([(p[0], p[2] + 1.28 - 0.1 * end ** 2, z) for p in ring_(n, w, h, 0, 4.4)])
    def look(r, c):
        if r < 0:
            return SHELL
        y = (rows[r][c][1] + rows[r][(c + 1) % n][1]) / 2
        z = (zs[r] + zs[r + 1]) / 2
        if y < 0.32:
            return GLOSS
        if y < 0.5:
            return GREEN
        if 1.15 < y < 2.12:
            if abs(z) > 4.0 or any(abs(z - m) < 0.05 for m in ()):
                return GLASS
            return GLASS
        return SHELL
    if not open_:
        k.skin(rows, look, caps=(True, True))
        for z in (-2.6, -1.3, 0, 1.3, 2.6):
            k.box((0.03, 1.02, 0.12), (1.315, 1.64, z), SHELL, 0.01, mirror=True)
        for z in (-1.95, 1.95):
            for d in (-0.32, 0.32):
                k.box((0.025, 1.86, 0.62), (1.325, 1.12, z + d), GREEN, 0.01, mirror=True)
                k.box((0.03, 0.85, 0.44), (1.335, 1.62, z + d), GLASS, 0.03, mirror=True)
        k.box((1.4, 0.2, 5.6), (0, 2.68, 0), finish("#c9cdd0", 0.4, 0.3), 0.06)
    else:
        kept = [[p for p in row if p[1] < 0.95] for row in rows]
        least = min(len(row) for row in kept)
        def thin(row):
            low = sorted(row, key=lambda p: math.atan2(p[0], 1.2 - p[1]))
            return [low[round(q / (least - 1) * (len(low) - 1))] for q in range(least)]
        rows2 = [thin(row) for row in kept]
        def look2(r, c):
            y = rows2[r][c][1]
            return GLOSS if y < 0.3 else GREEN if y < 0.52 else SHELL
        k.skin(rows2, look2, closed=False, out=(0, 1.3, 0))
        k.skin([[(x * 0.95, y + 0.03, z * 0.98) for x, y, z in row] for row in rows2], finish("#8b9196", 0.7, weave="stone"), closed=False, out=(0, -9, 0))
        k.box((2.2, 0.04, 8.2), (0, 0.02, 0), finish("#6d7278", 0.8, weave="stone"), 0.0)
        k.box((0.05, 0.05, 7.6), (1.27, 1.0, 0), CHROME, 0.015, mirror=True)
        k.box((0.02, 0.42, 7.4), (1.28, 1.2, 0), CLEAR, 0, mirror=True)
        for z in (-3.2, 3.2):
            k.box((2.1, 0.12, 0.5), (0, 0.42, z), GREEN, 0.04)
            k.box((2.1, 0.46, 0.1), (0, 0.72, z + (0.24 if z > 0 else -0.24)), GREEN, 0.04)
        for z in (-1.6, 0, 1.6):
            k.tube([(0.9, 0.03, z), (0.9, 1.9, z)], 0.02, CHROME, 8, mirror=True)
    for s in (1, -1):
        z = s * 4.42
        k.box((0.36, 0.09, 0.08), (0.62, 0.74, z), LAMP if s > 0 else TAIL, 0.02, mirror=True)
        k.box((1.3, 0.05, 0.05), (0, 0.98 if open_ else 2.3, s * 4.36), GREENLIT, 0.01)
    for z in (-2.9, 2.9):
        k.box((1.8, 0.3, 1.5), (0, -0.05, z), GLOSS, 0.05)


def railcar():
    k = Kit("railcar")
    carbody(k, False)
    return k


def ridecar():
    k = Kit("ridecar")
    carbody(k, True)
    return k


def station():
    """A stop: a round glass lift up to a glass hall round the rails (along z), under a green wing of a roof."""
    k = Kit("station")
    n = 28
    k.skin([ring_(n, 1.7, 1.7, y) for y in (0, 0.16)], CONCRETE, caps=(False, True))
    k.skin([ring_(n, 1.4, 1.4, y) for y in (0.16, DECK - 0.6)], CLEAR)
    for q in range(8):
        y = 0.2 + q * 3.0
        k.tube([(math.cos(a / n * TAU) * 1.42, y, math.sin(a / n * TAU) * 1.42) for a in range(n)], 0.05, SHELL, 7, closed=True)
    for a in range(4):
        t = a / 4 * TAU + 0.785
        k.tube([(math.cos(t) * 1.42, 0.1, math.sin(t) * 1.42), (math.cos(t) * 1.42, DECK - 0.5, math.sin(t) * 1.42)], 0.05, SHELL, 7)
    for x in (0.5, -0.5):
        k.box((0.06, 2.4, 0.06), (x, 1.36, 1.38), GREEN, 0.01)
    k.box((1.06, 0.1, 0.1), (0, 2.6, 1.38), GREENLIT, 0.02)
    # The hall: a floor either side of the rails, glass walls in white frames, the roof lifting at its ends.
    for x in (2.4, -2.4):
        k.box((1.6, 0.22, 11), (x, DECK + 0.1, 0), CONCRETE, 0.04)
        s = 1 if x > 0 else -1
        k.box((0.02, 2.4, 10.8), (x + s * 0.76, DECK + 1.4, 0), CLEAR, 0)
        for q in range(7):
            z = -5.3 + q * 5.3 / 3
            k.tube([(x + s * 0.78, DECK + 0.1, z), (x + s * 0.8, DECK + 2.2, z), (x + s * 0.3, DECK + 3.15, z)], 0.05, SHELL, 7, curve=3)
        k.box((0.5, 0.07, 2.2), (x + s * 0.4, DECK + 0.62, -1.8), OAK, 0.02)
        k.box((0.4, 0.36, 0.08), (x + s * 0.4, DECK + 0.4, -2.6), IRON, 0.01)
        k.box((0.4, 0.36, 0.08), (x + s * 0.4, DECK + 0.4, -1.0), IRON, 0.01)
    rows = []
    for q in range(17):
        z = mix(-6.6, 6.6, q / 16)
        lift = 0.75 * (abs(z) / 6.6) ** 2.2
        w = 3.5 - 0.7 * (abs(z) / 6.6) ** 3
        rows.append([(mix(-w, w, c / 12), DECK + 3.05 + lift + 0.42 * math.cos((c / 12 - 0.5) * math.pi) , z) for c in range(13)] + [(mix(w, -w, c / 12), DECK + 2.93 + lift + 0.4 * math.cos((c / 12 - 0.5) * math.pi), z) for c in range(13)])
    k.skin(rows, lambda r, c: GREEN if c < 12 else SHELL, caps=(True, True))
    for s in (1, -1):
        k.tube([(s * (3.52 - 0.7 * (abs(mix(-6.6, 6.6, q / 16)) / 6.6) ** 3), DECK + 3.0 + 0.75 * (abs(mix(-6.6, 6.6, q / 16)) / 6.6) ** 2.2, mix(-6.6, 6.6, q / 16)) for q in range(17)], 0.045, GREENLIT, 6)
    return k


def tree(name="tree"):
    """A broad park tree: a trunk that forks, and a crown of leaves in clumps."""
    k = Kit(name, 60)
    k.tube([(0, 0, 0), (0.05, 1.0, 0.02), (0, 2.1, 0)], [0.24, 0.16, 0.13], BARK, 10, curve=4)
    for a in range(5):
        t = a / 5 * TAU
        k.tube([(math.cos(t) * 0.42, -0.02, math.sin(t) * 0.42), (math.cos(t) * 0.16, 0.22, math.sin(t) * 0.16)], [0.05, 0.11], BARK, 6)
    tips = []
    for a in range(7):
        t = a * 2.399
        r, y = 0.7 + 0.5 * ((a * 37 % 10) / 10), 3.0 + 0.32 * a
        tip = (math.cos(t) * r, y, math.sin(t) * r)
        k.tube([(0, 1.7 + 0.08 * a, 0), (tip[0] * 0.55, mix(1.9, y, 0.6), tip[2] * 0.55), tip], [0.085, 0.05, 0.025], BARK, 6, curve=3)
        tips.append(tip)
    tips += [(0, 5.0, 0), (0.7, 4.3, -0.5), (-0.7, 4.4, 0.4), (0.1, 3.7, 0.9), (-0.3, 3.6, -0.9)]
    import random
    dice = random.Random(4)
    import bmesh
    from mathutils import Vector
    for which, look in ((0, LEAF), (1, LEAF2), (2, finish("#4f8a3a", 0.6, weave="leaf"))):
        bm = bmesh.new()
        for tip in tips:
            for _ in range(46 if name == "tree" else 9):
                way = Vector((dice.gauss(0, 1), dice.gauss(0, 1) * 0.8, dice.gauss(0, 1))).normalized()
                at = Vector(tip) + way * dice.uniform(0.35, 0.92)
                side = way.cross(Vector((dice.random() - 0.5, 1, dice.random() - 0.5))).normalized()
                up = (way.cross(side) * 0.7 + Vector((0, 0.5, 0)) + way * 0.4).normalized()
                size = dice.uniform(0.16, 0.27) * (1 if name == "tree" else 2.1)
                v = [bm.verts.new(at + side * x * size + up * y * size + way * z * size) for x, y, z in ((0, -1, 0), (0.62, 0, -0.12), (0, 1, 0), (-0.62, 0, -0.12))]
                bm.faces.new(v)
                w = [bm.verts.new(p.co - way * 0.003) for p in v]
                bm.faces.new(w[::-1])
        k.take(bm, look)
    return k


def tuft():
    """A tuft of grass with a daisy or two."""
    k = Kit("tuft", 60)
    import random
    dice = random.Random(2)
    for q in range(26):
        t = dice.random() * TAU
        r = dice.random() * 0.22
        x, z = math.cos(t) * r, math.sin(t) * r
        h = dice.uniform(0.1, 0.24)
        lean = dice.uniform(0.02, 0.1)
        w = 0.011
        a = dice.random() * TAU
        dx, dz = math.cos(a) * w, math.sin(a) * w
        look = finish(("#5f9440", "#4c7f36", "#79ab4e")[q % 3], 0.8)
        k.skin([[(x - dx, 0, z - dz), (x + dx, 0, z + dz)], [(x - dx * 0.7 + math.cos(t) * lean * 0.4, h * 0.6, z - dz * 0.7 + math.sin(t) * lean * 0.4), (x + dx * 0.7 + math.cos(t) * lean * 0.4, h * 0.6, z + dz * 0.7 + math.sin(t) * lean * 0.4)], [(x + math.cos(t) * lean, h, z + math.sin(t) * lean), (x + math.cos(t) * lean + 0.001, h, z + math.sin(t) * lean)]], look, closed=False, mirror=False)
    k.tube([(0.05, 0, 0.03), (0.06, 0.2, 0.04)], 0.003, finish("#4c7f36", 0.8), 4)
    for a in range(7):
        t = a / 7 * TAU
        k.ball((0.026, 0.006, 0.014), (0.06 + math.cos(t) * 0.02, 0.202, 0.04 + math.sin(t) * 0.02), WHITE, (0, -t, 0), 6)
    k.ball((0.018, 0.012, 0.018), (0.06, 0.206, 0.04), finish("#f2c21a", 0.7), around=8)
    return k


def stall():
    """A market stall: a trestle heaped with goods under a sagging striped canopy, with lanterns; its front to +z."""
    k = Kit("stall")
    for x in (1.7, -1.7):
        for z in (-0.8, 1.2):
            k.tube([(x, 0, z), (x, 2.75, z)], 0.035, OAK, 8)
    k.box((3.3, 0.06, 1.35), (0, 0.88, 0), OAK, 0.012)
    k.skin([[(mix(-1.68, 1.68, q / 14), y, 0.69 + 0.02 * math.sin(q * 1.9 + y * 4)) for q in range(15)] for y in (0.87, 0.6, 0.3, 0.03)], PAINTED | {"w": 2, "r": 0.9}, closed=False, out=(0, 0.5, 0))
    rows = []
    for q in range(11):
        z = mix(-1.0, 1.55, q / 10)
        rows.append([(mix(-1.95, 1.95, c / 16), 2.95 - 0.34 * (q / 10) - 0.13 * math.sin(c / 16 * math.pi) - 0.02 * abs(math.sin(c / 16 * math.pi * 4)), z) for c in range(17)])
    cloth = PAINTED | {"w": 2, "r": 0.9}
    k.skin(rows, lambda r, c: cloth if (c // 2) % 2 else LINEN, closed=False, out=(0, 0, 0))
    k.skin([[(x, y - 0.012, z) for x, y, z in row] for row in rows], CREAM, closed=False, out=(0, 9, 0))
    k.skin([[(x, y + d - (0.05 * abs(math.sin(q * math.pi / 2)) if d else 0), 1.56) for q, (x, y, z) in enumerate(rows[-1])] for d in (0, -0.2)], lambda r, c: cloth if (c // 2) % 2 else LINEN, closed=False, out=(0, 0, 0))
    seed = 11
    for r in range(3):
        for q in range(5):
            x, z, y = -1.3 + q * 0.65, 0.42 - r * 0.4, 0.92 + r * 0.05
            seed = (seed * 16807) % 2147483647
            kind = seed % 4
            if kind == 0:
                k.turn([(0, 0), (0.16, 0), (0.24, 0.12), (0.22, 0.13), (0, 0.06)], (x, y, z), OAK, around=16)
                for f in range(9):
                    a = f * 2.399
                    k.ball((0.1, 0.095, 0.1), (x + math.cos(a) * 0.035 * f ** 0.6, y + 0.14 + 0.035 * (8 - f) * 0.3, z + math.sin(a) * 0.035 * f ** 0.6), GOODS[(seed >> 5) % 6], around=9)
            elif kind == 1:
                for f in range(4):
                    k.tube([(x - 0.2, y + 0.06 + (f // 3) * 0.1, z - 0.1 + (f % 3) * 0.11), (x + 0.2, y + 0.06 + (f // 3) * 0.1, z - 0.1 + (f % 3) * 0.11)], 0.055, GOODS[((seed >> 5) + f) % 8] | {"w": 2, "r": 0.9}, 10)
            elif kind == 2:
                for f in range(3):
                    k.turn([(0, 0), (0.05, 0), (0.09, 0.09), (0.045, 0.18), (0.055, 0.22), (0, 0.22)], (x - 0.15 + f * 0.15, y, z + (f % 2) * 0.08), (BRASS, GOODS[(seed >> 5) % 8], finish("#b5694a", 0.7))[f], around=14)
            else:
                k.box((0.42, 0.14, 0.3), (x, y + 0.07, z), WALNUT, 0.01)
                for f in range(8):
                    k.box((0.07, 0.05, 0.09), (x - 0.15 + (f % 4) * 0.1, y + 0.16, z - 0.06 + (f // 4) * 0.12), GOODS[((seed >> 5) + f) % 8], 0.01, segments=1)
    for x in (-1.2, 1.2):
        k.tube([(x, 2.62, 1.3), (x, 2.42, 1.3)], 0.006, BLACK, 4)
        k.ball((0.24, 0.26, 0.24), (x, 2.3, 1.3), finish("#ffb45a", 0.7, glow=0.9), around=14)
    return k


MAKERS = {f.__name__: f for f in (pylon, track, railcar, ridecar, station, tree, tuft, stall)}


def far_tree():
    k = tree("tree-far")
    return k


def fronds(k, top, count, each, long):
    """A palm's crown: each frond a drooping rib with its leaflets hanging off both sides."""
    import bmesh
    from mathutils import Vector
    bm = bmesh.new()
    for f in range(count):
        t = f * 2.399
        lift = 1.0 - 0.95 * (f / count)
        way, reach = Vector((math.cos(t), 0, math.sin(t))), long * (0.85 + 0.15 * ((f * 7) % 3))
        rib = lambda q: Vector(top) + way * (reach * q * (1 - 0.18 * q * q)) + Vector((0, lift * 1.5 * q - (1.1 + 1.5 * (1 - lift)) * q * q * 1.3, 0))
        side = way.cross(Vector((0, 1, 0)))
        for s in range(6):
            a, b = rib(s / 6), rib((s + 1) / 6)
            w = 0.028 * (1 - s / 7)
            for sign in (1, -1):
                v = [bm.verts.new(p) for p in (a - side * w, b - side * w * 0.8, b + side * w * 0.8, a + side * w)]
                bm.faces.new(v if sign > 0 else v[::-1])
        for s in range(each):
            q = 0.1 + 0.9 * (s + 0.5) / each
            size = 0.62 * math.sin(math.pi * min(1, q * 0.85 + 0.12)) + 0.1
            here, there = rib(q), rib(min(1, q + 0.05))
            on = (there - here).normalized()
            half = 0.5 * reach / each * 0.8
            for h in (1, -1):
                tip = here + side * h * size + on * size * 0.55 + Vector((0, -0.32 * size, 0))
                for flip in (1, -1):
                    v = [bm.verts.new(p) for p in (here - on * half, tip, here + on * half)]
                    bm.faces.new(v if flip > 0 else v[::-1])
    k.take(bm, finish("#5a8a34", 0.55, weave="leaf"))


def palm(name="palm", plain=False):
    """A street palm, eight and a half metres to its crown."""
    k = Kit(name, 60)
    rows = []
    n = 6 if plain else 12
    rings = 6 if plain else 34
    for q in range(rings * (1 if plain else 2)):
        p = q / (rings * (1 if plain else 2) - 1)
        r = 0.17 + 0.13 * (1 - p) ** 6 + (0 if plain else 0.013 * (q % 2))
        rows.append(ring_(n, r, r, p * 8.5, cx=0.9 * p * p))
    k.skin(rows, finish("#8f7a62", 0.95, weave="wood"), caps=(False, True))
    if not plain:
        for f in range(14):
            t = f * 2.399
            k.tube([(0.9 + math.cos(t) * 0.12, 8.15 + (f % 3) * 0.1, math.sin(t) * 0.12), (0.9 + math.cos(t) * 0.3, 8.6 + (f % 3) * 0.1, math.sin(t) * 0.3)], [0.055, 0.03], finish("#a98f5e", 0.9), 5)
    fronds(k, (0.9, 8.55, 0), 13 if plain else 20, 7 if plain else 24, 2.7)
    return k


def palm_far():
    return palm("palm-far", True)


def hvac():
    """A roof's air unit, one metre each way (stretched to fit): a louvred steel box with its fan."""
    k = Kit("hvac")
    steel = finish("#b9bdbf", 0.45, 0.6)
    k.box((0.96, 0.8, 0.96), (0, 0.44, 0), steel, 0.02)
    for x in (0.42, -0.42):
        for z in (0.42, -0.42):
            k.box((0.08, 0.06, 0.08), (x, 0.03, z), IRON, 0, segments=1)
    for q in range(8):
        for z in (0.484, -0.484):
            k.box((0.74, 0.03, 0.02), (0, 0.18 + q * 0.07, z), finish("#7d8285", 0.5, 0.5), 0.004, segments=1)
    k.turn([(0.36, 0.84), (0.38, 0.92), (0.35, 0.94), (0.33, 0.85), (0, 0.85)], (0, 0, 0), IRON, around=24)
    for q in range(5):
        t = q / 5 * TAU
        k.box((0.3, 0.015, 0.1), (math.cos(t) * 0.17, 0.885, math.sin(t) * 0.17), steel, 0, (0.3, -t, 0), segments=1)
    k.turn([(0, 0.92), (0.07, 0.91), (0.07, 0.86)], (0, 0, 0), steel, around=12)
    return k


def watertank():
    """A rooftop water tank, one metre across and tall (stretched to fit): cedar staves, iron hoops, a shingled cone."""
    k = Kit("watertank")
    n = 32
    k.skin([[(math.cos(a / n * TAU) * r * (1 if a % 2 else 0.985), y, math.sin(a / n * TAU) * r * (1 if a % 2 else 0.985)) for a in range(n)] for y, r in ((-0.5, 0.5), (0.3, 0.485))], finish("#7a5237", 0.9, weave="wood"), caps=(True, True))
    for q in range(5):
        k.tube([(math.cos(a / 24 * TAU) * 0.5, -0.44 + q * 0.17, math.sin(a / 24 * TAU) * 0.5) for a in range(24)], 0.008, IRON, 5, closed=True)
    k.turn([(0.56, 0.28), (0.55, 0.31), (0.02, 0.5), (0, 0.5)], (0, 0, 0), finish("#4c4740", 0.9, weave="stone"), around=24)
    return k


MAKERS |= {"tree-far": far_tree, "palm": palm, "palm-far": palm_far, "hvac": hvac, "watertank": watertank}


def causeway():
    """The bridge to the airport, ten metres along x and ten across: a low arched span of pale stone, asphalt between kerbs, parapets with lamps."""
    k = Kit("causeway")
    stone = finish("#cfc8b8", 0.8, weave="stone")
    n = 24
    under = lambda x: -0.42 - 1.15 * (1 - math.sqrt(max(0, 1 - (((x + 5) % 5 - 2.5) / 2.5) ** 2 * 0.98)))
    top = [(-5 + 10 * q / n, 0.0) for q in range(n + 1)]
    for z in (4.72, -4.72):
        k.skin([[(-5 + 10 * q / n, y if y else under(-5 + 10 * q / n), z + d) for q in range(n + 1)] for y, d in ((0.0, 0), (0.12, 0), (0, 0))][0:2], stone, closed=False, out=(0, 0, 0))
    k.skin([[(-5 + 10 * q / n, -0.02, 4.72 * s) for q in range(n + 1)] for s in (1, -1)], finish("#4a4b4f", 0.95, weave="stone"), closed=False, out=(0, -9, 0))
    k.skin([[(-5 + 10 * q / n, under(-5 + 10 * q / n), 4.72 * s) for q in range(n + 1)] for s in (1, -1)], stone, closed=False, out=(0, 9, 0))
    for s in (1, -1):
        k.skin([[(-5 + 10 * q / n, y, s * 4.725) for q in range(n + 1)] if y > -1 else [(-5 + 10 * q / n, under(-5 + 10 * q / n), s * 4.725) for q in range(n + 1)] for y in (0.02, -2)], stone, closed=False, out=(0, 0, 0))
        k.box((10, 0.17, 0.9), (0, 0.045, s * 4.28), stone, 0.02)
        k.box((10, 0.12, 0.3), (0, 1.02, s * 4.62), stone, 0.03)
        for q in range(26):
            k.turn([(0.07, 0.1), (0.07, 0.16), (0.045, 0.22), (0.085, 0.45), (0.05, 0.8), (0.07, 0.86), (0.07, 0.98)], (-4.8 + q * 0.384, 0, s * 4.62), stone, around=10)
        for x in (-4.75, 0, 4.75):
            k.box((0.42, 1.25, 0.42), (x, 0.66, s * 4.62), stone, 0.03)
            if x:
                k.tube([(x, 1.28, s * 4.62), (x, 2.7, s * 4.62)], 0.035, IRON, 8)
                k.ball((0.3, 0.34, 0.3), (x, 2.88, s * 4.62), finish("#ffe9bd", 0.5, glow=1.0), around=16)
    for x in (-3.4, -1.1, 1.1, 3.4):
        k.box((1.2, 0.012, 0.12), (x, -0.012, 0), finish("#e8c14a", 0.8), 0, segments=1)
    return k


MAKERS |= {"causeway": causeway}


def lookout():
    """A lookout tower to see over the roofs from: raking steel legs, crossed rods, a stair up the middle, a boarded deck, a railed gallery and a folded roof."""
    k = Kit("lookout")
    rake = lambda y: 2.0 - y / 12 * 0.55
    for sx in (-1, 1):
        for sz in (-1, 1):
            k.box((0.5, 0.35, 0.5), (sx * 2, 0.17, sz * 2), CONCRETE, 0.04)
            k.tube([(sx * rake(y), y, sz * rake(y)) for y in (0.2, 6, 15)], 0.085, IRON, 10)
    for y in (3.2, 6.4, 9.6):
        k.tube([(sx * rake(y), y, sz * rake(y)) for sx, sz in ((-1, -1), (1, -1), (1, 1), (-1, 1))], 0.05, IRON, 8, closed=True)
    for q, (a, b) in enumerate(((0.4, 3.2), (3.2, 6.4), (6.4, 9.6), (9.6, 11.9))):
        for turn in range(4):
            c, s = math.cos(turn * math.pi / 2), math.sin(turn * math.pi / 2)
            for side in (-1, 1):
                p = [(side * rake(a), a, rake(a)), (-side * rake(b), b, rake(b))]
                k.tube([(x * c + z * s, y, -x * s + z * c) for x, y, z in p], 0.018, STEEL, 6)
    for q in range(46):
        a = q * 0.42
        y = 0.24 + q * 0.253
        k.box((0.92, 0.035, 0.27), (math.cos(a) * 0.52, y, math.sin(a) * 0.52), OAK, 0.008, rot=(0, -a, 0))
        k.tube([(math.cos(a) * 0.96, y, math.sin(a) * 0.96), (math.cos(a) * 0.96, y + 0.95, math.sin(a) * 0.96)], 0.012, IRON, 5)
    k.tube([(math.cos(q * 0.21) * 0.96, 1.19 + q * 0.1265, math.sin(q * 0.21) * 0.96) for q in range(91)], 0.026, BRASS, 6)
    k.tube([(0, 0, 0), (0, 12, 0)], 0.09, IRON, 12)
    for q in range(16):
        k.box((4.9, 0.07, 0.28), (0, 12, -2.3 + q * 0.307), OAK, 0.008)
    for s in (-1, 1):
        k.box((5, 0.24, 0.1), (0, 11.88, s * 2.42), IRON, 0.01)
        k.box((0.1, 0.24, 5), (s * 2.42, 11.88, 0), IRON, 0.01)
        for y, r in ((13.1, 0.035), (12.8, 0.012), (12.55, 0.012), (12.3, 0.012)):
            k.tube([(-2.4, y, s * 2.4), (2.4, y, s * 2.4)], r, BRASS if r > 0.02 else STEEL, 6)
            k.tube([(s * 2.4, y, -2.4), (s * 2.4, y, 2.4)], r, BRASS if r > 0.02 else STEEL, 6)
        for q in range(5):
            k.tube([(-2.4 + q * 1.2, 12, s * 2.4), (-2.4 + q * 1.2, 13.1, s * 2.4)], 0.028, IRON, 6)
            k.tube([(s * 2.4, 12, -2.4 + q * 1.2), (s * 2.4, 13.1, -2.4 + q * 1.2)], 0.028, IRON, 6)
    # The roof: eight folds rising to a lamp, its underside in boards.
    n = 32
    fold = lambda r, y, d: [(math.cos(a / n * TAU) * r, y + (0.16 if a % 4 == 2 else 0.08 if a % 2 else 0) * d, math.sin(a / n * TAU) * r) for a in range(n)]
    k.skin([fold(3.1, 14.75, -1), fold(3.05, 14.82, -1), fold(1.7, 15.45, 0.9), fold(0.25, 16.5, 0)], finish("#2f8f86", 0.4, 0.5, weave="brushed"), caps=(False, True))
    k.skin([fold(3.08, 14.74, -1), fold(0.3, 15.7, 0)], OAK, out=(0, 30, 0))
    k.turn([(0.2, 16.45), (0.24, 16.55), (0.05, 16.8), (0.02, 17.4), (0, 17.42)], (0, 0, 0), BRASS, around=16)
    k.ball((0.34, 0.4, 0.34), (0, 14.9, 0), GLOW, around=16)
    # Two pairs of eyes on posts, to look through.
    for x in (-1.2, 1.2):
        k.tube([(x, 12, 2.05), (x, 13.25, 2.05)], 0.045, IRON, 8)
        k.box((0.34, 0.26, 0.3), (x, 13.4, 2.05), STEEL, 0.07)
        for s in (-1, 1):
            k.tube([(x + s * 0.085, 13.42, 1.86), (x + s * 0.085, 13.42, 2.3)], 0.055, GLOSS, 10)
    return k


def founder():
    """The bronze in Ticker Square: somebody in a long hooded coat, hands together round a coin, where the face would be a mirror (`mirror`)."""
    k = Kit("founder", 50)
    bronze = finish("#8a6334", 0.34, 0.85, weave="brushed")
    dark = finish("#4d3a22", 0.5, 0.8)
    k.box((3.4, 0.3, 3.4), (0, 0.15, 0), STONE, 0.05)
    k.box((2.9, 0.22, 2.9), (0, 0.4, 0), STONE, 0.05)
    k.box((2.3, 1.1, 2.3), (0, 1.05, 0), GLOSS, 0.04)
    k.box((2.5, 0.16, 2.5), (0, 1.66, 0), STONE, 0.04)
    n = 72
    def coat(y, rx, rz, deep, lean=0.0, seam=0.0):
        ring = []
        for a in range(n):
            t = a / n * TAU
            folds = deep * (0.6 * math.sin(t * 9 + y * 0.8) + 0.4 * math.sin(t * 5 - y * 1.7 + 1))
            open_ = seam * math.exp(-(((t - math.pi / 2 + math.pi) % TAU - math.pi) / 0.09) ** 2)
            r = 1 + folds - open_
            ring.append((math.cos(t) * rx * r, 1.74 + y, math.sin(t) * rz * r + lean))
        return ring
    rows = [(0.0, 0.8, 0.72, 0.13, 0, 0.2), (0.06, 0.82, 0.74, 0.13, 0, 0.2), (0.6, 0.72, 0.62, 0.11, 0, 0.16), (1.3, 0.6, 0.5, 0.08, 0, 0.12), (1.95, 0.5, 0.4, 0.045, 0.01, 0.08), (2.15, 0.49, 0.38, 0.02, 0.01, 0.05), (2.5, 0.56, 0.41, 0.025, 0.02, 0.04), (2.95, 0.64, 0.42, 0.018, 0.02, 0.03), (3.2, 0.56, 0.36, 0.01, 0.02, 0.02), (3.34, 0.36, 0.29, 0.01, 0.03, 0), (3.42, 0.25, 0.24, 0.0, 0.04, 0)]
    k.skin([coat(*row) for row in rows], bronze, caps=(True, True))
    k.tube([(math.cos(q / 24 * TAU) * 0.5, 1.74 + 2.08, 0.01 + math.sin(q / 24 * TAU) * 0.4) for q in range(24)], 0.045, dark, 8, closed=True)
    # The arms: bell sleeves coming round to the coin held at the chest.
    for s in (-1, 1):
        line = [tuple(p) for p in smooth_path([Vector(q) for q in [(0.34, 4.84, 0.02), (0.55, 4.68, 0.0), (0.68, 4.3, 0.04), (0.68, 4.0, 0.2), (0.52, 4.05, 0.44), (0.3, 4.2, 0.56)]], 5)]
        size = [0.13 + 0.09 * math.sin(min(1, q / 7) * math.pi / 2) for q in range(len(line))]
        rings = []
        for q, ((x, y, z), r) in enumerate(zip(line, size)):
            before, after = line[max(0, q - 1)], line[min(len(line) - 1, q + 1)]
            d = [after[i] - before[i] for i in range(3)]
            long = math.sqrt(sum(v * v for v in d))
            d = [v / long for v in d]
            u = (0.3, 0, 1)
            side = (u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0])
            m = math.sqrt(sum(v * v for v in side))
            side = [v / m for v in side]
            top = (d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0])
            rings.append([tuple((x, y, z)[i] + r * (1 + 0.06 * math.sin(a / 20 * TAU * 3 + q * 0.9)) * (math.cos(a / 20 * TAU) * side[i] + math.sin(a / 20 * TAU) * top[i]) for i in range(3)) for a in range(20)])
        k.skin([[(s * x, y, z) for x, y, z in ring] for ring in rings], bronze, caps=(True, True))
        for f in range(4):
            k.tube([(s * 0.27, 4.23 - f * 0.055, 0.6), (s * 0.15, 4.24 - f * 0.055, 0.7), (s * 0.05, 4.23 - f * 0.055, 0.71)], 0.028, bronze, 8, curve=4)
        k.tube([(s * 0.26, 4.26, 0.58), (s * 0.18, 4.35, 0.63)], 0.03, bronze, 8)
    k.turn([(0, 0.02), (0.17, 0.02), (0.2, 0.03), (0.21, 0), (0.2, -0.03), (0, -0.03)], (0, 4.32, 0.69), BRASS, rot=(math.pi / 2, 0, 0), around=32)
    # The hood, falling in a point behind, open in front.
    hood = []
    for y, rx, rz, back in ((0, 0.34, 0.31, 0.02), (0.18, 0.38, 0.36, 0), (0.42, 0.4, 0.42, -0.02), (0.56, 0.385, 0.42, -0.03), (0.68, 0.345, 0.4, -0.05), (0.78, 0.28, 0.35, -0.07), (0.86, 0.19, 0.26, -0.1), (0.91, 0.1, 0.16, -0.13), (0.93, 0.03, 0.06, -0.15)):
        ring = []
        for a in range(32):
            t = a / 32 * TAU
            dent = math.exp(-(((t - math.pi / 2 + math.pi) % TAU - math.pi) / 0.75) ** 4) if 0.05 < y < 0.8 else 0
            ring.append((math.cos(t) * rx, 5.08 + y, (math.sin(t) * rz) * (1 - 0.42 * dent) + back + 0.04))
        hood.append(ring)
    k.skin(hood, bronze, caps=(True, True))
    k.tube([(math.sin(q / 24 * TAU) * 0.27, 5.5 + math.cos(q / 24 * TAU) * 0.33, 0.33) for q in range(24)], 0.035, bronze, 8, closed=True)
    k.ball((0.48, 0.6, 0.3), (0, 5.5, 0.27), finish("#ffffff", 0.03, 1.0), around=28)
    return k


MAKERS |= {"lookout": lookout, "founder": founder}


def courier():
    """A delivery robot, a metre and a bit long: a rounded shell with a lid and a lit band of eyes, six wheels on rockers, a flag on a whip."""
    k = Kit("courier")
    shell = finish("#eef1f4", 0.22, 0.1, paint=1)
    ring = lambda y, w, l, e=4.5: [(x, y, z) for x, y, z in ring_(40, w, l, y, e)]
    k.skin([ring(0.26, 0.2, 0.42), ring(0.28, 0.27, 0.5), ring(0.42, 0.31, 0.56), ring(0.6, 0.315, 0.565), ring(0.63, 0.31, 0.56)], shell, caps=(True, True))
    k.skin([ring(0.635, 0.3, 0.55), ring(0.655, 0.3, 0.55)], GLOSS, closed=True)
    k.skin([ring(0.66, 0.318, 0.568), ring(0.7, 0.316, 0.566), ring(0.77, 0.28, 0.52), ring(0.79, 0.2, 0.44)], shell, caps=(True, True))
    k.box((0.24, 0.02, 0.05), (0, 0.8, -0.3), GLOSS, 0.008)
    k.skin([[(math.sin(a) * 0.29, y, 0.36 + math.cos(a) * 0.212) for a in [(-1.1 + q * 0.11) for q in range(21)]] for y in (0.45, 0.57)], GLOSS, closed=False, out=(0, 0.5, 0))
    for s in (-1, 1):
        k.ball((0.085, 0.085, 0.03), (s * 0.095, 0.51, 0.568), finish("#7ff3ff", 0.2, glow=1.4), around=18)
        k.box((0.1, 0.05, 0.02), (s * 0.2, 0.37, -0.555), TAIL, 0.008)
        k.box((0.03, 0.05, 0.86), (s * 0.27, 0.2, 0), IRON, 0.01)
        for z in (-0.36, 0, 0.36):
            k.turn([(0.02, -0.05), (0.1, -0.05), (0.135, -0.035), (0.14, 0), (0.135, 0.035), (0.1, 0.05), (0.02, 0.05)], (s * 0.34, 0.14, z), RUBBER, rot=(0, 0, math.pi / 2), around=24)
            k.turn([(0, 0), (0.05, 0), (0.075, 0.012), (0.08, 0.02)], (s * 0.394, 0.14, z), STEEL, rot=(0, 0, -s * math.pi / 2), around=18)
    k.tube([(-0.24, 0.72, -0.46), (-0.25, 1.1, -0.48), (-0.24, 1.5, -0.5)], 0.007, IRON, 6)
    k.skin([[(-0.24, 1.5 - t * 0.1 * 2 + (0.1 if q else 0) * t, -0.5 - q * 0.26 + math.sin(t * 3) * 0.02) for q in (0, 1)] for t in (0, 1)], finish("#ff7a1a", 0.7, weave="cloth"), closed=False, out=(-3, 1.4, -0.6))
    return k


def placard():
    """What a protester holds up: a pine stave and a sheet of card, bowed a little, taped and stapled; `face` is what is written on."""
    k = Kit("placard")
    k.box((0.045, 1.5, 0.022), (0, -0.15, -0.014), OAK, 0.004)
    bow = lambda x: 0.03 * (1 - (x / 0.5) ** 2)
    xs = [-0.5 + q / 10 for q in range(11)]
    card = finish("#d8c39a", 0.95, weave="cloth")
    k.skin([[(x, y, bow(x) + d) for x in xs] for y, d in ((0.3, 0.0), (0.9, 0.0))], card, closed=False, out=(0, 0.6, -9))
    for y in (0.42, 0.78):
        k.box((0.2, 0.05, 0.004), (0, y, 0.0), finish("#b9b9b4", 0.4), 0.001)
    return k


MAKERS |= {"courier": courier, "placard": placard}


def dome():
    """The roof of a round hall, 18.5 metres to its edge and 8.4 high: a net of white steel over blue glass, a gutter round it, a lantern on top."""
    k = Kit("dome")
    white = finish("#eceeee", 0.35, 0.15)
    pane = finish("#ffffff", 0.07, 0.35, paint=1)
    deep = finish("#b2bcc6", 0.07, 0.4, paint=1)
    R, H, n = 18.5, 8.4, 28
    at = lambda t, a, r=0.0: (math.cos(a) * (R + r) * math.cos(t), H * math.sin(t) * (1 + r / R), math.sin(a) * (R + r) * math.cos(t))
    bands = [0.0, 0.2, 0.4, 0.6, 0.79, 0.97, 1.14, 1.3]
    turn = TAU / n
    for q in range(len(bands) - 1):
        t0, t1 = bands[q], bands[q + 1]
        for a in range(n):
            a0 = (a + (q % 2) * 0.5) * turn
            low = [at(t0, a0), at(t0, a0 + turn)]
            peak = at(t1, a0 + turn / 2)
            k.skin([low, [peak, peak]], pane if (a + q) % 3 else deep, closed=False, out=(0, -4, 0), flat=True)
            k.skin([[at(t1, a0 - turn / 2), at(t1, a0 + turn / 2)], [at(t0, a0)] * 2], deep if (a + q) % 4 == 0 else pane, closed=False, out=(0, -4, 0), flat=True)
            for end in (peak, at(t1, a0 - turn / 2)):
                k.tube([at(t0, a0, 0.03), tuple(v * (1 + 0.03 / R) for v in end)], 0.085, white, 5)
        k.tube([at(t1, (a + ((q + 1) % 2) * 0.5) * turn, 0.03) for a in range(n)], 0.07, white, 5, closed=True)
    k.turn([(R - 0.4, 0.05), (R + 0.5, -0.1), (R + 0.6, 0.25), (R + 0.2, 0.4), (R - 0.3, 0.3)], (0, 0, 0), white, around=72)
    top = H * math.sin(bands[-1])
    k.turn([(5.1, top - 0.12), (5.2, top + 0.1), (4.9, top + 0.75), (5.3, top + 0.8), (5.3, top + 0.95), (3, top + 1.5), (0, top + 1.75)], (0, 0, 0), white, around=48)
    k.turn([(5.02, top + 0.2), (4.95, top + 0.66)], (0, 0, 0), GLOW, around=48)
    k.tube([(0, top + 1.7, 0), (0, top + 4.2, 0)], 0.05, IRON, 6)
    return k


def drumroof():
    """The flat roof of a round hall, 18.8 metres to its edge: a parapet with a steel coping, a pale membrane in welded sheets, a round
    rooflight, air plant in a louvred pen, ducts, and a crescent of solar panels."""
    k = Kit("drumroof")
    R = 18.8
    membrane = finish("#b9bab6", 0.8, weave="stone")
    seam = finish("#9b9d9a", 0.75)
    k.turn([(R - 0.4, 0.05), (0, 0.12)], (0, 0, 0), membrane, around=72)
    k.turn([(R, -0.3), (R, 0.5), (R + 0.12, 0.5), (R + 0.12, 0.72), (R - 0.5, 0.72), (R - 0.5, 0.64), (R - 0.45, 0.62), (R - 0.45, 0.02)], (0, 0, 0), finish("#d9dad6", 0.5, 0.2), around=72)
    for x in range(-8, 9):
        z = math.sqrt((R - 0.6) ** 2 - (x * 2.1) ** 2)
        k.box((0.1, 0.025, z * 2), (x * 2.1, 0.125 - abs(x) * 0.007, 0), seam, 0, segments=1)
    k.turn([(4.4, 0.05), (4.4, 0.75), (4.1, 0.85), (4.0, 0.8)], (0, 0, 0), finish("#e9eae7", 0.4, 0.1), around=48)
    k.turn([(4.05, 0.8), (2.9, 1.5), (1.4, 1.95), (0, 2.1)], (0, 0, 0), finish("#4f7898", 0.06, 0.4), around=48)
    for a in range(12):
        t = a / 12 * TAU
        k.tube([(math.cos(t) * r, y + 0.03, math.sin(t) * r) for r, y in ((4.05, 0.8), (2.9, 1.5), (1.4, 1.95), (0, 2.1))], 0.05, finish("#e9eae7", 0.4, 0.1), 5)
    pen = finish("#8b9197", 0.5, 0.4, weave="brushed")
    for q in range(7):
        for s in (-1, 1):
            k.box((7, 0.16, 0.05), (0, 0.4 + q * 0.26, -9.4 + s * 2.1), pen, 0.01, rot=(s * 0.5, 0, 0))
            k.box((0.05, 0.16, 4.2), (s * 3.5, 0.4 + q * 0.26, -9.4), pen, 0.01, rot=(0, 0, -s * 0.5))
    for x in (-1.9, 0, 1.9):
        k.box((1.6, 1.5, 3.2), (x, 0.95, -9.4), finish("#cfd2d3", 0.5, 0.2), 0.04)
        for z in (-0.8, 0.8):
            k.turn([(0.62, 0), (0.62, 0.16), (0.55, 0.16), (0.55, 0.03)], (x, 1.7, -9.4 + z), IRON, around=24)
            for b in range(5):
                k.box((0.5, 0.015, 0.16), (x + math.cos(b / 5 * TAU) * 0.27, 1.76, -9.4 + z + math.sin(b / 5 * TAU) * 0.27), GLOSS, 0.004, rot=(0.35, -b / 5 * TAU, 0))
    for s in (-1, 1):
        k.tube([(s * 2.8, 0.5, -7.2), (s * 5.4, 0.5, -5.2), (s * 6.4, 0.5, -1), (s * 5.4, 0.5, 2.2), (s * 4.3, 0.4, 2.0)], 0.32, finish("#c2c6c8", 0.35, 0.6, weave="brushed"), 14, curve=6)
    cell = finish("#132340", 0.14, 0.45)
    for ring, r in enumerate((9.2, 11.8, 14.4)):
        for a in range(8 + ring * 2):
            t = 0.32 + a / (7 + ring * 2) * (math.pi - 0.64)
            x, z = math.cos(t) * r, math.sin(t) * r
            k.box((1.75, 0.05, 1.05), (x, 0.52, z), cell, 0.008, rot=(0.42, 0, 0))
            k.box((1.8, 0.03, 0.05), (x, 0.31, z + 0.48), STEEL, 0, segments=1)
            for s in (-0.6, 0.6):
                k.box((0.04, 0.62, 0.04), (x + s, 0.4, z - 0.4), STEEL, 0, segments=1)
            for g in (-0.44, 0, 0.44):
                k.box((0.012, 0.012, 1.02), (x + g, 0.55, z), STEEL, 0, rot=(0.42, 0, 0), segments=1)
    return k


def stairhead():
    """Where a stair comes out on a roof: a rendered hut with a steel door, a lamp, a sloping lid and a vent."""
    k = Kit("stairhead")
    wall = finish("#c9c2b4", 0.85, weave="stone", paint=1)
    k.skin([[(-1.1, 0, 1.5), (1.1, 0, 1.5), (1.1, 0, -1.7), (-1.1, 0, -1.7)], [(-1.1, 2.45, 1.5), (1.1, 2.45, 1.5), (1.1, 1.5, -1.7), (-1.1, 1.5, -1.7)]], wall, flat=True)
    k.box((2.45, 0.1, 3.6), (0, 2.03, -0.1), finish("#55595e", 0.6, 0.3), 0.02, rot=(-0.288, 0, 0))
    k.box((1.0, 2.05, 0.06), (0, 1.03, 1.5), finish("#4c6a78", 0.4, 0.4), 0.01)
    k.box((1.16, 0.08, 0.1), (0, 2.1, 1.5), STEEL, 0.01)
    k.box((0.14, 0.03, 0.07), (0.34, 1.0, 1.56), CHROME, 0.008)
    k.ball((0.22, 0.16, 0.16), (0, 2.26, 1.56), GLOW, around=12)
    k.box((1.4, 0.05, 0.6), (0, 0.025, 1.8), STEEL, 0.008)
    k.tube([(0.7, 1.6, -1.2), (0.7, 2.5, -1.2), (0.7, 2.62, -1.05), (0.7, 2.6, -0.9)], 0.07, STEEL, 8, curve=3)
    return k


def skylight():
    """A run of four pitched rooflights on a kerb."""
    k = Kit("skylight")
    frame = finish("#dcdedd", 0.4, 0.3)
    k.box((1.9, 0.3, 4.3), (0, 0.15, 0), frame, 0.03)
    for s in (-1, 1):
        k.skin([[(s * 0.88, 0.32, -2.05), (s * 0.88, 0.32, 2.05)], [(0, 0.95, -2.05), (0, 0.95, 2.05)]], finish("#5d86a3", 0.06, 0.4), closed=False, out=(0, 0, 0))
        k.skin([[(-0.88, 0.32, s * 2.05), (0.88, 0.32, s * 2.05)], [(0, 0.95, s * 2.05)] * 2], frame, closed=False, out=(0, 0.4, 0), flat=True)
        for q in range(5):
            z = -2.05 + q * 1.025
            k.tube([(s * 0.9, 0.32, z), (0, 0.97, z)], 0.028, frame, 5)
    k.tube([(0, 0.97, -2.1), (0, 0.97, 2.1)], 0.04, frame, 6)
    return k


def roofgarden():
    """A raised bed of tomatoes, greens and flowers in cedar boards, canes tied over it, and a can and a crate beside."""
    k = Kit("roofgarden")
    for s in (-1, 1):
        for y in (0.1, 0.29):
            k.box((3.2, 0.18, 0.05), (0, y, s * 0.6), OAK, 0.008)
            k.box((0.05, 0.18, 1.2), (s * 1.6, y, 0), OAK, 0.008)
    k.box((3.1, 0.06, 1.15), (0, 0.33, 0), SOIL, 0.02)
    leaf = lambda x, z, y, r, look: k.skin([[(x, y, z)] * 5, [(x + math.cos(r + q) * d, y + h, z + math.sin(r + q) * d) for q, d, h in ((-0.7, 0.07, 0.1), (-0.35, 0.13, 0.13), (0, 0.16, 0.14), (0.35, 0.13, 0.13), (0.7, 0.07, 0.1))], [(x + math.cos(r) * 0.26, y + 0.08, z + math.sin(r) * 0.26)] * 5], look, closed=False, out=(x, y - 3, z))
    for q in range(16):
        x, z = -1.4 + (q % 8) * 0.4, -0.32 + (q // 8) * 0.6
        for b in range(7):
            leaf(x + math.sin(q * 3.1) * 0.05, z, 0.36 + (b % 3) * 0.07, b * 0.9 + q, LEAF if (q + b) % 3 else LEAF2)
        if q % 2 == 0:
            k.tube([(x, 0.35, z), (x * 0.96, 1.5, z * 0.3)], 0.012, OAK, 5)
            for b in range(9):
                leaf(x, z * (1 - b * 0.07), 0.45 + b * 0.1, b * 2.2 + q, LEAF)
            for b in range(4):
                k.ball((0.075, 0.075, 0.075), (x + math.cos(b * 2 + q) * 0.12, 0.6 + b * 0.18, z * 0.8 + math.sin(b * 2 + q) * 0.12), finish("#cf2f1f", 0.3) if b % 3 else finish("#e08a2a", 0.3), around=8)
    k.box((0.5, 0.3, 0.36), (1.95, 0.15, 0.3), OAK, 0.02)
    k.turn([(0, 0.0), (0.13, 0), (0.14, 0.02), (0.12, 0.3), (0.05, 0.33)], (1.95, 0, -0.3), finish("#3b8f86", 0.35, 0.4), around=18)
    k.tube([(2.05, 0.06, -0.3), (2.32, 0.34, -0.3)], 0.018, finish("#3b8f86", 0.35, 0.4), 6)
    return k


def dish():
    """A satellite dish on a pole, with an aerial beside it."""
    k = Kit("dish")
    white = finish("#e4e5e3", 0.4, 0.1)
    k.box((0.7, 0.1, 0.7), (0, 0.05, 0), CONCRETE, 0.02)
    k.tube([(0, 0.1, 0), (0, 1.15, 0)], 0.05, STEEL, 10)
    bowl = [(0.0, 0.0), (0.3, 0.035), (0.55, 0.12), (0.75, 0.24), (0.77, 0.24), (0.55, 0.09), (0.3, 0.0), (0, -0.03)]
    k.turn(bowl, (0, 1.35, 0.1), white, rot=(0.9, 0, 0), around=32)
    k.tube([(0, 0.95, 0.55), (0, 1.75, 0.82)], 0.014, STEEL, 5)
    k.ball((0.12, 0.12, 0.16), (0, 1.78, 0.8), GLOSS, around=10)
    k.tube([(0.5, 0, -0.3), (0.5, 2.7, -0.3)], 0.022, STEEL, 6)
    for q in range(5):
        k.tube([(0.5 - 0.42 + q * 0.04, 2.6 - q * 0.16, -0.3), (0.5 + 0.42 - q * 0.04, 2.6 - q * 0.16, -0.3)], 0.009, STEEL, 5)
    return k


MAKERS |= {"dome": dome, "drumroof": drumroof, "stairhead": stairhead, "skylight": skylight, "roofgarden": roofgarden, "dish": dish}


def quarterpipe():
    """A quarter pipe 26 metres long: a curve of poured concrete up to a steel coping, a deck behind with a rail, painted in bands."""
    k = Kit("quarterpipe")
    pale = finish("#c3c1bb", 0.5, weave="stone")
    curve = [(1.95 - 1.95 * math.sin(a), 1.7 * (1 - math.cos(a))) for a in [q / 14 * math.pi / 2 * 0.93 for q in range(15)]]
    top_z, top_y = curve[-1]
    paint = [finish(c, 0.45) for c in ("#d8542f", "#e8b23a", "#2f8f86", "#3c5fa6")]
    for q in range(13):
        x0, x1 = -13 + q * 2, -11 + q * 2
        for r in range(14):
            band = 5 <= r + (q % 2) * 2 <= 7 and q % 3 != 1
            (z0, y0), (z1, y1) = curve[r], curve[r + 1]
            k.skin([[(x0, y0, z0), (x1, y0, z0)], [(x0, y1, z1), (x1, y1, z1)]], paint[(q * 2 + r) % 4] if band else pale, closed=False, out=((x0 + x1) / 2, -6, -6))
    k.tube([(-13, top_y + 0.02, top_z), (13, top_y + 0.02, top_z)], 0.045, STEEL, 10)
    k.box((26, 0.14, 1.3), (0, top_y - 0.06, top_z - 0.66), pale, 0.02)
    k.box((26, top_y, 0.12), (0, top_y / 2, top_z - 1.24), pale, 0.02)
    for s in (-1, 1):
        k.skin([[(s * 13, y, z) for z, y in curve], [(s * 13, 0, z) for z, y in curve]], pale, closed=False, out=(0, 0.5, 1))
        k.box((0.12, top_y - 0.1, 1.2), (s * 12.94, top_y / 2 - 0.05, top_z - 0.62), pale, 0.01)
    for y, r in ((top_y + 1.05, 0.035), (top_y + 0.6, 0.02)):
        k.tube([(-12.9, y, top_z - 1.2), (12.9, y, top_z - 1.2)], r, STEEL, 6)
    for q in range(14):
        k.tube([(-12.9 + q * 1.985, top_y, top_z - 1.2), (-12.9 + q * 1.985, top_y + 1.05, top_z - 1.2)], 0.028, STEEL, 6)
    return k


def grindrail():
    """A square rail to grind, ten metres of worn yellow steel on five plated feet."""
    k = Kit("grindrail")
    k.box((10, 0.07, 0.07), (0, 0.44, 0), finish("#d9a52c", 0.35, 0.5), 0.008)
    k.box((9.6, 0.004, 0.05), (0, 0.477, 0), CHROME, 0, segments=1)
    for q in range(5):
        x = -4.8 + q * 2.4
        k.box((0.06, 0.42, 0.06), (x, 0.21, 0), finish("#d9a52c", 0.4, 0.4), 0.006)
        k.box((0.26, 0.02, 0.26), (x, 0.01, 0), STEEL, 0.004)
    return k


def skatefloor():
    """The skate park's floor, 34 metres across: power-floated concrete cut in panels, a compass of paint in the middle, scuffs."""
    k = Kit("skatefloor")
    slab = finish("#b9b6ae", 0.42, weave="stone")
    k.turn([(17.4, 0), (17.3, 0.03), (0, 0.035)], (0, 0, 0), slab, around=64)
    joint = finish("#8f8c86", 0.8)
    for q in range(-3, 4):
        w = math.sqrt(17.2 ** 2 - (q * 4.4) ** 2) * 2
        k.box((w, 0.008, 0.03), (0, 0.034, q * 4.4), joint, 0, segments=1)
        k.box((0.03, 0.008, w), (q * 4.4, 0.034, 0), joint, 0, segments=1)
    for r0, r1, colour in ((6.6, 7.4, "#2f8f86"), (5.6, 5.9, "#e8b23a")):
        k.turn([(r1, 0.041), (r0, 0.041)], (0, 0, 0), finish(colour, 0.5), around=64)
    for q in range(16):
        a, long = q / 16 * TAU, 5.2 if q % 2 == 0 else 3.2
        tip = (math.cos(a) * long, 0.043, math.sin(a) * long)
        for s, colour in ((-1, "#d8542f"), (1, "#24324f")):
            b = a + s * TAU / 32
            side = (math.cos(b) * 1.5, 0.043, math.sin(b) * 1.5)
            k.skin([[(0, 0.043, 0), side], [tip, tip]], finish(colour, 0.5), closed=False, out=(tip[0] / 2, -5, tip[2] / 2), flat=True)
    return k


def helideck():
    """What stands on a tower's flat top, one metre from its middle to its edge (stretched to fit): a landing circle, plant, a mast, a net round it."""
    k = Kit("helideck")
    k.turn([(0.99, 0.0), (0.97, 0.012), (0, 0.014)], (0, 0, 0), finish("#6f7478", 0.7, weave="stone"), around=48)
    white, gold = finish("#f1f1ee", 0.6), finish("#e0a92c", 0.55)
    k.turn([(0.62, 0.0165), (0.585, 0.0165)], (0.12, 0, 0), gold, around=48)
    for x, w, d in ((-0.12, 0.05, 0.5), (0.12, 0.05, 0.5), (0, 0.2, 0.05)):
        k.box((w, 0.003, d), (0.12 + x, 0.0165, 0), white, 0, segments=1)
    k.turn([(1.0, -0.03), (1.0, 0.05), (0.975, 0.05), (0.975, 0.0)], (0, 0, 0), white, around=48)
    for q in range(12):
        a = q / 12 * TAU
        k.ball((0.022, 0.02, 0.022), (math.cos(a) * 0.95, 0.03, math.sin(a) * 0.95), finish("#7dffb0", 0.3, glow=1.2), around=8)
    for z in (-0.4, -0.1, 0.2):
        k.box((0.2, 0.11, 0.24), (-0.74, 0.065, z), finish("#c9ccce", 0.45, 0.3), 0.008)
        k.turn([(0.075, 0.12), (0.08, 0.132), (0.068, 0.132), (0.06, 0.122), (0, 0.122)], (-0.74, 0, z), IRON, around=16)
    k.tube([(-0.6, 0, 0.6), (-0.6, 0.75, 0.6)], 0.008, STEEL, 6)
    k.ball((0.03, 0.03, 0.03), (-0.6, 0.76, 0.6), TAIL, around=8)
    return k


MAKERS |= {"quarterpipe": quarterpipe, "grindrail": grindrail, "skatefloor": skatefloor, "helideck": helideck}
