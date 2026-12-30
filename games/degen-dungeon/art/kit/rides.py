"""Everything ridden: the cars (`cars.py`), and the bikes, boards, big rig, yacht, helicopter and hover car made here. +z is ahead."""
import math

import bmesh

from cars import CABIN, CARS, SEDAN, block, car, mix, wheel
from forge import AMBER, BLACK, CHROME, GLASS, GLOSS, LAMP, PAINT, RUBBER, STEEL, TAIL, Kit, carve, finish, shut

LEATHER = finish("#1d1b1c", 0.5, weave="leather")
BROWN = finish("#6a4128", 0.5, weave="leather")
TEAK = finish("#a9713f", 0.45, weave="wood")
WHITE = finish("#f3f1ec", 0.2, 0.05)
CYAN = finish("#4fe6ff", 0.2, glow=1.6)
TAU = math.tau


def hoop(kit, y, z, r, tyre, spokes=0, x=0.0, rim=CHROME):
    """A narrow wheel standing along z: tyre, rim, spokes and hub, all turning about its axle."""
    axle = [round(y, 3), round(z, 3), round(r, 3)]
    on = lambda look: {**look, "a": axle}
    ring = lambda rr: [(x, y + rr * math.sin(k / 28 * TAU), z + rr * math.cos(k / 28 * TAU)) for k in range(28)]
    kit.tube(ring(r - tyre), tyre, on(RUBBER), 8, closed=True)
    kit.tube(ring(r - tyre * 2.1), tyre * 0.55, on(rim), 6, closed=True)
    kit.post(tyre * 0.9, tyre * 4, (x, y, z), on(STEEL), (0, 0, math.pi / 2), 12)
    for k in range(spokes):
        a, b = k / spokes * TAU, (k + (1.5 if k % 2 else -1.5)) / spokes * TAU
        s = tyre * 1.4 * (1 if k % 2 else -1)
        kit.tube([(x + s, y + tyre * math.sin(a), z + tyre * math.cos(a)), (x, y + (r - tyre * 2) * math.sin(b), z + (r - tyre * 2) * math.cos(b))], 0.0016 if tyre < 0.03 else 0.004, on(CHROME), 3)


def bike():
    k = Kit("bike")
    for z in (0.53, -0.5):
        hoop(k, 0.345, z, 0.345, 0.018, 20)
    bb, seat, head = (0, 0.29, -0.06), (0, 0.8, -0.24), (0, 0.86, 0.34)
    lug = (0, 0.7, 0.385)
    k.tube([bb, lug], 0.021, PAINT, 10)
    k.tube([(0, 0.76, -0.225), head], 0.017, PAINT, 10)
    k.tube([bb, seat], 0.018, PAINT, 10)
    k.tube([(0, 0.92, 0.32), (0, 0.66, 0.4)], 0.023, PAINT, 12)
    for x in (0.055, -0.055):
        k.tube([(x * 0.4, 0.29, -0.07), (x, 0.345, -0.5)], 0.01, PAINT, 6)
        k.tube([(x * 0.4, 0.74, -0.215), (x, 0.345, -0.5)], 0.008, PAINT, 6)
        k.tube([(x * 0.7, 0.66, 0.4), (x, 0.5, 0.46), (x, 0.345, 0.53)], 0.012, PAINT, 8, curve=4)
    k.box((0.13, 0.03, 0.04), (0, 0.665, 0.4), PAINT, 0.01)
    k.tube([seat, (0, 0.9, -0.265)], 0.012, STEEL, 8)
    k.skin([[(math.cos(a / 14 * TAU) * w, 0.92 + h * max(0, math.sin(a / 14 * TAU)) - 0.02 * max(0, -math.sin(a / 14 * TAU)), z) for a in range(14)] for z, w, h in ((-0.4, 0.03, 0.012), (-0.38, 0.075, 0.03), (-0.31, 0.078, 0.035), (-0.24, 0.045, 0.028), (-0.14, 0.022, 0.022), (-0.11, 0.01, 0.01))], BROWN, caps=(True, True))
    k.tube([(0, 0.92, 0.32), (0, 0.98, 0.31)], 0.012, STEEL, 8)
    k.tube([(0.31, 1.0, 0.18), (0.27, 1.0, 0.3), (0.1, 0.985, 0.33), (-0.1, 0.985, 0.33), (-0.27, 1.0, 0.3), (-0.31, 1.0, 0.18)], 0.011, CHROME, 8, curve=5)
    k.tube([(0.315, 1.0, 0.165), (0.29, 1.0, 0.27)], 0.016, BROWN, 10, mirror=True)
    k.tube([(0.29, 0.985, 0.32), (0.3, 0.97, 0.24)], 0.005, STEEL, 5, mirror=True)
    # The chain, and the crank that turns with it as the bike goes (`a`: about its own axle, once every five and a half metres).
    crank = lambda look: {**look, "a": [0.29, -0.06, 0.88]}
    k.turn([(0, -0.004), (0.085, -0.004), (0.09, 0), (0.085, 0.004), (0, 0.004)], (0.045, 0.29, -0.06), crank(STEEL), (0, 0, math.pi / 2), 28)
    k.tube([(0.05, 0.29 + 0.085, -0.06), (0.05, 0.345 + 0.036, -0.5)], 0.004, BLACK, 4)
    k.tube([(0.05, 0.29 - 0.085, -0.06), (0.05, 0.345 - 0.036, -0.5)], 0.004, BLACK, 4)
    for s in (1, -1):
        k.tube([(s * 0.06, 0.29, -0.06), (s * 0.075, 0.29 - s * 0.165, -0.06)], 0.009, crank(STEEL), 6)
        k.box((0.09, 0.03, 0.05), (s * 0.13, 0.29 - s * 0.165, -0.06), crank(BLACK), 0.012)
    k.turn([(0, 0), (0.03, 0), (0.034, 0.05), (0, 0.055)], (0, 0.93, 0.36), GLOSS, (math.pi / 2, 0, 0), 14)
    k.turn([(0, 0), (0.028, 0), (0.026, 0.008), (0, 0.01)], (0, 0.93, 0.414), LAMP, (math.pi / 2, 0, 0), 14)
    k.box((0.03, 0.04, 0.015), (0, 0.78, -0.27), TAIL, 0.005)
    return k


