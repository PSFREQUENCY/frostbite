"""What the landmarks have in them, and what stands at their doors."""
import math

from forge import BLACK, CHROME, GLOSS, STEEL, TAIL, Kit, finish
from home import BRASS, CLEAR, CREAM, GLOW, LINEN, MARBLE, OAK, WALNUT, WHITE, mix
from shops import GOODS, LEATHER, LIT, PAINTED
from street import CYAN, IRON

TAU = math.tau


def vending():
    """A tall machine with a lit picture and a slot, for art nobody asked for."""
    k = Kit("vending")
    k.box((1.0, 1.95, 0.8), (0, 1.0, 0), GLOSS, 0.06)
    k.box((1.02, 0.12, 0.82), (0, 0.06, 0), IRON, 0.02)
    k.box((0.86, 1.12, 0.03), (0, 1.32, 0.4), GLOSS, 0.02)
    k.box((0.78, 1.04, 0.01), (0, 1.32, 0.418), LIT, 0)
    # The picture: a round face in a frame, over a skyline of bars.
    k.turn([(0, 0), (0.24, 0), (0.22, 0.03), (0, 0.05)], (0, 1.42, 0.424), finish("#ffd166", 0.3, 0.6, glow=0.4), (math.pi / 2, 0, 0), 30)
    for x in (0.08, -0.08):
        k.box((0.05, 0.05, 0.02), (x, 1.47, 0.475), BLACK, 0.004)
    k.box((0.16, 0.025, 0.02), (0, 1.35, 0.475), BLACK, 0.004)
    for q in range(6):
        k.box((0.07, 0.06 + 0.05 * ((q * 5) % 4), 0.01), (-0.27 + q * 0.108, 0.92 + 0.025 * ((q * 5) % 4), 0.428), WHITE, 0.002)
    k.box((0.84, 0.16, 0.02), (0, 2.0 - 0.09, 0.405), finish("#fff3d6", 0.4, glow=1.2), 0.004)
    k.box((0.5, 0.2, 0.03), (0, 0.45, 0.4), BLACK, 0.02)
    k.box((0.44, 0.03, 0.04), (0, 0.56, 0.42), CHROME, 0.01)
    k.box((0.14, 0.2, 0.03), (0.32, 0.68, 0.405), STEEL, 0.01)
    for r in range(3):
        for q in range(2):
            k.ball((0.03, 0.03, 0.02), (0.3 + q * 0.045, 0.73 - r * 0.045, 0.424), CYAN, around=8)
    k.tube([(-0.5, 0.15, 0.4), (-0.5, 1.92, 0.4), (0.5, 1.92, 0.4), (0.5, 0.15, 0.4)], 0.012, finish("#ffffff", 0.3, paint=1, glow=1.4), 6)
    return k


def bag():
    """A paper shopping bag, by its handles."""
    k = Kit("bag")
    k.skin([[(x * s, y, z * s) for x, z in ((-0.17, -0.07), (0.17, -0.07), (0.17, 0.07), (-0.17, 0.07))] for y, s in ((-0.4, 0.94), (-0.38, 0.97), (-0.06, 1.0), (-0.05, 1.0))], PAINTED | {"r": 0.7}, caps=(True, False))
    k.cushion((0.3, 0.12, 0.11), (0, -0.07, 0), WHITE, puff=0.8, detail=5)
    for z in (0.07, -0.07):
        k.tube([(-0.08, -0.06, z), (-0.06, 0.03, z * 0.4), (0, 0.06, z * 0.2), (0.06, 0.03, z * 0.4), (0.08, -0.06, z)], 0.006, CREAM, 5, curve=3)
    return k


def seat():
    """One cinema seat, tipped down."""
    k = Kit("seat")
    velvet = PAINTED | {"w": 2, "r": 0.9}
    k.cushion((0.54, 0.16, 0.52), (0, 0.46, 0.05), velvet, puff=0.25)
    k.cushion((0.54, 0.16, 0.72), (0, 0.86, -0.26), velvet, rot=(math.pi / 2 - 0.2, 0, 0), puff=0.3)
    k.box((0.07, 0.5, 0.5), (0.32, 0.38, 0), GLOSS, 0.03, mirror=True)
    k.box((0.09, 0.04, 0.46), (0.32, 0.66, 0.02), WALNUT, 0.015, mirror=True)
    k.turn([(0.028, 0), (0.042, 0), (0.042, 0.03), (0.028, 0.03)], (0.32, 0.675, 0.18), BLACK, around=14, mirror=True)
    return k


