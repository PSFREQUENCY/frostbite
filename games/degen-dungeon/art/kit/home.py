"""What a home has in it. Every thing stands on the floor at its middle, its front to +z."""
import math

from forge import BLACK, CHROME, GLASS, GLOSS, STEEL, Kit, finish

TAU = math.tau
PAINTED = lambda weave, rough=0.8: finish("#ffffff", rough, paint=1, weave=weave)
OAK = finish("#b98a58", 0.5, weave="wood")
WALNUT = finish("#6b4429", 0.45, weave="wood")
WHITE = finish("#f0eee9", 0.4)
LINEN = finish("#efeae0", 0.9, weave="cloth")
CREAM = finish("#d9cdb8", 0.9, weave="cloth")
BRASS = finish("#c99a4a", 0.25, 1.0)
MARBLE = finish("#e9e7e4", 0.18, weave="stone")
CARD = finish("#b98a5a", 0.85, weave="stone")
TAPE = finish("#d9b98a", 0.35)
SCREEN = finish("#2a6fd6", 0.1, glow=0.9)
LEAF = finish("#3f7a3a", 0.55, weave="leaf")
LEAF2 = finish("#5c9a4c", 0.55, weave="leaf")
SOIL = finish("#3a2a20", 0.95, weave="stone")
GLOW = finish("#ffe3b0", 0.6, glow=1.3)
CLAY = finish("#b5694a", 0.8, weave="stone")
CLEAR = finish("#bfe0ea", 0.05, 0.1, glass=1)


def mix(a, b, t):
    return a + (b - a) * t


def leaf(k, foot, way, long, wide, look, droop=0.5):
    """A blade with a fold down its middle, bending over as it goes out."""
    a = math.atan2(way[0], way[1])
    rings = []
    for q in range(7):
        t = q / 6
        w = wide * math.sin(min(1, t * 1.05 + 0.06) * math.pi) ** 0.8
        out, up = long * t * math.cos(droop * t), long * (way[2] * t - droop * t * t * 0.7)
        cx, cz = foot[0] + math.sin(a) * out, foot[2] + math.cos(a) * out
        rings.append([(cx + math.cos(a) * w * s, foot[1] + up + 0.22 * w * abs(s) + (0.003 if s == 0 else 0), cz - math.sin(a) * w * s) for s in (-1, 0, 1)] + [(cx, foot[1] + up - 0.006, cz)])
    k.skin(rings, look, caps=(True, True))


def sofa():
    k = Kit("sofa")
    c = PAINTED("cloth", 0.9)
    k.box((2.5, 0.22, 0.92), (0, 0.29, 0.0), c, 0.05)
    for x in (0.72, -0.72, 0):
        if x == 0:
            continue
        k.cushion((1.0 if abs(x) < 0.6 else 1.02, 0.24, 0.78), (x * 0.72, 0.5, 0.08), c, puff=0.18, piping=c)
        k.cushion((1.0, 0.56, 0.24), (x * 0.72, 0.76, -0.28), c, rot=(-0.2 - math.pi / 2 + math.pi / 2, 0, 0), puff=0.25)
    k.box((2.5, 0.66, 0.2), (0, 0.56, -0.4), c, 0.08, rot=(-0.08, 0, 0))
    k.box((0.24, 0.5, 0.92), (1.15, 0.47, 0.0), c, 0.09, mirror=True)
    k.cushion((0.46, 0.44, 0.16), (0.78, 0.78, 0.0), finish("#d9a441", 0.9, weave="cloth"), rot=(-0.35, -0.25, 0.1), puff=0.6)
    k.cushion((0.46, 0.44, 0.16), (-0.8, 0.78, 0.0), LINEN, rot=(-0.35, 0.3, -0.12), puff=0.6)
    k.skin([[(mix(-0.35, 0.12, t), y, z) for y, z in ((0.42, 0.51), (0.63, 0.49), (0.66, 0.3), (0.655, -0.05), (0.92, -0.2), (1.0, -0.42), (0.85, -0.53), (0.84, -0.54), (0.99, -0.41), (0.9, -0.19), (0.64, -0.04), (0.645, 0.3), (0.615, 0.48), (0.42, 0.5))] for t in (0, 0.2, 0.4, 0.6, 0.8, 1)], finish("#c9d3cf", 0.95, weave="rug"), caps=(True, True))
    for x in (1.1, -1.1):
        for z in (0.36, -0.36):
            k.post(0.022, 0.19, (x, 0.095, z), WALNUT, around=10, top=0.03)
    return k


