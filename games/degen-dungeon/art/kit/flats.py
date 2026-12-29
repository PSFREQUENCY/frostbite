"""The flat behind a window up a wall, in the frame of someone looking out of it: the street is +z, and the room runs back from z = 0."""
import math

from forge import BLACK, CHROME, GLASS, LAMP, Kit, finish
from home import BRASS, LINEN, OAK, WALNUT, WHITE

HALF, DEEP, TALL = 2.9, 5.0, 2.75
SILL, HEAD, WIDE = 0.55, 2.15, 0.62
PLASTER = finish("#ffffff", 0.92, paint=1)
TRIM = finish("#efece4", 0.45)
CARD = finish("#b58a5a", 0.9)
BRICK = finish("#7a4a3c", 0.95, weave="stone")


def _even(k):
    """Packed without the shade baked into corners: a room's walls are single planes from corner to corner."""
    k.pack = lambda: Kit.pack(k, shade=False)
    return k


def _sashes(k, z, up=0.0):
    """A tall sash window: its frame, the upper half fixed, the lower one its own piece, to slide up."""
    for x in (-1, 1):
        k.box((0.07, HEAD - SILL + 0.14, 0.16), (x * (WIDE + 0.035), (HEAD + SILL) / 2, z), TRIM, 0.008)
    for y in (SILL - 0.035, HEAD + 0.035):
        k.box((WIDE * 2 + 0.14, 0.07, 0.16), (0, y, z), TRIM, 0.008)
    mid = (SILL + HEAD) / 2
    for part, y0, y1, at in (("", mid, HEAD, z + 0.03), ("sash", SILL, mid + 0.04, z - 0.03)):
        k.part = part
        k.box((WIDE * 2, y1 - y0 - 0.05, 0.012), (0, (y0 + y1) / 2, at), GLASS, 0.002, segments=1)
        for y in (y0 + 0.025, y1 - 0.02):
            k.box((WIDE * 2, 0.05, 0.045), (0, y, at), TRIM, 0.006)
        for x in (-WIDE + 0.022, 0, WIDE - 0.022):
            k.box((0.045 if x else 0.022, y1 - y0, 0.04), (x, (y0 + y1) / 2, at), TRIM, 0.005)
        if part:
            k.box((0.09, 0.03, 0.03), (0, y1 + 0.005, at - 0.03), BRASS, 0.008)
    k.part = ""