def booth():
    """A curved velvet booth round a small table, for a club."""
    k = Kit("booth")
    velvet = PAINTED | {"w": 2, "r": 0.85}
    arc = [mix(-2.2, 2.2, q / 26) for q in range(27)]
    at = lambda t, r: (math.sin(t) * r, -math.cos(t) * r)
    def band(profile, look):
        k.skin([[(at(t, r)[0], y, at(t, r)[1]) for r, y in profile] for t in arc], look, caps=(True, True))
    band([(0.75, 0.06), (1.35, 0.06), (1.35, 0.3), (0.75, 0.3)], GLOSS)
    band([(0.72, 0.3), (1.3, 0.3), (1.32, 0.42), (1.2, 0.5), (0.85, 0.5), (0.72, 0.44)], velvet)
    band([(1.22, 0.42), (1.46, 0.42), (1.52, 0.8), (1.5, 1.05), (1.42, 1.1), (1.34, 1.04), (1.28, 0.75)], velvet)
    for t in arc[2:-2:3]:
        x, z = at(t, 1.3)
        k.ball((0.035, 0.035, 0.035), (x, 0.82, z), BRASS, around=8)
    k.turn([(0, 0), (0.42, 0), (0.43, 0.02), (0.42, 0.04), (0, 0.04)], (0, 0.6, 0.1), MARBLE, around=32)
    k.turn([(0, 0), (0.24, 0), (0.05, 0.05), (0.04, 0.6), (0, 0.6)], (0, 0, 0.1), BRASS, around=20)
    k.turn([(0, 0), (0.05, 0), (0.05, 0.07), (0, 0.07)], (0, 0.64, 0.1), GLOW, around=14)
    for x in (0.2, -0.16):
        k.turn([(0, 0), (0.03, 0), (0.006, 0.01), (0.006, 0.08), (0.06, 0.15), (0.055, 0.15), (0, 0.09)], (x, 0.64, 0.2), CLEAR, around=14)
    return k


def djdeck():
    k = Kit("djdeck")
    k.box((4.4, 1.0, 1.2), (0, 0.52, 0), GLOSS, 0.06)
    for q in range(22):
        h = 0.15 + 0.6 * abs(math.sin(q * 1.7))
        k.box((0.13, h, 0.03), (-1.95 + q * 0.186, 0.16 + h / 2, 0.605), LIT, 0.01, segments=1)
    k.box((2.6, 0.12, 0.7), (0, 1.09, 0), finish("#2a2c33", 0.35, 0.6), 0.03)
    for x in (0.8, -0.8):
        k.turn([(0, 0), (0.27, 0), (0.28, 0.015), (0.26, 0.03), (0, 0.03)], (x, 1.15, 0), finish("#131418", 0.25), around=34)
        k.turn([(0, 0), (0.08, 0), (0.08, 0.004), (0, 0.004)], (x, 1.181, 0), LIT, around=20)
        k.tube([(x + 0.32, 1.2, -0.24), (x + 0.3, 1.22, 0.02), (x + 0.16, 1.2, 0.12)], 0.01, CHROME, 6)
    for r in range(3):
        for q in range(4):
            k.turn([(0, 0), (0.022, 0), (0.018, 0.03), (0, 0.032)], (-0.18 + q * 0.12, 1.15, -0.18 + r * 0.14), (CHROME, CYAN)[(q + r) % 2], around=10)
    for s in (1, -1):
        k.box((1.0, 2.3, 0.9), (s * 3.4, 1.17, -0.1), GLOSS, 0.05)
        for y, r in ((0.62, 0.36), (1.42, 0.36), (2.02, 0.15)):
            k.turn([(0, -0.05), (r * 0.3, -0.03), (r * 0.8, 0.02), (r * 0.95, 0.03), (r, 0.0), (r, -0.02)], (s * 3.4, y, 0.37), finish("#2b2d33", 0.6), (math.pi / 2, 0, 0), 28)
            k.tube([(s * 3.4 + math.cos(a / 28 * TAU) * r, y + math.sin(a / 28 * TAU) * r, 0.37) for a in range(28)], 0.012, LIT, 5, closed=True)
    return k