def rug():
    k = Kit("rug")
    k.box((3.4, 0.024, 2.5), (0, 0.012, 0), PAINTED("rug", 0.95), 0.01)
    k.box((3.14, 0.004, 2.24), (0, 0.025, 0), finish("#efe4cf", 0.95, weave="rug"), 0.001, segments=1)
    k.box((3.04, 0.004, 2.14), (0, 0.027, 0), PAINTED("rug", 0.95), 0.001, segments=1)
    for x in range(5):
        for z in range(3):
            k.box((0.36, 0.004, 0.36), (-1.2 + x * 0.6, 0.029, -0.68 + z * 0.68), finish("#efe4cf", 0.95, weave="rug"), 0.001, rot=(0, math.pi / 4, 0), segments=1)
            k.box((0.18, 0.004, 0.18), (-1.2 + x * 0.6, 0.031, -0.68 + z * 0.68), finish("#23405c", 0.95, weave="rug"), 0.001, rot=(0, math.pi / 4, 0), segments=1)
    for q in range(60):
        k.box((0.05, 0.008, 0.012), (1.72, 0.008, -1.2 + q * 2.4 / 59), LINEN, 0.0, mirror=True)
    return k


def coffeetable():
    k = Kit("coffeetable")
    k.box((1.15, 0.045, 0.62), (0, 0.4, 0), WALNUT, 0.018)
    k.box((1.0, 0.03, 0.5), (0, 0.17, 0), WALNUT, 0.012)
    for x in (0.5, -0.5):
        for z in (0.24, -0.24):
            k.tube([(x, 0.39, z), (x * 1.06, 0, z * 1.1)], [0.022, 0.014], WALNUT, 10)
    k.box((0.3, 0.03, 0.22), (-0.28, 0.44, 0.05), finish("#8a2f3c", 0.5), 0.006, rot=(0, 0.2, 0))
    k.box((0.28, 0.026, 0.2), (-0.27, 0.468, 0.05), finish("#e8e2d2", 0.5), 0.006, rot=(0, -0.1, 0))
    k.turn([(0, 0), (0.036, 0), (0.042, 0.09), (0.038, 0.09), (0.033, 0.01), (0, 0.01)], (0.18, 0.423, 0.12), WHITE, around=18)
    k.turn([(0, 0), (0.05, 0.0), (0.12, 0.05), (0.13, 0.075), (0.122, 0.075), (0.1, 0.045), (0, 0.02)], (0.34, 0.423, -0.08), CLAY, around=24)
    for a in range(4):
        k.ball((0.07, 0.065, 0.07), (0.34 + math.sin(a * 1.6) * 0.045, 0.48 + (a == 3) * 0.03, -0.08 + math.cos(a * 1.6) * 0.045), finish("#d9622b" if a % 2 else "#e3b23c", 0.45, weave="leather"), around=12)
    return k


def tv():
    k = Kit("tv")
    k.box((1.9, 1.08, 0.035), (0, 1.55, 0.05), GLOSS, 0.01)
    k.box((1.87, 1.05, 0.004), (0, 1.555, 0.07), finish("#0b0e14", 0.06, 0.3), 0.0)
    k.box((2.3, 0.4, 0.42), (0, 0.36, 0.22), OAK, 0.012)
    for x in (-0.76, 0, 0.76):
        k.box((0.72, 0.34, 0.02), (x, 0.36, 0.435), finish("#cfa36d", 0.5, weave="wood"), 0.006)
        k.box((0.14, 0.012, 0.018), (x, 0.49, 0.452), BRASS, 0.004)
    for x in (1.05, -1.05):
        for z in (0.08, 0.36):
            k.post(0.016, 0.16, (x, 0.08, z), BLACK, around=10)
    k.box((1.0, 0.07, 0.1), (0, 0.6, 0.24), finish("#1a1b1f", 0.95, weave="cloth"), 0.03)
    k.box((0.3, 0.05, 0.2), (0.75, 0.585, 0.22), GLOSS, 0.01)
    k.turn([(0, 0), (0.05, 0), (0.07, 0.09), (0.045, 0.17), (0.05, 0.2), (0.04, 0.2), (0.035, 0.17), (0, 0.16)], (-0.82, 0.56, 0.22), finish("#3a6d73", 0.25), around=20)
    return k


