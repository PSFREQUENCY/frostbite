"""Mount WAGMI, the airport, the amphitheater, the gas forecourts, the food places and the moon colony."""
import math

import bmesh
from mathutils import Vector, noise

from cars import wheel
from city import CONCRETE, GREENLIT, SHELL, TAU, ring_
from forge import AMBER, BLACK, CHROME, GLASS, GLOSS, LAMP, PAINT, RUBBER, STEEL, TAIL, Kit, finish
from home import BRASS, CLEAR, CREAM, LEAF, LEAF2, LINEN, OAK, SOIL, WALNUT, WHITE, mix
from shops import PAINTED
from street import IRON, STONE

ROCK = finish("#8d857a", 0.95, weave="stone")
MOSS = finish("#6f7a48", 0.95, weave="leaf")
TIMBER = finish("#76573a", 0.95, weave="wood")
GOLD = finish("#d9a63a", 0.25, 0.9)
FOIL = finish("#c98a35", 0.28, 0.85)
WARM = finish("#ffe9c4", 0.4, glow=1.1)
CYAN = finish("#6ff0ff", 0.4, glow=1.1)
RED = finish("#d0342c", 0.35)
NAVY = finish("#1d2748", 0.4, 0.2)
SOLAR = finish("#13234d", 0.12, 0.5)


def rock(name, seed, squash):
    k = Kit(name, 32)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=4, radius=0.8)
    for v in bm.verts:
        p = v.co.copy()
        q = p * 1.1 + Vector((seed, seed * 2, 0))
        # Broken along flat faces, and worn over.
        cut = 0
        for a in range(7):
            n = Vector((math.sin(a * 2.4 + seed), math.cos(a * 1.7 + seed * 3), math.sin(a * 4.1 + seed * 2))).normalized()
            cut = max(cut, p.normalized().dot(n) - 0.72)
        r = 1 - 0.95 * cut + 0.16 * noise.noise(q * 1.4) + 0.05 * noise.noise(q * 5) + 0.02 * noise.noise(q * 14)
        v.co = p * r
        v.co.y *= squash
    for f in bm.faces:
        f.material_index = k.mark(MOSS if f.calc_center_median().y > 0.3 * squash and noise.noise(f.calc_center_median() * 3) > 0.1 else ROCK)
    k.take(bm, None)
    return k


def shrub():
    """A low dry shrub of small leaves on crooked twigs."""
    import random
    dice = random.Random(9)
    k = Kit("shrub", 60)
    for q in range(9):
        t = q * 2.399
        k.tube([(0, 0, 0), (math.cos(t) * 0.25, 0.28, math.sin(t) * 0.25), (math.cos(t) * 0.55, 0.42 + 0.03 * q, math.sin(t) * 0.55)], [0.025, 0.018, 0.006], TIMBER, 4)
    for look in (finish("#7d9150", 0.8, weave="leaf"), finish("#5f7a3c", 0.8, weave="leaf"), finish("#9a9a58", 0.8, weave="leaf")):
        bm = bmesh.new()
        for _ in range(170):
            way = Vector((dice.gauss(0, 1), abs(dice.gauss(0, 0.8)), dice.gauss(0, 1))).normalized()
            at = Vector((way.x * 0.72, 0.1 + way.y * 0.5, way.z * 0.72)) * dice.uniform(0.7, 1.05)
            side = way.cross(Vector((dice.random() - 0.5, 1, dice.random() - 0.5))).normalized()
            up = (Vector((0, 0.6, 0)) + way).normalized()
            s = dice.uniform(0.05, 0.095)
            v = [bm.verts.new(at + side * x * s + up * y * s) for x, y in ((0, -1), (0.5, 0.1), (0, 1.3), (-0.5, 0.1))]
            bm.faces.new(v)
            bm.faces.new([bm.verts.new(p.co - way * 0.002) for p in v][::-1])
        k.take(bm, look)
    return k


def trailpost():
    k = Kit("trailpost")
    k.skin([[(x + 0.012 * math.sin(y * 9 + i), y, z + 0.01 * math.cos(y * 7 + i)) for i, (x, _, z) in enumerate(ring_(12, r, r * 0.92, 0))] for y, r in ((-0.35, 0.085), (0.3, 0.08), (0.7, 0.078), (0.97, 0.075), (1.02, 0.055))], TIMBER, caps=(False, True))
    for y in (0.85, 0.875, 0.9):
        k.tube([(math.cos(a / 14 * TAU) * 0.088, y, math.sin(a / 14 * TAU) * 0.083) for a in range(14)], 0.014, finish("#c9b07c", 0.95, weave="cloth"), 5, closed=True)
    return k


def trailstep():
    """A split log across the trail, held by two pegs."""
    k = Kit("trailstep")
    k.skin([[(x, 0.02 + 0.1 * max(-0.35, math.sin(a / 14 * TAU)) * (1 + 0.05 * math.sin(x * 5)), 0.13 * math.cos(a / 14 * TAU)) for a in range(14)] for x in (-1.15, -0.6, 0, 0.6, 1.15)], TIMBER, caps=(True, True))
    for x in (0.9, -0.9):
        k.tube([(x, -0.3, 0.16), (x, 0.15, 0.15)], 0.03, WALNUT, 7)
    return k


def forecourt():
    """A gas station's canopy, 10.6 by 6.4, on two round columns: a lit edge, a ribbed soffit with downlights, and the pumps' kerb."""
    k = Kit("forecourt")
    corners = lambda w, d, r, y: [(math.copysign(w / 2 - r, c) + math.cos(t) * r, y, math.copysign(d / 2 - r, s) + math.sin(t) * r) for q in range(4) for t in [(q + e / 6) * TAU / 4 for e in range(7)] for c, s in [(math.cos((q + 0.5) * TAU / 4), math.sin((q + 0.5) * TAU / 4))]]
    k.skin([corners(10.4, 6.2, 0.8, 4.62), corners(10.6, 6.4, 0.9, 4.66), corners(10.6, 6.4, 0.9, 5.12), corners(10.4, 6.2, 0.8, 5.2)], lambda r, c: RED if r == 1 else SHELL, caps=(True, True))
    for y in (4.75, 5.05):
        ringp = corners(10.64, 6.44, 0.92, y)
        k.tube(ringp, 0.022, WARM, 5, closed=True)
    for x in range(-4, 5, 2):
        for z in (-1.7, 1.7):
            k.turn([(0, 4.6), (0.2, 4.6), (0.24, 4.625)], (x * 1.05, 0, z), WARM, around=18)
    for x in (4.0, -4.0):
        k.turn([(0.46, 0), (0.46, 0.5), (0.4, 0.56), (0.24, 0.6), (0.22, 3.9), (0.3, 4.3), (0.55, 4.62)], (x, 0, 1.8), SHELL, around=28)
        k.turn([(0.475, 0.1), (0.475, 0.42)], (x, 0, 1.8), RED, around=28)
    k.skin([[(p[0], y, p[2] * 0.9 + 0.6) for p in corners(7.6 - g, 1.5 - g, 0.7 - g / 2, 0)] for y, g in ((0, 0), (0.14, 0), (0.17, 0.05))], CONCRETE, caps=(False, True))
    return k


def polesign():
    """A tall sign's post and its rounded cabinet, 3 by 1.3, its middle at 6.6 metres; the face goes on in the game."""
    k = Kit("polesign")
    k.turn([(0.42, 0), (0.42, 0.12), (0.2, 0.2), (0.13, 0.6), (0.11, 5.95)], (0, 0, 0), SHELL, around=22)
    k.box((3.1, 1.4, 0.34), (0, 6.6, 0), SHELL, 0.12, segments=4)
    k.box((3.14, 0.05, 0.36), (0, 5.96, 0), WARM, 0.02)
    k.box((3.14, 0.05, 0.36), (0, 7.24, 0), WARM, 0.02)
    k.ball((0.3, 0.3, 0.3), (0, 7.45, 0), PAINT, around=18)
    return k


