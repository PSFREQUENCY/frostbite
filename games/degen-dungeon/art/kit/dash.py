"""The Degen Dash's course: the lighting truss its gates are put up on, and Miss Mirinda's ticket desk."""
import math

from city import SHELL, TAU
from forge import BLACK, CHROME, PAINT, RUBBER, STEEL, Kit, finish
from home import BRASS

NEON = finish("#5ff5e4", 0.3, glow=1.3)
GOLD = finish("#e0ab3c", 0.26, 0.9)
CARD = finish("#f0cf73", 0.5, 0.2)
BAG = finish("#1f2530", 0.95, weave="cloth")
CASE = finish("#1a2130", 0.4, 0.3)
HALF = 0.17


def truss(k, along, long, bays):
    """A square truss on its middle line: four tubes, and a zigzag of thin ones on every side. `along` puts (across, along, deep) in place."""
    for a in (-HALF, HALF):
        for b in (-HALF, HALF):
            k.tube([along(a, 0, b), along(a, long, b)], 0.024, STEEL, 8)
    step = long / bays
    for q in range(bays):
        lean = (-HALF, HALF) if q % 2 else (HALF, -HALF)
        for s in (-HALF, HALF):
            k.tube([along(lean[0], q * step, s), along(lean[1], (q + 1) * step, s)], 0.011, STEEL, 5)
            k.tube([along(s, q * step, lean[0]), along(s, (q + 1) * step, lean[1])], 0.011, STEEL, 5)


def dashpost():
    """One leg of a gate, five metres: a truss tower on a steel plate, held down by sandbags, a tube of neon up its middle and a lamp on top."""
    k = Kit("dashpost")
    k.box((0.95, 0.03, 0.95), (0, 0.015, 0), STEEL, 0.006)
    truss(k, lambda a, y, b: (a, 0.03 + y, b), 4.97, 10)
    k.tube([(0, 0.25, 0), (0, 4.9, 0)], 0.035, NEON, 8)
    for y in (0.06, 4.97):
        k.box((0.42, 0.05, 0.42), (0, y, 0), CASE, 0.01)
    for q, (x, z, turn) in enumerate(((0.33, 0.0, 0.1), (-0.33, 0.03, -0.14), (0.02, 0.33, 1.5), (-0.02, -0.33, 1.62))):
        k.cushion((0.24, 0.13, 0.5), (x, 0.1, z), BAG, (0, turn, 0.05 * (q - 1)), 0.5, detail=6)
    # A stage lamp on its yoke, tipped down over the way.
    k.box((0.16, 0.06, 0.16), (0, 5.03, 0), BLACK, 0.015)
    for s in (-1, 1):
        k.box((0.02, 0.24, 0.07), (s * 0.13, 5.17, 0), BLACK, 0.006)
    k.turn([(0, -0.15), (0.09, -0.15), (0.115, -0.1), (0.115, 0.1), (0.13, 0.15), (0.12, 0.16), (0, 0.14)], (0, 5.22, 0), BLACK, (1.15, 0, 0), 18)
    k.turn([(0, 0.145), (0.1, 0.15), (0.1, 0.165), (0, 0.18)], (0, 5.22, 0), finish("#fff3d6", 0.1, glow=1.2), (1.15, 0, 0), 18)
    return k


def dashbeam():
    """A metre of the same truss lying across, to be laid end to end."""
    k = Kit("dashbeam")
    truss(k, lambda a, x, b: (x - 0.5, a, b), 1.0, 2)
    return k


