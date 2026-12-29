"""Underground, and the ways down to it: crystals, dripstone, the caves' mouth, the bazaar's stair and the Light Re-emitter."""
import math
import random

from city import TAU
from forge import BLACK, GLOSS, STEEL, Kit, finish
from home import WHITE
from street import IRON, STONE


def _shaft(k, base, way, r, tall, look, turn=0.0, tip=0.22):
    """One crystal: a six-sided shaft, not quite even, to a point off its middle, growing from `base` along `way`."""
    rng = random.Random(int(base[0] * 977 + base[2] * 331 + tall * 77))
    long = math.sqrt(sum(v * v for v in way))
    d = [v / long for v in way]
    u = (1, 0, 0) if abs(d[1]) > 0.9 else (0, 1, 0)
    side = [u[1] * d[2] - u[2] * d[1], u[2] * d[0] - u[0] * d[2], u[0] * d[1] - u[1] * d[0]]
    m = math.sqrt(sum(v * v for v in side))
    side = [v / m for v in side]
    up = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]]
    rough = [0.82 + rng.random() * 0.3 for _ in range(6)]
    ends = [1 - tip * (0.75 + rng.random() * 0.6) for _ in range(6)]
    def ring(size, t):
        out = []
        for a in range(6):
            c, s = math.cos(a / 6 * math.tau + turn) * r * size * rough[a], math.sin(a / 6 * math.tau + turn) * r * size * rough[a]
            h = tall * (t if t is not None else ends[a])
            out.append(tuple(base[i] + side[i] * c + up[i] * s + d[i] * h for i in range(3)))
        return out
    off = (rng.random() - 0.5) * r * 0.7
    peak = tuple(base[i] + d[i] * tall + side[i] * off for i in range(3))
    k.skin([ring(0.8, -0.05), ring(1.0, 0.18), ring(0.96, None), [peak] * 6], look, flat=True)


CRYSTAL = finish("#ffffff", 0.06, 0.15, paint=1, glow=0.3)
CRYSTAL2 = finish("#cfd6e6", 0.06, 0.15, paint=1, glow=0.18)
CAVEROCK = finish("#4b4260", 0.95, weave="stone")


def crystals_a():
    """A cluster of crystals about a metre and a half tall, out of a boss of rock."""
    k = Kit("crystals-a", 12)
    for q, (x, z, r, tall) in enumerate(((0, 0, 0.2, 1.5), (0.26, 0.1, 0.14, 1.05), (-0.25, 0.12, 0.15, 1.15), (0.05, -0.27, 0.13, 0.9), (-0.16, -0.2, 0.1, 0.72), (0.34, -0.17, 0.1, 0.66), (-0.4, -0.05, 0.09, 0.55), (0.12, 0.32, 0.1, 0.6), (-0.12, 0.36, 0.07, 0.42), (0.46, 0.08, 0.07, 0.38), (-0.34, 0.33, 0.06, 0.32), (0.3, 0.36, 0.05, 0.3))):
        _shaft(k, (x, 0, z), (x * 1.3, 1, z * 1.3), r, tall, CRYSTAL if q % 3 else CRYSTAL2, q * 0.7)
    k.turn([(0.72, -0.12), (0.66, 0.04), (0.45, 0.14), (0.2, 0.2), (0, 0.22)], (0, 0, 0), CAVEROCK, around=11)
    return k


def crystals_b():
    """One great crystal, two and a half metres, leaning, with its young round it."""
    k = Kit("crystals-b", 12)
    _shaft(k, (0, 0, 0), (0.28, 1, 0.1), 0.36, 2.6, CRYSTAL, 0.2, 0.16)
    _shaft(k, (-0.38, 0, 0.12), (-0.4, 1, 0.15), 0.22, 1.5, CRYSTAL2, 0.6)
    _shaft(k, (0.3, 0, -0.36), (0.5, 1, -0.55), 0.17, 1.1, CRYSTAL, 1.1)
    _shaft(k, (0.1, 0, 0.42), (0.1, 1, 0.7), 0.13, 0.8, CRYSTAL2, 0.3)
    for q in range(7):
        a = q * 0.9
        _shaft(k, (math.cos(a) * 0.55, 0, math.sin(a) * 0.55), (math.cos(a) * 0.9, 1, math.sin(a) * 0.9), 0.06, 0.24 + (q % 3) * 0.1, CRYSTAL, q)
    k.turn([(0.95, -0.15), (0.85, 0.05), (0.55, 0.16), (0.2, 0.22), (0, 0.24)], (0, 0, 0), CAVEROCK, around=13)
    return k


