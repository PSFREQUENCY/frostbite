"""Heads (and one whole body) for the city's stranger citizens, each about the middle of a skull at 0, 0, 0, looking along +z, for a crowd's
figures to wear: aliens, animal folk, the HUSS trolls from under the city, unicorns, a snowman and a robot."""
import math
import random

from forge import BLACK, CHROME, GLOSS, STEEL, Kit, finish

TAU = math.tau
IVORY = finish("#e9dcc0", 0.4)
SNOW = finish("#f4f8fc", 0.9)
COAL = finish("#17171a", 0.8)
WHITE_EYE = finish("#f6f3ea", 0.2)


def _head(k, rows, look, around=18):
    """A skull from rings of (height, forward, half width, half depth)."""
    k.skin([[(math.cos(a / around * TAU) * w, y, z + math.sin(a / around * TAU) * d) for a in range(around)] for y, z, w, d in rows], look, caps=(True, True), out=(0, 0, 0))


def _eyes(k, x, y, z, r, iris, tall=1.0, white=True):
    if white:
        k.ball((r * 2.3, r * 2.3 * tall, r * 1.5), (x, y, z), WHITE_EYE, around=12, mirror=True)
    k.ball((r * 1.35, r * 1.35 * tall, r * 0.8), (x, y, z + r * (0.55 if white else 0)), iris, around=10, mirror=True)
    k.ball((r * 0.4, r * 0.4, r * 0.3), (x + r * 0.3, y + r * 0.45, z + r * 0.98), finish("#ffffff", 0.2, glow=0.4), around=6, mirror=True)


def _ear(k, base, tip, wide, deep, look, inner=None):
    """A pointed ear from two points: cupped, its hollow in another colour."""
    n = 6
    rings = []
    for q in range(n + 1):
        t = q / n
        w = wide * math.sin(math.pi * (0.16 + 0.8 * (1 - t))) * (1 - t * 0.55)
        c = [base[i] + (tip[i] - base[i]) * t for i in range(3)]
        rings.append([(c[0] + math.cos(a / 8 * TAU) * w, c[1] + math.sin(a / 8 * TAU) * w * 0.15, c[2] + math.sin(a / 8 * TAU) * deep * (1 - t * 0.8)) for a in range(8)])
    k.skin(rings, look, caps=(True, True), mirror=True)
    if inner:
        c = [base[i] + (tip[i] - base[i]) * 0.42 for i in range(3)]
        k.ball((wide * 0.95, abs(tip[1] - base[1]) * 0.6, deep * 0.9), (c[0], c[1], c[2] + deep * 0.62), inner, around=10, mirror=True)


def _fluff(k, spots, look, seed=2):
    rng = random.Random(seed)
    for (x, y, z), r in spots:
        k.ball((r * 2 * (0.9 + rng.random() * 0.2), r * 2, r * 1.8), (x, y, z), look, rot=(rng.random(), rng.random(), 0), around=8)


def alien():
    k = Kit("head-alien", 50)
    skin = finish("#8fd6b0", 0.35)
    _head(k, [(-0.15, 0.035, 0.022, 0.022), (-0.135, 0.035, 0.045, 0.045), (-0.09, 0.025, 0.07, 0.075), (-0.02, 0.01, 0.105, 0.105), (0.05, 0.0, 0.142, 0.135), (0.12, -0.015, 0.155, 0.15), (0.18, -0.03, 0.135, 0.135), (0.22, -0.035, 0.085, 0.09), (0.238, -0.035, 0.03, 0.03)], skin, 22)
    k.ball((0.095, 0.062, 0.05), (0.062, 0.018, 0.092), finish("#0b0c12", 0.05, 0.2), rot=(0, 0.45, 0.5), around=16, mirror=True)
    k.ball((0.016, 0.012, 0.008), (0.078, 0.036, 0.118), finish("#ffffff", 0.2, glow=0.6), around=6, mirror=True)
    k.box((0.034, 0.006, 0.01), (0, -0.092, 0.099), finish("#3f7a5e", 0.6), 0.002)
    k.box((0.007, 0.004, 0.006), (0.008, -0.052, 0.11), finish("#3f7a5e", 0.6), 0.001, mirror=True)
    k.tube([(0.05, 0.2, -0.03), (0.07, 0.28, -0.02), (0.11, 0.33, 0.0)], [0.009, 0.006, 0.005], skin, 7, curve=4, mirror=True)
    k.ball((0.034, 0.034, 0.034), (0.114, 0.336, 0.002), finish("#7dffb0", 0.3, glow=1.0), around=10, mirror=True)
    return k