def shack():
    """A drive-up food hut, 4.2 by 3, its window to +z: boards, a striped awning, a counter with jars, a vent and a lit sign's frame."""
    k = Kit("shack")
    for q in range(16):
        y = 0.12 + q * 0.17
        for z in (1.48, -1.48):
            if z > 0 and 1.0 < y < 2.2:
                for a, b in ((-2.1, -1.95), (1.75, 2.1)):
                    k.box((b - a, 0.165, 0.05), ((a + b) / 2, y, z), CREAM, 0.012)
            else:
                k.box((4.2, 0.165, 0.05), (0, y, z), CREAM, 0.012)
        k.box((0.05, 0.165, 2.96), (2.08, y, 0), CREAM, 0.012, mirror=True)
    k.box((4.1, 0.06, 2.9), (0, 0.05, 0), OAK, 0)
    k.box((3.9, 2.7, 0.03), (0, 1.4, -1.4), finish("#e8d5ae", 0.8), 0)
    for y in (1.35, 1.8, 2.2):
        k.box((3.4, 0.04, 0.3), (0, y, -1.22), OAK, 0.01)
        for q in range(9):
            k.turn([(0.06, 0), (0.07, 0.02), (0.07, 0.17), (0.045, 0.2), (0.045, 0.23), (0, 0.23)], (-1.5 + q * 0.375, y + 0.02, -1.22), (RED, BRASS, LEAF, NAVY)[(q + int(y * 7)) % 4], around=12)
    k.box((3.86, 0.07, 0.55), (-0.1, 1.02, 1.62), STEEL, 0.02)
    for x in (-1.95, 1.75):
        k.box((0.1, 1.3, 0.1), (x, 1.65, 1.49), WALNUT, 0.015)
    k.box((3.8, 0.12, 0.12), (-0.1, 2.28, 1.49), WALNUT, 0.015)
    rows = [[(mix(-2.3, 2.3, c / 16), 2.55 - 0.42 * q / 4 - 0.05 * (q == 4) * abs(math.sin(c * math.pi / 2)), 1.45 + 0.95 * q / 4) for c in range(17)] for q in range(5)]
    k.skin(rows, lambda r, c: RED if (c // 2) % 2 else LINEN, closed=False, out=(0, 0, 0))
    k.skin([[(x, y - 0.015, z) for x, y, z in row] for row in rows], CREAM, closed=False, out=(0, 9, 3))
    k.skin([[(sx * 2.35, 2.82 + h, 1.7), (sx * 2.35, 2.82 + h, -1.7)] if False else [(x, 2.82 + h + 0.35 * (1 - abs(z) / 1.75), z) for z in (-1.75, -0.9, 0, 0.9, 1.75)] for x, h, sx in ((-2.35, 0, 1), (2.35, 0, 1))], RED, closed=False, out=(0, 0, 0))
    k.box((4.7, 0.1, 3.5), (0, 2.8, 0), WALNUT, 0.02)
    k.turn([(0.16, 3.0), (0.16, 3.5), (0.26, 3.52), (0.26, 3.6), (0, 3.72)], (-1.3, 0, -0.6), STEEL, around=18)
    k.box((0.36, 0.28, 0.3), (1.2, 1.2, 1.5), STEEL, 0.03)
    k.box((0.24, 0.12, 0.01), (1.2, 1.24, 1.655), CYAN, 0)
    k.box((1.05, 1.25, 0.06), (-1.3, 0.62, 1.52), WALNUT, 0.02)
    k.turn([(0.06, 0), (0.06, 4.45)], (2.6, 0, 0), STEEL, around=14)
    k.turn([(0.2, 0), (0.2, 0.08), (0.06, 0.14)], (2.6, 0, 0), IRON, around=18)
    return k


def coinsign():
    """A great coin for a pole: a milled rim, a dished face, and lit beads round it; it stands on edge, facing z."""
    k = Kit("coinsign")
    k.turn([(0, 0.1), (0.62, 0.1), (0.7, 0.14), (0.86, 0.14), (0.9, 0.1), (0.9, -0.1), (0.86, -0.14), (0.7, -0.14), (0.62, -0.1), (0, -0.1)], (0, 0, 0), GOLD, (math.pi / 2, 0, 0), 56)
    for s in (1, -1):
        for q in range(20):
            t = q / 20 * TAU
            k.ball((0.07, 0.07, 0.05), (math.cos(t) * 0.78, math.sin(t) * 0.78, s * 0.14), WARM, around=8)
        k.turn([(0, 0.02), (0.3, 0.02), (0.34, 0), (0.42, 0), (0.46, 0.03)], (0, 0, s * 0.1), GOLD, (s * math.pi / 2, 0, 0), 6)
    return k


def parasol():
    """A cafe table for four under a parasol."""
    k = Kit("parasol")
    k.turn([(0.62, 0.72), (0.64, 0.735), (0.62, 0.755), (0, 0.755)], (0, 0, 0), OAK, around=32)
    k.turn([(0.3, 0), (0.3, 0.03), (0.06, 0.08), (0.028, 0.2), (0.028, 2.75), (0, 2.9)], (0, 0, 0), STEEL, around=20)
    n = 32
    k.skin([[(math.cos(a / n * TAU) * r, 2.72 - 0.42 * (r / 1.45) ** 1.5 - (0.07 * abs(math.sin(a / n * TAU * 4)) if r > 1.4 else 0) - 0.05 * r * abs(math.sin(a / n * TAU * 4)), math.sin(a / n * TAU) * r) for a in range(n)] for r in (0.03, 0.4, 0.8, 1.2, 1.45)], lambda r, c: PAINTED | {"w": 2, "r": 0.9} if (c // 4) % 2 else LINEN, out=(0, 0, 0))
    k.skin([[(math.cos(a / n * TAU) * r, 2.7 - 0.42 * (r / 1.45) ** 1.5 - 0.05 * r * abs(math.sin(a / n * TAU * 4)), math.sin(a / n * TAU) * r) for a in range(n)] for r in (0.03, 0.8, 1.44)], CREAM, out=(0, 9, 0))
    for q in range(4):
        t = q / 4 * TAU + 0.785
        c, s = math.cos(t), math.sin(t)
        k.turn([(0.19, 0.45), (0.2, 0.47), (0.18, 0.49), (0, 0.49)], (c * 0.98, 0, s * 0.98), RED if q % 2 else NAVY, around=18)
        for a in range(4):
            u = a / 4 * TAU
            k.tube([(c * 0.98 + math.cos(u) * 0.13, 0.46, s * 0.98 + math.sin(u) * 0.13), (c * 0.98 + math.cos(u) * 0.2, 0, s * 0.98 + math.sin(u) * 0.2)], 0.012, STEEL, 6)
    return k


def photobooth():
    """A photo booth, its curtain to +z: rounded steel, a stool, a lit sign, a strip of sample photos."""
    k = Kit("photobooth")
    k.box((1.5, 2.2, 0.08), (0, 1.1, -0.56), PAINT, 0.03)
    k.box((0.08, 2.2, 1.2), (0.72, 1.1, 0), PAINT, 0.03, mirror=True)
    k.box((1.56, 0.12, 1.26), (0, 2.22, 0), PAINT, 0.05)
    k.box((1.5, 0.08, 1.2), (0, 0.04, 0), STEEL, 0.02)
    k.box((1.5, 0.46, 0.4), (0, 2.5, 0.36), SHELL, 0.1, segments=4)
    k.turn([(0.19, 0.55), (0.2, 0.58), (0.18, 0.61), (0, 0.61)], (0.2, 0, -0.05), BLACK, around=20)
    k.post(0.03, 0.5, (0.2, 0.08, -0.05), CHROME)
    k.skin([[(mix(-0.12, 0.62, q / 26), y, 0.56 + 0.035 * math.sin(q * 1.5)) for q in range(27)] for y in (2.1, 1.3, 0.7)], finish("#c8283c", 0.9, weave="cloth"), closed=False, out=(0, 1, -5))
    k.skin([[(mix(-0.12, 0.62, q / 26), y, 0.552 + 0.035 * math.sin(q * 1.5)) for q in range(27)] for y in (2.1, 1.3, 0.7)], finish("#7a1424", 0.9, weave="cloth"), closed=False, out=(0, 1, 5))
    k.tube([(-0.68, 2.12, 0.56), (0.68, 2.12, 0.56)], 0.014, CHROME, 8)
    k.box((0.5, 1.95, 0.5), (-0.42, 1.1, 0.33), SHELL, 0.04)
    k.box((0.3, 0.24, 0.02), (-0.42, 1.62, 0.585), GLASS, 0.02)
    k.box((0.3, 0.1, 0.03), (-0.42, 1.05, 0.585), BLACK, 0.01)
    k.box((0.16, 0.05, 0.02), (-0.42, 1.86, 0.585), WARM, 0.01)
    for q in range(4):
        k.box((0.02, 0.2, 0.15), (0.765, 1.75 - q * 0.23, 0.1), (NAVY, RED, BRASS, LEAF)[q], 0.004)
        k.ball((0.012, 0.09, 0.07), (0.776, 1.76 - q * 0.23, 0.1), finish("#8a5a3a", 0.7), around=10)
    return k


def ticketbooth():
    """A round glass-fronted ticket booth under a finned metal roof, its window to +z."""
    k = Kit("ticketbooth")
    n = 40
    k.skin([ring_(n, r, r, y) for y, r in ((0, 1.3), (0.1, 1.3), (0.12, 1.22), (1.0, 1.2), (1.04, 1.3), (1.1, 1.3))], lambda r, c: NAVY if r == 2 else SHELL, caps=(False, True))
    k.skin([ring_(n, 1.15, 1.15, y) for y in (1.1, 2.3)], lambda r, c: CLEAR if 3 <= c <= 16 else NAVY)
    for q in range(3, 18, 7):
        t = q / n * TAU
        k.tube([(math.cos(t) * 1.17, 1.1, math.sin(t) * 1.17), (math.cos(t) * 1.17, 2.3, math.sin(t) * 1.17)], 0.03, SHELL, 8)
    k.turn([(1.2, 2.3), (1.62, 2.36), (1.66, 2.42), (1.5, 2.52), (0.5, 2.85), (0.14, 3.0), (0.06, 3.3), (0, 3.5)], (0, 0, 0), SHELL, around=40)
    k.turn([(1.63, 2.35), (1.67, 2.39), (1.64, 2.42)], (0, 0, 0), CYAN, around=40)
    k.box((0.5, 0.3, 0.04), (0, 1.5, 0.9), BLACK, 0.02, (-0.2, 0, 0))
    return k


def cone_(k, a, b, r0, r1, look, n=20, **more):
    k.tube([a, b], [r0, r1], look, n, **more)


def fuselage(k, profile, look, n=36):
    k.skin([[(math.cos(a / n * TAU) * r, y + math.sin(a / n * TAU) * r * 1.02, z) for a in range(n)] for z, r, y in profile], look, caps=(True, True))


def wing(k, root, tip, look, mirror=True):
    """A wing between two sections: (x, y, z of its leading edge, chord, thickness)."""
    rows = []
    for (x, y, z, c, t) in (root, tip):
        shape = [(0, 0), (0.05, 0.6), (0.25, 1), (0.6, 0.7), (1, 0.05), (1, -0.05), (0.6, -0.35), (0.25, -0.5), (0.05, -0.4)]
        rows.append([(x, y + b * t / 2, z + a * c) for a, b in shape])
    k.skin(rows, look, caps=(True, True), mirror=mirror)


def jet():
    """An airliner 21 metres long, nose to -z, on its wheels; its livery is its paint."""
    k = Kit("jet", 40)
    profile = [(-9.6, 0.06, 2.0), (-9.45, 0.28, 2.02), (-9.1, 0.55, 2.07), (-8.4, 0.88, 2.13), (-7.5, 1.1, 2.18), (-6.5, 1.19, 2.2)]
    body = [-6.0 + q * 0.6 for q in range(19)]
    profile += [(z, 1.2, 2.2) for z in body]
    profile += [(5.6, 1.17, 2.23), (6.8, 1.02, 2.36), (8.2, 0.75, 2.6), (9.6, 0.42, 2.9), (10.6, 0.16, 3.08), (10.8, 0.05, 3.1)]
    n = 36
    def look(r, c):
        if r < 0:
            return SHELL
        z = (profile[min(r, len(profile) - 1)][0] + profile[min(r + 1, len(profile) - 1)][0]) / 2
        a = (c + 0.5) / n * 360
        high = math.sin(math.radians(a))
        if -8.6 < z < -7.4 and 0.42 < high < 0.85:
            return GLASS
        if high < -0.45:
            return finish("#cfd4d9", 0.3, 0.2)
        if z > 6.2 + 1.6 * high or -0.45 < high < -0.2:
            return PAINT
        return finish("#f4f6f7", 0.22, 0.1)
    fuselage(k, profile, look, n)
    for q in range(20):
        z = -6.0 + q * 0.58
        if abs(z + 0.2) < 0.2:
            continue
        k.box((0.03, 0.27, 0.19), (1.166, 2.55, z), GLASS, 0.012, (0, 0, 0.3), mirror=True)
    for z in (-6.7, 4.9):
        k.box((0.03, 1.15, 0.6), (1.187, 2.28, z), finish("#dfe3e6", 0.3, 0.1), 0.05, mirror=True)
    wing(k, (1.0, 1.75, -1.4, 3.6, 0.5), (4.2, 2.0, 0.5, 2.2, 0.3), SHELL)
    wing(k, (4.2, 2.0, 0.5, 2.2, 0.3), (8.9, 2.5, 3.0, 1.0, 0.13), SHELL)
    wing(k, (8.9, 2.5, 3.0, 1.0, 0.13), (9.3, 3.5, 3.7, 0.5, 0.07), PAINT)
    wing(k, (0.4, 3.0, 8.0, 1.9, 0.25), (3.7, 3.25, 9.5, 0.9, 0.1), SHELL)
    k.skin([[(b * t, y, z + a * c) for a, b in ((0, 0), (0.1, 1), (0.4, 1.2), (1, 0.1), (1, -0.1), (0.4, -1.2), (0.1, -1))] for y, z, c, t in ((3.1, 6.7, 3.4, 0.13), (5.9, 9.2, 1.7, 0.06), (6.1, 9.5, 1.3, 0.03))], PAINT, caps=(True, True))
    for s in (1, -1):
        for z0, r, look in ((-1.6, 0, None),):
            k.turn([(0.5, -1.45), (0.62, -1.35), (0.66, -0.9), (0.62, 0.3), (0.48, 0.9), (0.4, 0.92), (0.36, 0.6)], (s * 3.0, 1.18, -0.3), SHELL, (math.pi / 2, 0, 0), 32)
            k.turn([(0.5, -1.45), (0.5, -1.0), (0.12, -1.0), (0.06, -1.3), (0, -1.36)], (s * 3.0, 1.18, -0.3), STEEL, (math.pi / 2, 0, 0), 32)
            k.turn([(0.36, 0.6), (0.2, 0.9), (0, 1.25)], (s * 3.0, 1.18, -0.3), IRON, (math.pi / 2, 0, 0), 20)
            for q in range(14):
                t = q / 14 * TAU
                k.box((0.05, 0.4, 0.02), (s * 3.0 + math.cos(t) * 0.3, 1.18 + math.sin(t) * 0.3, -1.33), IRON, 0, (0.4, 0, t - math.pi / 2), segments=1)
        k.box((0.12, 0.5, 1.5), (s * 3.0, 1.8, 0.0), SHELL, 0.04)
        k.box((0.11, 1.1, 0.11), (s * 1.3, 0.95, 1.6), STEEL, 0.03)
        for dx in (-0.2, 0.2):
            k.turn([(0.1, -0.09), (0.34, -0.09), (0.38, -0.04), (0.38, 0.04), (0.34, 0.09), (0.1, 0.09)], (s * 1.3 + dx, 0.38, 1.6), RUBBER, (0, 0, math.pi / 2), 26)
            k.turn([(0, -0.095), (0.2, -0.095), (0.2, 0.095), (0, 0.095)], (s * 1.3 + dx, 0.38, 1.6), STEEL, (0, 0, math.pi / 2), 16)
        k.ball((0.1, 0.1, 0.1), (s * 9.3, 3.5, 3.9), TAIL if s > 0 else GREENLIT, around=8)
    k.box((0.1, 1.2, 0.1), (0, 0.85, -6.3), STEEL, 0.03)
    for dx in (0.14, -0.14):
        k.turn([(0.05, -0.07), (0.26, -0.07), (0.3, 0), (0.26, 0.07), (0.05, 0.07)], (dx, 0.3, -6.3), RUBBER, (0, 0, math.pi / 2), 22)
    return k


def controltower():
    """The control tower, 26 metres: a waisted concrete stem and a glass cab leaning out all round under a dark roof."""
    k = Kit("controltower")
    n = 32
    k.skin([ring_(n, r, r, y, 2.5) for y, r in ((0, 2.0), (0.4, 1.9), (6, 1.35), (13, 1.15), (18, 1.4), (20.6, 2.5), (21.2, 2.75), (21.8, 2.75))], lambda r, c: CONCRETE if r < 5 else SHELL)
    k.skin([ring_(n, r, r, y, 2.5) for y, r in ((21.8, 2.55), (24.4, 3.15))], CLEAR)
    k.skin([ring_(n, r, r, y, 2.5) for y, r in ((21.8, 2.7), (21.86, 0.1))], NAVY)
    for q in range(16):
        t = q / 16 * TAU
        a, b = ring_(16, 2.56, 2.56, 21.8, 2.5)[q], ring_(16, 3.16, 3.16, 24.4, 2.5)[q]
        k.tube([a, b], 0.045, SHELL, 7)
    k.skin([ring_(n, r, r, y, 2.5) for y, r in ((24.4, 3.2), (24.45, 3.55), (24.8, 3.6), (25.05, 3.2), (25.2, 0.2))], NAVY, caps=(True, True))
    k.skin([ring_(n, r, r, y, 2.5) for y, r in ((24.55, 3.6), (24.66, 3.62))], CYAN)
    k.tube([(1.2, 25.1, 0), (1.2, 27.6, 0)], [0.05, 0.015], STEEL, 8)
    k.turn([(0.6, 0), (0.5, 0.12), (0.2, 0.2), (0, 0.22)], (-1.2, 25.7, 0), SHELL, (0.5, 0, 0), 24)
    k.box((0.08, 0.5, 0.08), (-1.2, 25.35, 0), STEEL, 0.01)
    for q in range(8):
        t = q / 8 * TAU
        k.box((0.8, 0.12, 0.35), (math.cos(t) * 1.7, 22.75, math.sin(t) * 1.7), BLACK, 0.02, (0, -t, 0))
    for y in (4, 8, 12, 16):
        k.box((0.5, 1.0, 0.06), (0, y, 1.36 if y < 6 else 1.24), GLASS, 0.03)
    k.box((1.0, 2.1, 0.1), (0, 1.05, 1.86), NAVY, 0.03)
    return k


def hangar():
    """An arched hangar 14 metres along x, 12 across z, open at -x: ribbed steel over trusses, its doors slid back."""
    k = Kit("hangar")
    arch = lambda r, a: (math.cos(a) * r, max(0, math.sin(a) * r * 1.02))
    m = 28
    for out, look, o in ((6.0, finish("#aab3bb", 0.45, 0.5), (0, 0, 0)), (5.94, finish("#8b949c", 0.6, 0.3), (0, 99, 0))):
        k.skin([[(x, arch(out + (0.05 if q % 2 else 0), a / m * math.pi)[1], arch(out + (0.05 if q % 2 else 0), a / m * math.pi)[0]) for a in range(m + 1)] for q, x in enumerate([-7 + 14 * j / 56 for j in range(57)])], look, closed=False, out=o)
    k.skin([[(7, 0, arch(6, a / m * math.pi)[0]) for a in range(m + 1)], [(7, arch(6, a / m * math.pi)[1], arch(6, a / m * math.pi)[0]) for a in range(m + 1)]], finish("#aab3bb", 0.45, 0.5), closed=False, out=(0, 0, 0))
    for x in (-6.9, -2.3, 2.3, 6.8):
        k.tube([(x, arch(5.8, a / 20 * math.pi)[1], arch(5.8, a / 20 * math.pi)[0]) for a in range(21)], 0.09, IRON, 8)
    k.tube([(-7, arch(6.05, a / 28 * math.pi)[1], arch(6.05, a / 28 * math.pi)[0]) for a in range(29)], 0.14, RED, 8)
    for s in (1, -1):
        k.box((0.12, 3.6, 2.2), (-7.1, 1.8, s * 6.2), NAVY, 0.03)
    for x in (-4, 0, 4):
        k.turn([(0, 5.45), (0.3, 5.45), (0.34, 5.6), (0.1, 5.75)], (x, 0, 0), WARM, around=16)
    k.box((1.4, 0.9, 0.6), (5.8, 0.45, 3.4), RED, 0.03)
    k.box((2.4, 0.08, 0.9), (4.6, 0.95, -3.8), OAK, 0.01)
    for x in (3.5, 5.7):
        k.box((0.08, 0.92, 0.8), (x, 0.46, -3.8), STEEL, 0.01)
    return k


def terminal():
    """The terminal's roof and glass, 26 metres along z, 9.6 across: a wave of white shell on slim forked columns."""
    k = Kit("terminal")
    n, m = 52, 20
    top = lambda x, z: 5.7 + 1.5 * math.cos(x / 5.4 * 1.3) + 0.42 * math.sin(z * 0.7) * (0.6 + 0.4 * math.cos(x * 0.5))
    for d, look, o in ((0.0, SHELL, (0, -9, 0)), (-0.16, OAK, (0, 30, 0))):
        k.skin([[(mix(-5.4, 5.4, c / m), top(mix(-5.4, 5.4, c / m), mix(-13.4, 13.4, r / n)) + d, mix(-13.4, 13.4, r / n)) for c in range(m + 1)] for r in range(n + 1)], look, closed=False, out=o)
    for s in (1, -1):
        k.tube([(s * 5.4, top(5.4, mix(-13.4, 13.4, r / n)) - 0.08, mix(-13.4, 13.4, r / n)) for r in range(n + 1)], 0.1, SHELL, 8)
        k.tube([(mix(-5.4, 5.4, c / m), top(mix(-5.4, 5.4, c / m), s * 13.4) - 0.08, s * 13.4) for c in range(m + 1)], 0.1, SHELL, 8)
        k.tube([(s * 5.46, top(5.4, mix(-13.4, 13.4, r / n)) - 0.2, mix(-13.4, 13.4, r / n)) for r in range(n + 1)], 0.03, CYAN, 6)
    for z in (-12, -6, 0, 6, 12):
        for s in (1, -1):
            k.turn([(0.26, 0), (0.24, 0.1), (0.13, 0.2), (0.12, 2.8)], (s * 4.0, 0, z), SHELL, around=18)
            for dx, dz in ((1.1, 1.3), (1.1, -1.3), (-1.4, 1.3), (-1.4, -1.3)):
                x1, z1 = s * 4.0 + s * dx, z + dz
                k.tube([(s * 4.0, 2.7, z), (x1, top(x1, z1) - 0.18, z1)], [0.11, 0.05], SHELL, 8)
    return k


def checkin():
    """Two check-in desks with screens and a bag belt, 3 metres along z, facing -x."""
    k = Kit("checkin")
    k.box((0.9, 1.02, 3), (0, 0.55, 0), SHELL, 0.12, segments=4)
    k.box((1.0, 0.06, 3.1), (-0.04, 1.08, 0), WALNUT, 0.02)
    k.box((0.02, 0.05, 2.9), (-0.47, 0.8, 0), CYAN, 0)
    k.box((0.02, 0.3, 2.9), (-0.455, 0.3, 0), NAVY, 0)
    for z in (0.75, -0.75):
        k.box((0.04, 0.34, 0.54), (0.1, 1.42, z), BLACK, 0.015, (0, 0, -0.12))
        k.box((0.03, 0.2, 0.05), (0.12, 1.2, z), STEEL, 0.005)
    k.box((0.8, 0.4, 0.9), (0.1, 0.22, 2.1), STEEL, 0.03)
    k.box((0.7, 0.03, 0.86), (0.1, 0.43, 2.1), RUBBER, 0.01)
    k.box((0.42, 0.28, 0.6), (0.1, 0.58, 2.1), RED, 0.06)
    return k


def windsock():
    """A windsock flying to +z from its ring at the origin."""
    k = Kit("windsock")
    n = 20
    k.skin([[(math.cos(a / n * TAU) * r, y + math.sin(a / n * TAU) * r, z) for a in range(n)] for z, r, y in ((0, 0.45, 0), (0.45, 0.42, -0.01), (0.9, 0.38, -0.05), (1.35, 0.33, -0.12), (1.8, 0.28, -0.22), (2.25, 0.22, -0.36))], lambda r, c: finish("#ff6a2a", 0.9, weave="cloth") if r % 2 == 0 else LINEN, out=(0, 0, 1))
    k.tube([(math.cos(a / 16 * TAU) * 0.45, math.sin(a / 16 * TAU) * 0.45, 0) for a in range(16)], 0.018, STEEL, 6, closed=True)
    return k


def bigstage():
    """The amphitheater's stage, 16 by 9, facing +z: a deck on steel legs behind a skirt, a truss arch with lamps, a wall for the screen
    (18 by 7, its face at z -4.05), stacks of speakers hung in a curve each side, wedges and cables."""
    k = Kit("bigstage")
    k.box((16, 0.14, 9), (0, 1.13, 0), finish("#2a2723", 0.55, weave="wood"), 0.02)
    for x in range(-8, 9):
        k.box((0.012, 0.004, 8.9), (x * 0.99, 1.202, 0), BLACK, 0, segments=1)
    k.skin([[(mix(-8, 8, q / 80), y, 4.46 + 0.03 * math.sin(q * 1.9)) for q in range(81)] for y in (1.06, 0)], finish("#16141c", 0.95, weave="cloth"), closed=False, out=(0, 0.5, 0))
    k.box((16, 0.05, 0.08), (0, 1.17, 4.5), finish("#ff6fb5", 0.4, glow=1.2), 0.01)
    k.box((18.4, 7.4, 0.3), (0, 4.9, -4.3), BLACK, 0.05)
    def truss(a, b, w=0.42):
        a, b = Vector(a), Vector(b)
        way = b - a
        u = way.normalized()
        s = u.cross(Vector((0, 0, 1))).normalized() * (w / 2)
        t = u.cross(s).normalized() * (w / 2)
        rails = [s + t, s - t, -s - t, -s + t]
        for r in rails:
            k.tube([tuple(a + r), tuple(b + r)], 0.032, STEEL, 7)
        count = max(1, round(way.length / 0.6))
        for q in range(count):
            p, z = a + way * q / count, a + way * (q + 1) / count
            for e in range(4):
                k.tube([tuple(p + rails[e]), tuple(z + rails[(e + 1) % 4])], 0.014, STEEL, 4)
    for s in (1, -1):
        truss((s * 9, 0, -3.5), (s * 9, 10, -3.5))
        truss((s * 9, 0, 3.6), (s * 9, 10, 3.6))
        truss((s * 9, 10, -3.6), (s * 9, 10, 3.7))
        k.box((1.2, 0.12, 1.2), (s * 9, 0.06, -3.5), IRON, 0.02)
        k.box((1.2, 0.12, 1.2), (s * 9, 0.06, 3.6), IRON, 0.02)
        # A line of speakers, hung and curving in toward the front rows.
        y, z, tip = 9.2, 3.9, 0.0
        for q in range(8):
            k.box((1.15, 0.44, 0.66), (s * 7.9, y, z), BLACK, 0.03, (tip, 0, 0))
            k.box((1.05, 0.34, 0.02), (s * 7.9, y - math.sin(tip) * 0.34, z + math.cos(tip) * 0.34), finish("#2b2d33", 0.8, weave="cloth"), 0.004, (tip, 0, 0))
            tip += 0.07
            y -= 0.45 * math.cos(tip)
            z -= 0.45 * math.sin(tip)
        for q in range(2):
            k.box((1.3, 1.1, 1.0), (s * 7.1, 0.55 + q * 1.12, 5.4), BLACK, 0.04)
            k.turn([(0.44, 0), (0.42, 0.02), (0.36, 0.01), (0.12, -0.12), (0, -0.08)], (s * 7.1, 0.55 + q * 1.12, 5.9), finish("#26272c", 0.6), (math.pi / 2, 0, 0), 28)
        k.box((0.8, 0.36, 0.5), (s * 2.6, 1.36, 3.7), BLACK, 0.04, (-0.5, 0, 0))
    truss((-9.2, 10, -3.5), (9.2, 10, -3.5))
    truss((-9.2, 10, 3.6), (9.2, 10, 3.6))
    for z, count in ((-3.3, 9), (3.4, 9)):
        for q in range(count):
            x = -7.2 + q * 1.8
            k.turn([(0.1, 0.32), (0.17, 0.28), (0.18, 0), (0.15, -0.02)], (x, 9.45, z), BLACK, (-0.5 if z > 0 else 0.4, 0, 0), 16)
            k.turn([(0, 0.0), (0.15, 0.0)], (x, 9.43, z), LAMP, (-0.5 if z > 0 else 0.4, 0, 0), 16)
    for q in range(5):
        k.box((2.2, 0.21, 0.32), (-9.2 + 0, 0.1 + q * 0.21, 1.6 - q * 0.32), STEEL, 0.01)
    return k


def drums():
    """A drum kit, its player behind it (-z)."""
    k = Kit("drums")
    red = finish("#b3202a", 0.18, 0.3)
    k.turn([(0.02, -0.24), (0.3, -0.24), (0.31, -0.2), (0.31, 0.2), (0.3, 0.24), (0.02, 0.24)], (0, 0.33, 0.25), red, (math.pi / 2, 0, 0), 34)
    k.turn([(0, 0.25), (0.285, 0.25)], (0, 0.33, 0.25), CREAM, (math.pi / 2, 0, 0), 34)
    for x, y, z, r, h, tip in ((-0.22, 0.86, 0.15, 0.16, 0.2, -0.3), (0.2, 0.86, 0.15, 0.18, 0.22, -0.3), (0.62, 0.45, -0.3, 0.22, 0.4, 0), (-0.5, 0.62, -0.25, 0.18, 0.15, -0.1)):
        k.turn([(0, -h / 2), (r, -h / 2), (r, h / 2), (0, h / 2)], (x, y, z), red, (tip, 0, 0), 28)
        k.turn([(0, h / 2 + 0.004), (r - 0.01, h / 2 + 0.004)], (x, y, z), CREAM, (tip, 0, 0), 28)
        k.turn([(r + 0.008, h / 2 - 0.012), (r + 0.008, h / 2 + 0.012)], (x, y, z), CHROME, (tip, 0, 0), 28)
    for x, y, z, r in ((-0.85, 1.25, 0.15, 0.24), (0.75, 1.35, 0.1, 0.27), (-0.8, 0.95, -0.35, 0.19)):
        k.turn([(0, 0.03), (0.04, 0.025), (r, 0), (r, -0.004), (0.04, 0.018), (0, 0.02)], (x, y, z), BRASS, (-0.18, 0, 0.12), 32)
        k.tube([(x, 0, z), (x, y, z)], 0.014, CHROME, 6)
        for q in range(3):
            t = q / 3 * TAU
            k.tube([(x, 0.3, z), (x + math.cos(t) * 0.24, 0.01, z + math.sin(t) * 0.24)], 0.01, CHROME, 5)
    k.turn([(0.17, 0.48), (0.18, 0.53), (0.15, 0.56), (0, 0.56)], (0, 0, -0.5), BLACK, around=20)
    k.tube([(0, 0, -0.5), (0, 0.5, -0.5)], 0.02, CHROME, 8)
    return k


def keys():
    """A stage keyboard on a crossed stand, played from -z."""
    k = Kit("keys")
    k.box((1.35, 0.1, 0.36), (0, 0.92, 0), BLACK, 0.02)
    for q in range(35):
        k.box((0.0345, 0.022, 0.15), (-0.61 + q * 0.0359, 0.975, -0.08), WHITE, 0.003, segments=1)
        if q % 7 not in (2, 6):
            k.box((0.02, 0.025, 0.09), (-0.592 + q * 0.0359, 0.99, -0.045), BLACK, 0.002, segments=1)
    for q in range(10):
        k.post(0.011, 0.02, (-0.5 + q * 0.09, 0.97, 0.1), (AMBER, CYAN)[q % 2], around=8, bevel=0.002)
    for z in (0.12, -0.12):
        k.tube([(-0.5, 0.02, z), (0.5, 0.87, z)], 0.018, IRON, 7)
        k.tube([(0.5, 0.02, z), (-0.5, 0.87, z)], 0.018, IRON, 7)
    return k


def pew():
    """A slatted bench for the bowl, 1.55 wide, its back to -z."""
    k = Kit("pew")
    for q in range(4):
        k.box((1.55, 0.035, 0.09), (0, 0.42, -0.14 + q * 0.105), OAK, 0.01)
    for q in range(3):
        k.box((1.55, 0.085, 0.03), (0, 0.6 + q * 0.11, -0.24 - q * 0.02), OAK, 0.01)
    for x in (0.62, -0.62):
        k.box((0.06, 0.4, 0.34), (x, 0.2, 0), IRON, 0.015)
        k.box((0.05, 0.5, 0.05), (x, 0.65, -0.27), IRON, 0.01, (-0.15, 0, 0))
    return k


def detector():
    """A walk-through metal detector, facing z, a metre wide."""
    k = Kit("detector")
    grey = finish("#c3cad1", 0.35, 0.2)
    k.box((0.13, 2.15, 0.55), (0.46, 1.08, 0), grey, 0.05, segments=3, mirror=True)
    k.box((1.05, 0.2, 0.55), (0, 2.18, 0), grey, 0.05, segments=3)
    k.box((0.3, 0.09, 0.02), (0, 2.18, 0.28), GREENLIT, 0.01)
    for q in range(9):
        k.box((0.02, 0.08, 0.02), (0.46, 0.4 + q * 0.18, 0.28), GREENLIT if q < 5 else TAIL, 0.004, mirror=True)
    k.box((1.2, 0.02, 0.7), (0, 0.01, 0), RUBBER, 0.005)
    return k


def gateposts():
    """The stadium gate's two posts and the beam across, 7.2 between: lit steel pylons."""
    k = Kit("gateposts")
    for s in (1, -1):
        k.skin([ring_(20, a, b, y, 4, cx=s * x) for y, a, b, x in ((0, 0.36, 0.3, 3.75), (0.3, 0.3, 0.25, 3.75), (3.2, 0.2, 0.2, 3.7), (5.2, 0.26, 0.2, 3.62))], SHELL, caps=(False, True))
        k.box((0.03, 4.4, 0.04), (s * 3.42, 2.5, 0.12), finish("#ff6fb5", 0.4, glow=1.2), 0.01, (0, 0, s * 0.02))
    k.box((7.4, 0.14, 0.2), (0, 4.95, 0), SHELL, 0.04)
    k.box((7.4, 0.1, 0.2), (0, 3.45, 0), SHELL, 0.03)
    return k


def dog():
    """Biscuit: a small tan dog standing, nose to +z; her tail is a part of its own."""
    k = Kit("dog", 60)
    tan, pale, dark = finish("#c98f52", 0.95, weave="cloth"), finish("#f0d9b4", 0.95, weave="cloth"), finish("#6b4426", 0.95, weave="cloth")
    n = 20
    k.skin([[(math.cos(a / n * TAU) * r, y + math.sin(a / n * TAU) * r * 1.12, z) for a in range(n)] for z, r, y in ((-0.3, 0.05, 0.36), (-0.27, 0.1, 0.35), (-0.18, 0.125, 0.345), (-0.02, 0.115, 0.34), (0.12, 0.14, 0.335), (0.22, 0.125, 0.36), (0.29, 0.09, 0.42), (0.33, 0.08, 0.5))], lambda r, c: pale if n * 0.6 < c < n * 0.9 else tan, caps=(True, True))
    k.ball((0.2, 0.19, 0.21), (0, 0.55, 0.37), tan, around=20)
    k.skin([[(math.cos(a / 14 * TAU) * w, y + math.sin(a / 14 * TAU) * h, z) for a in range(14)] for z, w, h, y in ((0.42, 0.065, 0.06, 0.525), (0.5, 0.05, 0.045, 0.515), (0.55, 0.035, 0.032, 0.515), (0.565, 0.01, 0.01, 0.515))], pale, caps=(False, True))
    k.ball((0.034, 0.028, 0.026), (0, 0.535, 0.565), BLACK, around=10)
    for s in (1, -1):
        k.ball((0.032, 0.034, 0.02), (s * 0.05, 0.585, 0.452), GLOSS, around=10)
        k.ball((0.01, 0.01, 0.01), (s * 0.046, 0.594, 0.463), WHITE, around=6)
        k.skin([[(s * (0.07 + o), y, z) for o, y, z in ((0, 0.63, 0.33), (0.02, 0.635, 0.38), (0, 0.63, 0.42))], [(s * (0.12 + o), y, z) for o, y, z in ((0, 0.6, 0.33), (0.015, 0.605, 0.39), (0, 0.59, 0.43))], [(s * 0.125, 0.5, 0.36), (s * 0.13, 0.49, 0.395), (s * 0.12, 0.5, 0.425)]], dark, closed=False, out=(0, 0.55, 0.37))
        k.skin([[(s * (0.065 + o), y, z) for o, y, z in ((0, 0.622, 0.33), (0.02, 0.627, 0.38), (0, 0.622, 0.42))], [(s * (0.112 + o), y, z) for o, y, z in ((0, 0.592, 0.33), (0.015, 0.597, 0.39), (0, 0.582, 0.43))], [(s * 0.117, 0.5, 0.36), (s * 0.122, 0.49, 0.395), (s * 0.112, 0.5, 0.425)]], pale, closed=False, out=(s * 3, 0.55, 0.37))
        for z, tip in ((0.17, 0.02), (-0.2, -0.05)):
            k.tube([(s * 0.075, 0.33, z), (s * 0.08, 0.17, z + tip), (s * 0.08, 0.03, z + 0.01)], [0.05, 0.03, 0.026], tan, 10)
            k.ball((0.06, 0.04, 0.085), (s * 0.08, 0.02, z + 0.028), pale, around=10)
    k.tube([(math.cos(a / 16 * TAU) * 0.098, 0.43 + 0.02 * math.cos(a), 0.3 + math.sin(a / 16 * TAU) * 0.1) for a in range(16)], 0.012, RED, 6, closed=True)
    k.ball((0.035, 0.035, 0.01), (0, 0.37, 0.4), GOLD, around=10)
    return k


def dogtail():
    k = Kit("dogtail", 60)
    k.tube([(0, 0, 0), (0, 0.08, -0.07), (0, 0.19, -0.09), (0, 0.27, -0.04)], [0.03, 0.026, 0.02, 0.006], finish("#c98f52", 0.95, weave="cloth"), 8, curve=3)
    return k


def shuttle():
    """The colony's shuttle, standing 13 metres on its landing legs."""
    k = Kit("shuttle")
    n = 40
    prof = [(0.7, 1.35), (1.2, 1.6), (2.4, 1.72), (6.5, 1.72), (8.6, 1.55), (10.4, 1.05), (11.6, 0.5), (12.3, 0.12), (12.5, 0.02)]
    k.skin([ring_(n, r, r, y) for y, r in prof], lambda r, c: RED if r in (0, 4) else (NAVY if r == 2 and c % 10 == 5 else SHELL) if r < 6 else RED, caps=(True, False))
    for q in range(5):
        t = q / 5 * TAU
        c, s = math.cos(t), math.sin(t)
        k.turn([(0.4, 0.6), (0.52, 0), (0.5, 0), (0.36, 0.6)], (c * 0.72, 0.18, s * 0.72), IRON, around=18)
    for q in range(4):
        t = q / 4 * TAU + 0.785
        c, s = math.cos(t), math.sin(t)
        k.tube([(c * 1.6, 2.4, s * 1.6), (c * 3.0, 0.35, s * 3.0)], [0.12, 0.08], STEEL, 10)
        k.tube([(c * 1.5, 1.2, s * 1.5), (c * 2.6, 0.75, s * 2.6)], 0.06, STEEL, 8)
        k.turn([(0.5, 0.3), (0.52, 0.34), (0.4, 0.4), (0.1, 0.46), (0, 0.46)], (c * 3.0, 0, s * 3.0), FOIL, around=20)
        for sx in (1,):
            k.skin([[(c * r - s * w, y, s * r + c * w) for r, y in ((1.6, 1.2), (2.6, 0.9), (2.7, 1.3), (1.65, 4.2))] for w in (0.06, -0.06)], RED, caps=(True, True))
    for q in range(3):
        k.turn([(0.34, 0), (0.4, 0.03), (0.4, 0.06), (0.32, 0.08)], (0, 4.0 + q * 1.5, 1.66), CHROME, (math.pi / 2, 0, 0), 24)
        k.turn([(0, 0.05), (0.33, 0.05)], (0, 4.0 + q * 1.5, 1.66), GLASS, (math.pi / 2, 0, 0), 24)
    k.turn([(5.6, 0), (6.0, 0.06), (6.0, 0.22), (5.8, 0.3), (0, 0.3)], (0, 0, 0), finish("#6d727c", 0.8, weave="stone"), around=56)
    k.turn([(5.2, 0.31), (5.35, 0.31)], (0, 0, 0), AMBER, around=56)
    for q in range(12):
        t = q / 12 * TAU
        k.ball((0.2, 0.14, 0.2), (math.cos(t) * 5.75, 0.33, math.sin(t) * 5.75), CYAN, around=10)
    return k


def minirocket():
    """The moonshot launchpad's little rocket, 3 metres, its middle at 0."""
    k = Kit("minirocket")
    n = 26
    k.skin([ring_(n, r, r, y) for y, r in ((-1.15, 0.26), (-0.9, 0.36), (0.3, 0.38), (0.95, 0.28), (1.45, 0.12), (1.75, 0.02))], lambda r, c: SHELL if r in (1,) else RED, caps=(True, False))
    k.turn([(0.2, -1.15), (0.28, -1.42), (0.26, -1.42), (0.18, -1.15)], (0, 0, 0), IRON, around=20)
    for q in range(4):
        t = q / 4 * TAU
        c, s = math.cos(t), math.sin(t)
        k.skin([[(c * r - s * w, y, s * r + c * w) for r, y in ((0.3, -1.05), (0.72, -1.4), (0.7, -1.0), (0.36, -0.3))] for w in (0.02, -0.02)], RED, caps=(True, True))
    k.turn([(0, 0.05), (0.13, 0.05), (0.16, 0.02), (0.16, 0)], (0, 0.35, 0.36), CHROME, (math.pi / 2, 0, 0), 20)
    return k


def rover():
    """The colony's rover, nose to +z: six mesh wheels on rockers, two seats, a dish and a mast."""
    k = Kit("rover")
    k.box((1.5, 0.28, 2.9), (0, 0.86, 0), FOIL, 0.06, segments=3)
    k.box((1.3, 0.1, 2.6), (0, 1.03, 0), SHELL, 0.03)
    for s in (1, -1):
        for z in (-1.15, 0, 1.15):
            k.turn([(0.3, -0.16), (0.42, -0.17), (0.44, -0.12), (0.44, 0.12), (0.42, 0.17), (0.3, 0.16)], (s * 1.12, 0.44, z), IRON, (0, 0, math.pi / 2), 28)
            for q in range(14):
                t = q / 14 * TAU
                k.box((0.34, 0.04, 0.05), (s * 1.12, 0.44 + math.sin(t) * 0.445, z + math.cos(t) * 0.445), STEEL, 0, (t, 0, 0), segments=1)
            k.turn([(0, -0.1), (0.14, -0.1), (0.14, 0.1), (0, 0.1)], (s * 1.12, 0.44, z), GOLD, (0, 0, math.pi / 2), 14)
        k.tube([(s * 0.95, 0.46, 1.15), (s * 0.86, 0.85, 0.5), (s * 0.95, 0.46, 0)], 0.05, STEEL, 8)
        k.tube([(s * 0.95, 0.46, -1.15), (s * 0.86, 0.85, -0.5), (s * 0.95, 0.46, 0)], 0.05, STEEL, 8)
        k.box((0.5, 0.1, 0.5), (s * 0.36, 1.22, 0.1), NAVY, 0.04)
        k.box((0.5, 0.6, 0.1), (s * 0.36, 1.5, -0.18), NAVY, 0.04, (-0.15, 0, 0))
        k.box((0.22, 0.14, 0.08), (s * 0.5, 0.95, 1.47), LAMP, 0.03)
    k.tube([(0.55, 1.05, -1.1), (0.55, 2.4, -1.1)], 0.035, STEEL, 8)
    k.turn([(0.5, 0.18), (0.44, 0.1), (0.25, 0.02), (0, 0), (0, 0.02), (0.25, 0.04), (0.43, 0.12)], (0.55, 2.4, -1.05), SHELL, (0.9, 0, 0), 28)
    k.box((0.7, 0.4, 0.6), (-0.35, 1.28, -1.05), SHELL, 0.05)
    k.box((0.2, 0.3, 0.06), (0, 1.35, 0.75), BLACK, 0.02, (-0.5, 0, 0))
    return k


def moondome():
    """A garden dome of radius one (stretched to fit): glass over a web of white struts, a lit collar, beds of green within."""
    k = Kit("moondome")
    n = 30
    k.skin([ring_(n, math.cos(q / 9 * TAU / 4) + 0.0005, math.cos(q / 9 * TAU / 4) + 0.0005, math.sin(q / 9 * TAU / 4) * 0.82) for q in range(10)], CLEAR)
    for a in range(15):
        for way in (1, -1):
            k.tube([(math.cos((a / 15 + way * q / 9 * 0.13) * TAU) * math.cos(q / 9 * TAU / 4) * 1.004, math.sin(q / 9 * TAU / 4) * 0.825, math.sin((a / 15 + way * q / 9 * 0.13) * TAU) * math.cos(q / 9 * TAU / 4) * 1.004) for q in range(10)], 0.006, SHELL, 5)
    k.turn([(1.06, 0), (1.06, 0.05), (1.0, 0.07), (0.98, 0.05)], (0, 0, 0), SHELL, around=48)
    k.turn([(1.062, 0.02), (1.066, 0.03), (1.062, 0.04)], (0, 0, 0), CYAN, around=48)
    k.turn([(0.99, 0.012), (0, 0.012)], (0, 0, 0), SOIL, around=36)
    import random
    dice = random.Random(3)
    for look in (LEAF, LEAF2):
        bm = bmesh.new()
        for _ in range(420):
            r, t = math.sqrt(dice.random()) * 0.9, dice.random() * TAU
            h = 0.02 + 0.22 * dice.random() * (1 - r * 0.7)
            at = Vector((math.cos(t) * r, h, math.sin(t) * r))
            a = Vector((dice.random() - 0.5, 0.3, dice.random() - 0.5)).normalized()
            b = a.cross(Vector((dice.random() - 0.5, 1, dice.random() - 0.5))).normalized()
            s = dice.uniform(0.02, 0.05)
            v = [bm.verts.new(at + a * x * s + b * y * s) for x, y in ((0, -1), (0.6, 0), (0, 1.2), (-0.6, 0))]
            bm.faces.new(v)
            bm.faces.new([bm.verts.new(p.co - a.cross(b) * 0.0005) for p in v][::-1])
        k.take(bm, look)
    return k


def solarpanel():
    k = Kit("solarpanel")
    for q in range(6):
        for r in range(4):
            k.box((0.62, 0.03, 0.6), (-1.6 + q * 0.64, 1.5 + (r - 1.5) * 0.31, (r - 1.5) * -0.54), SOLAR, 0.006, (0.52, 0, 0), segments=1)
    k.box((3.95, 0.05, 2.5), (0, 1.465, 0.02), STEEL, 0.01, (0.52, 0, 0))
    for x in (1.2, -1.2):
        k.tube([(x, 0, 0), (x, 1.45, 0)], 0.05, STEEL, 8)
        k.turn([(0.3, 0), (0.28, 0.06), (0.06, 0.1)], (x, 0, 0), STEEL, around=16)
    return k


def crater():
    """A crater of radius one: a raised, broken rim falling away into a bowl."""
    k = Kit("crater", 60)
    n = 40
    dust = finish("#6f727b", 1.0, weave="stone")
    rows = []
    for r, y in ((1.7, -0.02), (1.4, 0.03), (1.15, 0.12), (1.0, 0.17), (0.88, 0.1), (0.7, -0.0), (0.45, -0.0), (0.02, 0.012)):
        rows.append([(math.cos(a / n * TAU) * r * (1 + 0.05 * math.sin(a * 0.9) + 0.03 * math.sin(a * 2.3)), max(-0.02 if r > 1.6 else 0.004, y * (1 + 0.35 * math.sin(a * 0.7 + r * 3) + 0.25 * math.sin(a * 1.9))), math.sin(a / n * TAU) * r * (1 + 0.05 * math.sin(a * 0.9))) for a in range(n)])
    k.skin(rows, dust, out=(0, -9, 0))
    for q in range(16):
        t = q * 2.399
        s = 0.03 + 0.05 * ((q * 7) % 5) / 5
        k.ball((s * 2, s * 1.4, s * 1.7), (math.cos(t) * (1.0 + 0.25 * ((q * 3) % 4) / 4), 0.1, math.sin(t) * (1.0 + 0.25 * ((q * 3) % 4) / 4)), dust, (q, q, 0), 7)
    return k


MAKERS = {f.__name__: f for f in (shrub, trailpost, trailstep, forecourt, polesign, shack, coinsign, parasol, photobooth, ticketbooth, jet, controltower, hangar, terminal, checkin, windsock, bigstage, drums, keys, pew, detector, gateposts, dog, dogtail, shuttle, minirocket, rover, moondome, solarpanel, crater)}
MAKERS |= {"rock-a": lambda: rock("rock-a", 1.3, 0.72), "rock-b": lambda: rock("rock-b", 4.1, 0.55)}


def hausleaf():
    """One of the great leaves over Haus De Savage's roof, eight and a half metres long: cupped, wavy-edged, its veins alight."""
    k = Kit("hausleaf", 60)
    n, m = 22, 8
    wide = lambda t: 2.7 * math.sin(math.pi * min(1, t * 1.02)) ** 0.75 * (1 - 0.35 * t) + 0.02
    def at(t, s):
        w = wide(t) * (1 - 0.13 * abs(math.sin(t * 15)) * abs(s) ** 3)
        return (s * w, 0.55 * math.sin(t * 2.6) + 0.5 * abs(s) ** 1.6 * (0.4 + t) + 0.07 * math.sin(t * 26 + abs(s) * 3) * abs(s), -4.25 + t * 8.5)
    rows = [[at(q / n, s / m) for s in range(-m, m + 1)] for q in range(n + 1)]
    look = finish("#ffffff", 0.35, 0.0, paint=1, glow=0.22, weave="leaf")
    k.skin(rows, look, closed=False, out=(0, -30, 0))
    k.skin([[(x, y - 0.03, z) for x, y, z in row] for row in rows], look, closed=False, out=(0, 30, 0))
    vein = finish("#ffe08a", 0.3, glow=1.1)
    lift = lambda p: (p[0], p[1] - 0.01, p[2])
    k.tube([lift(at(q / n, 0)) for q in range(n + 1)], 0.085, vein, 6)
    for q in range(2, 19, 2):
        for s in (-1, 1):
            k.tube([lift(at(min(1, q / n + f * 0.13), s * f * 0.9)) for f in (0, 0.12, 0.25, 0.37, 0.5, 0.62, 0.75, 0.87, 1)], 0.055, vein, 4)
    return k


MAKERS |= {"hausleaf": hausleaf}