def dashdesk():
    """Miss Mirinda's desk: a bowed counter in the thing's paint with gold rails, tickets on a roll and in stacks, a cash box, a brass bell, and
    a board over it on two posts (its face is left for the sign). Its front is to +z."""
    k = Kit("dashdesk")
    wide = 1.0
    def plan(out, n=22):
        front = [(wide * math.sin((q / n - 0.5) * 2 * 1.2) / math.sin(1.2), 0.1 + 0.3 * math.cos((q / n - 0.5) * 2 * 1.2)) for q in range(n + 1)]
        return [(x * (1 + out / wide), z + out) for x, z in front] + [(wide + out, -0.36 - out), (-wide - out, -0.36 - out)]
    ring = lambda out, y: [(x, y, z) for x, z in plan(out)]
    k.skin([ring(-0.05, 0.0), ring(-0.05, 0.1)], BLACK, caps=(True, False))
    k.skin([ring(-0.05, 0.1), ring(0.0, 0.1), ring(0.0, 0.96), ring(-0.03, 0.96)], PAINT)
    # Fluted: gold ribs down the front, a rail at the foot and under the top.
    n = 22
    for q in range(1, n, 2):
        x, z = plan(0.004)[q]
        k.tube([(x, 0.17, z), (x, 0.88, z)], 0.011, GOLD, 6)
    for y, r in ((0.14, 0.014), (0.91, 0.014)):
        k.tube([(x, y, z) for x, z in plan(0.006)[: n + 1]], r, GOLD, 6)
    k.skin([ring(0.02, 0.96), ring(0.05, 0.972), ring(0.05, 1.0), ring(0.035, 1.012)], CASE, caps=(True, True))
    k.tube([(x, 0.986, z) for x, z in plan(0.052)[: n + 1]], 0.008, GOLD, 6)
    top = 1.012
    # A roll of tickets on its spindle, the end of it hanging loose.
    k.box((0.16, 0.02, 0.16), (-0.62, top + 0.01, 0.02), BLACK, 0.005)
    for s in (-1, 1):
        k.box((0.012, 0.17, 0.05), (-0.62 + s * 0.058, top + 0.095, 0.02), CHROME, 0.004)
    k.post(0.085, 0.085, (-0.62, top + 0.13, 0.02), CARD, (0, 0, math.pi / 2), 24, 0.004)
    k.post(0.018, 0.135, (-0.62, top + 0.13, 0.02), CHROME, (0, 0, math.pi / 2), 12)
    k.skin([[(-0.62 + s * 0.04, y, z) for s in (-1, 1)] for y, z in ((top + 0.13, 0.106), (top + 0.05, 0.115), (top + 0.008, 0.15), (top + 0.004, 0.24))], CARD, closed=False)
    # Stacks of them, banded.
    for x, z, high, turn in ((-0.34, 0.08, 0.05, 0.2), (-0.2, 0.0, 0.032, -0.12), (0.68, 0.06, 0.04, 0.35)):
        k.box((0.075, high, 0.165), (x, top + high / 2, z), CARD, 0.002, (0, turn, 0))
        k.box((0.078, high + 0.002, 0.022), (x, top + high / 2, z), RUBBER, 0.001, (0, turn, 0))
    # The cash box, shut, and a bell to ring.
    k.box((0.3, 0.11, 0.21), (0.32, top + 0.055, -0.08), CASE, 0.012)
    k.box((0.302, 0.012, 0.212), (0.32, top + 0.083, -0.08), GOLD, 0.003)
    k.post(0.016, 0.02, (0.32, top + 0.05, 0.03), BRASS, (math.pi / 2, 0, 0), 14)
    k.turn([(0.062, 0), (0.062, 0.012), (0.05, 0.02), (0.046, 0.034), (0.03, 0.052), (0.006, 0.058), (0.006, 0.07), (0.01, 0.072), (0.008, 0.08), (0, 0.082)], (0.04, top, 0.14), BRASS, around=22)
    # The board over it.
    for s in (-1, 1):
        k.post(0.026, 2.78, (s * 0.96, 1.39, -0.3), CHROME, around=12)
        k.post(0.1, 0.02, (s * 0.96, 0.01, -0.3), CHROME, around=18)
        k.ball((0.075, 0.075, 0.075), (s * 0.96, 2.81, -0.3), GOLD, around=14)
    k.box((1.86, 0.56, 0.07), (0, 2.44, -0.3), CASE, 0.014)
    for y in (2.14, 2.74):
        k.tube([(-0.95, y, -0.3), (0.95, y, -0.3)], 0.016, GOLD, 8)
    # A shade over the top of it, scalloped.
    for q in range(8):
        a, b = -0.93 + q * 0.2325, -0.93 + (q + 1) * 0.2325
        look = PAINT if q % 2 else SHELL
        rows = []
        for s in range(9):
            t = s / 8
            x = a + (b - a) * t
            drop = 0.05 * math.sin(math.pi * t)
            rows.append([(x, 2.8, -0.28), (x, 2.77, 0.02), (x, 2.67, 0.25), (x, 2.62 - drop, 0.26)])
        k.skin(rows, look, closed=False, out=(0, 0, -3))
        k.skin([[(x, y - 0.006, z - 0.004) for x, y, z in row] for row in rows], look, closed=False, out=(0, 30, 30))
    return k


MAKERS = {f.__name__: f for f in (dashpost, dashbeam, dashdesk)}