def flat():
    """Walls papered in the flat's own colour over a panelled dado, boards underfoot, a coved ceiling, the window with its curtains and
    radiator, and the front door at the back."""
    k = Kit("flat", 30)
    boards = [finish(c, 0.5, weave="wood") for c in ("#8c6038", "#94683f", "#835832")]
    n = 29
    for q in range(n):
        w = HALF * 2 / n
        x = -HALF + (q + 0.5) * w
        cut = (q * 1.7) % 3.6 + 0.6
        k.box((w - 0.004, 0.03, cut), (x, -0.015, -cut / 2), boards[q % 3], 0.002, segments=1)
        k.box((w - 0.004, 0.03, DEEP - cut - 0.004), (x, -0.015, -(DEEP + cut) / 2), boards[(q + 1) % 3], 0.002, segments=1)
    k.box((HALF * 2, 0.02, DEEP), (0, -0.045, -DEEP / 2), BLACK, 0, segments=1)
    k.box((HALF * 2 + 0.2, 0.06, DEEP + 0.2), (0, TALL + 0.03, -DEEP / 2), WHITE, 0, segments=1)
    # walls: the window's in four pieces round it
    t = 0.1
    k.box((HALF - WIDE, TALL, t), ((HALF + WIDE) / 2, TALL / 2, t / 2), PLASTER, 0, segments=1, mirror=True)
    k.box((WIDE * 2, SILL, t), (0, SILL / 2, t / 2), PLASTER, 0, segments=1)
    k.box((WIDE * 2, TALL - HEAD, t), (0, (TALL + HEAD) / 2, t / 2), PLASTER, 0, segments=1)
    k.box((t, TALL, DEEP), (HALF + t / 2, TALL / 2, -DEEP / 2), PLASTER, 0, segments=1, mirror=True)
    k.box((HALF * 2, TALL, t), (0, TALL / 2, -DEEP - t / 2), PLASTER, 0, segments=1)
    # cove, picture rail, dado and skirting right round (left open at the window and the front door)
    def run(y, h, d, look, gap=False):
        k.box((d, h, DEEP), (HALF - d / 2, y, -DEEP / 2), look, 0.006, segments=1, mirror=True)
        if gap:
            k.box((HALF - 0.68, h, d), ((HALF + 0.68) / 2, y, -d / 2), look, 0.006, segments=1, mirror=True)
            k.box((HALF - 1.6, h, d), (-(HALF + 1.6) / 2, y, -DEEP + d / 2), look, 0.006, segments=1)
            k.box((HALF + 0.6, h, d), ((HALF - 0.6) / 2, y, -DEEP + d / 2), look, 0.006, segments=1)
        else:
            k.box((HALF * 2, h, d), (0, y, -d / 2), look, 0.006, segments=1)
            k.box((HALF * 2, h, d), (0, y, -DEEP + d / 2), look, 0.006, segments=1)
    run(TALL - 0.05, 0.1, 0.09, WHITE)
    run(TALL - 0.36, 0.035, 0.03, TRIM)
    run(0.075, 0.15, 0.03, TRIM, True)
    run(0.92, 0.045, 0.035, TRIM, True)
    for side in (1, -1):
        for q in range(5):
            z = -0.55 - q * 0.98
            for y, h, d in ((0.24, 0.018, 0.84), (0.83, 0.018, 0.84)):
                k.box((0.016, h, d), (side * (HALF - 0.008), y, z), TRIM, 0.004, segments=1)
            for dz in (-0.42, 0.42):
                k.box((0.016, 0.6, 0.018), (side * (HALF - 0.008), 0.535, z + dz), TRIM, 0.004, segments=1)
    # window: architrave, board, curtains on their pole, radiator under it
    _sashes(k, 0.02)
    k.box((WIDE * 2 + 0.3, 0.05, 0.26), (0, SILL - 0.045, -0.08), TRIM, 0.015)
    k.box((0.1, HEAD - SILL + 0.1, 0.03), (WIDE + 0.12, (HEAD + SILL) / 2, -0.015), TRIM, 0.008, mirror=True)
    k.box((WIDE * 2 + 0.34, 0.11, 0.03), (0, HEAD + 0.1, -0.015), TRIM, 0.008)
    k.tube([(-1.15, HEAD + 0.2, -0.13), (1.15, HEAD + 0.2, -0.13)], 0.014, BRASS, 10)
    k.ball((0.06, 0.06, 0.06), (1.17, HEAD + 0.2, -0.13), BRASS, around=12, mirror=True)
    cloth = finish("#ffffff", 0.95, paint=1, weave="cloth")
    for side in (1, -1):
        rings = []
        for q in range(25):
            f = q / 24
            x = side * (0.72 + f * 0.36)
            fold = 0.035 * math.sin(f * math.tau * 4)
            rings.append([(x + side * 0.05 * (1 - v) * (1 - f), 0.12 + v * (HEAD + 0.07 - 0.12), -0.13 + fold * (1.25 - 0.5 * v)) for v in (0, 0.3, 0.65, 1)])
        k.skin(rings, cloth, closed=False, out=(0, 1, 9))
        k.skin(rings, cloth, closed=False, out=(0, 1, -9))
    for q in range(9):
        k.box((0.075, 0.36, 0.06), (-0.4 + q * 0.1, 0.27, -0.07), TRIM, 0.02)
    k.tube([(0.47, 0.13, -0.07), (0.56, 0.13, -0.07), (0.56, 0.0, -0.07)], 0.011, CHROME, 8)
    # front door: panels, brass, a mat, a peephole
    x = -1.1
    k.box((0.92, 2.06, 0.05), (x, 1.03, -DEEP + 0.025), WALNUT, 0.006)
    for dx in (-0.2, 0.2):
        for y, h in ((0.45, 0.6), (1.4, 0.95)):
            k.box((0.3, h, 0.02), (x + dx, y, -DEEP + 0.055), WALNUT, 0.012)
    k.box((0.09, 2.12, 0.05), (x + 0.51, 1.06, -DEEP + 0.03), TRIM, 0.01)
    k.box((0.09, 2.12, 0.05), (x - 0.51, 1.06, -DEEP + 0.03), TRIM, 0.01)
    k.box((1.11, 0.1, 0.05), (x, 2.13, -DEEP + 0.03), TRIM, 0.01)
    k.ball((0.055, 0.055, 0.055), (x + 0.37, 1.0, -DEEP + 0.1), BRASS, around=14)
    k.box((0.06, 0.13, 0.014), (x + 0.37, 1.02, -DEEP + 0.056), BRASS, 0.004)
    k.box((0.8, 0.018, 0.45), (x, 0.009, -DEEP + 0.42), finish("#6b5a3a", 0.98, weave="rug"), 0.004)
    # a lamp under a paper shade
    k.tube([(0, TALL, -2.6), (0, TALL - 0.42, -2.6)], 0.006, BLACK, 6)
    k.turn([(0.0, 0.16), (0.09, 0.155), (0.2, 0.09), (0.25, 0.0), (0.2, -0.09), (0.09, -0.155), (0.0, -0.16)][::-1], (0, TALL - 0.56, -2.6), finish("#fff1d8", 0.9, glow=0.75, weave="rug"), around=28)
    return _even(k)