def kitchen():
    k = Kit("kitchen")
    door = PAINTED(None, 0.45)
    k.box((2.6, 0.8, 0.58), (0, 0.49, 0.0), WHITE, 0.006)
    k.box((2.56, 0.1, 0.5), (0, 0.05, -0.02), BLACK, 0.0)
    k.box((2.64, 0.04, 0.66), (0, 0.91, 0.02), MARBLE, 0.01)
    for q in range(4):
        x = -0.975 + q * 0.65
        if q == 1:
            k.box((0.61, 0.74, 0.03), (x, 0.49, 0.3), STEEL, 0.008)
            k.box((0.5, 0.36, 0.01), (x, 0.44, 0.317), GLASS, 0.01)
            k.tube([(x - 0.24, 0.71, 0.35), (x + 0.24, 0.71, 0.35)], 0.011, CHROME, 8)
            for d in range(4):
                k.turn([(0, 0), (0.02, 0), (0.017, 0.02), (0, 0.022)], (x - 0.2 + d * 0.13, 0.8, 0.316), BLACK, (math.pi / 2, 0, 0), 12)
            k.box((0.58, 0.008, 0.5), (x, 0.934, 0.02), GLOSS, 0.003)
            for a, b in ((-0.14, -0.1), (0.14, -0.1), (-0.14, 0.13), (0.14, 0.13)):
                k.turn([(0.05, 0), (0.085, 0), (0.085, 0.003), (0.05, 0.003)], (x + a, 0.938, 0.02 + b), finish("#5a1c14", 0.4, glow=0.25), around=24)
            continue
        k.box((0.61, 0.17, 0.022), (x, 0.79, 0.3), door, 0.006)
        k.box((0.61, 0.56, 0.022), (x, 0.4, 0.3), door, 0.006)
        k.box((0.16, 0.012, 0.02), (x, 0.79, 0.322), BRASS, 0.004)
        k.box((0.012, 0.16, 0.02), (x + 0.24, 0.56, 0.322), BRASS, 0.004)
    # sink and tap, splashback, wall cupboards, hood
    k.box((0.56, 0.012, 0.4), (0.33, 0.932, 0.02), STEEL, 0.004)
    k.box((0.48, 0.01, 0.32), (0.33, 0.938, 0.02), finish("#4a4f55", 0.35, 0.8), 0.002)
    k.tube([(0.33, 0.93, -0.2), (0.33, 1.2, -0.2), (0.33, 1.28, -0.12), (0.33, 1.24, -0.02), (0.33, 1.18, 0.0)], 0.013, BRASS, 10, curve=5)
    k.box((2.6, 0.6, 0.012), (0, 1.23, -0.285), finish("#e6ebe6", 0.2), 0.0)
    for r in range(5):
        k.box((2.6, 0.004, 0.004), (0, 1.0 + r * 0.115, -0.278), finish("#b9bdb7", 0.8), 0)
    for q in range(18):
        k.box((0.004, 0.6, 0.004), (-1.28 + q * 0.15, 1.23, -0.278), finish("#b9bdb7", 0.8), 0)
    for x in (-0.975, 0.325, 0.975):
        k.box((0.64, 0.7, 0.34), (x, 1.92, -0.12), door, 0.008)
        k.box((0.012, 0.16, 0.02), (x + 0.26, 1.68, 0.06), BRASS, 0.004)
        k.box((0.004, 0.68, 0.01), (x, 1.92, 0.05), BLACK, 0)
    k.box((0.6, 0.1, 0.42), (-0.325, 1.6, -0.08), STEEL, 0.02)
    k.box((0.3, 0.62, 0.26), (-0.325, 1.96, -0.15), STEEL, 0.01)
    # on the top: a board, a kettle, jars
    k.box((0.3, 0.42, 0.022), (0.86, 1.13, -0.24), OAK, 0.01, rot=(-0.12, 0, 0))
    k.turn([(0, 0), (0.09, 0), (0.1, 0.05), (0.075, 0.15), (0.03, 0.18), (0, 0.19)], (-0.48, 0.942, -0.08), finish("#d8574a", 0.2), around=22)
    k.tube([(-0.55, 1.06, -0.08), (-0.52, 1.2, -0.08), (-0.44, 1.2, -0.08), (-0.41, 1.06, -0.08)], 0.009, BLACK, 7, curve=4)
    for q, c in enumerate(("#e8dcc0", "#b98a58", "#7b4a2e")):
        k.turn([(0, 0), (0.045, 0), (0.05, 0.02), (0.05, 0.11), (0.04, 0.13), (0, 0.13)], (1.1 - q * 0.11 + 0.02, 0.93, 0.0), finish(c, 0.2), around=16)
        k.turn([(0, 0), (0.044, 0), (0.044, 0.02), (0, 0.025)], (1.12 - q * 0.11, 1.06, 0.0), OAK, around=16)
    return k


def fridge():
    k = Kit("fridge")
    k.box((0.86, 1.9, 0.68), (0, 0.98, -0.03), finish("#8f959b", 0.35, 0.85, weave="brushed"), 0.02)
    k.box((0.42, 1.18, 0.07), (0.218, 1.32, 0.345), STEEL, 0.018, mirror=True)
    k.box((0.856, 0.32, 0.07), (0, 0.54, 0.345), STEEL, 0.018)
    k.box((0.856, 0.3, 0.07), (0, 0.21, 0.345), STEEL, 0.018)
    k.tube([(0.035, 0.9, 0.42), (0.035, 1.7, 0.42)], 0.012, CHROME, 8, mirror=True)
    for y in (0.66, 0.33):
        k.tube([(-0.32, y, 0.42), (0.32, y, 0.42)], 0.012, CHROME, 8)
    k.box((0.2, 0.34, 0.01), (-0.24, 1.42, 0.382), GLOSS, 0.01)
    k.box((0.12, 0.03, 0.004), (-0.24, 1.53, 0.389), finish("#7fd8ff", 0.3, glow=1.2), 0.0)
    for x, y, c in ((0.14, 1.6, "#ff7a5c"), (0.26, 1.52, "#ffd166"), (0.2, 1.42, "#5beac6")):
        k.box((0.09, 0.09, 0.003), (x, y, 0.382), finish(c, 0.8), 0, rot=(0, 0, (x * 7) % 0.4 - 0.2))
    return k


