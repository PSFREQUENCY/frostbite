"""Meme Market Skate Park: poured concrete, steel coping, and the shapes the rules roll over (src/rules/skate-park.ts, in metres here)."""
import math

from forge import BLACK, CHROME, STEEL, Kit, finish

TAU = math.tau
PALE = finish("#c3c1bb", 0.5, weave="stone")
GREY = finish("#a19f99", 0.62, weave="stone")
JOINT = finish("#7f7c76", 0.85)
SKATELITE = finish("#b9834f", 0.42, weave="wood")
PLY = finish("#d2ab76", 0.6, weave="wood")
TIMBER = finish("#8c6a45", 0.85, weave="wood")
TILE = finish("#2f8fb0", 0.12, 0.05)
WHITE = finish("#f1efe8", 0.45)
COLOURS = ["#d8542f", "#e8b23a", "#2f8f86", "#3c5fa6", "#d84a86"]
LIFT = 0.045


def curve(wide, tall, parts):
    """Part of a circle from flat to nearly upright: how far out, how high."""
    r = (wide * wide + tall * tall) / (2 * tall)
    end = math.asin(min(1.0, wide / r))
    return [(r * math.sin(end * q / parts), r * (1 - math.cos(end * q / parts))) for q in range(parts + 1)]


def skatefloor():
    """The floor, 42 metres square: power-floated concrete cut in panels, scuffed, with a wave of paint across it."""
    k = Kit("skatefloor")
    k.box((42, 0.1, 42), (0, LIFT - 0.054, 0), PALE, 0.004, segments=1)
    for q in range(-4, 5):
        for size, at in (((42, 0.004, 0.028), (0, LIFT - 0.003, q * 4.6)), ((0.028, 0.004, 42), (q * 4.6, LIFT - 0.003, 0))):
            k.box(size, at, JOINT, 0, segments=1)
    for band, colour in enumerate(COLOURS[:4]):
        rows = []
        for q in range(49):
            z = -20.8 + q * 41.6 / 48
            x = 3.5 + 1.5 * math.sin(z * 0.28) + band * 0.55
            rows.append([(x, LIFT, z), (x + 0.47, LIFT, z)])
        k.skin(rows, finish(colour, 0.5), closed=False, out=(4, -9, 0), flat=True)
    return k


def skatebowl():
    """A round bowl you ride up into: a flat bottom, a curve with a band of pool tile under a steel lip, a deck, and a bank down outside."""
    k = Kit("skatebowl")
    k.turn([(4.2, LIFT), (0, LIFT)], (0, 0, 0), PALE, around=96)
    arc = [(4.2 + d, LIFT + h) for d, h in curve(3.0, 1.7, 14)]
    for low, high in zip(arc, arc[1:]):
        look = TILE if high[1] > 1.52 else PALE
        k.turn([high, low], (0, 0, 0), look, around=96)
    # Paint in the bottom and flames up the wall.
    for r0, r1, colour in ((3.5, 3.9, COLOURS[1]), (3.1, 3.3, COLOURS[0])):
        k.turn([(r1, LIFT + 0.005), (r0, LIFT + 0.005)], (0, 0, 0), finish(colour, 0.5), around=96)
    for q in range(12):
        a, long = q / 12 * TAU, 2.8 if q % 2 == 0 else 1.7
        tip = (math.sin(a) * long, LIFT + 0.006, math.cos(a) * long)
        for s, colour in ((-1, COLOURS[2]), (1, "#24324f")):
            b = a + s * TAU / 24
            side = (math.sin(b) * 0.8, LIFT + 0.006, math.cos(b) * 0.8)
            k.skin([[(0, LIFT + 0.006, 0), side], [tip, tip]], finish(colour, 0.5), closed=False, out=(tip[0] / 2, -5, tip[2] / 2), flat=True)
    k.tube([(math.sin(q / 96 * TAU) * 7.2, 1.7 + LIFT, math.cos(q / 96 * TAU) * 7.2) for q in range(96)], 0.05, STEEL, 8, closed=True)
    k.turn([(8.4, 1.7 + LIFT), (7.2, 1.7 + LIFT)], (0, 0, 0), GREY, around=96)
    k.turn([(10.8, 0.02), (9.6, 0.85 + LIFT / 2), (8.4, 1.7 + LIFT)], (0, 0, 0), PALE, around=96)
    for r, y in ((10.0, 0.567), (9.2, 1.134)):
        k.tube([(math.sin(q / 96 * TAU) * r, y + 0.024, math.cos(q / 96 * TAU) * r) for q in range(96)], 0.012, JOINT, 4, closed=True)
    # Stripes of paint up the bank.
    for q in range(10):
        a, w = q / 10 * TAU + 0.2, 0.055
        rows = [[(math.sin(a + s * w) * r, y + 0.03, math.cos(a + s * w) * r) for s in (-1, 1)] for r, y in ((10.75, 0.04), (9.6, 0.875), (8.45, 1.71))]
        k.skin(rows, finish(COLOURS[q % 5], 0.5), closed=False, out=(math.sin(a) * 5, -5, math.cos(a) * 5))
    return k