def vrpod():
    """An egg of a chair with a headset on its arm."""
    k = Kit("vrpod")
    n = 26
    def egg(scale, look, out):
        rings = []
        for q in range(15):
            v = q / 14 * math.pi
            rings.append([(math.sin(v) * math.cos(a) * 0.95 * scale, 1.25 - math.cos(v) * 1.15 * scale, -math.sin(v) * math.sin(a) * 0.85 * scale + 0.05) for a in [mix(-0.35, math.pi + 0.35, t / n) for t in range(n + 1)]])
        k.skin(rings, look, closed=False, out=out)
    egg(1.0, finish("#f2f3f5", 0.18, 0.1), (0, 1.25, 0.6))
    egg(0.93, PAINTED | {"w": 2, "r": 0.9}, (0, 1.25, -9))
    k.turn([(0, 0), (0.5, 0), (0.48, 0.06), (0.12, 0.12), (0.1, 0.3), (0, 0.3)], (0, 0, 0), CHROME, around=30)
    k.cushion((0.9, 0.2, 0.8), (0, 0.55, 0.1), PAINTED | {"w": 2, "r": 0.9}, puff=0.3)
    k.cushion((0.7, 0.18, 0.8), (0, 1.05, -0.42), PAINTED | {"w": 2, "r": 0.9}, rot=(math.pi / 2 - 0.25, 0, 0), puff=0.3)
    k.tube([(0.72, 0.9, 0.35), (0.8, 1.2, 0.5), (0.62, 1.5, 0.62)], 0.022, CHROME, 8, curve=4)
    k.box((0.3, 0.16, 0.16), (0.48, 1.52, 0.64), GLOSS, 0.05, rot=(0, 0.3, 0))
    k.box((0.24, 0.02, 0.01), (0.51, 1.52, 0.725), CYAN, 0.002, rot=(0, 0.3, 0))
    return k


def bookcase():
    """A library's tall case, two and a half metres wide, full, with a brass rail."""
    k = Kit("bookcase")
    k.box((0.08, 3.4, 0.5), (1.26, 1.7, 0), WALNUT, 0.012, mirror=True)
    k.box((2.6, 3.4, 0.03), (0, 1.7, -0.23), WALNUT, 0)
    k.box((2.76, 0.16, 0.62), (0, 3.44, 0), WALNUT, 0.03)
    k.box((2.6, 0.2, 0.54), (0, 0.1, 0), WALNUT, 0.012)
    seed = 9
    for r in range(8):
        y = 0.22 + r * 0.4
        k.box((2.48, 0.03, 0.44), (0, y, 0), WALNUT, 0.004)
        x = -1.2
        while x < 1.12:
            seed = (seed * 16807) % 2147483647
            v = seed / 2147483647
            w, h = 0.035 + v * 0.045, 0.22 + ((seed >> 5) % 100) / 100 * 0.11
            k.box((w, h, 0.26), (x + w / 2, y + 0.015 + h / 2, 0.04), finish(("#7a2430", "#23405c", "#b98a3a", "#2f5f4c", "#d8d0bc", "#4a3a5c", "#9a5a2c", "#2b2d33")[seed % 8], 0.6, weave="cloth"), 0.0, segments=1)
            x += w + 0.004
    k.tube([(-1.2, 2.5, 0.32), (1.2, 2.5, 0.32)], 0.016, BRASS, 8)
    return k


def readingtable():
    k = Kit("readingtable")
    k.turn([(0, 0), (1.2, 0), (1.22, 0.03), (1.2, 0.06), (0, 0.06)], (0, 0.72, 0), WALNUT, around=40)
    k.turn([(0, 0), (0.6, 0), (0.55, 0.08), (0.14, 0.2), (0.12, 0.6), (0.3, 0.72), (0, 0.72)], (0, 0, 0), WALNUT, around=26)
    for a in range(3):
        t = a / 3 * TAU
        x, z = math.sin(t) * 0.6, math.cos(t) * 0.6
        k.turn([(0, 0), (0.09, 0), (0.02, 0.03), (0.015, 0.3), (0, 0.3)], (x, 0.78, z), BRASS, around=16)
        k.turn([(0.05, 0.12), (0.14, 0.0), (0.13, 0.0), (0.04, 0.11)], (x, 1.02, z), finish("#1f7a55", 0.15, glow=0.5), around=20)
        for s in (1, -1):
            k.box((0.2, 0.02, 0.28), (math.sin(t + 0.5) * 0.85 + s * 0.1 * math.cos(t + 0.5), 0.79, math.cos(t + 0.5) * 0.85 - s * 0.1 * math.sin(t + 0.5)), LINEN, 0.006, rot=(0, t + 0.5, s * -0.1))
    from shops import chair
    for a in range(4):
        t = a / 4 * TAU + 0.4
        chair(k, math.sin(t) * 1.6, math.cos(t) * 1.6, t + math.pi, OAK)
    return k


