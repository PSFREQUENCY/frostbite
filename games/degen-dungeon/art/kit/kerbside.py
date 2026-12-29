"""The things that stand at the kerb to be used, robbed, opened or read, and what frost vision looks for: each on the ground at its middle,
its front to +z."""
import math

from forge import BLACK, CHROME, GLASS, LAMP, STEEL, Kit, Matrix, finish
from home import BRASS, CARD, LINEN, OAK, TAPE, WALNUT, WHITE, mix

TAU = math.tau
IRON = finish("#2b2f35", 0.6, 0.3)
RUST = finish("#7a5a48", 0.85, 0.2, weave="stone")
PAPER = finish("#f4efdd", 0.9)
INK = finish("#2a2f3a", 0.9)
CANVAS = finish("#8a6a4a", 0.95, weave="cloth")
ROPE = finish("#c9a874", 0.95, weave="cloth")
GOLD = finish("#e2b33c", 0.22, 0.9, glow=0.12)


def _lines(k, x, y, z, wide, rows, gap, look, up=False, seed=3, rot=(0, 0, 0)):
    """Written lines: on a wall, or lying down where `up`."""
    for q in range(rows):
        w = wide * (0.62 + ((q * 7 + seed) % 5) * 0.09)
        at = (x - (wide - w) / 2, y, z + q * gap) if up else (x - (wide - w) / 2, y - q * gap, z)
        k.box((w, 0.002, gap * 0.3) if up else (w, gap * 0.3, 0.002), at, look, 0, segments=1, rot=rot)


def _parcel(k, size, at, turn=0.0, label=True):
    w, h, d = size
    k.box(size, at, CARD, 0.008, rot=(0, turn, 0))
    k.box((w * 1.004, h * 1.004, 0.06), at, TAPE, 0.003, rot=(0, turn, 0), segments=1)
    if label:
        c, s = math.cos(turn), math.sin(turn)
        out = d / 2 + 0.002
        k.box((w * 0.42, h * 0.4, 0.003), (at[0] + s * out - c * w * 0.2, at[1] + h * 0.18, at[2] + c * out + s * w * 0.2), PAPER, 0, rot=(0, turn, 0), segments=1)


def _coin(k, x, y, z, rot=(0, 0, 0), r=0.055):
    k.turn([(0, 0), (r * 0.8, 0), (r * 0.82, 0.004), (r, 0.004), (r, 0.013), (r * 0.82, 0.013), (r * 0.8, 0.009), (0, 0.009)], (x, y, z), GOLD, rot, around=18)


def _sack(k, x, z, s=1.0, lean=0.0):
    """A canvas sack slumped on the ground, tied at the neck with rope, coins showing at a split seam."""
    rings = []
    for q, (r, y) in enumerate(((0.02, 0.0), (0.25, 0.0), (0.33, 0.07), (0.345, 0.2), (0.3, 0.36), (0.19, 0.5), (0.075, 0.58), (0.07, 0.62), (0.13, 0.7), (0.15, 0.76), (0.09, 0.74))):
        rings.append([(x + s * ((r + (0.014 + 0.012 * (q > 6)) * math.sin(a * TAU / 28 * 7 + q)) * math.sin(a / 28 * TAU) + lean * y), s * y, z + s * (r * 0.92 + 0.01 * math.sin(a * 1.9 + q * 2)) * math.cos(a / 28 * TAU)) for a in range(28)])
    k.skin(rings, CANVAS, out=(x, 0.3 * s, z))
    k.tube([(x + s * (lean * 0.6 + 0.083 * math.sin(a / 12 * TAU)), s * 0.6, z + s * 0.08 * math.cos(a / 12 * TAU)) for a in range(12)], 0.016 * s, ROPE, 8, closed=True)
    k.tube([(x + s * (lean * 0.6 + 0.05), s * 0.6, z + s * 0.08), (x + s * 0.12, s * 0.5, z + s * 0.2), (x + s * 0.1, s * 0.4, z + s * 0.31)], 0.01 * s, ROPE, 7, curve=5)