def desk():
    k = Kit("desk")
    k.box((1.6, 0.04, 0.74), (0, 0.74, 0), WALNUT, 0.012)
    k.box((0.42, 0.5, 0.6), (0.52, 0.47, -0.02), WALNUT, 0.01)
    for q in range(3):
        k.box((0.39, 0.15, 0.02), (0.52, 0.3 + q * 0.165, 0.29), finish("#80553a", 0.45, weave="wood"), 0.006)
        k.box((0.1, 0.012, 0.018), (0.52, 0.3 + q * 0.165, 0.308), BRASS, 0.004)
    for x, z in ((-0.74, 0.3), (-0.74, -0.3), (0.72, 0.3), (0.72, -0.3)):
        k.box((0.04, 0.72, 0.04), (x, 0.36, z), BLACK, 0.006)
    # the laptop (its screen is drawn by the page), lamp, mug, books
    k.box((0.48, 0.016, 0.32), (0, 0.77, 0.06), STEEL, 0.007)
    k.box((0.42, 0.002, 0.15), (0, 0.779, 0.02), BLACK, 0)
    k.box((0.14, 0.002, 0.08), (0, 0.779, 0.16), finish("#7d838a", 0.4, 0.6), 0)
    k.box((0.48, 0.32, 0.01), (0, 0.93, -0.12), STEEL, 0.005, rot=(-0.12, 0, 0))
    k.turn([(0, 0), (0.09, 0), (0.09, 0.015), (0.02, 0.025), (0, 0.025)], (-0.58, 0.76, -0.18), BLACK, around=22)
    k.tube([(-0.58, 0.78, -0.18), (-0.62, 1.08, -0.22), (-0.42, 1.28, -0.08)], 0.01, BLACK, 7)
    k.turn([(0.02, 0.1), (0.035, 0.1), (0.1, 0), (0.095, 0), (0.03, 0.09)], (-0.4, 1.2, -0.06), BLACK, (0.35, 0, 0.35), 20)
    k.ball((0.06, 0.06, 0.06), (-0.4, 1.21, -0.05), GLOW, around=12)
    k.turn([(0, 0), (0.038, 0), (0.042, 0.095), (0.037, 0.095), (0.034, 0.01), (0, 0.01)], (0.4, 0.76, 0.16), finish("#2f6f57", 0.3), around=18)
    for q, c in enumerate(("#8a2f3c", "#23405c", "#d9a441")):
        k.box((0.03, 0.22, 0.16), (0.58 + q * 0.034, 0.87, -0.22), finish(c, 0.6, weave="cloth"), 0.004)
    return k


def deskchair():
    k = Kit("deskchair")
    c = PAINTED("cloth", 0.9)
    k.cushion((0.5, 0.12, 0.5), (0, 0.5, 0), c, puff=0.15, piping=BLACK)
    k.skin([[(x, 0.62 + t * 0.52, -0.23 - 0.05 * math.sin(t * math.pi) + 0.05 * (abs(x) / 0.22) ** 2 + d) for x, d in ((-0.23, 0), (-0.12, -0.03), (0, -0.04), (0.12, -0.03), (0.23, 0), (0.22, 0.035), (0.12, 0.02), (0, 0.01), (-0.12, 0.02), (-0.22, 0.035))] for t in (0, 0.1, 0.35, 0.65, 0.9, 1)], c, caps=(True, True))
    k.box((0.07, 0.3, 0.02), (0, 0.6, -0.29), BLACK, 0.008)
    k.post(0.028, 0.36, (0, 0.27, 0), CHROME, around=14)
    for a in range(5):
        t = a / 5 * TAU
        k.tube([(0, 0.11, 0), (math.sin(t) * 0.29, 0.07, math.cos(t) * 0.29)], [0.028, 0.016], BLACK, 8)
        k.ball((0.06, 0.06, 0.03), (math.sin(t) * 0.29, 0.03, math.cos(t) * 0.29), GLOSS, (0, t, 0), 12)
    k.tube([(0.26, 0.52, 0.02), (0.3, 0.56, 0.02), (0.3, 0.72, -0.02)], 0.014, BLACK, 8, mirror=True)
    k.box((0.07, 0.03, 0.26), (0.3, 0.73, 0.0), BLACK, 0.012, mirror=True)
    return k