def plinth():
    """A lit stone plinth with a brass plate."""
    k = Kit("plinth")
    k.box((1.3, 0.12, 1.3), (0, 0.06, 0), MARBLE, 0.02)
    k.box((1.1, 1.0, 1.1), (0, 0.62, 0), MARBLE, 0.02)
    k.box((1.24, 0.08, 1.24), (0, 1.16, 0), MARBLE, 0.02)
    k.box((1.16, 0.015, 1.16), (0, 1.105, 0), GLOW, 0)
    k.box((0.4, 0.18, 0.02), (0, 0.8, 0.555), BRASS, 0.006)
    return k


def knot():
    """A sculpture: a knotted ribbon of polished metal."""
    k = Kit("knot")
    path = [((2 + math.cos(3 * t)) * math.cos(2 * t) * 0.17, (2 + math.cos(3 * t)) * math.sin(2 * t) * 0.17 + 0.56, math.sin(3 * t) * 0.17) for t in [q / 90 * TAU for q in range(90)]]
    k.tube(path, 0.055, PAINTED | {"r": 0.12, "m": 0.9}, 12, closed=True)
    return k


def ringlight():
    k = Kit("ringlight")
    for a in range(3):
        t = a / 3 * TAU
        k.tube([(0, 0.7, 0), (math.sin(t) * 0.5, 0.0, math.cos(t) * 0.5)], 0.018, BLACK, 7)
    k.tube([(0, 0.6, 0), (0, 1.9, 0)], 0.022, BLACK, 8)
    k.turn([(0.34, -0.03), (0.52, -0.03), (0.52, 0.03), (0.34, 0.03), (0.34, -0.03)], (0, 2.45, 0), GLOSS, (math.pi / 2, 0, 0), 40)
    k.turn([(0.35, 0.032), (0.51, 0.032), (0.51, 0.036), (0.35, 0.036), (0.35, 0.032)], (0, 2.45, 0), finish("#fff8ea", 0.4, glow=2.0), (math.pi / 2, 0, 0), 40)
    k.box((0.09, 0.17, 0.012), (0, 2.45, 0.02), GLOSS, 0.01)
    return k


def camera():
    """A studio camera on its pedestal."""
    k = Kit("camera")
    k.turn([(0, 0), (0.42, 0), (0.42, 0.08), (0.12, 0.14), (0.1, 1.1), (0, 1.1)], (0, 0, 0), IRON, around=24)
    k.box((0.4, 0.44, 0.8), (0, 1.42, 0), GLOSS, 0.04)
    k.tube([(0, 1.42, 0.4), (0, 1.42, 0.75)], [0.13, 0.17], BLACK, 22)
    k.turn([(0, 0), (0.15, 0), (0.1, 0.04), (0, 0.05)], (0, 1.42, 0.75), finish("#1c2c55", 0.03, 0.4), (math.pi / 2, 0, 0), 24)
    k.box((0.3, 0.22, 0.04), (0, 1.76, -0.3), GLOSS, 0.01, rot=(0.2, 0, 0))
    k.box((0.26, 0.17, 0.004), (0, 1.76, -0.325), CYAN, 0, rot=(0.2, 0, 0))
    k.ball((0.05, 0.05, 0.05), (0.12, 1.67, 0.36), TAIL, around=10)
    k.tube([(0.2, 1.3, -0.3), (0.32, 1.1, -0.7)], 0.02, BLACK, 7, mirror=True)
    return k


MAKERS = {f.__name__: f for f in (vending, bag, seat, booth, djdeck, vrpod, bookcase, readingtable, plinth, knot, ringlight, camera)}