def moto():
    k = Kit("moto")
    hoop(k, 0.33, 0.74, 0.33, 0.062, 0, rim=GLOSS)
    hoop(k, 0.33, -0.7, 0.33, 0.085, 0, rim=GLOSS)
    for z in (0.74, -0.7):
        axle = [0.33, z, 0.33]
        for a in range(6):
            t = a / 6 * TAU
            k.tube([(0, 0.33, z), (0, 0.33 + 0.2 * math.sin(t), z + 0.2 * math.cos(t))], [0.03, 0.017], {**GLOSS, "a": axle}, 6)
        k.turn([(0.07, -0.004), (0.15, -0.004), (0.15, 0.004), (0.07, 0.004), (0.07, -0.004)], (0.085, 0.33, z), {**STEEL, "a": axle}, (0, 0, math.pi / 2), 28, mirror=True)
    k.tube([(0.1, 0.33, 0.74), (0.1, 0.72, 0.56), (0.1, 1.0, 0.44)], [0.034, 0.03, 0.024], CHROME, 10, mirror=True)
    k.box((0.27, 0.04, 0.09), (0, 0.98, 0.45), GLOSS, 0.014, rot=(-0.4, 0, 0))
    k.skin([[(w * math.sin(a / 8 * math.pi - math.pi / 2), 0.33 + r * math.sin(t), 0.74 + r * math.cos(t)) for a in range(9)] for t, w, r in [(0.35 + q * 0.33, 0.085, 0.36 + 0.015 * math.sin(q)) for q in range(8)]], PAINT, closed=False, out=(0, 0.33, 0.74))
    # tank, tail and side panels
    def egg(z0, z1, spec, look):
        rings = []
        for t, w, y, h in spec:
            z = mix(z0, z1, t)
            rings.append([(math.copysign(abs(math.cos(a / 18 * TAU)) ** 0.8, math.cos(a / 18 * TAU)) * w, y + math.copysign(abs(math.sin(a / 18 * TAU)) ** 0.85, math.sin(a / 18 * TAU)) * h, z) for a in range(18)])
        k.skin(rings, look, caps=(True, True))
    egg(-0.16, 0.42, [(0, 0.09, 0.9, 0.06), (0.06, 0.12, 0.92, 0.09), (0.35, 0.165, 0.96, 0.125), (0.7, 0.18, 0.97, 0.13), (0.93, 0.13, 0.95, 0.1), (1, 0.07, 0.93, 0.06)], PAINT)
    egg(-0.98, -0.3, [(0, 0.03, 1.04, 0.02), (0.1, 0.08, 1.02, 0.045), (0.5, 0.12, 0.95, 0.07), (1, 0.12, 0.88, 0.08)], PAINT)
    k.cushion((0.29, 0.11, 0.42), (0, 0.945, -0.32), LEATHER, rot=(0.05, 0, 0), puff=0.2)
    k.cushion((0.24, 0.1, 0.34), (0, 1.03, -0.68), LEATHER, rot=(0.16, 0, 0), puff=0.2)
    k.box((0.012, 0.03, 0.14), (0.183, 0.99, 0.18), CHROME, 0.004, mirror=True)
    k.turn([(0, 0), (0.035, 0), (0.035, 0.012), (0, 0.014)], (0, 1.095, 0.16), CHROME, around=16)
    # engine: two finned pots over a case, pipes down one side
    k.box((0.3, 0.26, 0.42), (0, 0.45, -0.02), finish("#2a2c30", 0.45, 0.8), 0.06)
    for x in (1,):
        k.turn([(0, 0), (0.1, 0), (0.11, 0.02), (0.1, 0.05), (0.05, 0.06), (0, 0.06)], (0.14, 0.45, -0.02), CHROME, (0, 0, -math.pi / 2), 24, mirror=True)
    for z, lean in ((0.12, 0.45), (-0.12, -0.4)):
        for f in range(8):
            y = 0.6 + f * 0.026
            k.box((0.2, 0.012, 0.17), (0, y, z + math.sin(lean) * (y - 0.56)), STEEL, 0.004, rot=(lean, 0, 0), segments=1)
        k.box((0.13, 0.24, 0.11), (0, 0.69, z + math.sin(lean) * 0.13), finish("#3a3d42", 0.5, 0.7), 0.02, rot=(lean, 0, 0))
    k.tube([(0.09, 0.66, 0.24), (0.15, 0.56, 0.36), (0.17, 0.33, 0.28), (0.18, 0.27, 0), (0.19, 0.28, -0.35)], 0.026, CHROME, 10, curve=5)
    k.tube([(0.19, 0.28, -0.35), (0.2, 0.33, -0.95)], [0.045, 0.055], CHROME, 14)
    k.tube([(0.09, 0.62, -0.2), (0.17, 0.5, -0.24), (0.19, 0.38, -0.4)], 0.026, CHROME, 10, curve=5)
    k.tube([(0.19, 0.38, -0.4), (0.2, 0.43, -0.95)], [0.045, 0.055], CHROME, 14)
    k.tube([(0.11, 0.42, -0.2), (0.12, 0.33, -0.7)], 0.03, GLOSS, 8, mirror=True)
    k.tube([(0.12, 0.42, -0.5), (0.11, 0.88, -0.62)], 0.032, CHROME, 10, mirror=True)
    k.tube([(0, 0.92, 0.4), (0, 0.55, 0.3), (0, 0.32, 0.18), (0, 0.3, -0.2), (0, 0.6, -0.34), (0, 0.88, -0.36)], 0.028, GLOSS, 8, curve=4)
    k.tube([(0.13, 0.3, -0.06), (0.31, 0.31, -0.06)], 0.014, CHROME, 8, mirror=True)
    k.tube([(0.23, 0.31, -0.06), (0.315, 0.31, -0.06)], 0.02, RUBBER, 10, mirror=True)
    # bars, clocks, mirrors, lamps
    k.tube([(0.4, 1.12, 0.22), (0.3, 1.14, 0.32), (0.12, 1.07, 0.42), (-0.12, 1.07, 0.42), (-0.3, 1.14, 0.32), (-0.4, 1.12, 0.22)], 0.013, CHROME, 8, curve=5)
    k.tube([(0.41, 1.118, 0.205), (0.33, 1.137, 0.3)], 0.021, RUBBER, 10, mirror=True)
    k.tube([(0.31, 1.15, 0.33), (0.38, 1.27, 0.32)], 0.006, CHROME, 5, mirror=True)
    k.box((0.13, 0.075, 0.02), (0.39, 1.3, 0.32), GLOSS, 0.008, mirror=True)
    k.turn([(0, -0.09), (0.05, -0.085), (0.095, -0.02), (0.1, 0.03), (0.092, 0.035), (0, 0.035)], (0, 0.96, 0.6), CHROME, (math.pi / 2, 0, 0), 24)
    k.turn([(0, 0), (0.088, 0), (0.07, 0.014), (0, 0.022)], (0, 0.96, 0.633), LAMP, (math.pi / 2, 0, 0), 24)
    k.turn([(0, 0), (0.045, 0), (0.045, 0.03), (0, 0.032)], (0.06, 1.09, 0.44), CHROME, (-0.6, 0, 0), 18, mirror=True)
    k.box((0.13, 0.045, 0.03), (0, 1.0, -1.0), TAIL, 0.012)
    for z in (0.52, -0.9):
        k.ball((0.05, 0.045, 0.06), (0.17, 0.95, z), AMBER, around=10, mirror=True)
    k.skin([[(w * math.sin(a / 8 * math.pi - math.pi / 2), 0.33 + 0.4 * math.sin(t), -0.7 + 0.4 * math.cos(t)) for a in range(9)] for t, w in [(1.0 + q * 0.3, 0.1) for q in range(7)]], PAINT, closed=False, out=(0, 0.33, -0.7))
    k.box((0.2, 0.13, 0.012), (0, 0.72, -1.05), finish("#f2f4f0", 0.4), 0.004, rot=(0.3, 0, 0))
    return k