def dripstone():
    """What hangs from a cave's roof, two metres long: a wet spire of stone in rings, and its smaller ones. Turned over, it stands on the floor."""
    k = Kit("dripstone", 50)
    wet = finish("#6d6288", 0.32, weave="stone")
    for q, (x, z, r, long) in enumerate(((0, 0, 0.34, 2.0), (0.4, 0.15, 0.2, 1.1), (-0.32, 0.3, 0.17, 0.85), (-0.2, -0.38, 0.14, 0.7), (0.25, -0.34, 0.1, 0.45))):
        rows = []
        for t in range(13):
            f = t / 12
            size = r * ((1 - f) ** 1.25 + 0.025) * (1 + 0.1 * math.sin(f * 26 + q))
            rows.append([(x + math.cos(a / 14 * TAU) * size * (1 + 0.09 * math.sin(a * 3 + f * 7)), 0.1 - f * long, z + math.sin(a / 14 * TAU) * size * (1 + 0.09 * math.sin(a * 3 + f * 7))) for a in range(14)])
        k.skin(rows, wet)
    return k


def cavemouth():
    """The way into the caves: a hood of boulders over a dark throat, crystals in it, a timber frame and a lantern."""
    k = Kit("cavemouth", 30)
    stone = finish("#6c6675", 0.95, weave="stone")
    dark = finish("#07060c", 1.0)
    n = 22
    def arch(z, wide, high, thick, seed):
        inner, outer = [], []
        for a in range(n + 1):
            t = math.pi * a / n
            lump = 1 + 0.12 * math.sin(a * 2.3 + seed) + 0.07 * math.sin(a * 5.1 + seed * 2)
            inner.append((math.cos(t) * wide, math.sin(t) * high, z))
            outer.append((math.cos(t) * (wide + thick * lump), math.sin(t) * (high + thick * lump) - (0.1 if a in (0, n) else 0), z))
        return inner, outer
    f_in, f_out = arch(0.9, 1.5, 2.5, 0.9, 1)
    m_in, m_out = arch(-0.4, 1.4, 2.4, 1.4, 2.6)
    b_in, b_out = arch(-2.4, 0.5, 0.9, 1.6, 4.2)
    k.skin([f_in, f_out, m_out, b_out], stone, closed=False, out=(0, 0.5, -0.5))
    for way in ((0, 9, 0), (0, 0.4, -0.5)):
        k.skin([f_in, m_in, b_in], dark, closed=False, out=way)
    k.box((2.9, 2.5, 0.05), (0, 1.2, -0.45), dark, 0)
    for q in range(12):
        a = q * 0.62 - 0.3
        k.ball((0.9 + (q % 3) * 0.3, 0.6 + (q % 2) * 0.3, 0.8), (math.cos(a) * 2.5, 0.12 + max(0, math.sin(a)) * 2.9, 0.5 - (q % 4) * 0.6), stone, (q, q * 1.7, 0), 7)
    for q, (x, z, s, c) in enumerate(((-1.0, 0.2, 0.7, "#b48cff"), (1.05, 0.1, 0.85, "#bff4ff"), (-0.62, -0.25, 0.9, "#ff9ecf"), (0.6, -0.25, 1.0, "#5fe0a0"), (-1.2, 0.8, 0.45, "#e8f6ff"))):
        look = finish(c, 0.06, 0.1, glow=0.7)
        for b in range(4):
            _shaft(k, (x + math.cos(b * 1.6) * 0.1 * s, 0, z + math.sin(b * 1.6) * 0.1 * s), (math.cos(b * 1.6) * 0.4 - x * 0.2, 1, math.sin(b * 1.6) * 0.4), 0.1 * s, (0.9 - b * 0.16) * s, look, b)
    beam = finish("#6b4a30", 0.9, weave="wood")
    for s in (-1, 1):
        k.box((0.22, 2.35, 0.22), (s * 1.42, 1.17, 1.05), beam, 0.03, rot=(0, 0, s * 0.05))
    k.box((3.3, 0.26, 0.26), (0, 2.42, 1.05), beam, 0.03, rot=(0, 0, 0.02))
    k.tube([(0.9, 2.3, 1.05), (0.9, 2.05, 1.12)], 0.01, IRON, 5)
    k.box((0.16, 0.24, 0.16), (0.9, 1.92, 1.12), finish("#ffcf73", 0.4, glow=1.2), 0.02)
    k.box((0.2, 0.03, 0.2), (0.9, 2.06, 1.12), IRON, 0.01)
    k.box((0.2, 0.03, 0.2), (0.9, 1.79, 1.12), IRON, 0.01)
    return k