def _beast(name, coat, pale, dark, muzzle, ears, iris):
    k = Kit(name, 55)
    _head(k, [(-0.15, -0.02, 0.05, 0.05), (-0.11, -0.005, 0.085, 0.085), (-0.05, 0.0, 0.115, 0.112), (0.02, 0.0, 0.125, 0.118), (0.08, -0.008, 0.11, 0.11), (0.125, -0.015, 0.075, 0.08), (0.145, -0.02, 0.03, 0.03)], coat, 20)
    long, wide, high = muzzle
    k.skin([[(math.cos(a / 14 * TAU) * w, -0.045 + dy + math.sin(a / 14 * TAU) * h, z) for a in range(14)] for z, w, h, dy in ((0.05, 0.085, 0.07, 0), (0.1, wide, high, -0.006), (0.1 + long * 0.6, wide * 0.75, high * 0.8, -0.01), (0.1 + long, wide * 0.5, high * 0.55, -0.006), (0.106 + long, wide * 0.2, high * 0.2, -0.004))], pale, caps=(True, True))
    k.ball((wide * 0.75, high * 0.62, 0.03), (0, -0.045 + high * 0.42, 0.1 + long), dark, around=12)
    k.box((0.004, high * 0.6, 0.008), (0, -0.05 - high * 0.25, 0.102 + long * 0.98), dark, 0.001)
    _eyes(k, 0.052, 0.022, 0.104, 0.017, iris)
    for x, y in ((0.062, -0.075), (0.078, -0.045)):
        k.ball((0.075, 0.075, 0.07), (x, y, 0.05), pale, around=10, mirror=True)
    if ears == "round":
        k.ball((0.085, 0.085, 0.04), (0.092, 0.115, -0.01), coat, around=14, mirror=True)
        k.ball((0.052, 0.052, 0.03), (0.092, 0.115, 0.008), pale, around=12, mirror=True)
    else:
        _ear(k, (0.068, 0.085, -0.005), (0.1, 0.085 + ears, -0.015), 0.045, 0.022, coat, pale)
    return k


def fox():
    k = _beast("head-fox", finish("#c8612a", 0.85), finish("#f4e6d2", 0.85), COAL, (0.105, 0.044, 0.036), 0.155, finish("#b8791f", 0.2))
    k.ball((0.03, 0.03, 0.02), (0.107, 0.225, -0.012), COAL, around=8, mirror=True)
    return k


def cat():
    k = _beast("head-cat", finish("#8d8f97", 0.85), finish("#ecebe8", 0.85), finish("#d98a94", 0.5), (0.028, 0.046, 0.036), 0.1, finish("#79b04a", 0.2))
    for y in (-0.052, -0.066):
        k.tube([(0.03, y, 0.125), (0.13, y + 0.012, 0.115)], 0.0012, WHITE_EYE, 4, mirror=True)
    for x in (-0.035, 0, 0.035):
        k.box((0.012, 0.05, 0.012), (x, 0.108, 0.082 - abs(x) * 0.3), finish("#5d5f68", 0.9), 0.004, rot=(-0.7, 0, 0))
    return k


def bear():
    return _beast("head-bear", finish("#5b3b26", 0.9), finish("#a98058", 0.9), COAL, (0.05, 0.058, 0.05), "round", finish("#3a2415", 0.2))


