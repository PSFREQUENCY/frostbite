"""The visitors, their great saucer with its deck to walk on, and the small saucers of the fleet."""
import math

from city import SHELL, TAU, ring_
from forge import BLACK, CHROME, GLASS, GLOSS, STEEL, Kit, finish
from home import CLEAR, mix

HULL = finish("#b9c2d2", 0.2, 0.85, weave="brushed")
DARK = finish("#1b2036", 0.35, 0.6)
DECK = finish("#39415f", 0.42, 0.55)
DECK2 = finish("#2b3150", 0.35, 0.6)
AQUA = finish("#4df0e0", 0.4, glow=1.2)
ROSE = finish("#ff4fd8", 0.4, glow=1.2)
LIME = finish("#b8ff6b", 0.4, glow=1.1)
IVORY = finish("#e8ecf6", 0.3, 0.2)
SKIN = finish("#ffffff", 0.42, 0.05, paint=1)
EYE = finish("#05050d", 0.03, 0.2)


def lathe(k, prof, look, n=72, **more):
    k.skin([ring_(n, r, r, y) for y, r in prof], look, **more)


def mothership():
    """The walk-in saucer: its deck's floor at 0, 13 metres in reach; the hull bellies out 1.8 beyond and 3.4 below it, open above under
    a ribbed glass dome."""
    k = Kit("mothership", 30)
    seams = lambda r, c: DARK if c % 12 == 0 else HULL
    lathe(k, [(-0.05, 13.05), (-0.25, 14.1), (-0.55, 14.8), (-0.85, 14.8), (-1.25, 14.0), (-1.8, 11.8), (-2.4, 8.8), (-2.9, 6.0), (-3.15, 4.2)], seams, 96)
    lathe(k, [(-3.15, 4.2), (-3.5, 3.9), (-3.7, 3.0), (-3.55, 2.5), (-3.2, 2.3)], DARK)
    lathe(k, [(-3.4, 2.75), (-3.42, 0.02)], AQUA)
    for y, r in ((-0.7, 14.84), (-2.15, 10.12)):
        k.tube([(math.cos(a / 96 * TAU) * r, y, math.sin(a / 96 * TAU) * r) for a in range(96)], 0.09, ROSE if y > -1 else AQUA, 6, closed=True)
    for q in range(24):
        t = q / 24 * TAU
        k.ball((0.42, 0.26, 0.42), (math.cos(t) * 12.9, -1.55, math.sin(t) * 12.9), AQUA if q % 2 else LIME, around=12)
        k.box((0.9, 0.05, 0.36), (math.cos(t + 0.13) * 9.6, -2.28, math.sin(t + 0.13) * 9.6), DARK, 0.02, (0, -t - 0.13, 0.36), segments=1)
    # The deck: rings of plates, lines of light between them, a grating round the beam's iris in the middle.
    for r0, r1, look in ((0, 1.9, DARK), (2.0, 5.4, DECK), (5.5, 9.0, DECK2), (9.1, 12.95, DECK)):
        lathe(k, [(0, max(r0, 0.02)), (0, r1)], look, 72, out=(0, -9, 0))
    for r in (1.95, 5.45, 9.05):
        k.turn([(r + 0.045, -0.004), (r + 0.045, 0.006), (r - 0.045, 0.006), (r - 0.045, -0.004)], (0, 0, 0), AQUA, around=96)
    for q in range(18):
        t = q / 18 * TAU
        c, s = math.cos(t), math.sin(t)
        for a, b in ((2.05, 5.35), (5.55, 8.95), (9.15, 12.8)):
            m = (a + b) / 2
            k.box((b - a, 0.006, 0.03), (c * m, 0.002, s * m), DARK, 0, (0, -t, 0), segments=1)
    for q in range(8):
        t = q / 8 * TAU
        k.skin([[(math.cos(t + d) * r, 0.012, math.sin(t + d) * r) for r, d in ((0.3, 0), (1.75, 0.5), (1.75, 0.72), (0.34, 0.3))], [(math.cos(t + d) * r, 0.004, math.sin(t + d) * r) for r, d in ((0.3, 0), (1.75, 0.5), (1.75, 0.72), (0.34, 0.3))]], STEEL, caps=(True, True))
    # Ribs up over the dome, joined by hoops, with the glass between.
    dome = lambda a: (13.0 * math.cos(a), 6.6 * math.sin(a))
    lathe(k, [(dome(q / 12 * TAU / 4)[1], max(0.03, dome(q / 12 * TAU / 4)[0])) for q in range(13)], CLEAR, 72)
    for q in range(12):
        t = q / 12 * TAU
        k.tube([(math.cos(t) * dome(p / 14 * TAU / 4 * 0.93)[0], dome(p / 14 * TAU / 4 * 0.93)[1], math.sin(t) * dome(p / 14 * TAU / 4 * 0.93)[0]) for p in range(15)], [0.2 - 0.008 * p for p in range(15)], IVORY, 8)
        k.tube([(math.cos(t) * (dome(p / 14 * TAU / 4 * 0.93)[0] - 0.2), dome(p / 14 * TAU / 4 * 0.93)[1] - 0.05, math.sin(t) * (dome(p / 14 * TAU / 4 * 0.93)[0] - 0.2)) for p in range(15)], 0.025, AQUA, 5)
    for a in (0.42, 0.85):
        r, y = dome(a)
        k.tube([(math.cos(q / 72 * TAU) * r, y, math.sin(q / 72 * TAU) * r) for q in range(72)], 0.07, IVORY, 7, closed=True)
    r, y = dome(TAU / 4 * 0.93)
    k.turn([(r + 0.25, y - 0.1), (r + 0.2, y + 0.12), (0, y + 0.2)], (0, 0, 0), IVORY, around=36)
    k.turn([(r, y - 0.12), (0, y - 0.05)], (0, 0, 0), AQUA, around=36)
    # A rail and a bench of consoles round the rim.
    lathe(k, [(0, 12.95), (0.55, 12.95), (0.62, 12.7), (0.62, 12.35), (0.5, 12.25), (0, 12.4)], IVORY)
    k.turn([(12.2, 0.44), (12.17, 0.47), (12.2, 0.5)], (0, 0, 0), ROSE, around=96)
    for q in range(12):
        t = (q + 0.5) / 12 * TAU
        c, s = math.cos(t), math.sin(t)
        at = lambda u, y, v: (c * (12.3 - u) - s * v, y, s * (12.3 - u) + c * v)
        turn = (0, -t - TAU / 4, 0)
        k.skin([[at(u, y, v) for v in (-0.9, -0.45, 0, 0.45, 0.9)] for u, y in ((0, 0), (0.12, 0.7), (0.5, 0.92), (0.0, 1.22), (-0.2, 1.24))], IVORY, closed=False, out=at(-3, 0.5, 0))
        k.skin([[at(u, y, v) for v in (-0.78, 0.78)] for u, y in ((0.43, 0.945), (0.06, 1.2))], (AQUA, LIME, ROSE)[q % 3], closed=False, out=at(-2, -3, 0))
        for b in range(6):
            k.ball((0.07, 0.04, 0.07), at(0.36, 0.86, -0.6 + b * 0.24), (ROSE, AQUA, LIME)[b % 3], around=8)
    return k