def pipe(name, half, flat, wide, tall, deck, face, frame, paint):
    k = Kit(name)
    arc = curve(wide, tall, 16)
    n = max(3, round(half * 2 / 1.6))
    k.box((flat * 2, 0.05, half * 2), (0, LIFT - 0.02, 0), face, 0.002, segments=1)
    for q in range(n):
        z0, z1 = -half + q * 2 * half / n, -half + (q + 1) * 2 * half / n
        for s in (-1, 1):
            for r in range(16):
                (d0, y0), (d1, y1) = arc[r], arc[r + 1]
                coloured = paint and 5 <= r + (q % 3) <= 8
                look = finish(COLOURS[(q + (s > 0)) % 5], 0.42) if coloured else face
                k.skin([[(s * (flat + d0), y0 + LIFT, z0), (s * (flat + d0), y0 + LIFT, z1)], [(s * (flat + d1), y1 + LIFT, z0), (s * (flat + d1), y1 + LIFT, z1)]], look, closed=False, out=(s * 60, -20, (z0 + z1) / 2))
            if q:
                k.tube([(s * (flat + d) - s * 0.002, y + LIFT + 0.002, z0) for d, y in arc], 0.006, JOINT, 4)
    lip = flat + wide
    for s in (-1, 1):
        top = tall + LIFT
        k.tube([(s * lip, top, -half), (s * lip, top, half)], 0.04, STEEL, 10)
        k.box((deck, 0.1, half * 2), (s * (lip + deck / 2), top - 0.05, 0), PLY if frame is TIMBER else GREY, 0.006)
        out = lip + deck
        # The back: boards on a frame, and a rail so nobody steps off it.
        rows = max(3, round(tall / 0.34))
        for q in range(rows):
            y = (q + 0.5) * (tall - 0.06) / rows
            k.box((0.03, (tall - 0.06) / rows - 0.012, half * 2), (s * (out - 0.02), y, 0), frame, 0.005, segments=1)
        posts = max(3, round(half * 2 / 1.5)) + 1
        for q in range(posts):
            z = -half + 0.05 + q * (2 * half - 0.1) / (posts - 1)
            k.box((0.09, tall, 0.09), (s * (out - 0.08), tall / 2, z), TIMBER if frame is TIMBER else BLACK, 0.008, segments=1)
            k.tube([(s * (out - 0.06), top, z), (s * (out - 0.06), top + 1.02, z)], 0.024, STEEL, 8)
        for y, r in ((1.02, 0.03), (0.55, 0.016)):
            k.tube([(s * (out - 0.06), top + y, -half + 0.04), (s * (out - 0.06), top + y, half - 0.04)], r, STEEL, 8)
        # The ends, cut to the curve.
        for e in (-1, 1):
            z = e * half
            side = [[(s * (flat + d), y + LIFT, z), (s * (flat + d), 0, z)] for d, y in arc] + [[(s * out, top, z), (s * out, 0, z)]]
            k.skin(side, frame, closed=False, out=(0, 0.5, 0))
            k.tube([(s * (flat + d), y + LIFT, z) for d, y in arc], 0.022, STEEL, 6)
            k.tube([(s * out - s * 0.06, top + 1.02, z - e * 0.04), (s * (lip + 0.1), top + 1.02, z - e * 0.04), (s * (lip + 0.1), top, z - e * 0.04)], 0.024, STEEL, 8)
    return k