def troll():
    """A HUSS troll, up from the tunnels: a slab of a jaw, tusks, a great nose, long torn ears, and a miner's lamp on a woollen hat."""
    k = Kit("head-troll", 45)
    hide = finish("#5f7f6c", 0.75)
    dark = finish("#48634f", 0.8)
    _head(k, [(-0.185, 0.04, 0.05, 0.045), (-0.165, 0.045, 0.105, 0.085), (-0.115, 0.035, 0.135, 0.12), (-0.05, 0.015, 0.128, 0.125), (0.02, 0.005, 0.12, 0.12), (0.08, -0.005, 0.112, 0.115), (0.13, -0.01, 0.08, 0.085), (0.15, -0.01, 0.03, 0.03)], hide, 20)
    k.ball((0.085, 0.1, 0.12), (0, -0.045, 0.15), dark, rot=(0.25, 0, 0), around=14)
    k.ball((0.055, 0.05, 0.06), (0.036, -0.075, 0.15), dark, around=10, mirror=True)
    k.box((0.2, 0.036, 0.05), (0, 0.045, 0.108), dark, 0.016, rot=(0.1, 0, 0))
    _eyes(k, 0.052, 0.012, 0.112, 0.0135, finish("#ffb52e", 0.2, glow=0.5))
    k.box((0.15, 0.011, 0.02), (0, -0.122, 0.145), finish("#2b1a1c", 0.6), 0.004)
    k.tube([(0.052, -0.128, 0.14), (0.062, -0.09, 0.158), (0.058, -0.052, 0.156)], [0.015, 0.011, 0.002], IVORY, 9, curve=4, mirror=True)
    for x in (-0.024, 0.0, 0.024):
        k.box((0.014, 0.014, 0.01), (x, -0.112, 0.15), IVORY, 0.003)
    _ear(k, (0.11, 0.0, -0.01), (0.27, 0.05, -0.05), 0.03, 0.03, hide)
    k.tube([(0.2, 0.012, -0.03), (0.205, -0.012, -0.03), (0.215, 0.012, -0.03)], 0.004, finish("#d8b066", 0.2, 0.9), 6, curve=4)
    wool = finish("#c8323c", 0.95, weave="rug")
    k.turn([(0.128, -0.012), (0.132, 0.02), (0.126, 0.05), (0.1, 0.09), (0.05, 0.115), (0, 0.12)], (0, 0.075, -0.004), wool, around=20)
    k.turn([(0.134, -0.02), (0.141, 0.0), (0.134, 0.022)], (0, 0.072, -0.004), finish("#8d2028", 0.95, weave="rug"), around=20)
    k.post(0.03, 0.03, (0, 0.1, 0.136), STEEL, rot=(math.pi / 2, 0, 0), around=14)
    k.ball((0.044, 0.044, 0.02), (0, 0.1, 0.152), finish("#fff3c4", 0.2, glow=1.4), around=12)
    for x, y, r in ((0.08, -0.03, 0.009), (-0.09, -0.08, 0.011), (-0.03, 0.06, 0.008)):
        k.ball((r * 2, r * 2, r * 2), (x, y, 0.105 - abs(x) * 0.25), dark, around=8)
    _fluff(k, [((x, -0.17 + abs(x) * 0.25, 0.1 - abs(x) * 0.3), 0.022) for x in (-0.09, -0.06, -0.03, 0, 0.03, 0.06, 0.09)], finish("#2f3a30", 0.95))
    return k


def unicorn():
    k = Kit("head-unicorn", 50)
    coat = finish("#f2ecfa", 0.7)
    n = 16
    rings = []
    for y, z, w, d in ((-0.13, -0.035, 0.055, 0.075), (-0.06, -0.02, 0.07, 0.095), (0.02, -0.005, 0.086, 0.105), (0.075, 0.03, 0.082, 0.085), (0.06, 0.105, 0.064, 0.062), (0.025, 0.17, 0.05, 0.05), (-0.01, 0.225, 0.046, 0.045), (-0.025, 0.25, 0.028, 0.028)):
        tip = min(1, max(0, z / 0.2)) * 1.05
        rings.append([(math.cos(a / n * TAU) * w, y + math.sin(a / n * TAU) * d * math.sin(tip), z + math.sin(a / n * TAU) * d * math.cos(tip)) for a in range(n)])
    k.skin(rings, coat, caps=(True, True))
    k.ball((0.075, 0.06, 0.06), (0, -0.018, 0.23), finish("#f0c6d6", 0.6), around=12)
    k.ball((0.012, 0.016, 0.01), (0.022, 0.0, 0.256), finish("#8d4d66", 0.6), around=8, mirror=True)
    _eyes(k, 0.07, 0.062, 0.085, 0.016, finish("#6a4bd8", 0.15))
    _ear(k, (0.045, 0.12, 0.0), (0.066, 0.215, 0.005), 0.024, 0.014, coat, finish("#f0c6d6", 0.6))
    gold = finish("#ffd98a", 0.2, 0.6, glow=0.35)
    k.turn([(0.02, 0), (0.017, 0.06), (0.012, 0.13), (0.006, 0.2), (0.0, 0.24)], (0, 0.115, 0.055), gold, rot=(0.42, 0, 0), around=10)
    k.tube([(math.cos(t * 1.9) * (0.021 - t * 0.0016), 0.115 + t * 0.0185 * math.cos(0.42) + 0.0, 0.055 + t * 0.0185 * math.sin(0.42) + math.sin(t * 1.9) * (0.021 - t * 0.0016)) for t in range(12)], 0.0032, finish("#fff3cf", 0.2, 0.4, glow=0.4), 5)
    hues = [finish(c, 0.7) for c in ("#ff8fd0", "#b48cff", "#7fd6ff")]
    for q in range(26):
        t = q / 25
        a = (q % 3 - 1) * 0.022
        y, z = 0.145 - t * 0.34, 0.055 - math.sin(t * math.pi * 0.62) * 0.165
        k.tube([(a, y, z), (a * 2.4, y + 0.005, z - 0.05), (a * 3.4, y - 0.05, z - 0.075), (a * 3, y - 0.12, z - 0.06)], [0.019, 0.017, 0.012, 0.002], hues[q % 3], 6, curve=3)
    return k