def scooter():
    k = Kit("scooter")
    for z in (0.56, -0.52):
        hoop(k, 0.12, z, 0.12, 0.03, 0, rim=BLACK)
        k.turn([(0, -0.02), (0.06, -0.02), (0.06, 0.02), (0, 0.02)], (0, 0.12, z), {**STEEL, "a": [0.12, z, 0.12]}, (0, 0, math.pi / 2), 16)
    k.box((0.2, 0.075, 0.82), (0, 0.17, -0.06), PAINT, 0.03)
    k.box((0.17, 0.006, 0.7), (0, 0.211, -0.06), finish("#22242a", 0.95, weave="stone"), 0.002, segments=1)
    k.tube([(0, 0.18, 0.32), (0, 0.24, 0.42), (0, 0.32, 0.5)], 0.035, PAINT, 10, curve=4)
    k.tube([(0, 0.24, 0.55), (0, 1.12, 0.42)], 0.024, PAINT, 12)
    k.tube([(0.05, 0.12, 0.56), (0.05, 0.27, 0.545)], 0.014, STEEL, 8, mirror=True)
    k.box((0.13, 0.03, 0.06), (0, 0.27, 0.545), STEEL, 0.01)
    k.tube([(-0.27, 1.13, 0.38), (0, 1.14, 0.42), (0.27, 1.13, 0.38)], 0.014, BLACK, 8, curve=5)
    k.tube([(0.16, 1.135, 0.405), (0.275, 1.13, 0.378)], 0.02, RUBBER, 10, mirror=True)
    k.box((0.09, 0.02, 0.07), (0, 1.16, 0.41), GLOSS, 0.008, rot=(0.3, 0, 0))
    k.box((0.05, 0.004, 0.04), (0, 1.172, 0.408), CYAN, 0.001, rot=(0.3, 0, 0), segments=1)
    k.ball((0.05, 0.05, 0.05), (0, 1.03, 0.465), LAMP, around=12)
    k.skin([[(0.05 * math.sin(a / 6 * math.pi - math.pi / 2), 0.12 + 0.15 * math.sin(t), -0.52 + 0.15 * math.cos(t)) for a in range(7)] for t in [0.5 + q * 0.35 for q in range(7)]], BLACK, closed=False, out=(0, 0.12, -0.52))
    k.box((0.05, 0.02, 0.02), (0, 0.24, -0.655), TAIL, 0.006)
    return k