def plant(name="plant", tall=1.0):
    k = Kit(name)
    k.turn([(0, 0), (0.17, 0), (0.24, 0.34), (0.25, 0.36), (0.25, 0.4), (0.225, 0.4), (0.215, 0.35), (0, 0.34)], (0, 0, 0), PAINTED("stone", 0.7), around=28)
    k.turn([(0, 0.355), (0.215, 0.35)], (0, 0, 0), SOIL, around=20)
    for q in range(15):
        a = q * 2.399
        up = 0.5 + (q / 15) * 0.75 * tall
        reach = 0.12 + 0.16 * (1 - q / 15)
        tip = (math.sin(a) * reach, 0.36 + up, math.cos(a) * reach)
        k.tube([(math.sin(a) * 0.03, 0.34, math.cos(a) * 0.03), (math.sin(a) * reach * 0.45, 0.36 + up * 0.6, math.cos(a) * reach * 0.45), tip], [0.012, 0.007], finish("#4c7a35", 0.6), 5, curve=3)
        leaf(k, tip, (math.sin(a), math.cos(a), 0.15), 0.42, 0.13, LEAF if q % 3 else LEAF2, 0.6)
    return k


def bed():
    k = Kit("bed")
    k.box((1.9, 0.26, 2.2), (0, 0.24, 0), WALNUT, 0.02)
    k.cushion((1.82, 0.32, 2.12), (0, 0.48, 0.02), LINEN, puff=0.06, piping=WHITE)
    k.box((2.0, 0.95, 0.11), (0, 0.66, -1.12), PAINTED("cloth", 0.9), 0.05)
    for x in (-0.66, -0.22, 0.22, 0.66):
        k.cushion((0.45, 0.62, 0.12), (x, 0.82, -1.045), PAINTED("cloth", 0.9), rot=(0, 0, 0), puff=0.5)
    # the duvet, turned back at the pillows and hanging at the sides
    rows, cols = 16, 14
    rings = []
    for i in range(rows + 1):
        t = i / rows
        z = mix(-0.42, 1.13, t)
        ring = []
        for j in range(cols + 1):
            s = -1 + 2 * j / cols
            x = s * 1.07
            fold = 0.018 * math.sin(s * 9 + t * 5) + 0.014 * math.sin(t * 17 + s * 4)
            drop = max(0, (abs(x) - 0.86) / 0.21)
            y = 0.7 + fold + 0.03 * (1 - s * s) - 0.34 * drop ** 1.3
            foot_ = max(0, (t - 0.93) / 0.07)
            ring.append((x - math.copysign(0.1 * drop ** 2, x), y - 0.34 * foot_ ** 1.4, z - 0.02 * foot_))
        rings.append(ring)
    k.skin(rings, PAINTED("cloth", 0.92), closed=False, out=(0, 0, 0))
    k.box((1.78, 0.06, 0.34), (0, 0.745, -0.36), LINEN, 0.028)
    for x in (-0.44, 0.44):
        k.cushion((0.74, 0.46, 0.22), (x, 0.8, -0.82), WHITE | {"w": 2, "r": 0.9}, rot=(-1.0, 0, 0), puff=0.5)
        k.cushion((0.66, 0.42, 0.18), (x * 0.96, 0.84, -0.64), CREAM, rot=(-1.0, 0, 0), puff=0.5)
    k.skin([[(x * 1.012, y + 0.016, z) for x, y, z in ring] for ring in rings[11:15]], finish("#c98a4b", 0.95, weave="rug"), closed=False, out=(0, 0, 0))
    for x in (1.28, -1.28):
        k.box((0.46, 0.44, 0.4), (x, 0.32, -0.88), WALNUT, 0.012)
        k.box((0.42, 0.17, 0.02), (x, 0.42, -0.67), finish("#80553a", 0.45, weave="wood"), 0.006)
        k.box((0.42, 0.17, 0.02), (x, 0.22, -0.67), finish("#80553a", 0.45, weave="wood"), 0.006)
        k.turn([(0, 0), (0.07, 0), (0.08, 0.06), (0.03, 0.16), (0, 0.17)], (x, 0.54, -0.9), CLAY, around=20)
        k.turn([(0.09, 0), (0.15, 0), (0.1, 0.18), (0.095, 0.18), (0.145, 0.004)], (x, 0.74, -0.9), GLOW, around=24)
    return k


def floorlamp():
    k = Kit("floorlamp")
    k.turn([(0, 0), (0.16, 0), (0.16, 0.02), (0.02, 0.035), (0, 0.035)], (0, 0, 0), BLACK, around=26)
    k.tube([(0, 0.03, 0), (0, 1.45, 0)], 0.011, BRASS, 8)
    k.turn([(0.12, 0), (0.21, 0), (0.15, 0.27), (0.145, 0.27), (0.205, 0.005)], (0, 1.4, 0), GLOW, around=28)
    return k