def flatwindow():
    """The same window from the wall outside: a stone surround and sill, the sashes, and a lit room's curtains behind the glass."""
    k = Kit("flatwindow", 30)
    stone = finish("#b9b2a4", 0.85, weave="stone")
    _sashes(k, 0.05)
    k.box((0.16, HEAD - SILL + 0.2, 0.2), (WIDE + 0.15, (HEAD + SILL) / 2, 0.03), stone, 0.015, mirror=True)
    k.box((WIDE * 2 + 0.52, 0.2, 0.24), (0, HEAD + 0.17, 0.04), stone, 0.02)
    k.box((0.2, 0.26, 0.28), (0, HEAD + 0.18, 0.05), stone, 0.02, taper=(0.75, 1))
    k.box((WIDE * 2 + 0.6, 0.11, 0.36), (0, SILL - 0.12, 0.1), stone, 0.02)
    k.box((WIDE * 2, HEAD - SILL, 0.01), (0, (HEAD + SILL) / 2, -0.12), finish("#2a1d12", 0.9, glow=0.25), 0, segments=1)
    k.box((0.3, HEAD - SILL, 0.05), (WIDE - 0.15, (HEAD + SILL) / 2, -0.07), finish("#c9a36a", 0.95, weave="cloth", glow=0.18), 0.02, mirror=True)
    k.ball((0.2, 0.26, 0.05), (0.05, HEAD - 0.42, -0.09), LAMP, around=12)
    return _even(k)