def bazaarstair():
    """The bazaar's street door: a flight going down into the pavement between iron rails, tiled sides, and an arch over it for the name."""
    k = Kit("bazaarstair")
    tile = finish("#1f6b63", 0.18, 0.05)
    grout = finish("#d8d2c2", 0.6)
    k.box((2.7, 0.14, 0.2), (0, 0.07, -2.1), STONE, 0.02)
    for s in (-1, 1):
        k.box((0.24, 0.32, 4.0), (s * 1.35, 0.16, -0.1), STONE, 0.03)
        for z in range(10):
            k.box((0.03, 0.1, 0.36), (s * 1.22, 0.22, -1.9 + z * 0.4), tile if z % 2 else grout, 0.006, segments=1)
        k.tube([(s * 1.35, 0.3, 1.9), (s * 1.35, 1.1, 1.9), (s * 1.35, 1.1, -2.0), (s * 1.35, 0.3, -2.0)], 0.032, IRON, 8)
        for z in range(14):
            k.tube([(s * 1.35, 0.3, -1.85 + z * 0.28), (s * 1.35, 1.08, -1.85 + z * 0.28)], 0.012, IRON, 5)
        k.tube([(s * 1.45, 0, 1.95), (s * 1.45, 3.1, 1.95)], 0.06, IRON, 10)
        k.ball((0.26, 0.3, 0.26), (s * 1.45, 3.3, 1.95), finish("#ffd27a", 0.3, glow=1.1), around=14)
    # (The street is flat, so the flight is drawn going away into the dark: each step shorter and darker than the last.)
    for q in range(9):
        shade = ("#8f8a80", "#79746c", "#645f59", "#504c47", "#3d3a37", "#2c2a29", "#1d1c1c", "#121112", "#08080a")[q]
        k.box((2.4, 0.02, 0.44), (0, 0.012 + 0.002 * (9 - q), 1.72 - q * 0.42), finish(shade, 0.8, weave="stone"), 0.002, segments=1)
        k.box((2.4, 0.012, 0.05), (0, 0.03 + 0.002 * (9 - q), 1.92 - q * 0.42), finish("#d8a93a" if q < 3 else "#6b5522" if q < 6 else "#1c1708", 0.5), 0.001, segments=1)
    k.tube([(-1.45, 2.7, 1.95), (0, 3.25, 1.95), (1.45, 2.7, 1.95)], 0.05, IRON, 8, curve=6)
    k.box((2.75, 0.62, 0.12), (0, 2.75, 1.95), GLOSS, 0.03)
    return k


def emitter():
    """The Light Re-emitter: a stepped steel drum with cables, three claws and a lens of light; its ring turns apart (`emitterring`)."""
    k = Kit("emitter")
    k.turn([(0.95, 0), (0.95, 0.12), (0.86, 0.16), (0.8, 0.34), (0.72, 0.38), (0.6, 0.5), (0.34, 0.56), (0.3, 0.7), (0.2, 0.74), (0, 0.74)], (0, 0, 0), STEEL, around=40)
    k.turn([(0.81, 0.22), (0.82, 0.29)], (0, 0, 0), finish("#5beac6", 0.3, glow=1.3), around=40)
    k.ball((0.3, 0.2, 0.3), (0, 0.76, 0), finish("#b8fff0", 0.05, 0.1, glow=1.5), around=20)
    for q in range(3):
        a = q / 3 * TAU + 0.5
        c, s = math.cos(a), math.sin(a)
        k.tube([(c * 0.75, 0.3, s * 0.75), (c * 1.35, 0.7, s * 1.35), (c * 1.5, 1.5, s * 1.5), (c * 1.28, 2.2, s * 1.28), (c * 1.05, 2.4, s * 1.05)], 0.06, WHITE, 10, curve=6)
        k.ball((0.16, 0.16, 0.16), (c * 1.03, 2.41, s * 1.03), finish("#5beac6", 0.2, glow=1.4), around=12)
        k.tube([(c * 0.9, 0.06, -s * 0.9), (c * 1.4, 0.03, -s * 1.5), (c * 1.9, 0.03, -s * 1.4)], 0.035, BLACK, 7, curve=5)
    return k


def emitterring():
    """The ring that turns over the Light Re-emitter, a metre and a tenth to its middle: a steel hoop, coils on it, light along its inside."""
    k = Kit("emitterring")
    loop = lambda r, z=0.0: [(math.cos(a / 48 * TAU) * r, math.sin(a / 48 * TAU) * r, z) for a in range(48)]
    k.tube(loop(1.1), 0.075, STEEL, 10, closed=True)
    k.tube(loop(1.02), 0.022, finish("#8dffe6", 0.2, glow=1.6), 6, closed=True)
    for q in range(12):
        a = q / 12 * TAU
        k.box((0.24, 0.17, 0.22), (math.cos(a) * 1.1, math.sin(a) * 1.1, 0), finish("#b5702f", 0.35, 0.7, weave="brushed") if q % 3 else GLOSS, 0.03, rot=(0, 0, a))
    return k


MAKERS = {"crystals-a": crystals_a, "crystals-b": crystals_b, "dripstone": dripstone, "cavemouth": cavemouth, "bazaarstair": bazaarstair, "emitter": emitter, "emitterring": emitterring}