def podium_():
    """The envoy's podium: three stepped discs, the edges lit."""
    k = Kit("podium")
    for r, y in ((1.15, 0.12), (0.98, 0.24), (0.8, 0.35)):
        k.turn([(r, y - 0.12), (r, y - 0.02), (r - 0.03, y), (0, y)], (0, 0, 0), IVORY, around=48)
        k.turn([(r + 0.004, y - 0.07), (r + 0.012, y - 0.055), (r + 0.004, y - 0.04)], (0, 0, 0), AQUA, around=48)
    return k


def starstall():
    """The star stall: a floating crescent of a counter, open toward +x, over its ring of light, with bowls for what it sells."""
    k = Kit("starstall")
    arc = [(-0.72 + q / 24 * 1.44) * TAU / 2 + TAU / 2 for q in range(25)]
    rows = []
    for r, y in ((0.62, 0.62), (0.75, 0.5), (1.05, 0.55), (1.2, 0.85), (1.22, 1.0), (1.16, 1.05), (0.68, 1.05), (0.62, 1.0)):
        rows.append([(math.cos(t) * r, y, math.sin(t) * r) for t in arc])
    k.skin([[row[q] for row in rows] for q in range(25)], finish("#4b2a80", 0.25, 0.5), caps=(True, True))
    k.tube([(math.cos(t) * 1.21, 0.93, math.sin(t) * 1.21) for t in arc], 0.025, ROSE, 6)
    k.turn([(0.5, 0.0), (0.95, 0.0), (0.95, 0.03), (0.5, 0.03)], (0, 0, 0), AQUA, around=48)
    for q in range(3):
        t = TAU / 2 + (q - 1) * 0.75
        k.turn([(0.04, 0), (0.1, 0.02), (0.17, 0.1), (0.16, 0.1), (0, 0.03)], (math.cos(t) * 0.92, 1.05, math.sin(t) * 0.92), CHROME, around=24)
    return k