def robot():
    k = Kit("head-robot", 40)
    shell = finish("#dfe5ec", 0.25, 0.35)
    k.box((0.24, 0.2, 0.2), (0, 0.01, 0), shell, 0.05, segments=4)
    k.box((0.2, 0.13, 0.03), (0, 0.015, 0.092), GLOSS, 0.03, segments=3)
    for x in (0.045, -0.045):
        k.ball((0.04, 0.05, 0.012), (x, 0.025, 0.107), finish("#4fe6ff", 0.2, glow=1.5), around=12)
    k.box((0.06, 0.009, 0.008), (0, -0.02, 0.108), finish("#4fe6ff", 0.2, glow=1.2), 0.003)
    k.post(0.03, 0.03, (0.13, 0.01, 0), STEEL, rot=(0, 0, math.pi / 2), around=14, mirror=True)
    k.tube([(0, 0.11, -0.02), (0, 0.19, -0.02)], 0.005, CHROME, 6)
    k.ball((0.028, 0.028, 0.028), (0, 0.195, -0.02), finish("#ff5d5d", 0.2, glow=1.2), around=10)
    k.post(0.045, 0.1, (0, -0.13, -0.01), STEEL, around=14)
    return k


def snowman():
    """The whole of one, feet at 0: three great balls of snow, coal, a carrot, a scarf, a hat and two twigs. Its parts are named for the joints
    they go with."""
    k = Kit("snowman", 50)
    k.part = "pelvis"
    k.ball((0.86, 0.76, 0.84), (0, 0.38, 0), SNOW, around=24)
    k.part = "chest"
    k.ball((0.62, 0.58, 0.6), (0, 0.96, 0), SNOW, around=22)
    for y in (0.86, 0.98, 1.1):
        k.ball((0.045, 0.045, 0.03), (0, y, 0.295 - abs(y - 0.96) * 0.25), COAL, around=9)
    red = finish("#c8323c", 0.95, weave="rug")
    k.turn([(0.17, -0.05), (0.215, -0.02), (0.215, 0.03), (0.17, 0.055)], (0, 1.24, 0), red, around=20)
    k.box((0.1, 0.34, 0.035), (0.11, 1.07, 0.27), red, 0.012, rot=(-0.12, 0, 0.12))
    wood = finish("#5a3d28", 0.9, weave="wood")
    for part, s in (("elbowL", 1), ("elbowR", -1)):
        k.part = part
        k.tube([(s * 0.24, 1.08, 0), (s * 0.45, 1.16, 0.02), (s * 0.66, 1.3, 0.03)], [0.022, 0.018, 0.01], wood, 7, curve=3)
        for dx, dy in ((0.1, 0.05), (0.02, 0.12), (0.11, -0.03)):
            k.tube([(s * 0.6, 1.26, 0.03), (s * (0.6 + dx), 1.26 + dy + 0.03, 0.05)], [0.01, 0.004], wood, 5)
    k.part = "head"
    k.ball((0.44, 0.42, 0.42), (0, 1.44, 0), SNOW, around=22)
    k.ball((0.05, 0.055, 0.03), (0.075, 1.5, 0.19), COAL, around=10, mirror=True)
    k.turn([(0.032, 0), (0.026, 0.08), (0.014, 0.17), (0, 0.21)], (0, 1.44, 0.19), finish("#ef7d22", 0.6), rot=(math.pi / 2, 0, 0), around=12)
    for q in range(-3, 4):
        k.ball((0.024, 0.024, 0.016), (q * 0.032, 1.355 + q * q * 0.004, 0.19 - abs(q) * 0.006), COAL, around=7)
    k.turn([(0.0, 0.0), (0.25, 0.0), (0.26, 0.015), (0.16, 0.025), (0.155, 0.23), (0.0, 0.235)], (0, 1.61, -0.01), BLACK, rot=(-0.08, 0, 0.06), around=22)
    k.turn([(0.161, 0.03), (0.163, 0.05), (0.161, 0.075)], (0, 1.61, -0.01), red, rot=(-0.08, 0, 0.06), around=22)
    return k


MAKERS = {"head-alien": alien, "head-bear": bear, "head-cat": cat, "head-fox": fox, "head-robot": robot, "head-troll": troll, "head-unicorn": unicorn, "snowman": snowman}