def shelf():
    k = Kit("shelf")
    k.box((0.03, 1.9, 0.32), (0.58, 0.95, 0), OAK, 0.005, mirror=True)
    k.box((1.16, 1.88, 0.012), (0, 0.95, -0.152), finish("#a67a4c", 0.6, weave="wood"), 0)
    seed = 1
    for r in range(6):
        y = 0.06 + r * 0.365
        k.box((1.16, 0.026, 0.31), (0, y, 0), OAK, 0.004)
        if r == 5:
            break
        x = -0.52
        while x < 0.46:
            seed = (seed * 16807) % 2147483647
            v = seed / 2147483647
            if v < 0.12:
                k.turn([(0, 0), (0.05, 0), (0.075, 0.07), (0.04, 0.15), (0.045, 0.18), (0, 0.18)], (x + 0.08, y + 0.013, 0.0), finish(("#3a6d73", "#d9a441", "#e6e1d6")[seed % 3], 0.3), around=16)
                x += 0.19
                continue
            w, h = 0.022 + v * 0.03, 0.2 + ((seed >> 5) % 100) / 100 * 0.09
            k.box((w, h, 0.2), (x + w / 2, y + 0.013 + h / 2, 0.02), finish(("#8a2f3c", "#23405c", "#d9a441", "#2f6f57", "#e8e2d2", "#5a4a6a", "#c96f3b")[seed % 7], 0.65, weave="cloth"), 0.003, segments=1)
            x += w + 0.003
    return k


def picture():
    k = Kit("picture")
    k.box((1.0, 0.72, 0.03), (0, 0, 0.015), BLACK, 0.006)
    k.box((0.94, 0.66, 0.004), (0, 0, 0.031), finish("#efeae0", 0.8), 0)
    for x, y, w, h, c in ((-0.18, 0.05, 0.36, 0.36, "#d8574a"), (0.12, -0.08, 0.44, 0.24, "#23405c"), (0.2, 0.14, 0.2, 0.2, "#e3b23c"), (-0.26, -0.16, 0.2, 0.12, "#5c9a8c")):
        k.box((w, h, 0.003), (x, y, 0.034), finish(c, 0.8, weave="cloth"), 0)
    return k


def pile():
    """Put out on the pavement: the mattress on its side, the fridge, boxes, the lamp, a plant and a rolled rug."""
    k = Kit("pile")
    k.cushion((2.0, 0.28, 1.6), (-1.9, 0.82, 0), LINEN, rot=(1.45, 0, 0), puff=0.08, piping=WHITE)
    k.box((0.86, 1.9, 0.72), (-0.35, 0.95, 0), STEEL, 0.03)
    k.tube([(-0.38, 0.95, 0.38), (-0.38, 1.6, 0.38)], 0.012, CHROME, 8)
    k.box((0.004, 1.2, 0.01), (-0.35, 1.28, 0.36), BLACK, 0)
    for x, y, z, w, h, d, r in ((0.75, 0.26, -0.18, 0.72, 0.52, 0.56, 0.1), (0.82, 0.24, 0.5, 0.62, 0.48, 0.5, -0.25), (0.78, 0.73, -0.12, 0.56, 0.42, 0.48, -0.12), (1.5, 0.21, 0.1, 0.5, 0.42, 0.5, 0.4)):
        k.box((w, h, d), (x, y, z), CARD, 0.008, rot=(0, r, 0))
        k.box((w + 0.002, 0.004, 0.06), (x, y + h / 2 + 0.001, z), TAPE, 0, rot=(0, r, 0))
        k.box((0.06, h * 0.34, d + 0.004), (x, y + h * 0.33, z), TAPE, 0, rot=(0, r, 0))
    k.turn([(0, 0), (0.15, 0), (0.15, 0.02), (0, 0.03)], (2.1, 0, 0), BLACK, around=22)
    k.tube([(2.1, 0.02, 0), (2.1, 1.4, 0)], 0.012, BRASS, 8)
    k.turn([(0.12, 0), (0.2, 0), (0.14, 0.25), (0.135, 0.25), (0.195, 0.005)], (2.1, 1.36, 0), GLOW, around=24)
    k.tube([(1.3, 0.1, 0.62), (2.5, 0.1, 0.5)], 0.1, finish("#a33a3a", 0.95, weave="rug"), 14)
    return k