def visitor():
    """A visitor, 1.7 metres, facing +z: a slim pear of a body, a great smooth head with wide dark eyes; the head and an arm are parts."""
    k = Kit("visitor", 60)
    n = 32
    body = []
    for y, a, b, z in ((0.32, 0.03, 0.03, 0), (0.36, 0.17, 0.15, 0), (0.46, 0.25, 0.22, 0.01), (0.6, 0.26, 0.23, 0.02), (0.78, 0.2, 0.17, 0.01), (0.94, 0.17, 0.13, 0), (1.04, 0.13, 0.1, 0), (1.1, 0.07, 0.065, 0), (1.24, 0.06, 0.06, 0.01)):
        body.append(ring_(n, a, b, y, cz=z))
    k.skin(body, SKIN, caps=(True, True))
    k.turn([(0.205, 0.755), (0.225, 0.78), (0.21, 0.81)], (0, 0, 0.012), IVORY, around=32, squash=0.9)
    k.ball((0.09, 0.09, 0.05), (0, 0.79, 0.2), AQUA, around=14)
    for s in (1, -1):
        k.tube([(s * 0.1, 0.44, 0), (s * 0.115, 0.24, 0.03), (s * 0.115, 0.05, 0)], [0.075, 0.045, 0.036], SKIN, 12, curve=3)
        k.ball((0.12, 0.06, 0.2), (s * 0.115, 0.03, 0.05), SKIN, around=14)
        for q in (-1, 0, 1):
            k.ball((0.04, 0.036, 0.07), (s * 0.115 + q * 0.035, 0.022, 0.145), SKIN, around=8)
    return k