def dropbox():
    """A courier's drop box: folded steel with a hooded chute, a keypad and a door for the driver."""
    k = Kit("dropbox")
    blue = finish("#2f6fb5", 0.35, 0.2)
    k.box((0.62, 0.86, 0.52), (0, 0.55, 0), blue, 0.025, segments=3)
    k.skin([[(x, y, z) for x in (-0.31, 0.31)] for y, z in ((0.96, 0.262), (1.04, 0.25), (1.2, 0.1), (1.25, -0.02), (1.25, -0.24), (0.96, -0.262))], blue, closed=False, out=(0, 0.9, -0.1))
    for x in (-1, 1):
        k.skin([[(x * 0.31, 0.96, z), (x * 0.31, y, z)] for y, z in ((0.97, 0.262), (1.04, 0.25), (1.2, 0.1), (1.25, -0.02), (1.25, -0.24))], blue, closed=False, out=(0, 1, 0))
    tilt = (-0.76, 0, 0)
    k.box((0.48, 0.2, 0.02), (0, 1.115, 0.19), BLACK, 0.008, rot=tilt)
    k.box((0.44, 0.15, 0.02), (0, 1.12, 0.205), STEEL, 0.01, rot=tilt)
    k.tube([(-0.12, 1.09, 0.24), (-0.12, 1.11, 0.275), (0.12, 1.11, 0.275), (0.12, 1.09, 0.24)], 0.009, CHROME, 8)
    k.box((0.5, 0.6, 0.012), (0, 0.5, 0.262), finish("#285f9c", 0.4, 0.2), 0.008)
    for y in (0.28, 0.7):
        k.post(0.014, 0.08, (-0.255, y, 0.268), STEEL, around=10)
    k.box((0.07, 0.12, 0.015), (0.18, 0.52, 0.272), BLACK, 0.006)
    for q in range(6):
        k.box((0.013, 0.013, 0.006), (0.165 + (q % 2) * 0.028, 0.55 - (q // 2) * 0.028, 0.281), STEEL, 0.003, segments=1)
    k.box((0.34, 0.1, 0.004), (-0.03, 0.87, 0.262), finish("#ffd166", 0.5, glow=0.35), 0.002)
    for q in range(3):
        k.box((0.05, 0.016, 0.004), (-0.1 + q * 0.07, 0.87 + 0.012 * (1 - q), 0.266), INK, 0, rot=(0, 0, 0.7), segments=1)
    k.box((0.56, 0.12, 0.46), (0, 0.06, 0), IRON, 0.01)
    return k


def faucet():
    """The Faucet: a cast street tap over a stone basin, a drop always about to fall and a coin or two in the water."""
    k = Kit("faucet")
    cast = finish("#1f7f78", 0.4, 0.4)
    stone = finish("#b9b2a4", 0.85, weave="stone")
    k.turn([(0, 0), (0.3, 0), (0.3, 0.06), (0.2, 0.12), (0.17, 0.2), (0.15, 0.85), (0.19, 0.9), (0.19, 0.95), (0.15, 1.0), (0.17, 1.16), (0.12, 1.3), (0.05, 1.36), (0.05, 1.42), (0, 1.44)], (0, 0, -0.12), cast, around=28)
    for q in range(8):
        a = q / 8 * TAU
        k.tube([(0.155 * math.sin(a), 0.22, -0.12 + 0.155 * math.cos(a)), (0.146 * math.sin(a), 0.84, -0.12 + 0.146 * math.cos(a))], 0.012, cast, 6)
    k.tube([(0, 1.08, 0.0), (0, 1.12, 0.16), (0, 1.1, 0.34), (0, 1.0, 0.4), (0, 0.93, 0.4)], [0.05, 0.048, 0.045, 0.045, 0.05], BRASS, 14, curve=5)
    k.post(0.058, 0.035, (0, 0.925, 0.4), BRASS, around=18)
    k.post(0.022, 0.1, (0, 1.2, 0.16), BRASS, around=12)
    for q in range(4):
        a = q / 4 * TAU + 0.4
        k.tube([(0, 1.25, 0.16), (0.1 * math.sin(a), 1.25, 0.16 + 0.1 * math.cos(a))], 0.012, BRASS, 8)
        k.ball((0.036, 0.036, 0.036), (0.105 * math.sin(a), 1.25, 0.16 + 0.105 * math.cos(a)), BRASS, around=10)
    k.turn([(0, 0), (0.33, 0), (0.42, 0.08), (0.44, 0.3), (0.4, 0.33), (0.36, 0.3), (0.34, 0.2), (0, 0.2)], (0, 0, 0.42), stone, around=32)
    k.turn([(0.35, 0.0), (0, 0.0)], (0, 0.255, 0.42), finish("#4fc9d8", 0.05, 0.2, glow=0.18), around=32)
    for x, z, r in ((0.12, 0.38, 0.4), (-0.1, 0.5, 1.1), (0.02, 0.56, 0)):
        _coin(k, x, 0.262, z, (0.06, r, 0))
    k.turn([(0, -0.05), (0.028, -0.03), (0.03, -0.01), (0.012, 0.03), (0, 0.055)], (0, 0.82, 0.4), finish("#bff4ff", 0.05, 0.1, glow=0.5), around=14)
    return k


def chestfreezer():
    """A chest freezer that has seen better hideouts: its lid a little up, frost at the seal, stickers, a lock nobody closed."""
    k = Kit("chestfreezer")
    white = finish("#e6ebee", 0.35)
    k.box((1.4, 0.78, 0.72), (0, 0.46, 0), white, 0.045, segments=3)
    k.box((1.36, 0.02, 0.68), (0, 0.86, 0), finish("#9fb3c8", 0.8), 0.004)
    k.box((1.42, 0.1, 0.74), (0, 0.955, 0.0), white, 0.035, rot=(-0.09, 0, 0), segments=3)
    for q in range(16):
        a = q / 15
        k.ball((0.13 + 0.05 * math.sin(q * 3), 0.045, 0.05), (mix(-0.62, 0.62, a), 0.868, 0.35), finish("#f6fcff", 0.95, glow=0.12), around=8)
    k.box((0.16, 0.05, 0.03), (0, 0.9, 0.395), CHROME, 0.012, rot=(-0.09, 0, 0))
    k.box((0.07, 0.08, 0.03), (0.2, 0.74, 0.375), BRASS, 0.01)
    k.tube([(0.18, 0.78, 0.375), (0.18, 0.84, 0.375), (0.22, 0.85, 0.375), (0.235, 0.8, 0.375)], 0.007, STEEL, 7, curve=4)
    for q in range(8):
        k.box((0.02, 0.12, 0.006), (0.4 + q * 0.03, 0.2, 0.362), BLACK, 0.003, segments=1)
    for x, y, c, r in ((-0.45, 0.6, "#ff5d9e", 0.2), (-0.27, 0.48, "#ffd166", -0.15), (-0.5, 0.36, "#5beac6", 0.05)):
        k.box((0.15, 0.11, 0.003), (x, y, 0.362), finish(c, 0.6), 0.002, rot=(0, 0, r), segments=1)
    for x in (-0.6, 0.6):
        for z in (-0.28, 0.28):
            k.post(0.035, 0.08, (x, 0.04, z), BLACK, around=10)
    return k


def icepillar():
    """A pillar of old ice at the kerb, faceted and cloudy, a word scratched glowing down its face."""
    k = Kit("icepillar", 18)
    ice = finish("#bfe6f5", 0.08, 0.1, glow=0.1)
    deep = finish("#8fcbe6", 0.12, 0.1, glow=0.06)
    rings = []
    for q, (r, y) in enumerate(((0.36, 0.0), (0.33, 0.12), (0.27, 0.35), (0.255, 0.8), (0.24, 1.2), (0.17, 1.46), (0.05, 1.62))):
        rings.append([(r * (1 + 0.14 * math.sin(a * 2.7 + q * 1.3)) * math.sin((a + 0.12 * math.sin(q * 2)) / 9 * TAU) + 0.02 * q * 0.4, y + 0.05 * math.sin(a * 1.7 + q), r * 0.82 * math.cos((a + 0.12 * math.sin(q * 2)) / 9 * TAU)) for a in range(9)])
    rings[0] = [(x, 0, z) for x, _, z in rings[0]]
    k.skin(rings, lambda r, c: deep if (r * 5 + c * 3) % 4 == 0 else ice, caps=(False, True), out=(0, 0.6, 0), flat=True)
    for x, z, h, t in ((0.33, 0.12, 0.42, 0.2), (-0.32, 0.05, 0.56, -0.18), (-0.18, 0.28, 0.26, -0.1), (0.2, -0.22, 0.5, 0.12)):
        k.turn([(0.1, 0), (0.085, h * 0.6), (0, h)], (x, 0, z), ice, rot=(0.1, 0.4, -t), around=6)
    glow = finish("#12b98f", 0.4, glow=0.9)
    for y, w, x in ((1.12, 0.2, 0.0), (0.95, 0.15, -0.03), (0.78, 0.18, 0.02), (0.61, 0.12, -0.02)):
        n = 5
        k.tube([(x + mix(-w / 2, w / 2, q / n), y + 0.03 * (-1) ** q, 0.252) for q in range(n + 1)], 0.009, glow, 6)
    k.turn([(0, 0), (0.5, 0), (0.42, 0.03), (0, 0.045)], (0, 0, 0), finish("#eaf7fc", 0.9), around=20)
    return k


def postbox():
    """S's mailbox: a domed tin box on a turned post, its flag up, an envelope with a red seal sticking out."""
    k = Kit("postbox")
    blue = finish("#2f6fb5", 0.35, 0.3)
    k.turn([(0, 0), (0.09, 0), (0.09, 0.05), (0.045, 0.1), (0.04, 0.4), (0.055, 0.45), (0.04, 0.5), (0.04, 0.86), (0.08, 0.95), (0, 0.95)], (0, 0, 0), OAK, around=18)
    arch = [(-0.17, 0.0), (-0.17, 0.17)] + [(-0.17 * math.cos(a / 10 * math.pi), 0.17 + 0.17 * math.sin(a / 10 * math.pi)) for a in range(1, 10)] + [(0.17, 0.17), (0.17, 0.0)]
    k.skin([[(x, 0.95 + y, z) for x, y in arch] for z in (-0.25, 0.25)], blue, caps=(True, False), out=(0, 1.1, 0))
    k.box((0.336, 0.17, 0.3), (0, 1.037, 0.08), BLACK, 0, segments=1)
    k.post(0.166, 0.3, (0, 1.12, 0.08), BLACK, rot=(math.pi / 2, 0, 0), around=20, bevel=0.001)
    # its door hangs open
    k.skin([[(x, 0.95 + 0.012 - 0.1 * y, 0.26 + y * 0.95) for x, y in arch], [(x, 0.95 - 0.1 * y, 0.262 + y * 0.95) for x, y in arch]], blue, caps=(True, True), out=(0, 0.95, 0.4))
    k.box((0.27, 0.012, 0.19), (0.0, 1.02, 0.29), PAPER, 0.003, rot=(0.12, 0.08, 0))
    k.tube([(-0.12, 1.028, 0.2), (0.0, 1.022, 0.3), (0.13, 1.028, 0.2)], 0.0025, finish("#c9c2ac", 0.9), 5)
    k.turn([(0, 0), (0.026, 0), (0.03, 0.005), (0.022, 0.011), (0, 0.009)], (0.0, 1.018, 0.305), finish("#c81e2e", 0.35, glow=0.35), rot=(0.12, 0, 0), around=14)
    k.tube([(0.178, 1.05, 0.02), (0.178, 1.33, 0.02)], 0.008, finish("#d6283a", 0.4), 8)
    k.box((0.008, 0.07, 0.13), (0.178, 1.3, 0.08), finish("#d6283a", 0.4), 0.003)
    k.box((0.006, 0.05, 0.14), (-0.173, 1.05, 0), finish("#ffd166", 0.4), 0.002)
    return k


def lockers():
    """Three dented steel lockers, vents and all; the middle one is not quite shut, and something red blinks inside."""
    k = Kit("lockers")
    for q, x in enumerate((-0.52, 0, 0.52)):
        grey = finish(("#59636f", "#66707c", "#535c68")[q], 0.42, 0.4, weave="brushed")
        k.box((0.5, 1.86, 0.5), (x, 0.99, -0.02), grey, 0.008)
        turn = -0.16 if q == 1 else 0
        c, s = math.cos(turn), math.sin(turn)
        def on(dx, y, dz, size, look, bevel=0.004):
            hx, hz = x - 0.23, 0.24
            k.box(size, (hx + (dx + 0.23) * c + dz * s, y, hz - (dx + 0.23) * s + dz * c), look, bevel, rot=(0, turn, 0))
        if q == 1:
            k.box((0.46, 1.8, 0.01), (x, 0.99, 0.233), BLACK, 0, segments=1)
            k.ball((0.05, 0.05, 0.02), (x + 0.16, 1.32, 0.245), finish("#ff3a4c", 0.4, glow=1.4), around=10)
        on(0, 0.99, 0.014, (0.46, 1.8, 0.022), grey, 0.006)
        for v in range(5):
            on(0, 1.72 - v * 0.035, 0.028, (0.26, 0.012, 0.012), BLACK, 0.003)
            on(0, 0.36 - v * 0.035, 0.028, (0.26, 0.012, 0.012), BLACK, 0.003)
        on(0.17, 1.02, 0.034, (0.035, 0.16, 0.022), CHROME, 0.008)
        on(-0.02, 1.5, 0.027, (0.12, 0.05, 0.004), PAPER, 0.002)
    k.box((1.58, 0.05, 0.54), (0, 1.945, -0.02), IRON, 0.008)
    k.box((1.54, 0.06, 0.46), (0, 0.03, -0.02), IRON, 0.006)
    k.box((0.055, 0.07, 0.03), (0.69, 0.9, 0.285), BRASS, 0.01)
    return k


def lootsack():
    """Somebody's sack of loot, coins spilled round it."""
    k = Kit("lootsack")
    _sack(k, 0, 0, 1.0, 0.06)
    for q in range(11):
        a, r = q * 2.4, 0.38 + (q * 37 % 10) * 0.02
        _coin(k, r * math.sin(a), 0.002 + (q % 3 == 0) * 0.01, r * math.cos(a), (0.16 if q % 3 == 0 else 0, q, 0))
    k.box((0.16, 0.02, 0.08), (0.42, 0.012, 0.22), finish("#7fbf8f", 0.85), 0.003, rot=(0, 0.7, 0))
    k.box((0.16, 0.02, 0.08), (0.44, 0.032, 0.2), finish("#7fbf8f", 0.85), 0.003, rot=(0, 0.3, 0))
    return k


def cellardoor():
    """A humming basement's steel door in its frame: a grille with violet light behind, cables in through the side, a caged lamp over it."""
    k = Kit("cellardoor")
    violet = finish("#b99cff", 0.4, glow=1.2)
    k.box((0.14, 2.2, 0.26), (0.62, 1.1, 0), IRON, 0.012, mirror=True)
    k.box((1.38, 0.16, 0.28), (0, 2.24, 0), IRON, 0.012)
    k.box((1.1, 2.12, 0.07), (0, 1.08, 0.0), finish("#3a4250", 0.5, 0.4, weave="brushed"), 0.012)
    for x in (-0.44, 0.44):
        for q in range(6):
            k.ball((0.035, 0.035, 0.03), (x, 0.2 + q * 0.35, 0.037), STEEL, around=8)
    k.box((0.56, 0.36, 0.01), (0, 1.62, 0.036), violet, 0, segments=1)
    for q in range(9):
        k.box((0.6, 0.02, 0.03), (0, 1.46 + q * 0.04, 0.05), IRON, 0.004, rot=(0.6, 0, 0), segments=1)
    for y in (1.42, 1.82):
        k.box((0.66, 0.05, 0.05), (0, y, 0.05), IRON, 0.008)
    k.tube([(0.36, 0.9, 0.04), (0.36, 0.9, 0.1), (0.36, 1.2, 0.1), (0.36, 1.2, 0.04)], 0.013, CHROME, 8)
    k.box((1.06, 0.02, 0.01), (0, 0.03, 0.04), violet, 0, segments=1)
    k.box((0.32, 0.2, 0.006), (-0.12, 1.16, 0.038), finish("#ffd166", 0.5), 0.002)
    k.tube([(-0.14, 1.23, 0.044), (-0.17, 1.165, 0.044), (-0.1, 1.17, 0.044), (-0.13, 1.09, 0.044)], 0.008, INK, 6)
    k.ball((0.13, 0.16, 0.13), (0, 2.42, 0.1), violet, around=16)
    for q in range(4):
        a = q / 4 * math.pi
        k.tube([(0.085 * math.cos(a), 2.32, 0.1 + 0.085 * math.sin(a)), (0.085 * math.cos(a), 2.45, 0.1 + 0.085 * math.sin(a)), (0, 2.53, 0.1), (-0.085 * math.cos(a), 2.45, 0.1 - 0.085 * math.sin(a)), (-0.085 * math.cos(a), 2.32, 0.1 - 0.085 * math.sin(a))], 0.006, IRON, 6, curve=3)
    for q in range(4):
        z = 0.06 - q * 0.045
        k.tube([(0.7, 1.7 + q * 0.05, z), (0.86, 1.62, z), (0.9 + q * 0.02, 0.9, z + 0.05), (0.84, 0.1, z + 0.1), (1.1, 0.02, z + 0.12)], 0.014, (BLACK, finish("#7a3fd0", 0.5), BLACK, finish("#1f7f78", 0.5))[q], 7, curve=5)
    return k


def rebrandbooth():
    """The Rebrand booth: a changing cubicle with rounded corners, a mirror ringed with bulbs, a velvet curtain drawn half across and a rail
    of coats, hats on its roof."""
    k = Kit("rebrandbooth")
    pink = finish("#d93b9f", 0.3, 0.1)
    night = finish("#2a2350", 0.4)
    velvet = finish("#5b2a86", 0.95, weave="cloth")
    k.box((1.5, 2.2, 0.08), (0, 1.16, -0.71), pink, 0.03)
    k.box((0.08, 2.2, 1.46), (0.72, 1.16, 0), pink, 0.03, mirror=True)
    k.box((1.6, 0.14, 1.6), (0, 2.31, 0), night, 0.06, segments=4)
    k.box((1.6, 0.1, 1.6), (0, 0.05, 0), night, 0.03)
    for side in (1, -1):
        for q in range(5):
            k.box((0.012, 2.0, 0.05), (side * 0.764, 1.16, -0.56 + q * 0.28), finish("#ff7cc6", 0.35), 0.004, segments=1)
        for q in range(3):
            k.box((0.05, 1.8, 0.012), (-0.45 + q * 0.45, 1.16, -0.752), finish("#ff7cc6", 0.35), 0.004, segments=1)
    # the mirror inside, bulbs round it
    k.box((0.7, 1.5, 0.02), (0.1, 1.2, -0.655), finish("#cfdbe6", 0.03, 1.0), 0.01)
    for q in range(16):
        t = q / 16 * 4.4
        x, y = (t, 0) if t < 0.7 else (0.7, t - 0.7) if t < 2.2 else (0.7 - (t - 2.2), 1.5) if t < 2.9 else (0, 1.5 - (t - 2.9))
        k.ball((0.055, 0.055, 0.05), (x - 0.25, y + 0.45, -0.64), LAMP, around=10)
    folds = lambda y0, y1, inner: [[(mix(-0.68, -0.02, q / 30), y, 0.66 + (0.04 + 0.02 * (1.9 - y)) * math.sin(q * 1.35) - inner) for q in range(31)] for y in (y0, (y0 + y1) / 2, y1)]
    k.skin(folds(2.12, 0.14, 0), velvet, closed=False, out=(0, 1, -5))
    k.skin(folds(2.12, 0.14, 0.008), finish("#3a1a58", 0.95, weave="cloth"), closed=False, out=(0, 1, 5))
    k.tube([(-0.7, 2.14, 0.66), (0.7, 2.14, 0.66)], 0.016, BRASS, 10)
    # coats on a rail down the side
    k.tube([(0.3, 1.95, -0.6), (0.3, 1.95, 0.5)], 0.012, CHROME, 8)
    for q, c in enumerate(("#ffb000", "#38e8ff", "#e8e0cc", "#c81e2e")):
        k.box((0.36, 0.9, 0.07), (0.45, 1.42, -0.35 + q * 0.2), finish(c, 0.9, weave="cloth"), 0.03, taper=(0.72, 0.6), segments=3)
    # the sign: a fascia of bulbs over the way in
    k.box((1.46, 0.34, 0.09), (0, 2.5, 0.74), night, 0.04, segments=3)
    gold = finish("#ffd166", 0.4, glow=0.9)
    for q in range(3):
        a = q / 3 * TAU
        k.tube([(-0.0 + 0.1 * math.sin(a + t * 0.28), 2.5 + 0.1 * math.cos(a + t * 0.28), 0.795) for t in range(6)], 0.013, gold, 7)
        tip = a + 1.55
        k.ball((0.045, 0.045, 0.03), (0.1 * math.sin(tip), 2.5 + 0.1 * math.cos(tip), 0.797), gold, around=8)
    for q in range(9):
        for y in (2.38, 2.62):
            k.ball((0.035, 0.035, 0.03), (mix(-0.66, 0.66, q / 8), y, 0.79), LAMP, around=8)
    # hats
    for x, z, c in ((-0.45, 0.2, "#6b4429"), (0.05, 0.05, "#15171b"), (0.5, 0.25, "#d9cdb8")):
        k.turn([(0, 0), (0.2, 0.0), (0.205, 0.012), (0.115, 0.022), (0.11, 0.12), (0.09, 0.15), (0, 0.13)], (x, 2.38, z), finish(c, 0.9, weave="cloth"), rot=(0.05, 0, 0.04), around=22)
        k.post(0.113, 0.03, (x, 2.42, z), finish("#c81e2e", 0.7), around=22, bevel=0.002)
    return k


def note():
    """A torn scrap of paper on the pavement, one corner lifting."""
    k = Kit("note")
    n = 9
    rows = [[(mix(-0.15, 0.15, c / n), 0.006 + 0.05 * max(0, c / n - 0.6) ** 1.5 * (r / n) * 4 + 0.003 * math.sin(c + r), mix(-0.11, 0.11, r / n) + (0.007 * math.sin(c * 2.3) if r in (0, n) else 0)) for c in range(n + 1)] for r in range(n + 1)]
    k.skin(rows, PAPER, closed=False, out=(0, -5, 0))
    k.skin([[(x, y - 0.002, z) for x, y, z in row] for row in rows], PAPER, closed=False, out=(0, 5, 0))
    _lines(k, -0.03, 0.0125, -0.065, 0.2, 4, 0.034, INK, up=True)
    return k


def parcels():
    """A courier desk's parcels, taped, labelled and stacked on a sack truck."""
    k = Kit("parcels")
    _parcel(k, (0.58, 0.42, 0.48), (0.5, 0.26, 0), 0.05)
    _parcel(k, (0.46, 0.34, 0.4), (0.52, 0.64, 0.01), -0.14)
    _parcel(k, (0.3, 0.2, 0.26), (0.46, 0.91, 0.02), 0.3)
    _parcel(k, (0.44, 0.34, 0.38), (1.1, 0.17, 0.02), -0.35)
    k.post(0.05, 0.62, (1.05, 0.38, -0.08), CARD, rot=(0, 0, 1.45), around=18)
    k.box((0.6, 0.025, 0.4), (0.5, 0.035, 0.02), IRON, 0.006)
    red = finish("#c81e2e", 0.4, 0.2)
    k.tube([(0.26, 0.05, -0.28), (0.26, 1.2, -0.3), (0.34, 1.32, -0.34), (0.66, 1.32, -0.34), (0.74, 1.2, -0.3), (0.74, 0.05, -0.28)], 0.016, red, 9)
    for y in (0.4, 0.8, 1.1):
        k.tube([(0.26, y, -0.29), (0.74, y, -0.29)], 0.011, red, 7)
    for x in (0.2, 0.8):
        k.post(0.09, 0.05, (x, 0.09, -0.3), BLACK, rot=(0, 0, math.pi / 2), around=18)
        k.post(0.045, 0.06, (x, 0.09, -0.3), STEEL, rot=(0, 0, math.pi / 2), around=14)
    return k


def backdoor():
    """A shop's side door left ajar, its red bulkhead lamp on, coins on the step."""
    k = Kit("backdoor")
    k.box((0.12, 2.24, 0.16), (0.58, 1.12, -0.3), IRON, 0.01, mirror=True)
    k.box((1.28, 0.14, 0.16), (0, 2.27, -0.3), IRON, 0.01)
    k.box((1.06, 2.18, 0.02), (0, 1.1, -0.35), finish("#0b0a0c", 0.9), 0, segments=1)
    turn, c, s = -0.32, math.cos(0.32), math.sin(0.32)
    steel = finish("#39424f", 0.45, 0.4, weave="brushed")
    def on(dx, y, dz, size, look, bevel=0.008):
        k.box(size, (-0.52 + dx * c - dz * s, y, -0.28 + dx * s + dz * c), look, bevel, rot=(0, turn, 0))
    on(0.51, 1.11, 0, (1.02, 2.16, 0.055), steel)
    on(0.51, 0.18, 0.03, (0.94, 0.28, 0.008), STEEL, 0.003)
    on(0.88, 1.04, 0.05, (0.16, 0.03, 0.04), CHROME, 0.01)
    on(0.5, 1.6, 0.03, (0.42, 0.12, 0.005), finish("#c81e2e", 0.5), 0.002)
    k.box((1.3, 0.09, 0.5), (0, 0.045, 0), finish("#9a968c", 0.95, weave="stone"), 0.015)
    k.box((0.34, 0.16, 0.1), (0, 2.46, -0.26), IRON, 0.03)
    k.box((0.28, 0.1, 0.05), (0, 2.46, -0.2), finish("#ff3d5e", 0.3, glow=1.3), 0.025)
    for q in range(4):
        _coin(k, 0.2 + q * 0.11, 0.092 if q < 3 else 0.004, 0.16 + 0.07 * math.sin(q * 3), (0, q, 0))
    return k


def yacht():
    """A little day cruiser: a flared hull with a gold line, teak underfoot, a wheel behind a raked screen, a sun pad and a radar arch."""
    k = Kit("yacht")
    white = finish("#f1efe9", 0.16, 0.05)
    teak = finish("#a9743f", 0.5, weave="wood")
    navy = finish("#1d2f55", 0.2, 0.2)
    rows = []
    for q in range(17):
        f = q / 16
        z = mix(-2.3, 2.6, f)
        w = 0.86 * (1 - max(0, f - 0.42) ** 2.1 * 2.9) if f > 0.42 else 0.86
        w = max(0.03, w)
        deck = 0.72 + 0.26 * f ** 2
        keel = -0.05 + 0.5 * max(0, f - 0.72) ** 1.6 * 4
        ring = [(-w, deck), (-w * 0.99, deck - 0.12), (-w * 0.9, mix(keel, deck, 0.5)), (-w * 0.62, mix(keel, deck, 0.2)), (0, keel), (w * 0.62, mix(keel, deck, 0.2)), (w * 0.9, mix(keel, deck, 0.5)), (w * 0.99, deck - 0.12), (w, deck)]
        rows.append([(x, y, z) for x, y in ring])
    k.skin(rows, lambda r, c: navy if c in (2, 3, 4, 5) else white, closed=False, out=(0, 0.6, 0))
    k.skin([[(rows[0][q][0], rows[0][q][1], -2.3) for q in range(9)], [(rows[0][q][0], 0.72, -2.3) for q in range(9)]], white, closed=False, out=(0, 0.5, 0))
    k.skin([[(row[0][0] * 0.98, row[0][1] - 0.02, row[0][2]), (0, row[0][1] + 0.02, row[0][2]), (row[8][0] * 0.98, row[8][1] - 0.02, row[8][2])] for row in rows], lambda r, c: teak if r < 9 else white, closed=False, out=(0, 0, 0))
    for side in (0, 8):
        k.tube([(row[side][0], row[side][1] + 0.01, row[side][2]) for row in rows], 0.022, GOLD, 8)
        s = -1 if side == 0 else 1
        k.tube([(rows[q][side][0] * 0.94, rows[q][side][1] + 0.3, rows[q][side][2]) for q in range(8, 16)], 0.013, CHROME, 8)
        for q in range(8, 16, 2):
            x, y, z = rows[q][side]
            k.tube([(x * 0.96, y, z), (x * 0.94, y + 0.3, z)], 0.01, CHROME, 7)
    # the cuddy, its screen, the seats, the wheel
    k.box((1.1, 0.34, 1.0), (0, 1.02, 0.55), white, 0.12, segments=4, taper=(0.86, 0.72))
    for q in range(3):
        k.box((0.012, 0.09, 0.2), (0.525, 1.03, 0.26 + q * 0.28), GLASS, 0.004, mirror=True)
    k.skin([[(-0.52, 1.14, 0.02), (-0.3, 1.16, 0.2), (0, 1.17, 0.26), (0.3, 1.16, 0.2), (0.52, 1.14, 0.02)], [(-0.5, 1.5, -0.24), (-0.28, 1.52, -0.08), (0, 1.53, -0.03), (0.28, 1.52, -0.08), (0.5, 1.5, -0.24)]], GLASS, closed=False, out=(0, 1.2, -2))
    k.tube([(-0.5, 1.5, -0.24), (-0.28, 1.52, -0.08), (0, 1.53, -0.03), (0.28, 1.52, -0.08), (0.5, 1.5, -0.24)], 0.014, CHROME, 8)
    k.tube([(0.26 + 0.13 * math.sin(a / 18 * TAU), 1.12 + 0.12 * math.cos(a / 18 * TAU), -0.12 - 0.04 * math.cos(a / 18 * TAU)) for a in range(18)], 0.012, WALNUT, 7, closed=True)
    cream = finish("#e9dcc3", 0.7, weave="leather")
    for x in (-0.36, 0.36):
        k.cushion((0.46, 0.14, 0.46), (x, 0.94, -0.62), cream, piping=navy)
        k.cushion((0.46, 0.14, 0.44), (x, 1.18, -0.86), cream, rot=(1.35, 0, 0), piping=navy)
        k.box((0.4, 0.2, 0.4), (x, 0.8, -0.62), white, 0.03)
    k.cushion((1.4, 0.16, 0.9), (0, 0.84, -1.6), cream, piping=navy)
    k.tube([(-0.74, 0.76, -1.05), (-0.68, 1.6, -1.3), (-0.4, 1.86, -1.4), (0.4, 1.86, -1.4), (0.68, 1.6, -1.3), (0.74, 0.76, -1.05)], 0.05, white, 12, curve=4)
    k.turn([(0, 0), (0.16, 0), (0.18, 0.05), (0.1, 0.1), (0, 0.11)], (0, 1.9, -1.4), white, around=20)
    k.tube([(0.25, 1.88, -1.4), (0.25, 2.5, -1.55)], 0.008, CHROME, 6)
    for z in (-1.4, 0.2, 1.3):
        for side in (-1, 1):
            k.turn([(0, -0.16), (0.05, -0.13), (0.06, 0), (0.05, 0.13), (0, 0.16)], (side * 0.93 * (1 if z < 1 else 0.86), 0.5, z), finish("#e8e4dc", 0.7), around=12)
    return k


def sitecrane():
    """The corner of a building site: a yellow lattice mast and its jib with a hook, behind a hoarding with a warning stripe, cones and a bag of
    sand."""
    k = Kit("sitecrane")
    yellow = finish("#f0a51e", 0.45, 0.2)
    z0 = -0.6
    for x in (-0.17, 0.17):
        for z in (-0.17, 0.17):
            k.tube([(x, 0, z0 + z), (x, 6.2, z0 + z)], 0.026, yellow, 6)
    for q in range(10):
        y = 0.12 + q * 0.6
        f = 1 if q % 2 else -1
        for z in (-0.17, 0.17):
            k.tube([(-0.17 * f, y, z0 + z), (0.17 * f, y + 0.6, z0 + z)], 0.013, yellow, 5)
        for x in (-0.17, 0.17):
            k.tube([(x, y, z0 - 0.17 * f), (x, y + 0.6, z0 + 0.17 * f)], 0.013, yellow, 5)
    for y, z in ((5.9, -0.14), (5.9, 0.14), (6.24, 0)):
        k.tube([(-1.2, y, z0 + z), (2.95, y, z0 + z)], 0.022, yellow, 6)
    for q in range(12):
        x = -1.2 + q * 0.345
        for z in (-0.14, 0.14):
            k.tube([(x, 5.9, z0 + z), (x + 0.17, 6.24, z0), (x + 0.345, 5.9, z0 + z)], 0.011, yellow, 5)
    k.box((0.5, 0.5, 0.4), (-1.0, 5.6, z0), finish("#9a968c", 0.95, weave="stone"), 0.02)
    k.box((0.5, 0.62, 0.5), (0.42, 5.4, z0 + 0.1), yellow, 0.05)
    k.box((0.02, 0.34, 0.36), (0.675, 5.46, z0 + 0.1), GLASS, 0.004)
    k.box((0.4, 0.34, 0.02), (0.42, 5.46, z0 + 0.355), GLASS, 0.004)
    k.box((0.26, 0.1, 0.24), (2.6, 5.84, z0), IRON, 0.02)
    k.tube([(2.6, 5.8, z0), (2.6, 5.1, z0)], 0.012, IRON, 6)
    k.box((0.12, 0.18, 0.06), (2.6, 5.05, z0), finish("#c81e2e", 0.5), 0.02)
    # hoarding: boards, posts, a stripe, a notice
    for q in range(9):
        k.box((0.285, 1.4, 0.03), (-1.16 + q * 0.29, 0.74, 0.3), finish(("#2f6fb5", "#2b67a8")[q % 2], 0.7, weave="wood"), 0.004, segments=1)
    for x in (-1.2, 0, 1.2):
        k.box((0.09, 1.55, 0.09), (x, 0.775, 0.24), OAK, 0.01)
    for q in range(14):
        k.box((0.13, 0.13, 0.006), (-1.2 + q * 0.185, 1.2, 0.318), finish("#ffc21f" if q % 2 else "#15171b", 0.6, glow=0.2 if q % 2 else 0), 0, rot=(0, 0, 0), segments=1)
    k.box((0.42, 0.5, 0.008), (0.62, 0.72, 0.32), WHITE, 0.003)
    k.box((0.42, 0.13, 0.004), (0.62, 0.9, 0.326), finish("#c81e2e", 0.5), 0, segments=1)
    _lines(k, 0.62, 0.78, 0.326, 0.32, 5, 0.06, INK)
    for x, z in ((-0.95, 0.75), (1.15, 0.8)):
        k.box((0.36, 0.03, 0.36), (x, 0.015, z), BLACK, 0.012)
        k.turn([(0.13, 0), (0.03, 0.46), (0.02, 0.48), (0, 0.48)], (x, 0.03, z), finish("#ff6a1f", 0.55), around=20)
        for y, r in ((0.18, 0.099), (0.3, 0.073)):
            k.post(r, 0.07, (x, y + 0.03, z), WHITE, around=20, bevel=0.002, top=r - 0.013)
    return k


def vacuumstand():
    """A gas station's vacuum: a ribbed steel drum with a coin slot and dials, its hose looped on a hook, a domed light."""
    k = Kit("vacuumstand")
    violet = finish("#8c4fe0", 0.35, 0.2)
    k.turn([(0, 0), (0.33, 0), (0.33, 0.05), (0.28, 0.08), (0.28, 0.95), (0.3, 1.0), (0.3, 1.06), (0.2, 1.2), (0, 1.25)], (0, 0.02, 0), STEEL, around=30)
    for y in (0.24, 0.5, 0.76):
        k.post(0.288, 0.05, (0, y, 0), violet, around=30)
    k.box((0.3, 0.34, 0.06), (0, 0.92, 0.27), violet, 0.02)
    k.box((0.2, 0.09, 0.01), (0, 1.0, 0.305), finish("#1a1330", 0.2, glow=0.0), 0.003)
    k.box((0.13, 0.025, 0.004), (-0.015, 1.0, 0.312), finish("#c9a6ff", 0.4, glow=1.2), 0, segments=1)
    k.box((0.012, 0.05, 0.012), (0.09, 0.87, 0.305), BLACK, 0.002)
    k.post(0.032, 0.025, (-0.06, 0.86, 0.305), CHROME, rot=(math.pi / 2, 0, 0), around=16)
    k.ball((0.24, 0.16, 0.24), (0, 1.27, 0), finish("#c9a6ff", 0.3, glow=0.8), around=18)
    k.tube([(0.36, 0.0, 0), (0.36, 1.62, 0), (0.42, 1.72, 0.06), (0.5, 1.68, 0.1)], 0.018, CHROME, 9)
    hose = [(0.2, 0.3, -0.2), (0.44, 0.24, -0.22)]
    for q in range(26):
        a = q / 25 * TAU * 1.75 + 2.4
        hose.append((0.52 + 0.2 * math.sin(a), 1.12 + 0.5 * math.cos(a), -0.06 + 0.16 * q / 25))
    k.tube(hose, 0.032, finish("#3a3150", 0.7), 9, curve=2)
    k.box((0.34, 0.02, 0.4), (0.5, 0.01, 0.24), IRON, 0.004)
    return k


def lampflyer():
    """An old lamp post with a flyer pasted round it, its corners torn, the tear-off strips half gone."""
    k = Kit("lampflyer")
    k.turn([(0, 0), (0.17, 0), (0.17, 0.05), (0.12, 0.12), (0.1, 0.5), (0.12, 0.54), (0.07, 0.62), (0.055, 2.7), (0.085, 2.75), (0.05, 2.82), (0.05, 2.95), (0, 2.95)], (0, 0, 0), IRON, around=20)
    k.turn([(0, 0), (0.1, 0), (0.17, 0.32), (0.18, 0.34), (0.05, 0.46), (0.02, 0.54), (0, 0.55)], (0, 2.95, 0), IRON, around=8)
    k.turn([(0.085, 0.02), (0.16, 0.31)], (0, 2.955, 0), finish("#ffe2a6", 0.3, glow=1.2), around=8)
    # the flyer, bent round the post
    def bent(x, y, out=0.0):
        a = x / 0.075
        return ((0.068 + out) * math.sin(a), y, (0.068 + out) * math.cos(a))
    k.skin([[bent(mix(-0.15, 0.15, c / 14), y + (0.012 * math.sin(c * 1.9) if r in (0, 5) else 0), 0.006 + (0.02 if (r == 5 and c > 11) else 0)) for c in range(15)] for r, y in enumerate((1.2, 1.3, 1.4, 1.5, 1.58, 1.65))], PAPER, closed=False, out=(0, 1.4, 0))
    for r in range(4):
        w = 0.2 - (r % 2) * 0.05
        k.skin([[bent(mix(-w / 2, w / 2, c / 8), y, 0.009) for c in range(9)] for y in (1.56 - r * 0.06, 1.575 - r * 0.06 + (0.02 if r == 0 else 0))], INK, closed=False, out=(0, 1.5, 0))
    for q in range(8):
        if q in (2, 5, 6):
            continue
        x = -0.13 + q * 0.037
        k.skin([[bent(x + dx, y, 0.006 + 0.014 * (1.2 - y) * 8 * (q % 3) * 0.3) for dx in (-0.015, 0, 0.015)] for y in (1.2, 1.15, 1.1)], PAPER, closed=False, out=(0, 1.15, 0))
    for x, y in ((-0.13, 1.62), (0.13, 1.62), (-0.13, 1.24)):
        k.skin([[bent(x + dx, y + dy, 0.011) for dx in (-0.025, 0.025)] for dy in (-0.012, 0.012)], TAPE, closed=False, out=(0, 1.4, 0))
    return k


def aboard():
    """A takeout's folding chalkboard on the pavement: the day's dishes on it, a bowl drawn under them."""
    k = Kit("aboard")
    for face in (1, -1):
        t = -0.2 * face
        def on(x, y, size, look, out=0.0, bevel=0.004, rot=0.0):
            c, s = math.cos(t), math.sin(t)
            d = 0.02 * face + out * face
            k.box(size, (x * face, 0.03 + y * c - d * s * 1, face * 0.27 + (y * s * 1) + d * c), look, bevel, rot=(t, 0, rot), segments=1 if bevel < 0.003 else 2)
        on(0, 0.52, (0.62, 0.98, 0.022), finish("#1e2624", 0.9))
        for x in (-0.31, 0.31):
            on(x, 0.55, (0.05, 1.12, 0.04), WALNUT, 0, 0.008)
        for y in (0.06, 1.05):
            on(0, y, (0.66, 0.05, 0.04), WALNUT, 0, 0.008)
        chalk = finish("#f3ecdc", 0.9, glow=0.15)
        on(0, 0.95, (0.4, 0.05, 0.003), finish("#ffd166", 0.9, glow=0.4), 0.013, 0)
        for q in range(5):
            on(-0.06 - (q % 2) * 0.03, 0.83 - q * 0.075, (0.3 - (q % 3) * 0.05, 0.02, 0.003), chalk, 0.013, 0)
            on(0.21, 0.83 - q * 0.075, (0.07, 0.02, 0.003), chalk, 0.013, 0)
        for q in range(9):
            a = math.pi * (1 + q / 8)
            on(0.12 * math.cos(a), 0.34 + 0.1 * math.sin(a), (0.04, 0.012, 0.003), chalk, 0.013, 0, rot=a + math.pi / 2)
        on(0, 0.345, (0.28, 0.012, 0.003), chalk, 0.013, 0)
        for q in range(3):
            on(-0.06 + q * 0.06, 0.42 + 0.01 * (q % 2), (0.01, 0.07, 0.003), chalk, 0.013, 0, rot=0.2 * (-1) ** q)
    k.tube([(0.28, 0.45, -0.17), (0.28, 0.42, 0), (0.28, 0.45, 0.17)], 0.005, BRASS, 6, mirror=True)
    k.tube([(-0.3, 1.13, 0.0), (0.3, 1.13, 0.0)], 0.014, BRASS, 8)
    return k


def loosenote():
    """Kept on a bench: a folded page under a paper cup."""
    k = Kit("loosenote")
    k.box((0.26, 0.004, 0.18), (0, 0.004, 0), PAPER, 0.001, rot=(0, 0.2, 0), segments=1)
    _lines(k, 0.0, 0.0085, -0.05, 0.18, 4, 0.03, INK, up=True)
    k.turn([(0, 0), (0.028, 0), (0.04, 0.1), (0.043, 0.103), (0.038, 0.1), (0.03, 0.02), (0, 0.02)], (0.14, 0.005, -0.04), finish("#d8c39a", 0.7), around=18)
    k.post(0.042, 0.012, (0.14, 0.107, -0.04), WHITE, around=18)
    return k


# What frost vision looks for: each about its own middle, to turn in the air.
def horseshoe():
    k = Kit("horseshoe")
    red = finish("#d2202f", 0.25, 0.3, glow=0.35)
    bend = [(0.24 * math.cos(a / 14 * math.pi), 0.05 + 0.24 * math.sin(a / 14 * math.pi), 0) for a in range(15)]
    def slab(path, look):
        rows = []
        for q, (x, y, _) in enumerate(path):
            p, n = path[max(0, q - 1)], path[min(len(path) - 1, q + 1)]
            wx, wy = n[0] - p[0], n[1] - p[1]
            far = math.hypot(wx, wy)
            nx, ny = -wy / far, wx / far
            rows.append([(x + nx * u, y + ny * u, v) for u, v in ((-0.07, -0.05), (-0.055, -0.065), (0.055, -0.065), (0.07, -0.05), (0.07, 0.05), (0.055, 0.065), (-0.055, 0.065), (-0.07, 0.05))])
        k.skin(rows, look, caps=(True, True))
    slab([(0.24, -0.06, 0), *bend, (-0.24, -0.06, 0)], red)
    for x in (0.24, -0.24):
        slab([(x, -0.2, 0), (x, -0.13, 0), (x, -0.058, 0)], finish("#dfe4ea", 0.2, 0.9, glow=0.15))
    for q in range(3):
        k.tube([(-0.1 - q * 0.02 + 0.1 * t * (1 + q * 0.2), -0.25 - q * 0.05 + 0.02 * (-1) ** t, 0) for t in range(3 + q % 2)], 0.008, finish("#bfe9ff", 0.3, glow=1.4), 6)
    return k


def pizzabox():
    k = Kit("pizzabox")
    k.box((0.62, 0.012, 0.62), (0, -0.05, 0), CARD, 0.004)
    for x, z, w, d in ((0.305, 0, 0.012, 0.62), (-0.305, 0, 0.012, 0.62), (0, 0.305, 0.62, 0.012), (0, -0.305, 0.62, 0.012)):
        k.box((w, 0.06, d), (x, -0.022, z), CARD, 0.003, segments=1)
    k.box((0.62, 0.62, 0.012), (0, 0.29, -0.38), CARD, 0.004, rot=(-0.25, 0, 0))
    k.box((0.4, 0.3, 0.004), (0, 0.3, -0.37), finish("#c81e2e", 0.7, glow=0.2), 0.002, rot=(-0.25, 0, 0))
    k.turn([(0, 0), (0.27, 0), (0.285, 0.014), (0.28, 0.034), (0.255, 0.036), (0.245, 0.02), (0, 0.02)], (0, -0.042, 0), finish("#c98a4b", 0.8, weave="stone", glow=0.12), around=36)
    k.turn([(0.246, 0.02), (0.18, 0.022), (0, 0.024)], (0, -0.04, 0), finish("#ffc14d", 0.4, glow=0.35), around=30)
    for q in range(9):
        a, r = q * 2.4, 0.06 + 0.055 * (q % 4)
        k.post(0.036, 0.008, (r * math.sin(a), -0.013, r * math.cos(a)), finish("#c02a24", 0.4, glow=0.25), around=14, bevel=0.003)
        k.ball((0.026, 0.008, 0.016), (0.15 * math.sin(a + 1), -0.013, 0.17 * math.cos(a + 1)), finish("#3f8a3a", 0.6, glow=0.2), rot=(0, a, 0), around=8)
    for q in range(4):
        k.box((0.5, 0.003, 0.005), (0, -0.0155, 0), finish("#a8702f", 0.8), 0, rot=(0, q * math.pi / 4, 0), segments=1)
    return k


def canister():
    k = Kit("canister")
    violet = finish("#8c4fe0", 0.25, 0.2, glow=0.35)
    k.turn([(0, 0), (0.19, 0), (0.21, 0.03), (0.2, 0.3), (0.21, 0.31), (0.21, 0.34), (0.17, 0.42), (0.06, 0.46), (0, 0.46)], (0, -0.24, 0), violet, around=28)
    k.post(0.212, 0.03, (0, 0.085, 0), CHROME, around=28)
    k.tube([(-0.11, 0.2, 0), (-0.1, 0.29, 0), (0.1, 0.29, 0), (0.11, 0.2, 0)], 0.016, BLACK, 8, curve=4)
    for q in range(4):
        a = q / 4 * TAU + 0.78
        k.ball((0.07, 0.07, 0.05), (0.17 * math.sin(a), -0.27, 0.17 * math.cos(a)), BLACK, around=10)
    k.tube([(0.18, 0.0, 0.08), (0.34, 0.02, 0.16), (0.4, 0.24, 0.12), (0.34, 0.42, 0.0), (0.42, 0.3, -0.14), (0.44, 0.0, -0.1), (0.42, -0.2, 0.02)], 0.028, finish("#4a3f66", 0.7, glow=0.12), 10, curve=6)
    k.box((0.26, 0.05, 0.09), (0.42, -0.24, 0.05), BLACK, 0.018)
    k.box((0.08, 0.05, 0.02), (0, -0.05, 0.2), finish("#5beac6", 0.4, glow=1.0), 0.008)
    return k


def glowsticks():
    k = Kit("glowsticks")
    for q, c in enumerate(("#39ff14", "#ff4fd8", "#38e8ff")):
        lean = (q - 1) * 0.35
        k.move = Matrix.Translation(((q - 1) * 0.09, 0, (q - 1) * 0.03)) @ Matrix.Rotation(lean, 4, "Z")
        k.turn([(0, -0.26), (0.02, -0.255), (0.034, -0.23), (0.034, 0.22), (0.02, 0.25), (0, 0.255)], (0, 0, 0), finish(c, 0.15, glow=1.1), around=16)
        k.turn([(0.036, 0.2), (0.036, 0.25), (0.02, 0.28), (0, 0.28)], (0, 0, 0), finish("#f4f8ff", 0.3), around=16)
        k.tube([(0.02 * math.cos(a / 8 * TAU), 0.3 + 0.02 * math.sin(a / 8 * TAU), 0) for a in range(8)], 0.005, finish("#f4f8ff", 0.3), 6, closed=True)
    return k


# What the story's beats are about, where nothing else in the kit is it already.
def auctionframe():
    """A small gilt-framed picture on an easel of its own, a lamp over it: a snowflake over a peak, all in squares."""
    k = Kit("auctionframe")
    lean = -0.14
    for x in (-0.24, 0.24):
        k.box((0.035, 1.75, 0.03), (x, 0.86, 0.0), WALNUT, 0.006, rot=(lean, 0, -x * 0.35))
    k.box((0.03, 1.6, 0.03), (0, 0.76, -0.36), WALNUT, 0.006, rot=(0.24, 0, 0))
    k.box((0.7, 0.04, 0.09), (0, 0.86, 0.06), WALNUT, 0.01)
    def on(x, y, size, look, out=0.0, bevel=0.0, rot=0.0):
        c, s = math.cos(lean), math.sin(lean)
        k.box(size, (x, 1.26 + y * c - out * s, 0.05 + y * s + out * c), look, bevel, rot=(lean, 0, rot), segments=1 if bevel < 0.004 else 2)
    for r, (w, b) in enumerate(((0.055, 0.02), (0.03, 0.045))):
        W, H = 0.42 - r * 0.035, 0.36 - r * 0.035
        for s in (-1, 1):
            on(s * W, 0, (w, H * 2 + w, b), GOLD, r * 0.01, 0.008)
            on(0, s * H, (W * 2 + w, w, b), GOLD, r * 0.01, 0.008)
    for x in (-0.42, 0.42):
        for y in (-0.36, 0.36):
            k.ball((0.1, 0.1, 0.06), (x, 1.26 + y * 0.99, 0.055 + y * -0.139), GOLD, around=12)
    on(0, 0, (0.8, 0.68, 0.01), finish("#2c4a7a", 0.6), 0.0)
    # The night sky over a peak, in squares, and one great snowflake in it.
    p = 0.045
    for q in range(17):
        x = (q - 8) * p
        h = 2 + max(0, 5 - abs(q - 11)) + max(0, 3 - abs(q - 4))
        on(x, -0.33 + h * p / 2, (p, h * p, 0.008), finish(("#3b2a6b", "#46347c")[q % 2], 0.7), 0.004)
        if h > 4:
            on(x, -0.33 + (h - 0.5) * p, (p, p, 0.008), WHITE, 0.006)
    ice = finish("#bff1ff", 0.4, glow=0.35)
    for dx, dy in ((0, 0), (0, 1), (0, 2), (0, 3), (0, -1), (0, -2), (0, -3), (1, 0), (2, 0), (3, 0), (-1, 0), (-2, 0), (-3, 0), (1, 1), (-1, 1), (1, -1), (-1, -1), (2, 2), (-2, 2), (2, -2), (-2, -2), (1, 3), (-1, 3), (1, -3), (-1, -3), (3, 1), (3, -1), (-3, 1), (-3, -1)):
        on((dx - 3) * p, (dy + 2.6) * p, (p * 0.94, p * 0.94, 0.008), ice, 0.008)
    for x, y in ((3, 6), (6, 4), (5, 7), (7, 6.5), (-7.5, 7)):
        on(x * p, y * p, (p * 0.5, p * 0.5, 0.006), finish("#ffd166", 0.5, glow=0.8), 0.005)
    k.tube([(0, 1.62, 0.0), (0, 1.74, 0.06), (0, 1.76, 0.18)], 0.008, BRASS, 7, curve=4)
    k.post(0.022, 0.4, (0, 1.75, 0.19), BRASS, rot=(0, 0, math.pi / 2), around=12)
    k.box((0.34, 0.01, 0.02), (0, 1.727, 0.195), LAMP, 0.003, segments=1)
    return k


def ropeposts():
    """A club's way in: a velvet rope slung between two brass posts, and a strip of carpet."""
    k = Kit("ropeposts")
    velvet = finish("#a3172c", 0.9, weave="cloth")
    for x in (-0.95, 0.95):
        k.turn([(0, 0), (0.17, 0), (0.17, 0.02), (0.06, 0.05), (0.028, 0.08), (0.026, 0.86), (0.045, 0.88), (0.045, 0.92), (0.025, 0.94), (0.035, 0.98), (0.02, 1.02), (0, 1.03)], (x, 0, 0.3), BRASS, around=22)
        k.tube([(x, 0.9, 0.3), (x * 0.94, 0.88, 0.3)], 0.018, BRASS, 8)
    k.tube([(mix(-0.9, 0.9, q / 16), 0.88 - 0.26 * (1 - (q / 8 - 1) ** 2), 0.3) for q in range(17)], 0.028, velvet, 10)
    k.box((1.3, 0.014, 1.9), (0, 0.007, -0.1), velvet, 0.004)
    for x in (-0.62, 0.62):
        k.box((0.03, 0.016, 1.9), (x, 0.008, -0.1), GOLD, 0.002, segments=1)
    return k


def noticeboard():
    """A parish board under a shingled roof, notices pinned over notices."""
    k = Kit("noticeboard")
    for x in (-0.68, 0.68):
        k.box((0.09, 1.95, 0.09), (x, 0.975, 0), OAK, 0.012)
    k.box((1.28, 0.86, 0.04), (0, 1.36, 0), finish("#c49a63", 0.95, weave="rug"), 0.006)
    for y in (0.91, 1.81):
        k.box((1.36, 0.07, 0.07), (0, y, 0.005), OAK, 0.01)
    for s in (1, -1):
        for q in range(3):
            k.box((1.66, 0.02, 0.14), (0, 2.12 - q * 0.05, s * (0.05 + q * 0.095)), finish(("#5a3a2a", "#6b4632", "#533425")[q], 0.8, weave="wood"), 0.005, rot=(s * 0.5, 0, 0))
    for q, (x, y, w, h, c, t) in enumerate(((-0.42, 1.44, 0.3, 0.4, "#f4efdd", 0.05), (-0.08, 1.3, 0.24, 0.32, "#ffd98a", -0.07), (0.24, 1.5, 0.28, 0.2, "#bfe3f2", 0.03), (0.42, 1.24, 0.26, 0.36, "#f4efdd", -0.04), (0.06, 1.62, 0.2, 0.18, "#f6b7c8", 0.1), (-0.44, 1.1, 0.24, 0.2, "#cfe8b8", -0.05))):
        z = 0.024 + q * 0.002
        k.box((w, h, 0.003), (x, y, z), finish(c, 0.9), 0, rot=(0, 0, t), segments=1)
        _lines(k, x, y + h * 0.28, z + 0.0025, w * 0.8, max(2, int(h / 0.06)), 0.045, INK, seed=q)
        k.ball((0.026, 0.026, 0.02), (x, y + h * 0.44, z + 0.008), finish(("#c81e2e", "#2f6fb5", "#3f8a3a")[q % 3], 0.3), around=10)
    return k


def snowpile():
    """A heap of shovelled snow, the shovel stuck in it."""
    k = Kit("snowpile", 60)
    snow = finish("#f3f8fd", 0.9)
    rings = []
    for q in range(9):
        f = q / 8
        rings.append([(math.cos(f * 1.5) * (1.0 + 0.05 * math.sin(a * 1.9 + q)) * math.sin(a / 26 * TAU), 0.62 * math.sin(f * 1.5) * (1 + 0.08 * (1 - f) * math.sin(a * 0.9 + 1)) if q else 0.0, math.cos(f * 1.5) * (0.75 + 0.05 * math.sin(a * 2.3 + q)) * math.cos(a / 26 * TAU)) for a in range(26)])
    k.skin(rings, snow, caps=(False, True), out=(0, 0.1, 0))
    for q in range(8):
        a = q * 2.1
        k.ball((0.16 + 0.05 * (q % 3), 0.12, 0.15), (1.02 * math.sin(a), 0.04, 0.82 * math.cos(a)), snow, around=10)
    k.tube([(0.5, 0.42, 0.18), (0.78, 1.5, 0.32)], 0.017, OAK, 10)
    k.tube([(0.7, 1.52, 0.31), (0.87, 1.47, 0.33)], 0.018, finish("#c81e2e", 0.4), 10)
    k.box((0.3, 0.36, 0.02), (0.45, 0.3, 0.16), finish("#c81e2e", 0.4), 0.008, rot=(0.12, 0.1, -0.25), taper=(0.86, 1))
    return k


def stoop():
    """Brownstone steps with iron rails, and a card game set out on a crate beside them."""
    k = Kit("stoop")
    stone = finish("#9c6b50", 0.9, weave="stone")
    for q in range(4):
        k.box((1.5, 0.17, 1.15 - q * 0.28), (-0.2, 0.085 + q * 0.17, -0.35 - q * 0.14), stone, 0.015)
    for x in (-0.95, 0.55):
        k.tube([(x, 0.0, 0.3), (x, 0.85, 0.3), (x, 1.5, -0.75), (x, 0.68, -0.75)], 0.018, IRON, 8)
        for q in range(4):
            f = q / 4 + 0.12
            z = mix(0.3, -0.75, f)
            k.tube([(x, 0.1, z), (x, mix(0.85, 1.5, f), z)], 0.009, IRON, 6)
        k.ball((0.07, 0.07, 0.07), (x, 0.9, 0.3), IRON, around=12)
    for y in (0.05, 0.2, 0.35):
        for z in (-0.2, 0.2):
            k.box((0.56, 0.1, 0.018), (1.0, y + 0.03, 0.35 + z), OAK, 0.004, segments=1)
        for x in (-0.27, 0.27):
            k.box((0.018, 0.1, 0.42), (1.0 + x, y + 0.03, 0.35), OAK, 0.004, segments=1)
    k.box((0.58, 0.018, 0.44), (1.0, 0.44, 0.35), finish("#2f6b45", 0.95, weave="cloth"), 0.004)
    for q, (x, z, t) in enumerate(((-0.14, 0.08, 0.2), (-0.05, 0.09, 0.0), (0.04, 0.08, -0.15), (0.16, -0.09, 0.5), (0.17, -0.08, 0.7))):
        k.box((0.07, 0.003, 0.1), (1.0 + x, 0.451 + q * 0.001, 0.35 + z), WHITE, 0.001, rot=(0, t, 0), segments=1)
        k.box((0.022, 0.001, 0.022), (1.0 + x, 0.4535 + q * 0.001, 0.35 + z), finish("#c81e2e" if q % 2 else "#15171b", 0.6), 0, rot=(0, t + 0.78, 0), segments=1)
    for q in range(5):
        _coin(k, 0.9 + (q % 2) * 0.02, 0.452 + q * 0.011, 0.24, (0, q, 0), 0.032)
    return k


def safe():
    """A squat steel safe on feet, its door a hand's breadth open: a dial, a three-armed wheel, gold in the dark."""
    k = Kit("safe")
    steel = finish("#4b5563", 0.4, 0.5, weave="brushed")
    t = 0.07
    k.box((0.86, t, 0.7), (0, 0.1, 0), steel, 0.015)
    k.box((0.86, t, 0.7), (0, 0.98, 0), steel, 0.015)
    k.box((t, 0.88, 0.7), (0.395, 0.54, 0), steel, 0.012, mirror=True)
    k.box((0.8, 0.86, t), (0, 0.54, -0.315), steel, 0.01)
    k.box((0.72, 0.02, 0.56), (0, 0.52, -0.02), BLACK, 0.003)
    for q in range(3):
        for r in range(3 - q):
            k.box((0.2, 0.055, 0.09), (-0.2 + r * 0.11 + q * 0.05, 0.56 + q * 0.057, 0.05), GOLD, 0.012, rot=(0, math.pi / 2, 0), taper=(0.86, 0.75))
    k.box((0.3, 0.1, 0.22), (0.1, 0.19, 0.02), PAPER, 0.004)
    turn, c, s = -0.62, math.cos(0.62), math.sin(0.62)
    def on(dx, y, dz):
        return (-0.41 + dx * c - dz * s, y, 0.36 + dx * s + dz * c)
    k.box((0.82, 0.92, 0.09), on(0.41, 0.54, 0), steel, 0.02, rot=(0, turn, 0))
    k.box((0.68, 0.78, 0.02), on(0.41, 0.54, 0.05), finish("#59657a", 0.4, 0.5, weave="brushed"), 0.008, rot=(0, turn, 0))
    face = (math.pi / 2, turn, 0)
    k.turn([(0, 0), (0.085, 0), (0.085, 0.02), (0.05, 0.03), (0.045, 0.05), (0, 0.05)], on(0.3, 0.66, 0.06), CHROME, face, around=24)
    hub = on(0.52, 0.46, 0.1)
    k.turn([(0, -0.04), (0.035, -0.04), (0.035, 0.02), (0, 0.03)], hub, BRASS, face, around=16)
    for q in range(3):
        a = q / 3 * TAU + 0.3
        tip = on(0.52 + 0.13 * math.cos(a), 0.46 + 0.13 * math.sin(a), 0.11)
        k.tube([hub, tip], 0.013, BRASS, 8)
        k.ball((0.04, 0.04, 0.04), tip, BRASS, around=10)
    for y in (0.24, 0.84):
        k.post(0.028, 0.14, on(0.0, y, 0.03), CHROME, around=12)
    for x in (-0.34, 0.34):
        for z in (-0.26, 0.26):
            k.post(0.04, 0.07, (x, 0.035, z), BLACK, around=12)
    return k


def fusebox():
    """A street fuse box standing open, its breakers and wires bare, and a drum of cable beside it."""
    k = Kit("fusebox")
    grey = finish("#7b8794", 0.5, 0.3)
    k.box((0.1, 1.05, 0.1), (0.5, 0.52, -0.12), IRON, 0.008)
    k.box((0.62, 0.86, 0.04), (0.5, 1.42, -0.18), grey, 0.008)
    for x in (0.2, 0.8):
        k.box((0.03, 0.86, 0.26), (x, 1.42, -0.06), grey, 0.006)
    for y in (0.99, 1.85):
        k.box((0.62, 0.03, 0.26), (0.5, y, -0.06), grey, 0.006)
    k.box((0.6, 0.84, 0.02), (1.02, 1.42, 0.24), grey, 0.008, rot=(0, -1.0, 0))
    k.box((0.5, 0.74, 0.01), (0.5, 1.42, -0.15), finish("#2b3038", 0.7), 0)
    wires = ("#c81e2e", "#2f6fb5", "#ffd166", "#3f8a3a")
    for q in range(8):
        x, y = 0.38 + (q % 2) * 0.24, 1.65 - (q // 2) * 0.13
        k.box((0.17, 0.09, 0.05), (x, y, -0.12), BLACK, 0.006)
        k.box((0.03, 0.03, 0.03), (x + (0.03 if q % 3 else -0.03), y, -0.085), finish("#ff7a2f" if q == 5 else "#e8e4dc", 0.4, glow=1.0 if q == 5 else 0), 0.005)
        out = -0.1 if q % 2 == 0 else 0.1
        k.tube([(x + out * 0.8, y, -0.11), (x + out * 1.35, y - 0.06, -0.06), (x + out * 1.3, 1.12, -0.07), (0.5, 1.02, -0.06)], 0.008, finish(wires[q % 4], 0.5), 6, curve=5)
    k.box((0.18, 0.16, 0.004), (0.5, 1.18, 0.0), finish("#ffd166", 0.5, glow=0.3), 0.002, rot=(0, 0, 0))
    # the drum, on its side
    x = -0.6
    for z in (-0.2, 0.2):
        k.post(0.42, 0.035, (x, 0.42, z), OAK, rot=(math.pi / 2, 0, 0), around=30)
        k.post(0.06, 0.04, (x, 0.42, z * 1.08), IRON, rot=(math.pi / 2, 0, 0), around=14)
    k.post(0.17, 0.38, (x, 0.42, 0), WALNUT, rot=(math.pi / 2, 0, 0), around=18)
    for q in range(8):
        k.tube([(x + 0.3 * math.sin(a / 22 * TAU), 0.42 + 0.3 * math.cos(a / 22 * TAU), -0.156 + q * 0.044) for a in range(22)], 0.023, finish("#1d1f24" if q % 4 else "#e2551f", 0.5), 6, closed=True)
    k.tube([(x + 0.3, 0.42, 0.13), (x + 0.36, 0.1, 0.2), (x + 0.6, 0.03, 0.34), (x + 0.95, 0.03, 0.2), (0.5, 0.2, 0.05), (0.5, 0.98, -0.02)], 0.02, finish("#e2551f", 0.5), 8, curve=6)
    return k


def tripod():
    """A film camera on its tripod."""
    k = Kit("tripod")
    for q in range(3):
        a = q / 3 * TAU + 0.52
        k.tube([(0.03 * math.sin(a), 1.2, 0.03 * math.cos(a)), (0.24 * math.sin(a), 0.6, 0.24 * math.cos(a))], 0.018, BLACK, 8)
        k.tube([(0.24 * math.sin(a), 0.62, 0.24 * math.cos(a)), (0.46 * math.sin(a), 0.0, 0.46 * math.cos(a))], 0.012, STEEL, 8)
        k.ball((0.04, 0.03, 0.04), (0.46 * math.sin(a), 0.015, 0.46 * math.cos(a)), BLACK, around=8)
    k.post(0.05, 0.1, (0, 1.25, 0), BLACK, around=16)
    k.box((0.15, 0.17, 0.3), (0, 1.4, -0.02), finish("#23262c", 0.45), 0.02, segments=3)
    k.turn([(0, 0), (0.055, 0), (0.058, 0.09), (0.072, 0.1), (0.076, 0.17), (0.07, 0.18), (0.062, 0.12), (0, 0.11)], (0, 1.4, 0.12), BLACK, rot=(math.pi / 2, 0, 0), around=22)
    k.turn([(0.062, 0.0), (0, 0.012)], (0, 1.4, 0.245), finish("#2a3f8a", 0.04, 0.5), rot=(math.pi / 2, 0, 0), around=20)
    k.box((0.02, 0.1, 0.14), (0.11, 1.42, -0.06), BLACK, 0.006, rot=(0, 0.5, 0))
    k.tube([(0, 1.49, 0.08), (0, 1.56, 0.06), (0, 1.56, -0.1), (0, 1.49, -0.12)], 0.013, BLACK, 8, curve=4)
    k.ball((0.02, 0.02, 0.02), (0.05, 1.46, 0.135), finish("#ff2d3a", 0.3, glow=1.4), around=8)
    k.tube([(0.02, 1.22, -0.05), (0.12, 1.05, -0.4)], 0.01, BLACK, 7)
    return k


def rowboat():
    """A clinker rowboat drawn up on the stones, oars shipped, a rod leaning out of it and a coat on the thwart."""
    k = Kit("rowboat")
    planks = [finish(c, 0.6, weave="wood") for c in ("#a9683a", "#9a5c31", "#b57543")]
    rows = []
    for q in range(15):
        f = q / 14 * 2 - 1
        w = 0.62 * (1 - abs(f) ** 2.6) + 0.02
        if f < -0.9:
            w = 0.3
        top = 0.5 + 0.16 * f * f
        rows.append([(math.sin(a) * w, top - math.cos(a) * (0.5 if abs(f) < 0.99 else 0.42), f * 1.5) for a in [(-1 + c / 5) * math.pi / 2 for c in range(11)]])
    k.skin(rows, lambda r, c: planks[c % 3], closed=False, out=(0, 0.6, 0))
    k.skin([[(x * 0.94, y + 0.02, z * 0.985) for x, y, z in row] for row in rows], WALNUT, closed=False, out=(0, -2, 0))
    for side in (0, 10):
        k.tube([row[side] for row in rows], 0.026, OAK, 8)
    for z in (-0.75, 0.1, 0.8):
        w = 0.6 * (1 - abs(z / 1.5) ** 2.6)
        k.box((w * 2, 0.03, 0.2), (0, 0.42, z), OAK, 0.006)
    for s in (-1, 1):
        k.tube([(s * 0.3, 0.5, -1.0), (s * 0.34, 0.56, 1.0)], 0.02, OAK, 8)
        k.box((0.13, 0.02, 0.42), (s * 0.345, 0.57, 1.15), planks[2], 0.008)
    k.tube([(0.1, 0.3, -0.5), (0.62, 1.5, -0.7), (0.98, 2.2, -0.9)], [0.014, 0.008, 0.004], BLACK, 7, curve=5)
    k.tube([(0.98, 2.2, -0.9), (1.1, 1.2, -0.95), (1.1, 0.9, -0.95)], 0.002, WHITE, 4)
    k.cushion((0.5, 0.12, 0.36), (-0.12, 0.5, 0.1), finish("#d9a514", 0.7, weave="cloth"), rot=(0.1, 0.4, 0.06))
    k.tube([(0.2, 0.1, 1.5), (0.4, 0.02, 1.9), (0.1, 0.02, 2.1), (-0.2, 0.02, 1.9), (0.1, 0.02, 1.8)], 0.014, ROPE, 7, curve=6)
    return k


def microphone():
    """A speaker's microphone on its stand: a heavy round foot, a thin pole with its clutch, and the head on a short neck, its cable down to the ground."""
    k = Kit("microphone")
    k.turn([(0, 0), (0.15, 0), (0.155, 0.008), (0.145, 0.022), (0.03, 0.034), (0, 0.034)], (0, 0, 0), IRON, around=28)
    k.tube([(0, 0.03, 0), (0, 0.86, 0)], 0.012, CHROME, 10)
    k.tube([(0, 0.84, 0), (0, 0.94, 0)], 0.019, BLACK, 12)
    k.tube([(0, 0.92, 0), (0, 1.27, 0)], 0.008, CHROME, 8)
    k.tube([(0, 1.26, 0), (0, 1.33, -0.02), (0, 1.36, -0.06)], 0.014, BLACK, 10, curve=5)
    k.tube([(0, 1.335, 0.03), (0, 1.385, -0.09)], [0.017, 0.022], BLACK, 14)
    k.ball((0.034, 0.034, 0.036), (0, 1.4, -0.122), finish("#8f959c", 0.35, 0.9, weave="cloth"), around=16)
    k.tube([(0, 1.33, 0.035), (0.03, 1.1, 0.05), (0.018, 0.7, 0.02), (0.03, 0.3, 0.03), (0.09, 0.03, 0.1), (0.3, 0.008, 0.35), (0.5, 0.008, 0.9)], 0.005, BLACK, 6, curve=6)
    return k


MAKERS = {f.__name__: f for f in (microphone, aboard, auctionframe, backdoor, canister, cellardoor, chestfreezer, dropbox, faucet, fusebox, glowsticks, horseshoe, icepillar, lampflyer, lockers, loosenote, lootsack, note, noticeboard, parcels, pizzabox, postbox, rebrandbooth, ropeposts, rowboat, safe, sitecrane, snowpile, stoop, tripod, vacuumstand, yacht)}