def skatemini():
    """A mini ramp, 1.1 metres high, in skatelite on a timber frame."""
    return pipe("skatemini", 3.3, 1.3, 1.7, 1.1, 0.9, SKATELITE, TIMBER, False)


def skatepipe():
    """A half pipe, 2.1 metres high, poured and painted."""
    return pipe("skatepipe", 4.8, 1.7, 2.5, 2.1, 1.1, PALE, GREY, True)


def skatevert():
    """A vert ramp, three metres to an upright lip, blue sheet on black steel."""
    return pipe("skatevert", 4.2, 1.7, 2.9, 3.0, 1.2, finish("#3f7fb8", 0.34, weave="brushed"), finish("#23272e", 0.6, weave="brushed"), False)


def skatehill():
    """The big hill: a dome of concrete twelve metres across and 2.6 high, ringed with paint."""
    k = Kit("skatehill")
    high = lambda r: LIFT + 2.6 * (1 - (r / 6) ** 2) ** 2
    rows = [q * 0.25 for q in range(25)]
    for a, b in zip(rows, rows[1:]):
        look = finish(COLOURS[int(a // 1.25) % 5], 0.5) if 0.5 <= (a % 1.25) < 0.75 else PALE
        k.turn([(b, high(b)), (a, high(a))], (0, 0, 0), look, around=72)
    k.turn([(6.05, 0.01), (6.0, LIFT)], (0, 0, 0), PALE, around=72)
    return k


def skatetable():
    """A table top: four ramps up to a flat top, its edges in steel angle, the ramps chevroned."""
    k = Kit("skatetable")
    (tx, tz), (rx, rz), h = (1.2, 1.2), (2.0, 1.4), 0.8
    top = [(-tx, tz), (tx, tz), (tx, -tz), (-tx, -tz)]
    foot = [(-tx - rx, tz + rz), (tx + rx, tz + rz), (tx + rx, -tz - rz), (-tx - rx, -tz - rz)]
    k.skin([[(x, h + LIFT, z) for x, z in top[:2]], [(x, h + LIFT, z) for x, z in (top[3], top[2])]], GREY, closed=False, out=(0, -9, 0))
    for q in range(4):
        n = (q + 1) % 4
        ring = [[(top[j][0], h + LIFT, top[j][1]) for j in (q, n)], [(foot[j][0], LIFT, foot[j][1]) for j in (q, n)]]
        k.skin(ring, PALE, closed=False, out=(0, -9, 0))
        k.tube([ring[0][0], ring[0][1]], 0.022, STEEL, 6)
        k.tube([ring[0][0], ring[1][0]], 0.016, STEEL, 6)
    for s in (-1, 1):
        for q in range(3):
            d = 0.35 + q * 0.5
            up = lambda e: h * (1 - e / rx) + LIFT + 0.012
            rows = [[(s * (tx + d + abs(z) * 0.3), up(d + abs(z) * 0.3), z), (s * (tx + d + 0.24 + abs(z) * 0.3), up(d + 0.24 + abs(z) * 0.3), z)] for z in (-1.1, -0.55, 0, 0.55, 1.1)]
            k.skin(rows, finish(COLOURS[q], 0.5), closed=False, out=(s * (tx + d), -9, 0), flat=True)
    return k


def skaterollers():
    """Three rollers in a row, to pump over without a push."""
    k = Kit("skaterollers")
    def high(x, z):
        u = ((x + 7.5) % 5.0 - 2.5) / 2.5
        return LIFT + 0.55 * (1 - u * u) ** 2 * min(1.0, max(0.0, (2.8 - abs(z)) / 0.8))
    xs = [-7.5 + q * 0.25 for q in range(61)]
    zs = [-2.8, -2.6, -2.4, -2.2, -2.0, -1.0, 0, 1.0, 2.0, 2.2, 2.4, 2.6, 2.8]
    def look(row, k_):
        u = abs((xs[row] + 0.125 + 7.5) % 5.0 - 2.5)
        return finish(COLOURS[int((xs[row] + 7.5) // 5) + 1], 0.5) if u < 0.4 else PALE
    k.skin([[(x, high(x, z), z) for z in zs] for x in xs], look, closed=False, out=(0, -20, 0))
    return k


def boardrack():
    """The rack of boards by the way in: a steel frame, seven decks standing in it, helmets on the end."""
    k = Kit("boardrack")
    for s in (-1, 1):
        k.tube([(s * 1.1, 0, 0.3), (s * 1.1, 1.15, 0), (s * 1.1, 0, -0.3)], 0.025, BLACK, 8)
    for y, z in ((1.15, 0), (0.3, 0.22), (0.3, -0.22)):
        k.tube([(-1.1, y, z), (1.1, y, z)], 0.02, BLACK, 8)
    for q in range(7):
        x = -0.9 + q * 0.3
        colour = finish(COLOURS[q % 5], 0.35)
        rows = []
        for t in range(13):
            v = -0.4 + t * 0.8 / 12
            kick = 0.05 * max(0, (abs(v) - 0.24) / 0.16) ** 1.6
            w = 0.1 * max(0.06, 1 - max(0, (abs(v) - 0.27) / 0.131) ** 2) ** 0.5
            rows.append([(x + 0.02 + kick, 0.62 + v, -w + 0.12 - v * 0.28), (x + 0.02 + kick, 0.62 + v, w + 0.12 - v * 0.28), (x + 0.006 + kick, 0.62 + v, w + 0.12 - v * 0.28), (x + 0.006 + kick, 0.62 + v, -w + 0.12 - v * 0.28)])
        k.skin(rows, colour, caps=(True, True))
        for v in (-0.225, 0.225):
            k.tube([(x + 0.06, 0.62 + v, 0.035 - v * 0.28), (x + 0.06, 0.62 + v, 0.205 - v * 0.28)], 0.01, STEEL, 6)
            for s in (-1, 1):
                k.post(0.027, 0.03, (x + 0.06, 0.62 + v, 0.12 + s * 0.09 - v * 0.28), finish("#f4ead0", 0.4), rot=(math.pi / 2, 0, 0), around=12)
    for q, colour in enumerate((COLOURS[0], COLOURS[3], "#f1efe8")):
        x = -0.55 + q * 0.5
        k.turn([(0.115, -0.05), (0.13, 0.02), (0.115, 0.09), (0.07, 0.135), (0, 0.15)], (x, 1.2, 0), finish(colour, 0.3), around=20)
        k.tube([(x - 0.1, 1.16, 0.02), (x, 1.06, 0.06), (x + 0.1, 1.16, 0.02)], 0.006, BLACK, 5, curve=3)
    k.box((1.0, 0.3, 0.02), (0, 1.62, 0), WHITE, 0.01)
    for s in (-1, 1):
        k.tube([(s * 0.42, 1.15, 0), (s * 0.42, 1.5, 0)], 0.014, CHROME, 6)
    return k


MAKERS = {f.__name__: f for f in (skatefloor, skatebowl, skatemini, skatepipe, skatevert, skatehill, skatetable, skaterollers, boardrack)}