def visitorhead():
    """Its head, its neck at 0."""
    k = Kit("visitorhead", 60)
    n = 40
    rows = []
    for y, a, f, b in ((-0.06, 0.05, 0.05, 0.05), (-0.03, 0.1, 0.12, 0.09), (0.03, 0.15, 0.2, 0.14), (0.12, 0.23, 0.26, 0.23), (0.24, 0.32, 0.29, 0.32), (0.36, 0.36, 0.29, 0.38), (0.48, 0.34, 0.25, 0.37), (0.58, 0.25, 0.17, 0.29), (0.64, 0.14, 0.09, 0.16), (0.665, 0.01, 0.01, 0.01)):
        rows.append([(math.cos(t / n * TAU) * a, y, math.sin(t / n * TAU) * (f if math.sin(t / n * TAU) > 0 else b)) for t in range(n)])
    k.skin(rows, SKIN, caps=(True, True))
    for s in (1, -1):
        k.ball((0.25, 0.16, 0.09), (s * 0.155, 0.235, 0.225), EYE, (0.05, s * 0.5, s * 0.42), 26)
        k.ball((0.045, 0.03, 0.02), (s * 0.125, 0.275, 0.268), finish("#ffffff", 0.2, glow=1.0), around=8)
        k.tube([(s * 0.12, 0.6, 0), (s * 0.17, 0.78, 0.02), (s * 0.25, 0.9, 0.06)], [0.02, 0.012, 0.01], SKIN, 8, curve=3)
        k.ball((0.075, 0.075, 0.075), (s * 0.26, 0.91, 0.062), ROSE if s > 0 else AQUA, around=14)
        k.ball((0.014, 0.012, 0.01), (s * 0.022, 0.115, 0.258), BLACK, around=6)
    k.tube([(-0.055, 0.055, 0.213), (0, 0.042, 0.226), (0.055, 0.055, 0.213)], 0.008, finish("#5a3a4a", 0.5), 6)
    return k


def visitorarm():
    """Its arm, hanging from the shoulder at 0."""
    k = Kit("visitorarm", 60)
    k.tube([(0, 0.02, 0), (0.05, -0.24, 0.0), (0.045, -0.48, 0.05)], [0.05, 0.034, 0.028], SKIN, 12, curve=3)
    k.ball((0.07, 0.09, 0.05), (0.045, -0.52, 0.055), SKIN, around=12)
    for q in range(3):
        k.tube([(0.02 + q * 0.026, -0.55, 0.06), (0.012 + q * 0.034, -0.63, 0.075), (0.014 + q * 0.034, -0.68, 0.1)], [0.013, 0.011, 0.014], SKIN, 7)
    return k


def saucer():
    """A saucer of the fleet, 4.4 metres in reach, its rim at 0."""
    k = Kit("saucer", 30)
    lathe(k, [(0.62, 1.55), (0.5, 2.1), (0.28, 3.4), (0.08, 4.3), (0.0, 4.42), (-0.08, 4.3), (-0.3, 3.3), (-0.52, 2.2), (-0.62, 1.7)], lambda r, c: DARK if c % 9 == 0 and r not in (3, 4) else HULL, 72)
    k.tube([(math.cos(a / 72 * TAU) * 4.42, 0, math.sin(a / 72 * TAU) * 4.42) for a in range(72)], 0.07, ROSE, 6, closed=True)
    k.turn([(1.7, -0.62), (1.6, -0.8), (1.2, -0.92), (0, -0.95)], (0, 0, 0), AQUA, around=40)
    k.turn([(1.55, 0.62), (1.62, 0.7), (1.5, 0.76), (1.46, 0.62)], (0, 0, 0), CHROME, around=48)
    lathe(k, [(0.7 + 1.0 * math.sin(q / 9 * TAU / 4), max(0.02, 1.48 * math.cos(q / 9 * TAU / 4))) for q in range(10)], CLEAR, 40)
    k.turn([(0.5, 0.62), (0.5, 0.75), (0.2, 0.8), (0, 0.8)], (0, 0, 0), DARK, around=20)
    k.ball((0.36, 0.42, 0.34), (0, 1.12, 0.05), finish("#a9e8c8", 0.4), around=20)
    for s in (1, -1):
        k.ball((0.14, 0.09, 0.06), (s * 0.085, 1.13, 0.2), EYE, (0, s * 0.4, s * 0.4), 12)
    for q in range(12):
        t = q / 12 * TAU
        k.ball((0.34, 0.2, 0.34), (math.cos(t) * 3.55, 0.27, math.sin(t) * 3.55), LIME if q % 2 else AQUA, around=14)
    return k


MAKERS = {"mothership": mothership, "podium": podium_, "starstall": starstall, "visitor": visitor, "visitorhead": visitorhead, "visitorarm": visitorarm, "saucer": saucer}