def patio():
    k = Kit("patio")
    for q in range(17):
        k.box((3.5, 0.03, 0.145), (0, 0.145, -1.24 + q * 0.155), finish(("#a5774a", "#99693f", "#ad8053")[q % 3], 0.6, weave="wood"), 0.005, segments=1)
    k.box((3.46, 0.13, 2.6), (0, 0.065, 0), finish("#5f4229", 0.8, weave="wood"), 0.01)
    k.turn([(0, 0), (0.38, 0), (0.38, 0.025), (0, 0.025)], (0, 0.86, 0), OAK, around=32)
    k.post(0.03, 0.7, (0, 0.52, 0), BLACK, around=12)
    k.turn([(0, 0), (0.24, 0), (0.24, 0.02), (0, 0.04)], (0, 0.16, 0), BLACK, around=24)
    for x in (0.98, -0.98):
        s = 1 if x > 0 else -1
        k.cushion((0.5, 0.1, 0.5), (x, 0.56, 0), PAINTED("cloth", 0.9), puff=0.15, piping=WHITE)
        k.cushion((0.1, 0.46, 0.5), (x + s * 0.24, 0.82, 0), PAINTED("cloth", 0.9), rot=(0, 0, -s * 0.14), puff=0.1)
        for z in (0.27, -0.27):
            k.tube([(x - s * 0.25, 0.16, z), (x - s * 0.25, 0.76, z), (x + s * 0.28, 0.78, z), (x + s * 0.34, 0.16, z)], 0.017, OAK, 8, curve=3)
        k.box((0.52, 0.03, 0.52), (x, 0.49, 0), OAK, 0.008)
    k.post(0.024, 2.5, (0, 1.4, 0), OAK, around=12)
    seg, rows_ = 8, 5
    panes = []
    for r in range(rows_ + 1):
        t = r / rows_
        panes.append([(math.sin(a / 48 * TAU) * 1.55 * t * (1 - 0.05 * abs(math.sin(a / 48 * TAU * seg / 2))), 2.92 - 0.62 * t ** 1.5 - 0.05 * t * abs(math.sin(a / 48 * TAU * seg / 2)), math.cos(a / 48 * TAU) * 1.55 * t * (1 - 0.05 * abs(math.sin(a / 48 * TAU * seg / 2)))) for a in range(48)])
    k.skin(panes[1:], lambda r, c: PAINTED("cloth", 0.9) if (c // 6) % 2 else LINEN, out=(0, 0, 0))
    k.skin([[(x, y - 0.012, z) for x, y, z in ring] for ring in panes[1:]], lambda r, c: CREAM, out=(0, 9, 0))
    k.turn([(0, 0), (0.33, -0.05), (0.31, -0.07), (0, -0.03)], (0, 2.94, 0), LINEN, around=24)
    k.ball((0.06, 0.1, 0.06), (0, 2.98, 0), OAK, around=10)
    k.tube([(-1.7, 2.7, 1.2), (-0.85, 2.45, 1.2), (0, 2.6, 1.2), (0.85, 2.45, 1.2), (1.7, 2.7, 1.2)], 0.007, BLACK, 4, curve=5)
    for q in range(9):
        x = -1.6 + q * 0.4
        y = 2.7 - 0.24 * (1 - (abs(abs(x) - 0.85) / 0.85) ** 2) if abs(x) < 1.7 else 2.7
        k.ball((0.075, 0.1, 0.075), (x, y - 0.06, 1.2), GLOW, around=10)
    for x in (1.7, -1.7):
        k.post(0.025, 2.7, (x, 1.35, 1.2), OAK, around=10)
    for x in (1.45, -1.45):
        k.turn([(0, 0), (0.13, 0), (0.18, 0.28), (0.165, 0.28), (0, 0.25)], (x, 0.16, -1.0), CLAY, around=20)
        for q in range(9):
            a = q * 2.399
            leaf(k, (x + math.sin(a) * 0.05, 0.42, -1.0 + math.cos(a) * 0.05), (math.sin(a), math.cos(a), 1.1), 0.42, 0.06, LEAF if q % 2 else LEAF2, 0.9)
    return k


def balcony():
    k = Kit("balcony")
    k.box((5.2, 0.18, 1.5), (0, 0, 0.7), finish("#c9c5bd", 0.8, weave="stone"), 0.02)
    for q in range(3):
        k.box((1.66, 0.9, 0.016), (-1.72 + q * 1.72, 0.6, 1.4), CLEAR, 0.004)
    k.box((0.016, 0.9, 1.3), (2.54, 0.6, 0.72), CLEAR, 0.004, mirror=True)
    k.tube([(-2.54, 1.08, 0.05), (-2.54, 1.08, 1.4), (2.54, 1.08, 1.4), (2.54, 1.08, 0.05)], 0.024, STEEL, 10)
    for x in (-2.54, -0.86, 0.86, 2.54):
        k.post(0.02, 1.0, (x, 0.58, 1.4), STEEL, around=10)
    k.box((2.3, 2.2, 0.06), (0, 1.2, -0.01), WALNUT, 0.01)
    k.box((1.04, 2.0, 0.03), (0.54, 1.18, 0.025), finish("#ffdca6", 0.2, glow=0.9), 0.005, mirror=True)
    k.box((0.06, 2.1, 0.05), (0, 1.18, 0.035), WALNUT, 0.006)
    for x in (1.9, -1.9):
        k.box((0.9, 0.3, 0.3), (x, 0.24, 1.15), finish("#4a4f55", 0.7, weave="stone"), 0.02)
        for q in range(16):
            a = q * 2.399
            leaf(k, (x - 0.38 + (q % 8) * 0.11, 0.38, 1.15), (math.sin(a), math.cos(a), 1.3), 0.4, 0.05, LEAF if q % 3 else LEAF2, 1.0)
        for q in range(5):
            k.ball((0.07, 0.06, 0.07), (x - 0.34 + q * 0.17, 0.62 + (q % 2) * 0.06, 1.17), finish(("#ff6f91", "#ffd166", "#f4f1ea")[q % 3], 0.8), around=8)
    k.cushion((0.5, 0.1, 0.5), (1.3, 0.5, 0.55), LINEN, puff=0.2)
    for dx in (0.22, -0.22):
        for dz in (0.22, -0.22):
            k.tube([(1.3 + dx * 0.9, 0.46, 0.55 + dz * 0.9), (1.3 + dx * 1.15, 0.09, 0.55 + dz * 1.15)], 0.013, BLACK, 7)
    return k


def penthouse():
    """The glass room on the roof, lit, with its deck and rail."""
    k = Kit("penthouse")
    k.box((10.8, 0.14, 11.8), (0, 0.07, 0), finish("#a5774a", 0.65, weave="wood"), 0.01)
    k.box((6.5, 0.24, 6.5), (0, 3.18, 0), WHITE, 0.05)
    k.box((6.1, 0.03, 6.1), (0, 3.04, 0), OAK, 0)
    for x in (-3, -1, 1, 3):
        for z in (-3, 3):
            k.box((0.1, 2.95, 0.1), (x, 1.6, z), BLACK, 0.01)
            k.box((0.1, 2.95, 0.1), (z, 1.6, x), BLACK, 0.01)
    for q in range(3):
        for z in (-3, 3):
            k.box((1.9, 2.9, 0.02), (-2 + q * 2, 1.6, z), CLEAR, 0)
            k.box((0.02, 2.9, 1.9), (z, 1.6, -2 + q * 2), CLEAR, 0)
    k.box((2.4, 0.42, 0.9), (0, 0.36, -1.6), LINEN, 0.08)
    k.box((2.4, 0.5, 0.24), (0, 0.72, -1.95), LINEN, 0.08)
    k.box((1.2, 0.05, 0.7), (0, 0.42, -0.4), WALNUT, 0.015)
    k.box((0.9, 0.24, 0.5), (0, 0.26, -0.4), BLACK, 0.02)
    for x in (-1.6, 0, 1.6):
        k.turn([(0, 0.24), (0.12, 0.2), (0.17, 0.02), (0.16, 0), (0, 0.02)], (x, 2.45, 0.3), GLOW, around=20)
        k.tube([(x, 2.68, 0.3), (x, 3.05, 0.3)], 0.006, BLACK, 4)
    for q in range(6):
        x = -4.5 + q * 1.8
        k.box((1.72, 0.95, 0.016), (x, 0.65, 5.8), CLEAR, 0)
        k.post(0.022, 1.05, (x - 0.9, 0.66, 5.8), STEEL, around=8)
    k.tube([(-5.4, 1.17, 5.8), (5.4, 1.17, 5.8)], 0.026, STEEL, 8)
    return k


def telescope():
    k = Kit("telescope")
    for a in range(3):
        t = a / 3 * TAU
        k.tube([(0, 0.98, 0), (math.sin(t) * 0.42, 0, math.cos(t) * 0.42)], [0.02, 0.012], WALNUT, 8)
    k.post(0.05, 0.12, (0, 1.02, 0), BRASS, around=14)
    tilt = 0.6
    way = (0, math.sin(tilt), math.cos(tilt))
    at = lambda d: (0, 1.16 + way[1] * d, way[2] * d)
    k.tube([at(-0.35), at(0.55)], 0.062, finish("#24364f", 0.25, 0.4), 20)
    k.tube([at(0.52), at(0.68)], 0.075, BRASS, 20)
    k.tube([at(-0.35), at(-0.5)], [0.04, 0.026], BRASS, 14)
    k.tube([(0.07, 1.26, -0.05), (0.07, 1.42, 0.18)], 0.016, BRASS, 8)
    return k


MAKERS = {"sofa": sofa, "rug": rug, "coffeetable": coffeetable, "tv": tv, "kitchen": kitchen, "fridge": fridge, "desk": desk, "deskchair": deskchair, "plant": plant, "bed": bed, "floorlamp": floorlamp, "shelf": shelf, "picture": picture, "pile": pile, "patio": patio, "balcony": balcony, "penthouse": penthouse, "telescope": telescope}