def easel():
    """A painter's easel, splashed, with the rooftops half finished on it, and a stool with jars of brushes."""
    k = Kit("easel")
    for x in (-1, 1):
        k.box((0.04, 1.85, 0.03), (x * 0.26, 0.9, 0.0), OAK, 0.006, rot=(-0.16, 0, -x * 0.09))
    k.box((0.035, 1.8, 0.03), (0, 0.86, -0.42), OAK, 0.006, rot=(0.24, 0, 0))
    k.box((0.72, 0.04, 0.09), (0, 0.78, 0.07), OAK, 0.008)
    tip = (-0.16, 0, 0)
    k.box((0.92, 0.7, 0.03), (0, 1.17, 0.0), LINEN, 0.004, rot=tip)
    def on(x, y, w, h, look, d=0.004):
        c, s = math.cos(-0.16), math.sin(-0.16)
        k.box((w, h, d), (x, 1.17 + y * c, 0.019 + y * s), look, 0.001, rot=tip, segments=1)
    on(0, 0.12, 0.86, 0.4, finish("#e58a5c", 0.7))
    on(0, 0.22, 0.86, 0.2, finish("#6b5aa8", 0.7), 0.005)
    on(0, -0.2, 0.86, 0.24, finish("#2b3358", 0.7), 0.005)
    for q in range(12):
        h = 0.1 + ((q * 7) % 5) * 0.045
        on(-0.38 + q * 0.069, -0.1 + h / 2, 0.06, h, finish(("#27305a", "#39406e", "#1d2446")[q % 3], 0.7), 0.007)
        if q % 2:
            on(-0.38 + q * 0.069, -0.04 + h / 3, 0.014, 0.02, finish("#ffd98a", 0.6, glow=0.6), 0.009)
    k.ball((0.1, 0.1, 0.012), (0.22, 1.36, -0.012), finish("#ffe2a0", 0.6, glow=0.5), around=14)
    k.post(0.19, 0.04, (0.72, 0.56, 0.12), OAK, around=20)
    for a in range(3):
        c, s = math.cos(a * 2.1), math.sin(a * 2.1)
        k.tube([(0.72 + c * 0.1, 0.55, 0.12 + s * 0.1), (0.72 + c * 0.2, 0.0, 0.12 + s * 0.2)], 0.015, OAK, 8)
    for x, z, c in ((0.66, 0.1, "#c94f3a"), (0.79, 0.16, "#3f78b5"), (0.72, 0.02, "#e2b33c")):
        k.post(0.035, 0.1, (x, 0.63, z), finish(c, 0.4), around=14)
        for q in range(3):
            k.tube([(x, 0.62, z), (x + (q - 1) * 0.05, 0.86 + q * 0.02, z + 0.02 * q)], 0.004, WALNUT, 6)
    return k


def tolet():
    """What is left in an empty flat: packing boxes, one open, and the agent's board leaning on the wall."""
    k = Kit("tolet")
    for size, at, turn in (((0.6, 0.45, 0.5), (0, 0.225, 0), 0.1), ((0.5, 0.36, 0.42), (0.03, 0.63, 0.02), -0.25), ((0.55, 0.4, 0.45), (0.02, 0.2, 0.66), 0.35)):
        k.box(size, at, CARD, 0.006, rot=(0, turn, 0))
        k.box((size[0] * 1.004, size[1] * 1.004, 0.07), at, finish("#d8c39a", 0.4), 0.004, rot=(0, turn, 0))
    k.box((0.27, 0.01, 0.45), (0.33, 0.43, 0.58), CARD, 0.002, rot=(0, 0.35, 0.7))
    k.box((0.04, 1.2, 0.62), (-0.36, 0.62, -0.1), WHITE, 0.006, rot=(0, 0, 0.12))
    k.box((0.012, 0.34, 0.5), (-0.36, 0.86, -0.1), finish("#c8102e", 0.5), 0.002, rot=(0, 0, 0.12))
    return k


def looseboard():
    """A floorboard with one end up, and a biscuit tin under it."""
    k = Kit("looseboard")
    k.box((0.26, 0.004, 0.5), (0, 0.004, 0), finish("#0d0906", 0.95), 0, segments=1)
    k.box((0.2, 0.03, 0.62), (0.05, 0.09, -0.02), finish("#a0713f", 0.5, weave="wood"), 0.004, rot=(0.2, 0.12, 0.05))
    k.post(0.09, 0.05, (-0.01, 0.03, 0.12), finish("#c94f3a", 0.35, 0.4), around=22)
    k.post(0.075, 0.012, (-0.01, 0.06, 0.12), BRASS, around=22)
    return k


MAKERS = {"easel": easel, "flat": flat, "flatwindow": flatwindow, "looseboard": looseboard, "tolet": tolet}