def board():
    k = Kit("board")
    rings = []
    for q in range(25):
        t = q / 24
        z = mix(-0.4, 0.4, t)
        kick = 0.055 * max(0, (abs(z) - 0.24) / 0.16) ** 1.6
        w = 0.1 * max(0.05, 1 - max(0, (abs(z) - 0.27) / 0.131) ** 2) ** 0.5
        ring = []
        for x, y in ((-1, 0.004), (-0.6, -0.001), (0, -0.003), (0.6, -0.001), (1, 0.004), (1, -0.007), (0.6, -0.012), (0, -0.014), (-0.6, -0.012), (-1, -0.007)):
            ring.append((x * w, 0.118 + kick + y, z))
        rings.append(ring)
    k.skin(rings, lambda r, c: finish("#1b1c1f", 0.96, weave="stone") if c < 4 else (TEAK if c in (4, 9) else PAINT), caps=(True, True))
    for z in (0.225, -0.225):
        k.box((0.05, 0.012, 0.08), (0, 0.098, z), STEEL, 0.004)
        k.tube([(-0.085, 0.052, z), (0, 0.068, z), (0.085, 0.052, z)], [0.009, 0.016, 0.009], STEEL, 8, curve=4)
        k.post(0.012, 0.035, (0, 0.082, z), finish("#ffb02e", 0.5), around=10)
        k.turn([(0.006, -0.018), (0.02, -0.018), (0.028, -0.013), (0.0285, 0.013), (0.02, 0.018), (0.006, 0.018)], (0.09, 0.0285, z), finish("#f4ead0", 0.4, axle=[0.0285, z, 0.0285]), (0, 0, math.pi / 2), 16, mirror=True)
    return k


def hover():
    s = dict(CARS["coupe"], size=(4.75, 2.06, 1.28), low=0.3, front=1.5, back=-1.5, rims=None, grille="none", wing=None, pipes=(), flare=0.05, bar=True, round=0.9, nose=0.6, rump=0.8, clad=True, lampbox=True,
             belt=[(-2.37, 0.94), (-1.35, 0.95), (0.3, 0.84), (1.5, 0.8), (2.37, 0.64)], top=[(-2.37, 0.99), (-1.3, 1.0), (0.7, 0.92), (1.5, 0.86), (2.37, 0.7)], cabin=(-1.9, 1.35), roof=(-0.75, 0.0), post=0.045, thick=False)
    k = car("hover", s)
    for z in (1.42, -1.42):
        k.turn([(0.2, 0), (0.33, -0.02), (0.36, 0.05), (0.34, 0.1), (0, 0.1)], (0.68, 0.22, z), GLOSS, around=28, mirror=True)
        k.turn([(0, 0.02), (0.2, 0.02), (0.31, -0.012), (0.2, 0.0), (0, 0.0)], (0.68, 0.225, z), CYAN, around=28, mirror=True)
        for f in range(7):
            a = f / 7 * TAU
            k.box((0.2, 0.01, 0.06), (0.68 + math.sin(a) * 0.12, 0.225, z + math.cos(a) * 0.12), STEEL, 0.003, rot=(0, a + math.pi / 2, 0.4), segments=1, mirror=True)
    k.tube([(1.0, 0.36, -1.7), (1.06, 0.36, 0), (0.98, 0.36, 1.6)], 0.012, CYAN, 6, curve=6, mirror=True)
    k.skin([[(0.02 * s1 + x, y, z) for s1, y, z in ((-1, 0.98, -2.3), (1, 0.98, -2.3), (1, 1.32, -2.42), (-1, 1.32, -2.42))] if False else [(x, 0.95, -2.02), (x, 1.24, -2.36), (x, 1.24, -2.2), (x, 0.95, -1.68)] for x in (0.8, 0.83)], PAINT, caps=(True, True), mirror=True)
    return k


def semi():
    k = Kit("semi")
    grey = finish("#24262b", 0.6, 0.5)
    # frame, tanks, fifth wheel
    k.box((0.14, 0.24, 6.1), (0.42, 0.92, -0.55), grey, 0.02, mirror=True)
    for z in (-0.9, -1.6, -2.4, -3.3):
        k.box((0.8, 0.16, 0.1), (0, 0.92, z), grey, 0.02)
    k.turn([(0, -0.6), (0.3, -0.6), (0.33, -0.55), (0.33, 0.55), (0.3, 0.6), (0, 0.6)], (1.0, 0.78, -0.35), CHROME, (math.pi / 2, 0, 0), 28, mirror=True)
    for z in (-0.7, 0.0):
        k.turn([(0.335, -0.03), (0.35, -0.03), (0.35, 0.03), (0.335, 0.03)], (1.0, 0.78, z), STEEL, (math.pi / 2, 0, 0), 28, mirror=True)
    k.post(0.48, 0.09, (0, 1.12, -2.1), grey, around=28)
    # hood, cab and sleeper from rounded skins
    def shell(spec, look, n=4.2, count=44, caps=(True, True)):
        rings = []
        for z, w, y0, y1 in spec:
            ring = []
            for a in range(count):
                c, s = math.cos(a / count * TAU), math.sin(a / count * TAU)
                q = (abs(c) ** n + abs(s) ** n) ** (-1 / n)
                ring.append((c * q * w, mix(y0, y1, 0.5 + 0.5 * s * q), z))
            rings.append(ring)
        k.skin(rings, look, caps=caps)
    shell([(1.0, 0.98, 0.95, 2.2), (1.4, 0.94, 0.95, 2.14), (2.05, 0.86, 0.95, 2.0), (2.3, 0.8, 0.98, 1.92), (2.36, 0.74, 1.05, 1.85)], PAINT)
    # The cab: hollow, with openings for the split screen, the side windows and the driver's door.
    cab = []
    for z, w, y0, y1 in [(-0.98, 1.16, 1.02, 3.2), (-0.9, 1.22, 0.97, 3.32), (0.0, 1.24, 0.95, 3.4), (0.42, 1.24, 0.95, 3.3), (0.75, 1.2, 0.95, 3.02), (0.86, 1.18, 0.95, 2.9), (0.97, 1.13, 0.95, 2.2), (1.06, 1.06, 0.95, 2.12)]:
        ring = []
        for a in range(44):
            c, s = math.cos(a / 44 * TAU), math.sin(a / 44 * TAU)
            q = (abs(c) ** 7 + abs(s) ** 7) ** (-1 / 7)
            ring.append((c * q * w, mix(y0, y1, 0.5 + 0.5 * s * q), z))
        cab.append(ring)
    bm = bmesh.new()
    grid = [[bm.verts.new(p) for p in ring] for ring in cab]
    for one, other in zip(grid, grid[1:]):
        for a in range(44):
            bm.faces.new((one[a], one[(a + 1) % 44], other[(a + 1) % 44], other[a]))
    bm.faces.new(grid[0][::-1])
    bm.faces.new(grid[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for face in bm.faces:
        face.material_index = k.mark(PAINT)
    k.take(carve(k, shut("cab", bm), [
        (block("room", (-1.12, 1.12), (1.45, 2.93), (-0.8, 0.62)), CABIN),
        block("screen", (0.05, 1.02), (2.18, 2.84), (0.6, 1.2)),
        block("screen", (-1.02, -0.05), (2.18, 2.84), (0.6, 1.2)),
        block("window", (-1.5, -1.0), (2.14, 2.76), (-0.1, 0.66)),
        (block("way", (1.0, 1.5), (1.45, 2.78), (-0.12, 0.76)), CABIN),
        block("bunk", (1.0, 1.5), (2.2, 2.7), (-0.75, -0.35)),
        block("bunk", (-1.5, -1.0), (2.2, 2.7), (-0.75, -0.35)),
    ], BLACK), None)
    for x in (1, -1):
        k.box((0.98, 0.72, 0.03), (x * 0.52, 2.5, 0.925), GLASS, 0.02, rot=(-0.22, x * 0.06, 0))
    k.box((0.05, 0.72, 0.04), (0, 2.5, 0.94), GLOSS, 0.01, rot=(-0.22, 0, 0))
    k.box((2.2, 0.05, 0.34), (0, 2.93, 1.0), PAINT, 0.02, rot=(0.35, 0, 0))
    k.box((0.03, 0.62, 0.78), (-1.225, 2.45, 0.28), GLASS, 0.05)
    k.box((0.02, 0.5, 0.4), (1.24, 2.45, -0.55), GLASS, 0.05, mirror=True)
    # face
    k.box((1.16, 0.98, 0.07), (0, 1.42, 2.37), CHROME, 0.04)
    k.box((1.06, 0.88, 0.05), (0, 1.42, 2.395), finish("#0a0b0c", 0.9), 0.02)
    for q in range(15):
        k.box((0.022, 0.87, 0.03), (mix(-0.49, 0.49, q / 14), 1.42, 2.42), CHROME, 0.006, segments=1)
    k.box((2.36, 0.36, 0.16), (0, 0.72, 2.4), CHROME, 0.06)
    k.box((0.34, 0.2, 0.2), (0.86, 1.36, 2.2), CHROME, 0.06, mirror=True)
    k.box((0.27, 0.14, 0.03), (0.86, 1.36, 2.31), LAMP, 0.03, mirror=True)
    k.box((0.36, 0.1, 0.016), (0, 0.72, 2.49), finish("#f2f4f0", 0.4), 0.004)
    for q in range(5):
        k.box((0.13, 0.06, 0.08), (mix(-0.75, 0.75, q / 4), 3.33, 0.5), AMBER, 0.02)
    # fenders and wheels
    for z0, r in ((1.55, 0.6),):
        k.skin([[(x, 0.52 + rr * math.sin(t), z0 + rr * math.cos(t)) for x, rr in ((0.72, r), (0.8, r + 0.03), (1.2, r + 0.03), (1.26, r - 0.03), (1.26, r - 0.07), (0.72, r - 0.04))] for t in [q / 14 * math.pi - 0.05 for q in range(15)]], PAINT, caps=(True, True), mirror=True)
    wheel(k, 1.06, 0.52, 1.55, 0.52, 0.32, "steel")
    for z in (-1.75, -2.85):
        wheel(k, 0.94, 0.52, z, 0.52, 0.56, "steel")
    k.box((0.6, 0.62, 0.02), (0.94, 0.55, -3.5), RUBBER, 0.005, mirror=True)
    k.box((0.2, 0.1, 0.05), (0.6, 0.95, -3.62), TAIL, 0.02, mirror=True)
    # stacks, mirrors, steps, horns
    k.tube([(1.05, 1.1, -1.12), (1.05, 3.5, -1.12), (1.05, 3.85, -1.2)], 0.085, CHROME, 18, curve=5, mirror=True)
    k.tube([(1.05, 1.5, -1.12), (1.05, 2.7, -1.12)], 0.12, STEEL, 18, mirror=True)
    k.tube([(1.2, 2.85, 0.86), (1.5, 2.8, 0.95), (1.5, 2.05, 0.95), (1.2, 2.0, 0.9)], 0.014, CHROME, 6, mirror=True)
    k.box((0.2, 0.42, 0.06), (1.5, 2.42, 0.95), CHROME, 0.02, mirror=True)
    k.tube([(0.55 + math.cos(a / 18 * TAU) * 0.23, 2.2 + math.sin(a / 18 * TAU) * 0.16, 0.5 - math.sin(a / 18 * TAU) * 0.16) for a in range(18)], 0.017, BLACK, 6, closed=True)
    k.box((2.1, 0.3, 0.3), (0, 2.02, 0.68), CABIN, 0.08)
    k.box((0.34, 0.05, 0.6), (1.1, 0.62, 0.3), STEEL, 0.012, mirror=True)
    k.tube([(0.35, 3.42, -0.2), (0.35, 3.45, 0.35)], [0.02, 0.06], CHROME, 12, mirror=True)
    for x in (0.55, -0.55):
        k.box((0.56, 0.18, 0.55), (x, 1.72, 0.1), LEATHER, 0.06)
        k.box((0.54, 0.72, 0.16), (x, 2.1, -0.2), LEATHER, 0.06, rot=(-0.15, 0, 0))
    k.part = "door"
    k.box((0.07, 0.72, 0.9), (1.225, 1.8, 0.32), PAINT, 0.03)
    k.box((0.03, 0.62, 0.8), (1.225, 2.45, 0.3), GLASS, 0.04)
    k.box((0.05, 0.05, 0.9), (1.22, 2.77, 0.32), PAINT, 0.02)
    k.box((0.05, 0.66, 0.05), (1.222, 2.45, -0.1), PAINT, 0.02)
    k.box((0.03, 0.035, 0.18), (1.27, 1.98, 0.02), CHROME, 0.01)
    k.part = ""
    return k


def boat():
    k = Kit("boat")
    def hull(y, z):
        t = (z + 3.1) / 6.4
        w = 1.22 * min(1, (1 - max(0, (t - 0.45) / 0.55) ** 2.3) ** 0.75 if t < 1 else 0) * (0.93 + 0.07 * min(1, t * 4))
        return w
    rings = []
    count = 11
    for q in range(27):
        t = q / 26
        z = mix(-3.1, 3.3, t)
        w = max(0.012, hull(0, z))
        sheer = 0.98 + 0.34 * t ** 2.4
        keel = -0.28 + 0.62 * max(0, (t - 0.72) / 0.28) ** 1.8
        half = [(0, keel), (w * 0.42, keel + 0.12), (w * 0.8, keel + 0.32), (w * 0.93, mix(keel + 0.36, sheer, 0.35)), (w * 0.98, mix(keel + 0.36, sheer, 0.7)), (w, sheer - 0.04), (w * 0.995, sheer), (max(0, w - 0.1), sheer), (max(0, w - 0.12), sheer - 0.03)]
        rings.append([(x, y, z) for x, y in half] + [(-x, y, z) for x, y in half[::-1][:-1]])
    n = len(rings[0])
    navy = finish("#17284a", 0.12, 0.1)
    gold = finish("#d8b066", 0.2, 0.9)
    k.skin(rings, lambda r, c: (navy if min(c, n - 1 - c) < 3 else (gold if min(c, n - 1 - c) == 5 else (TEAK if min(c, n - 1 - c) >= 6 else WHITE))), closed=False, caps=(True, False), out=(0, 3, 0))
    deck = [[(x * max(0.0, hull(0, z) - 0.1), 0.94 + 0.34 * ((z + 3.1) / 6.4) ** 2.4 if z > 0.7 else 0.5, z) for x in (-1, -0.5, 0, 0.5, 1)] for z in [mix(-3.05, 3.2, q / 24) for q in range(25)]]
    k.skin(deck, TEAK, closed=False, out=(0, -5, 0))
    k.box((2.15, 0.5, 0.06), (0, 0.76, 0.73), WHITE, 0.02)
    # house with wrapped glass, sunpad, seats
    def ring(z0, z1, w, y, n_=3.4, count_=36):
        out = []
        for a in range(count_):
            c, s = math.cos(a / count_ * TAU), math.sin(a / count_ * TAU)
            q = (abs(c) ** n_ + abs(s) ** n_) ** (-1 / n_)
            out.append((c * q * w, y, mix(z0, z1, 0.5 + 0.5 * s * q)))
        return out
    k.skin([ring(-0.55, 2.1, 0.82, 0.9), ring(-0.55, 1.95, 0.8, 1.15), ring(-0.52, 1.55, 0.75, 1.5), ring(-0.5, 1.4, 0.72, 1.56), ring(-0.6, 1.5, 0.8, 1.6), ring(-0.6, 1.45, 0.78, 1.66)], lambda r, c: GLASS if r == 1 else WHITE, caps=(False, True))
    k.cushion((1.5, 0.16, 0.9), (0, 1.12, 2.35), finish("#f1e8d6", 0.7, weave="cloth"), rot=(-0.06, 0, 0), puff=0.1)
    k.box((1.9, 0.36, 0.55), (0, 0.66, -2.55), WHITE, 0.05)
    k.cushion((1.8, 0.15, 0.52), (0, 0.9, -2.5), finish("#f1e8d6", 0.7, weave="cloth"), puff=0.1)
    k.cushion((1.8, 0.42, 0.14), (0, 1.1, -2.82), finish("#f1e8d6", 0.7, weave="cloth"), puff=0.1)
    k.box((0.7, 0.75, 0.4), (0.3, 0.86, -0.85), WHITE, 0.06)
    kr = [(0.3 + math.cos(a / 18 * TAU) * 0.2, 1.3 + math.sin(a / 18 * TAU) * 0.17, -1.08 - math.sin(a / 18 * TAU) * 0.1) for a in range(18)]
    k.tube(kr, 0.014, CHROME, 6, closed=True)
    k.box((0.36, 0.02, 0.2), (0.3, 1.25, -0.92), CYAN, 0.006, rot=(0.6, 0, 0), segments=1)
    # rails, mast, props, fenders
    rail = [(hull(0, z) - 0.06, 1.55 + 0.16 * ((z + 0.4) / 3.6) ** 2, z) for z in [mix(0.2, 3.1, q / 8) for q in range(9)]]
    k.tube(rail, 0.015, CHROME, 6, curve=3, mirror=True)
    for x, y, z in rail[::2]:
        k.tube([(x, y, z), (x + 0.02, 0.96 + 0.34 * ((z + 3.1) / 6.4) ** 2.4, z)], 0.011, CHROME, 5, mirror=True)
    k.tube([(0.55, 1.64, -0.45), (0.4, 2.3, -0.75), (0, 2.42, -0.78)], 0.03, WHITE, 8, curve=4, mirror=True)
    k.ball((0.44, 0.17, 0.44), (0, 2.52, -0.78), WHITE, around=20)
    k.tube([(0, 2.6, -0.78), (0, 3.3, -0.85)], 0.008, CHROME, 5)
    for z in (-1.8, -0.2):
        k.turn([(0, -0.26), (0.07, -0.22), (0.085, 0), (0.07, 0.22), (0.02, 0.26), (0, 0.26)], (1.27, 0.55, z), finish("#1d2f55", 0.4), around=12, mirror=True)
    k.box((0.3, 0.5, 0.36), (0.45, 0.35, -3.3), GLOSS, 0.1, mirror=True)
    k.ball((0.07, 0.07, 0.05), (0, 1.33, 3.22), LAMP, around=10)
    return k


def heli():
    k = Kit("heli")
    spec = [(1.95, 0.02, 1.15, 0.02), (1.85, 0.3, 1.13, 0.26), (1.55, 0.6, 1.16, 0.5), (1.05, 0.82, 1.26, 0.7), (0.4, 0.9, 1.36, 0.8), (-0.35, 0.86, 1.4, 0.78), (-1.0, 0.62, 1.5, 0.6), (-1.5, 0.36, 1.62, 0.38), (-1.9, 0.22, 1.7, 0.24), (-3.2, 0.15, 1.8, 0.16), (-4.4, 0.1, 1.9, 0.1)]
    n = 32
    rings = [[(math.cos(a / n * TAU) * w, y + math.sin(a / n * TAU) * h, z) for a in range(n)] for z, w, y, h in spec]
    # between the rings, smoothed
    fine = []
    for (a, b) in zip(rings, rings[1:]):
        for t in (0, 0.5):
            fine.append([tuple(mix(p[i], q[i], t) for i in range(3)) for p, q in zip(a, b)])
    fine.append(rings[-1])
    def look(r, c):
        up = math.sin((c + 0.5) / n * TAU)
        side = abs(math.cos((c + 0.5) / n * TAU))
        z = sum(fine[r][0][2:3]) if r >= 0 else 0
        if r < 0:
            return PAINT
        if z > 0.75 and up > -0.35 and side > 0.12 and up < 0.97:
            return GLASS
        if -0.75 < z <= 0.6 and 0.0 < up < 0.72:
            return GLASS
        return PAINT if up > -0.55 else finish("#e9e6df", 0.25, 0.1)
    k.skin(fine, look, caps=(True, True))
    k.box((0.012, 1.0, 0.012), (0.87, 1.2, 0.62), BLACK, 0.002, segments=1, mirror=True)
    k.box((0.03, 0.03, 0.16), (0.9, 1.12, 0.45), CHROME, 0.01, mirror=True)
    # tail: fin, plane, rotor guard
    k.skin([[(x, 1.95, -3.85), (x, 2.75, -4.55), (x, 2.75, -4.85), (x, 1.85, -4.5)] for x in (-0.03, 0.03)], PAINT, caps=(True, True))
    k.skin([[(x, 1.85, -4.0), (x, 1.35, -4.5), (x, 1.35, -4.7), (x, 1.82, -4.45)] for x in (-0.025, 0.025)], PAINT, caps=(True, True))
    k.box((1.3, 0.04, 0.32), (0, 1.86, -3.5), PAINT, 0.015)
    k.tube([(0.1, 1.95, -4.35), (0.22, 1.95, -4.35)], 0.03, STEEL, 8)
    for a in range(4):
        t = a / 4 * TAU + 0.3
        k.box((0.015, 0.42, 0.07), (0.22, 1.95 + math.cos(t) * 0.23, -4.35 + math.sin(t) * 0.23), BLACK, 0.005, rot=(t, 0, 0), segments=1)
    # engine cowl, mast, skids
    k.cushion((0.9, 0.5, 1.7), (0, 2.22, -0.55), PAINT, puff=0.2)
    k.tube([(0.22, 2.25, -1.3), (0.26, 2.3, -1.6)], 0.09, STEEL, 14, mirror=True)
    k.post(0.06, 0.6, (0, 2.55, -0.25), STEEL, around=14)
    k.tube([(0.85, 0.06, 1.7), (0.85, 0.02, 1.4), (0.85, 0.02, -1.2), (0.85, 0.05, -1.5)], 0.035, CHROME, 8, curve=3, mirror=True)
    for z in (0.75, -0.65):
        k.tube([(0.85, 0.03, z), (0.72, 0.42, z), (0.42, 0.72, z), (0, 0.78, z)], 0.032, CHROME, 8, curve=4, mirror=True)
    for x in (0.4, -0.4):
        k.box((0.5, 0.14, 0.5), (x, 0.95, 0.55), LEATHER, 0.05)
        k.box((0.48, 0.66, 0.13), (x, 1.3, 0.28), LEATHER, 0.05, rot=(-0.15, 0, 0))
    k.box((1.1, 0.3, 0.3), (0, 1.0, 1.2), BLACK, 0.08)
    k.ball((0.14, 0.12, 0.12), (0, 0.72, 1.45), LAMP, around=12)
    k.ball((0.07, 0.07, 0.07), (0.88, 1.3, -0.35), TAIL, around=8, mirror=True)
    k.part = "rotor"
    k.post(0.13, 0.16, (0, 2.86, -0.25), GLOSS, around=16)
    for a in range(4):
        t = a / 4 * TAU
        k.box((0.2, 0.022, 3.5), (math.sin(t) * 1.85, 2.88, -0.25 + math.cos(t) * 1.85), BLACK, 0.008, rot=(0, t, 0.06), segments=1)
        k.box((0.08, 0.06, 0.3), (math.sin(t) * 0.22, 2.88, -0.25 + math.cos(t) * 0.22), STEEL, 0.015, rot=(0, t, 0))
    k.part = ""
    return k


MAKERS = {"bike": bike, "board": board, "boat": boat, "heli": heli, "hover": hover, "moto": moto, "scooter": scooter, "semi": semi}
for name, spec in CARS.items():
    MAKERS[name] = lambda n=name, s=spec: car(n, s)
    MAKERS[f"{name}-far"] = lambda n=name, s=spec: car(f"{n}-far", s, far=True)
