"""What each kind of shop has in it. Every thing stands on the floor at its middle, its front to +z."""
import math

from forge import BLACK, CHROME, GLASS, GLOSS, RUBBER, STEEL, TAIL, Kit, finish
from home import BRASS, CLAY, CLEAR, CREAM, GLOW, LINEN, MARBLE, OAK, WALNUT, WHITE, mix
from street import CAST, CYAN, IRON

TAU = math.tau
LEATHER = finish("#ffffff", 0.45, paint=1, weave="leather")
PAINTED = finish("#ffffff", 0.4, paint=1)
LIT = finish("#ffffff", 0.4, paint=1, glow=1.0)
INNER = finish("#f3f8fb", 0.5, glow=0.35)
GOODS = [finish(c, 0.4) for c in ("#e2543f", "#e8b21a", "#2fa58a", "#d86aa0", "#3f7fd0", "#e8803a", "#7a4fb0", "#f0eee6")]
COPPER = finish("#b8683f", 0.28, 0.9)


def goods(k, x0, x1, y, z, seed, deep=0.1):
    """A row of packets, tins, bottles and bags along a shelf."""
    x = x0
    while x < x1 - 0.16:
        seed = (seed * 16807 + 11) % 2147483647
        kind, look = seed % 4, GOODS[(seed >> 4) % 8]
        many = 2 + (seed >> 9) % 3
        for _ in range(many):
            if kind == 0:
                w = 0.075
                if x + w > x1:
                    break
                k.post(0.033, 0.11, (x + w / 2, y + 0.055, z), look, around=10, bevel=0.004)
            elif kind == 1:
                w = 0.13
                if x + w > x1:
                    break
                k.box((0.115, 0.19, 0.05), (x + w / 2, y + 0.095, z), look, 0.004, segments=1)
            elif kind == 2:
                w = 0.075
                if x + w > x1:
                    break
                k.turn([(0, 0), (0.03, 0), (0.032, 0.12), (0.012, 0.17), (0.012, 0.2), (0, 0.2)], (x + w / 2, y, z), look, around=9)
            else:
                w = 0.15
                if x + w > x1:
                    break
                k.cushion((0.14, 0.05, 0.19), (x + w / 2, y + 0.1, z), look, rot=(math.pi / 2 - 0.12, 0, 0), puff=0.8, detail=4)
            x += w
    return seed


def aisle():
    """A double-sided aisle of shelves, 4.5 m long along z, bare for the page's own goods, with lit price rails."""
    k = Kit("aisle")
    k.box((0.96, 0.14, 4.5), (0, 0.07, 0), GLOSS, 0.01)
    k.box((0.05, 1.5, 4.5), (0, 0.85, 0), finish("#d9dcde", 0.5), 0.004)
    for y in (0.27, 0.67, 1.07, 1.46):
        k.box((0.94, 0.025, 4.48), (0, y, 0), finish("#c9cdd0", 0.4, 0.3), 0.004)
        k.box((0.014, 0.045, 4.48), (0.475, y, 0), finish("#f4f1e6", 0.5, glow=0.12), 0.002, segments=1, mirror=True)
        for q in range(9):
            k.box((0.004, 0.03, 0.07), (0.484, y, -2 + q * 0.5), GOODS[(q * 3) % 6], 0, mirror=True)
    for z in (-2.25, 2.25):
        k.box((0.98, 1.62, 0.03), (0, 0.81, z), PAINTED, 0.01)
    k.box((0.98, 0.03, 4.52), (0, 1.61, 0), finish("#d9dcde", 0.5), 0.006)
    return k


def freezer():
    """A wall of lit glass-door freezers, 1.4 m a bay, stocked."""
    k = Kit("freezer")
    k.box((1.4, 0.2, 0.84), (0, 0.1, 0), GLOSS, 0.01)
    k.box((1.4, 0.26, 0.84), (0, 2.1, 0), PAINTED, 0.02)
    k.box((1.36, 1.8, 0.03), (0, 1.08, -0.4), INNER, 0)
    k.box((0.02, 1.8, 0.78), (0.69, 1.08, 0), INNER, 0, mirror=True)
    k.box((0.03, 1.72, 0.03), (0.66, 1.08, 0.33), finish("#f2fbff", 0.4, glow=1.6), 0.005, mirror=True)
    seed = 7
    for r in range(4):
        y = 0.24 + r * 0.43
        k.box((1.34, 0.014, 0.62), (0, y, -0.06), STEEL, 0.002, segments=1)
        seed = goods(k, -0.64, 0.64, y + 0.007, 0.16, seed + r)
        if r % 2 == 0:
            seed = goods(k, -0.64, 0.64, y + 0.007, 0.0, seed + 5)
    for x in (-0.35, 0.35):
        k.box((0.69, 0.05, 0.05), (x, 1.94, 0.4), GLOSS, 0.008)
        k.box((0.69, 0.05, 0.05), (x, 0.23, 0.4), GLOSS, 0.008)
        k.box((0.04, 1.75, 0.05), (x - 0.325, 1.085, 0.4), GLOSS, 0.008)
        k.box((0.04, 1.75, 0.05), (x + 0.325, 1.085, 0.4), GLOSS, 0.008)
        k.box((0.62, 1.68, 0.008), (x, 1.085, 0.4), CLEAR, 0)
        k.tube([(x + 0.27, 0.8, 0.44), (x + 0.27, 1.4, 0.44)], 0.011, CHROME, 8)
    return k


def backbar():
    """The shelves behind a clerk: two and a half metres of stocked wall."""
    k = Kit("backbar")
    k.box((2.4, 1.7, 0.03), (0, 2.1, 0.015), finish("#2a2d33", 0.6), 0)
    seed = 19
    for r in range(4):
        y = 1.32 + r * 0.42
        k.box((2.4, 0.028, 0.26), (0, y, 0.14), WALNUT, 0.004)
        k.box((2.4, 0.012, 0.012), (0, y - 0.02, 0.265), GLOW, 0)
        seed = goods(k, -1.17, 1.17, y + 0.014, 0.17, seed + r)
    return k


def counter():
    """A shop's counter, 4.1 m long: panelled front, a stone top, the till, a card reader and a tray of sweets."""
    k = Kit("counter")
    k.box((4.0, 0.98, 0.72), (0, 0.55, 0), PAINTED, 0.012)
    k.box((3.96, 0.1, 0.64), (0, 0.05, 0), BLACK, 0)
    k.box((4.16, 0.05, 0.92), (0, 1.065, 0), MARBLE, 0.015)
    for q in range(33):
        k.box((0.05, 0.86, 0.022), (-1.92 + q * 0.12, 0.57, 0.37), WALNUT, 0.008, segments=1)
    k.box((3.96, 0.012, 0.02), (0, 1.03, 0.385), finish("#ffd98a", 0.4, glow=1.2), 0)
    # till
    k.box((0.36, 0.09, 0.36), (0.9, 1.135, -0.08), GLOSS, 0.015)
    k.box((0.34, 0.24, 0.02), (0.9, 1.33, -0.12), GLOSS, 0.01, rot=(0.25, 0, 0))
    k.box((0.3, 0.2, 0.004), (0.9, 1.33, -0.133), finish("#6fc4ff", 0.3, glow=0.8), 0, rot=(0.25, 0, 0))
    k.box((0.2, 0.09, 0.012), (0.9, 1.33, -0.1), finish("#8fffc2", 0.3, glow=0.6), 0, rot=(0.25, 0, 0))
    k.box((0.09, 0.03, 0.16), (0.45, 1.12, 0.26), GLOSS, 0.01, rot=(0.3, 0, 0))
    k.box((0.32, 0.1, 0.2), (-1.2, 1.14, 0.22), CLEAR, 0.004)
    for q in range(10):
        k.ball((0.05, 0.05, 0.05), (-1.32 + (q % 5) * 0.06, 1.12 + (q // 5) * 0.03, 0.19 + (q // 5) * 0.06), GOODS[q % 7], around=7)
    k.turn([(0, 0), (0.05, 0), (0.055, 0.16), (0.05, 0.17), (0, 0.17)], (-0.7, 1.09, 0.2), CLEAR, around=14)
    return k


def chest():
    k = Kit("chest")
    k.box((1.6, 0.8, 0.8), (0, 0.44, 0), PAINTED, 0.06)
    k.box((1.5, 0.02, 0.7), (0, 0.79, 0), INNER, 0)
    k.box((1.62, 0.05, 0.06), (0, 0.87, 0.4), STEEL, 0.015)
    k.box((1.62, 0.05, 0.06), (0, 0.87, -0.4), STEEL, 0.015)
    k.box((0.06, 0.05, 0.8), (0.79, 0.87, 0), STEEL, 0.015, mirror=True)
    k.box((0.76, 0.012, 0.72), (0.37, 0.885, 0), CLEAR, 0)
    k.box((0.76, 0.012, 0.72), (-0.37, 0.9, 0), CLEAR, 0)
    k.box((0.3, 0.02, 0.03), (0.3, 0.9, 0.3), BLACK, 0.006)
    seed = 5
    for q in range(28):
        seed = (seed * 16807) % 2147483647
        k.box((0.16, 0.035, 0.1), (-0.66 + (q % 7) * 0.21, 0.82, -0.26 + (q // 7) * 0.17), GOODS[seed % 7], 0.01, rot=(0, (seed % 100) / 100 - 0.5, 0), segments=1)
    return k


def atm():
    k = Kit("atm")
    k.box((0.66, 1.55, 0.6), (0, 0.78, -0.03), GLOSS, 0.05)
    k.box((0.68, 0.32, 0.5), (0, 1.75, -0.06), LIT, 0.05)
    k.box((0.42, 0.32, 0.02), (0, 1.33, 0.275), finish("#6fe0c0", 0.2, glow=0.9), 0.01, rot=(-0.1, 0, 0))
    k.box((0.5, 0.05, 0.24), (0, 1.03, 0.32), STEEL, 0.02, rot=(0.2, 0, 0))
    for r in range(3):
        for q in range(4):
            k.box((0.045, 0.012, 0.035), (-0.09 + q * 0.06, 1.062 - r * 0.009, 0.28 + r * 0.045), WHITE, 0.004, rot=(0.2, 0, 0), segments=1)
    k.box((0.24, 0.03, 0.03), (0, 0.82, 0.28), CYAN, 0.006)
    k.box((0.5, 0.36, 0.02), (0, 0.5, 0.275), PAINTED, 0.01)
    return k


def rollergrill():
    k = Kit("rollergrill")
    k.box((0.6, 0.16, 0.44), (0, 0.08, 0), STEEL, 0.02)
    k.box((0.62, 0.3, 0.01), (0, 0.32, 0.2), CLEAR, 0)
    k.box((0.62, 0.02, 0.44), (0, 0.48, 0), STEEL, 0.006)
    for q in range(6):
        k.tube([(-0.27, 0.185, -0.15 + q * 0.06), (0.27, 0.185, -0.15 + q * 0.06)], 0.018, CHROME, 10)
    for q in range(5):
        k.tube([(-0.22, 0.225, -0.12 + q * 0.06), (-0.12, 0.23, -0.12 + q * 0.06), (0.2, 0.225, -0.12 + q * 0.06)], 0.022, finish("#a8432a", 0.3), 10)
    k.box((0.5, 0.015, 0.03), (0, 0.46, 0), finish("#ffb05a", 0.4, glow=1.6), 0)
    return k


def cabinet():
    """An arcade cabinet; its screen is lit in its own colour."""
    k = Kit("cabinet")
    side = [(-0.42, 0), (0.36, 0), (0.36, 0.72), (0.46, 0.92), (0.44, 0.98), (0.2, 1.06), (0.08, 1.52), (0.34, 1.62), (0.36, 1.92), (-0.1, 1.98), (-0.42, 1.9)]
    for x in (0.42, -0.42):
        k.skin([[(x + d, y, z) for z, y in side] for d in (-0.015, 0.015)], PAINTED, caps=(True, True))
        k.tube([(x, y, z) for z, y in side[1:10]], 0.013, CHROME, 6)
    k.box((0.82, 0.74, 0.7), (0, 0.38, -0.03), GLOSS, 0.01)
    k.box((0.82, 0.05, 0.4), (0, 0.98, 0.28), GLOSS, 0.01, rot=(0.24, 0, 0))
    k.box((0.82, 1.1, 0.4), (0, 1.35, -0.2), BLACK, 0.01)
    k.box((0.78, 0.6, 0.02), (0, 1.3, 0.1), GLOSS, 0.01, rot=(-0.25, 0, 0))
    k.box((0.66, 0.48, 0.006), (0, 1.3, 0.114), LIT, 0, rot=(-0.25, 0, 0))
    k.box((0.8, 0.28, 0.42), (0, 1.78, 0.11), GLOSS, 0.01)
    k.box((0.76, 0.24, 0.01), (0, 1.78, 0.325), finish("#ffe9a8", 0.4, glow=1.2), 0)
    k.box((0.5, 0.1, 0.004), (0, 1.78, 0.332), finish("#c22f5a", 0.4, glow=0.8), 0)
    for x in (-0.24, 0.12):
        k.tube([(x, 1.0, 0.3), (x, 1.08, 0.31)], 0.01, CHROME, 7)
        k.ball((0.05, 0.05, 0.05), (x, 1.1, 0.312), TAIL, around=12)
        for q in range(3):
            k.turn([(0, 0), (0.022, 0), (0.02, 0.012), (0, 0.015)], (x + 0.09 + q * 0.055, 0.995 + (q % 2) * 0.004, 0.31 - (q % 2) * 0.03), GOODS[(q * 2 + 1) % 6], (0.24, 0, 0), 12)
    k.box((0.3, 0.34, 0.02), (0, 0.42, 0.325), STEEL, 0.01)
    k.box((0.05, 0.08, 0.01), (0.08, 0.5, 0.338), finish("#ff7a3c", 0.3, glow=0.8), 0.004, mirror=True)
    return k


def barberchair():
    k = Kit("barberchair")
    k.turn([(0, 0), (0.33, 0), (0.33, 0.03), (0.1, 0.07), (0.07, 0.1), (0.07, 0.36), (0, 0.36)], (0, 0, 0), CHROME, around=30)
    k.box((0.58, 0.07, 0.56), (0, 0.42, 0), CHROME, 0.02)
    k.cushion((0.54, 0.16, 0.54), (0, 0.52, 0.02), LEATHER, puff=0.2, piping=BLACK)
    k.cushion((0.5, 0.18, 0.62), (0, 0.9, -0.27), LEATHER, rot=(-math.pi / 2 - 0.14 + math.pi, 0, 0), puff=0.25, piping=BLACK)
    k.cushion((0.28, 0.12, 0.2), (0, 1.33, -0.34), LEATHER, rot=(-math.pi / 2 - 0.14 + math.pi, 0, 0), puff=0.3)
    k.tube([(0, 1.1, -0.34), (0, 1.36, -0.4)], 0.018, CHROME, 8)
    k.tube([(0.31, 0.44, -0.18), (0.33, 0.72, -0.16), (0.33, 0.74, 0.2), (0.31, 0.46, 0.24)], 0.02, CHROME, 8, curve=4, mirror=True)
    k.cushion((0.1, 0.07, 0.36), (0.33, 0.78, 0.02), LEATHER, puff=0.2, mirror=True)
    k.tube([(0.18, 0.42, 0.28), (0.18, 0.2, 0.5), (0.18, 0.18, 0.6)], 0.016, CHROME, 8, curve=3, mirror=True)
    k.box((0.42, 0.02, 0.18), (0, 0.18, 0.6), CHROME, 0.006, rot=(0.35, 0, 0))
    return k


def mirrorwall():
    """Three metres of barber's station: lit mirrors, a shelf of bottles, drawers."""
    k = Kit("mirrorwall")
    for x in (-0.75, 0.75):
        k.box((1.2, 1.1, 0.02), (x, 1.62, 0.02), finish("#b9cbd4", 0.03, 0.95), 0.008)
        for q in range(6):
            for s in (1, -1):
                k.ball((0.055, 0.055, 0.055), (x + s * 0.66, 1.16 + q * 0.185, 0.05), GLOW, around=10)
        k.box((1.44, 0.04, 1.2 * 0.02), (x, 2.2, 0.02), BRASS, 0.004)
    k.box((3.1, 0.05, 0.42), (0, 0.92, 0.22), MARBLE, 0.012)
    k.box((3.0, 0.5, 0.36), (0, 0.64, 0.2), WALNUT, 0.01)
    for q in range(6):
        k.box((0.46, 0.2, 0.02), (-1.25 + q * 0.5, 0.74, 0.385), finish("#80553a", 0.45, weave="wood"), 0.006)
        k.box((0.12, 0.012, 0.018), (-1.25 + q * 0.5, 0.74, 0.402), BRASS, 0.003)
    seed = 3
    for q in range(14):
        k.turn([(0, 0), (0.03, 0), (0.032, 0.11), (0.012, 0.15), (0.014, 0.18), (0, 0.18)], (-1.4 + q * 0.21, 0.945, 0.12 + (q % 3) * 0.05), GOODS[(q * 3) % 8], around=12)
    return k


def espresso():
    k = Kit("espresso")
    k.box((0.82, 0.3, 0.5), (0, 0.29, -0.02), STEEL, 0.04)
    k.box((0.86, 0.05, 0.54), (0, 0.46, -0.02), CHROME, 0.02)
    k.box((0.78, 0.06, 0.52), (0, 0.06, 0), CHROME, 0.02)
    k.box((0.7, 0.012, 0.24), (0, 0.095, 0.14), BLACK, 0.002)
    k.box((0.8, 0.2, 0.04), (0, 0.18, -0.24), STEEL, 0.01)
    for x in (-0.2, 0.2):
        k.post(0.045, 0.06, (x, 0.23, 0.17), CHROME, around=18)
        k.tube([(x, 0.2, 0.17), (x, 0.2, 0.34)], 0.013, WALNUT, 8)
        k.turn([(0, 0), (0.028, 0), (0.036, 0.055), (0.031, 0.055), (0, 0.01)], (x, 0.1, 0.17), WHITE, around=16)
        k.turn([(0, 0), (0.035, 0), (0.035, 0.012), (0, 0.012)], (x, 0.38, 0.235), WHITE, (math.pi / 2, 0, 0), 18)
    k.tube([(0.36, 0.34, 0.2), (0.38, 0.24, 0.26), (0.38, 0.12, 0.26)], 0.008, CHROME, 7, curve=3)
    for q in range(8):
        k.turn([(0, 0), (0.028, 0), (0.036, 0.055), (0.031, 0.055), (0, 0.01)], (-0.32 + (q % 4) * 0.09, 0.485 + (q // 4) * 0.03, -0.08), WHITE, around=12)
    # the grinder
    k.box((0.18, 0.34, 0.26), (0.62, 0.17, 0), GLOSS, 0.03)
    k.turn([(0.03, 0), (0.1, 0.14), (0.1, 0.24), (0, 0.24)], (0.62, 0.34, 0), CLEAR, around=18)
    k.turn([(0, 0), (0.03, 0), (0.085, 0.12), (0, 0.12)], (0.62, 0.345, 0), finish("#3a2417", 0.6), around=14)
    return k


def cafetable():
    """A round table with two chairs, a cup and a plate on it."""
    k = Kit("cafetable")
    k.turn([(0, 0), (0.4, 0), (0.41, 0.015), (0.4, 0.03), (0, 0.03)], (0, 0.72, 0), OAK, around=34)
    k.post(0.03, 0.68, (0, 0.38, 0), BLACK, around=12)
    k.turn([(0, 0), (0.24, 0), (0.24, 0.02), (0.05, 0.04), (0, 0.04)], (0, 0, 0), BLACK, around=26)
    k.turn([(0, 0), (0.03, 0), (0.04, 0.06), (0.035, 0.06), (0, 0.01)], (0.14, 0.755, 0.06), WHITE, around=16)
    k.turn([(0, 0), (0.05, 0), (0.09, 0.012), (0, 0.006)], (-0.12, 0.75, -0.04), WHITE, around=20)
    k.ball((0.1, 0.05, 0.07), (-0.12, 0.775, -0.04), finish("#c98a4b", 0.6), around=10)
    for s in (1, -1):
        chair(k, s * 0.62, 0, -s * math.pi / 2, PAINTED)
    return k


def chair(k, x, z, turn, seat):
    c, s = math.cos(turn), math.sin(turn)
    at = lambda px, y, pz: (x + px * c + pz * s, y, z - px * s + pz * c)
    k.box((0.42, 0.035, 0.42), at(0, 0.45, 0), seat, 0.014, rot=(0, turn, 0))
    k.box((0.4, 0.2, 0.025), at(0, 0.8, -0.215), seat, 0.01, rot=(-0.1, turn, 0))
    for px in (0.18, -0.18):
        k.tube([at(px * 1.12, 0, 0.21), at(px, 0.44, 0.17)], 0.012, BLACK, 7)
        k.tube([at(px * 1.12, 0, -0.23), at(px, 0.44, -0.17), at(px, 0.9, -0.225)], 0.012, BLACK, 7)


def diningtable():
    """A square table under a white cloth, laid for two, with two velvet chairs."""
    k = Kit("diningtable")
    k.post(0.05, 0.68, (0, 0.35, 0), BRASS, around=14)
    k.turn([(0, 0), (0.28, 0), (0.28, 0.02), (0, 0.04)], (0, 0, 0), BRASS, around=26)
    n = 48
    rings = []
    for y, r, wave in ((0.765, 0.0, 0), (0.765, 0.6, 0), (0.755, 0.64, 0), (0.7, 0.66, 0.006), (0.55, 0.68, 0.03), (0.42, 0.7, 0.05)):
        ring = []
        for a in range(n):
            t = a / n * TAU
            q = (abs(math.cos(t)) ** 8 + abs(math.sin(t)) ** 8) ** (-1 / 8)
            rr = r * (q if y > 0.6 else mix(q, 1.1, 0.25)) + wave * math.sin(t * 12)
            ring.append((math.cos(t) * rr, y, math.sin(t) * rr))
        rings.append(ring)
    k.skin(rings, LINEN, out=(0, 0.6, 0))
    for s in (1, -1):
        x = s * 0.36
        k.turn([(0, 0), (0.07, 0), (0.13, 0.014), (0.125, 0.018), (0, 0.008)], (x, 0.768, 0), WHITE, around=26)
        k.cushion((0.09, 0.05, 0.09), (x, 0.8, 0), finish("#c0392b", 0.8, weave="cloth"), puff=0.8, detail=4)
        for d in (-0.17, 0.17):
            k.box((0.012, 0.004, 0.18), (x, 0.77, d), CHROME, 0.001, rot=(0, math.pi / 2, 0), segments=1)
        k.turn([(0, 0), (0.035, 0), (0.005, 0.01), (0.005, 0.09), (0.035, 0.13), (0.03, 0.2), (0.028, 0.2), (0.032, 0.13), (0, 0.095)], (x * 0.6, 0.767, 0.2 * s), CLEAR, around=16)
        # a velvet tub chair
        ring = []
        k.cushion((0.5, 0.14, 0.5), (s * 1.0, 0.45, 0), PAINTED | {"w": 2, "r": 0.85}, puff=0.2)
        k.skin([[(s * 1.0 + s * math.cos(t) * r, y, math.sin(t) * r) for y, r in ((0.36, 0.27), (0.7, 0.3), (0.84, 0.3), (0.85, 0.27), (0.7, 0.24), (0.36, 0.22))] for t in [mix(-1.7, 1.7, q / 14) for q in range(15)]], PAINTED | {"w": 2, "r": 0.85}, caps=(True, True))
        for a in range(4):
            t = a / 4 * TAU + 0.78
            k.tube([(s * 1.0 + math.cos(t) * 0.2, 0.38, math.sin(t) * 0.2), (s * 1.0 + math.cos(t) * 0.25, 0, math.sin(t) * 0.25)], [0.016, 0.01], BRASS, 7)
    k.turn([(0, 0), (0.05, 0), (0.05, 0.015), (0.014, 0.02), (0.014, 0.07), (0, 0.07)], (0, 0.768, 0), BRASS, around=16)
    k.post(0.012, 0.16, (0, 0.91, 0), WHITE, around=8)
    k.ball((0.018, 0.045, 0.018), (0, 1.01, 0), finish("#ffb84a", 0.4, glow=2.0), around=8)
    return k


def chandelier():
    """A great cut diamond of light, hung with drops."""
    k = Kit("chandelier")
    glow = finish("#dff7ff", 0.05, 0.2, glow=0.8)
    k.turn([(0, -0.5), (0.45, 0), (0.45, 0.04), (0.3, 0.22), (0, 0.22)], (0, 0, 0), glow, around=10)
    k.tube([(0, 0.22, 0), (0, 0.75, 0)], 0.012, BRASS, 6)
    for ring_, r, y in ((16, 0.7, 0.12), (24, 0.95, 0.24)):
        k.tube([(math.cos(a / 32 * TAU) * r, y, math.sin(a / 32 * TAU) * r) for a in range(32)], 0.012, BRASS, 6, closed=True)
        for a in range(ring_):
            t = a / ring_ * TAU
            k.turn([(0, 0), (0.03, 0.05), (0.012, 0.14), (0, 0.15)], (math.cos(t) * r, y - 0.17, math.sin(t) * r), glow, around=6)
    return k


def bar():
    """Six metres of bar: a glowing stone front, a brass rail, stools, taps."""
    k = Kit("bar")
    k.box((6.0, 1.04, 0.62), (0, 0.54, 0), PAINTED | {"w": 4, "r": 0.2, "g": 0.18}, 0.03)
    k.box((6.2, 0.06, 0.86), (0, 1.09, 0.04), MARBLE, 0.02)
    k.tube([(-3.0, 0.2, 0.45), (3.0, 0.2, 0.45)], 0.025, BRASS, 10)
    for q in range(12):
        k.box((0.04, 0.96, 0.02), (-2.75 + q * 0.5, 0.55, 0.32), BRASS, 0.006)
    for q in range(5):
        x = -2.3 + q * 1.15
        k.turn([(0, 0), (0.2, 0), (0.2, 0.02), (0.03, 0.05), (0.025, 0.68), (0, 0.68)], (x, 0, 0.95), BRASS, around=20)
        k.turn([(0, 0), (0.17, 0), (0.19, 0.04), (0.17, 0.09), (0, 0.1)], (x, 0.67, 0.95), LEATHER, around=24)
    for x in (-0.6, -0.4, -0.2):
        k.tube([(x, 1.12, 0), (x, 1.42, 0), (x, 1.44, 0.12)], 0.016, BRASS, 8)
        k.tube([(x, 1.42, 0.0), (x, 1.58, -0.02)], [0.012, 0.022], GOODS[int(x * -5)], 8)
    for q in range(9):
        k.turn([(0, 0), (0.036, 0), (0.038, 0.17), (0.013, 0.23), (0.013, 0.3), (0, 0.3)], (1.4 + q * 0.13, 1.12, -0.12), finish(("#2f6f57", "#7b4a2e", "#c9a13b", "#7fb9c9")[q % 4], 0.1, 0.1), around=12)
    return k


def washer():
    k = Kit("washer")
    k.box((0.76, 1.0, 0.72), (0, 0.52, 0), finish("#eceeee", 0.3), 0.03)
    k.box((0.74, 0.16, 0.03), (0, 0.93, 0.36), GLOSS, 0.01)
    k.box((0.2, 0.06, 0.006), (0.2, 0.93, 0.378), CYAN, 0)
    k.turn([(0, 0), (0.035, 0), (0.03, 0.025), (0, 0.028)], (-0.22, 0.93, 0.375), CHROME, (math.pi / 2, 0, 0), 18)
    k.turn([(0.17, 0), (0.27, 0), (0.28, 0.03), (0.25, 0.055), (0.19, 0.055), (0.17, 0.02)], (0, 0.5, 0.36), CHROME, (math.pi / 2, 0, 0), 34)
    k.turn([(0, 0.05), (0.12, 0.035), (0.19, 0.01), (0, 0.0)], (0, 0.5, 0.36), finish("#28465e", 0.05, 0.2), (math.pi / 2, 0, 0), 30)
    for q in range(5):
        k.ball((0.12, 0.09, 0.02), (-0.08 + (q % 3) * 0.08, 0.42 + (q // 3) * 0.06, 0.385), GOODS[(q * 3 + 1) % 7], around=8)
    k.box((0.08, 0.12, 0.05), (0.31, 0.72, 0.37), STEEL, 0.01)
    return k


def pizzaoven():
    k = Kit("pizzaoven")
    brick = finish("#a5563a", 0.9, weave="stone")
    k.box((1.8, 0.85, 1.4), (0, 0.425, 0), brick, 0.02)
    for r in range(5):
        for q in range(8):
            k.box((0.205, 0.13, 0.02), (-0.8 + q * 0.225 + (0.1 if r % 2 else 0) - 0.03, 0.12 + r * 0.155, 0.7), finish(("#b0603e", "#9c4f35", "#b86d49")[(q * 5 + r) % 3], 0.9, weave="stone"), 0.008, segments=1)
    k.box((1.9, 0.07, 1.5), (0, 0.885, 0), MARBLE, 0.015)
    dome = [[(math.cos(a / 28 * TAU) * r * 0.86, 0.92 + y, math.sin(a / 28 * TAU) * r * 0.68 - 0.02) for a in range(28)] for r, y in ((1, 0), (0.99, 0.25), (0.92, 0.46), (0.74, 0.66), (0.45, 0.78), (0.18, 0.82))]
    k.skin(dome, finish("#e8dcc6", 0.85, weave="stone"), caps=(False, True), out=(0, 0.9, 0))
    k.skin([[(math.cos(t) * r, 0.92 + math.sin(t) * r * 0.95, z) for r, z in ((0.33, 0.55), (0.33, 0.76), (0.46, 0.76), (0.46, 0.5))] for t in [a / 14 * math.pi for a in range(15)]], brick, closed=False, out=(0, 0.9, 0.2))
    k.skin([[(math.cos(t) * 0.33, 0.925 + math.sin(t) * 0.31, 0.62) for t in [a / 14 * math.pi for a in range(15)]], [(0, 0.925, 0.62)] * 15], finish("#ff7a2a", 0.5, glow=1.7), closed=False)
    for q in range(5):
        k.ball((0.1, 0.16 + 0.05 * (q % 2), 0.05), (-0.18 + q * 0.09, 1.0, 0.64), finish("#ffd36a", 0.5, glow=2.4), around=8)
    k.post(0.12, 1.9, (0, 2.6, -0.1), COPPER, around=18)
    k.tube([(1.05, 0.05, 0.6), (1.0, 1.75, 0.5)], 0.016, OAK, 8)
    k.box((0.34, 0.4, 0.012), (0.995, 1.9, 0.49), STEEL, 0.004)
    return k


def rack():
    """A power rack with a loaded bar and a bench under it."""
    k = Kit("rack")
    for x in (0.62, -0.62):
        for z in (0.5, -0.5):
            k.box((0.07, 2.2, 0.07), (x, 1.1, z), PAINTED, 0.008)
        k.box((0.07, 0.07, 1.1), (x, 0.035, 0), PAINTED, 0.008)
        k.box((0.07, 0.07, 1.06), (x, 2.17, 0), PAINTED, 0.008)
    k.box((1.3, 0.07, 0.07), (0, 2.17, -0.5), PAINTED, 0.008)
    k.tube([(-0.62, 2.17, 0.5), (0.62, 2.17, 0.5)], 0.018, STEEL, 10)
    k.tube([(-1.1, 1.18, 0.56), (1.1, 1.18, 0.56)], 0.015, CHROME, 10)
    for s in (1, -1):
        for q, (r, w, c) in enumerate(((0.225, 0.05, 1), (0.225, 0.05, 4), (0.17, 0.035, 2))):
            k.turn([(0.03, -w / 2), (r - 0.02, -w / 2), (r, -w / 2 + 0.01), (r, w / 2 - 0.01), (r - 0.02, w / 2), (0.03, w / 2)], (s * (0.78 + q * 0.055), 1.18, 0.56), finish(("#1a1b1e", "#c22f2f", "#2a62c0")[q], 0.7), (0, 0, math.pi / 2), 28)
        k.box((0.05, 0.1, 0.12), (s * 0.62, 1.14, 0.55), GLOSS, 0.01)
    k.cushion((0.32, 0.1, 1.2), (0, 0.44, 0.35), finish("#1b1c20", 0.5, weave="leather"), puff=0.1)
    for z in (-0.12, 0.82):
        k.box((0.4, 0.05, 0.06), (0, 0.03, z), BLACK, 0.01)
        k.box((0.06, 0.38, 0.06), (0, 0.2, z), BLACK, 0.01)
    return k


def dumbbells():
    k = Kit("dumbbells")
    for x in (0.95, -0.95):
        k.box((0.06, 0.9, 0.5), (x, 0.45, 0), GLOSS, 0.01)
    for r in range(3):
        y, z = 0.24 + r * 0.29, 0.14 - r * 0.12
        k.box((1.9, 0.03, 0.22), (0, y, z), STEEL, 0.006, rot=(0.25, 0, 0))
        n = (7, 8, 10)[r]
        for q in range(n):
            x = mix(-0.8, 0.8, q / (n - 1))
            s = 0.055 + (2 - r) * 0.012 + q * 0.001
            k.tube([(x, y + 0.075, z - 0.07), (x, y + 0.055, z + 0.07)], 0.012, CHROME, 7)
            for d in (-0.085, 0.085):
                k.turn([(0, -0.025), (s, -0.025), (s, 0.025), (0, 0.025)], (x, y + 0.065 - d * 0.14, z + d), RUBBER, (math.pi / 2, 0, 0), 6)
    return k


def treadmill():
    k = Kit("treadmill")
    k.box((0.78, 0.16, 1.7), (0, 0.12, 0), GLOSS, 0.04)
    k.box((0.52, 0.01, 1.5), (0, 0.205, 0.05), RUBBER, 0.002)
    k.tube([(0.36, 0.2, -0.7), (0.36, 1.1, -0.82), (0.36, 1.15, -0.5)], 0.03, STEEL, 10, curve=4, mirror=True)
    k.box((0.8, 0.34, 0.06), (0, 1.28, -0.84), GLOSS, 0.03, rot=(-0.3, 0, 0))
    k.box((0.62, 0.24, 0.006), (0, 1.29, -0.805), CYAN, 0, rot=(-0.3, 0, 0))
    k.tube([(-0.36, 1.12, -0.74), (0.36, 1.12, -0.74)], 0.02, BLACK, 8)
    return k


def toolwall():
    """Seven metres of pegboard hung with tools."""
    k = Kit("toolwall")
    k.box((6.8, 1.9, 0.03), (0, 2.0, 0.02), finish("#c49a63", 0.7, weave="wood"), 0.006)
    for r in range(10):
        k.box((6.7, 0.006, 0.004), (0, 1.15 + r * 0.19, 0.036), finish("#8a6a40", 0.9), 0)
    red, yel = finish("#c8332b", 0.35), finish("#e8a81a", 0.4)
    for q in range(9):
        x = -3.0 + q * 0.75
        grip = red if q % 2 else yel
        if q % 3 == 0:  # hammers
            for d in range(3):
                k.tube([(x + d * 0.17, 1.9, 0.07), (x + d * 0.17, 2.24, 0.07)], [0.018, 0.013], OAK, 8)
                k.box((0.13, 0.04, 0.04), (x + d * 0.17, 2.26, 0.07), STEEL, 0.01)
        elif q % 3 == 1:  # spanners, growing
            for d in range(5):
                h = 0.16 + d * 0.035
                k.box((0.022, h, 0.01), (x + d * 0.09, 2.3 - h / 2, 0.06), CHROME, 0.004, segments=1)
                for e in (0, h):
                    k.turn([(0.012, -0.006), (0.026, -0.006), (0.026, 0.006), (0.012, 0.006), (0.012, -0.006)], (x + d * 0.09, 2.3 - e, 0.06), CHROME, (math.pi / 2, 0, 0), 12)
        else:  # saws
            k.skin([[(x + 0.0, 2.02, 0.05 + d), (x + 0.5, 2.12, 0.05 + d), (x + 0.5, 2.18, 0.05 + d), (x + 0.0, 2.26, 0.05 + d)] for d in (0, 0.004)], STEEL, caps=(True, True))
            k.box((0.1, 0.18, 0.03), (x - 0.03, 2.14, 0.06), OAK, 0.02, rot=(0, 0, 0.2))
        for d in range(5):
            k.tube([(x + d * 0.08, 1.36, 0.06), (x + d * 0.08, 1.46, 0.06)], 0.015, grip, 8)
            k.tube([(x + d * 0.08, 1.46, 0.06), (x + d * 0.08, 1.62, 0.06)], 0.004, CHROME, 5)
    for q in range(6):
        x = -2.9 + q * 1.15
        k.turn([(0.09, -0.03), (0.15, -0.03), (0.15, 0.03), (0.09, 0.03), (0.09, -0.03)], (x, 2.7, 0.07), (yel, red, finish("#2f6fb5", 0.5))[q % 3], (math.pi / 2, 0, 0), 22)
    return k


def bins():
    """Shelving of paint tins, drills in boxes and parts drawers."""
    k = Kit("bins")
    for x in (1.45, -1.45):
        k.box((0.05, 1.9, 0.55), (x, 0.95, 0), GLOSS, 0.006)
    for r in range(4):
        y = 0.12 + r * 0.55
        k.box((2.9, 0.03, 0.55), (0, y, 0), STEEL, 0.004)
        for q in range(9):
            x = -1.25 + q * 0.31
            look = GOODS[(q * 3 + r) % 8]
            if r % 2 == 0:
                k.post(0.1, 0.24, (x, y + 0.135, 0.06), finish("#cfd3d6", 0.3, 0.7), around=16)
                k.post(0.102, 0.13, (x, y + 0.13, 0.06), look, around=16)
                k.tube([(x - 0.1, y + 0.2, 0.06), (x, y + 0.31, 0.06), (x + 0.1, y + 0.2, 0.06)], 0.004, CHROME, 4, curve=3)
            else:
                k.box((0.27, 0.2, 0.4), (x, y + 0.115, 0.02), look, 0.012, taper=(1.08, 1.05))
                k.box((0.1, 0.05, 0.01), (x, y + 0.14, 0.23), finish("#f4f1e6", 0.6), 0)
    return k


def showcase():
    """A lit glass case of pawned treasures."""
    k = Kit("showcase")
    k.box((2.4, 0.5, 0.8), (0, 0.27, 0), WALNUT, 0.012)
    k.box((2.36, 0.03, 0.76), (0, 0.535, 0), finish("#5a1f35", 0.9, weave="cloth"), 0)
    k.box((2.3, 0.02, 0.4), (0, 0.8, -0.14), CLEAR, 0)
    k.box((2.38, 0.5, 0.01), (0, 0.79, 0.385), CLEAR, 0)
    k.box((0.01, 0.5, 0.76), (1.185, 0.79, 0), CLEAR, 0, mirror=True)
    k.box((2.38, 0.014, 0.78), (0, 1.045, 0), CLEAR, 0)
    k.tube([(-1.19, 1.05, 0.39), (1.19, 1.05, 0.39)], 0.012, BRASS, 6)
    k.box((2.3, 0.012, 0.02), (0, 1.03, 0.36), finish("#fff3d6", 0.4, glow=1.6), 0)
    for q in range(8):
        x = -1.0 + q * 0.285
        if q % 4 == 0:  # a watch on its stand
            k.turn([(0, 0), (0.05, 0), (0.035, 0.05), (0.035, 0.09), (0, 0.09)], (x, 0.55, 0.12), CREAM, around=14)
            k.turn([(0, 0), (0.032, 0), (0.032, 0.012), (0, 0.014)], (x, 0.63, 0.155), BRASS, (math.pi / 2, 0, 0), 18)
        elif q % 4 == 1:
            k.tube([(x + math.cos(a / 20 * TAU) * 0.06, 0.6 + math.sin(a / 20 * TAU) * 0.05, 0.12) for a in range(20)], 0.008, BRASS, 6, closed=True)
            k.turn([(0, 0), (0.02, 0.015), (0.012, 0.028), (0, 0.028)], (x, 0.645, 0.12), finish("#bff4ff", 0.04, 0.2, glow=0.4), around=8)
        elif q % 4 == 2:
            k.box((0.18, 0.1, 0.05), (x, 0.6, 0.1), GLOSS, 0.012)
            k.post(0.035, 0.05, (x, 0.6, 0.145), CHROME, (math.pi / 2, 0, 0), 18)
        else:
            k.box((0.13, 0.03, 0.08), (x, 0.565, 0.1), BRASS, 0.01, taper=(0.86, 0.8))
            k.box((0.13, 0.03, 0.08), (x + 0.02, 0.596, 0.09), BRASS, 0.01, taper=(0.86, 0.8))
        k.turn([(0, 0), (0.04, 0), (0.05, 0.05), (0.02, 0.1), (0.025, 0.12), (0, 0.12)], (x, 0.81, -0.14), (GOODS[q % 8], BRASS)[q % 2], around=12)
    return k


def guitar():
    k = Kit("guitar")
    out = []
    for a in range(40):
        t = a / 40 * TAU
        r = 0.17 + 0.035 * math.cos(2 * t) - 0.028 * math.cos(t)
        out.append((math.sin(t) * r * (1.0 if math.cos(t) < 0 else 0.86), 0.24 + math.cos(t) * r * 1.35))
    k.skin([[(x * s, 0.24 + (y - 0.24) * s, z) for x, y in out] for s, z in ((0.97, 0.03), (1, 0.036), (1, 0.074), (0.97, 0.08))], PAINTED | {"w": 1}, caps=(True, True))
    k.box((0.05, 0.5, 0.025), (0, 0.72, 0.082), WALNUT, 0.006)
    k.box((0.07, 0.15, 0.02), (0, 1.03, 0.078), BLACK, 0.01)
    k.turn([(0, 0), (0.045, 0), (0.045, 0.003), (0, 0.003)], (0, 0.3, 0.08), BLACK, (math.pi / 2, 0, 0), 20)
    k.box((0.11, 0.02, 0.012), (0, 0.13, 0.085), BLACK, 0.003)
    for q in range(6):
        k.box((0.0015, 0.86, 0.0015), (-0.016 + q * 0.0064, 0.56, 0.098), CHROME, 0)
        k.ball((0.018, 0.012, 0.012), ((-1 if q % 2 else 1) * 0.045, 0.99 + (q // 2) * 0.04, 0.078), CHROME, around=8)
    return k


def tank():
    """A tank of bait, with weed, bubbles and little fish."""
    k = Kit("tank")
    k.box((1.6, 0.5, 0.7), (0, 0.27, 0), WALNUT, 0.012)
    k.box((1.56, 0.7, 0.66), (0, 0.9, 0), finish("#2c8fa8", 0.04, 0.1, glow=0.35, glass=1), 0.006)
    k.box((1.56, 0.05, 0.66), (0, 0.55, 0), finish("#c9b48a", 0.95, weave="stone"), 0)
    for x in (0.79, -0.79):
        for z in (0.34, -0.34):
            k.box((0.03, 0.78, 0.03), (x, 0.9, z), GLOSS, 0.004)
    k.box((1.64, 0.08, 0.74), (0, 1.3, 0), GLOSS, 0.015)
    k.box((1.4, 0.012, 0.3), (0, 1.255, 0), finish("#d8f6ff", 0.4, glow=1.8), 0)
    for q in range(9):
        x = -0.65 + q * 0.16
        k.tube([(x, 0.56, -0.1), (x + 0.03, 0.72, -0.08), (x - 0.02, 0.9 + (q % 3) * 0.07, -0.1)], [0.014, 0.004], finish("#4fa04a", 0.5), 5, curve=4)
        k.ball((0.1, 0.05, 0.025), (x + 0.05, 0.74 + (q * 7 % 5) * 0.08, 0.1 - (q % 3) * 0.08), GOODS[(q * 2 + 1) % 7], around=10)
    return k


def rods():
    k = Kit("rods")
    k.box((2.8, 0.08, 0.1), (0, 1.3, 0.05), WALNUT, 0.01)
    k.box((2.8, 0.1, 0.2), (0, 0.06, 0.1), WALNUT, 0.01)
    for q in range(9):
        x = -1.25 + q * 0.31
        k.tube([(x, 0.12, 0.12), (x, 0.55, 0.12)], 0.016, finish("#a8794a", 0.8), 8)
        k.tube([(x, 0.55, 0.12), (x + 0.02, 2.5, 0.09)], [0.009, 0.003], GOODS[(q * 3) % 7], 6)
        k.turn([(0, -0.02), (0.035, -0.02), (0.035, 0.02), (0, 0.02)], (x, 0.5, 0.17), CHROME, (0, 0, math.pi / 2), 14)
    return k


def lantern():
    """A paper lantern, lit."""
    k = Kit("lantern")
    n, rows = 24, 12
    k.skin([[(math.cos(a / n * TAU) * r, y, math.sin(a / n * TAU) * r) for a in range(n)] for r, y in [((0.25 * math.sin(0.35 + q / rows * 2.44) ** 0.7) * (1 if q % 2 else 0.96), -0.24 + q / rows * 0.48) for q in range(rows + 1)]], LIT | {"r": 0.8, "g": 0.55}, out=(0, 0, 0))
    k.post(0.1, 0.04, (0, 0.255, 0), GLOSS, around=16)
    k.post(0.1, 0.04, (0, -0.255, 0), GLOSS, around=16)
    k.tube([(0, 0.27, 0), (0, 0.6, 0)], 0.005, BLACK, 4)
    for a in range(8):
        k.tube([(math.sin(a) * 0.02, -0.27, math.cos(a) * 0.02), (math.sin(a) * 0.025, -0.45, math.cos(a) * 0.025)], 0.004, finish("#e8b21a", 0.8), 3)
    return k


def noodlebar():
    """A long noodle counter with stools and steaming bowls, along z."""
    k = Kit("noodlebar")
    k.box((0.7, 0.06, 5.0), (0, 0.98, 0), OAK, 0.02)
    k.box((0.3, 0.94, 4.8), (-0.12, 0.48, 0), WALNUT, 0.012)
    for q in range(24):
        k.box((0.02, 0.86, 0.1), (0.04, 0.5, -2.3 + q * 0.2), finish("#80553a", 0.5, weave="wood"), 0.006, segments=1)
    for q in range(5):
        z = -2.0 + q
        k.turn([(0, 0), (0.17, 0), (0.17, 0.02), (0.025, 0.05), (0.025, 0.62), (0, 0.62)], (0.62, 0, z), BLACK, around=18)
        k.turn([(0, 0), (0.16, 0), (0.17, 0.03), (0.15, 0.07), (0, 0.08)], (0.62, 0.62, z), LEATHER, around=22)
        k.turn([(0, 0), (0.05, 0), (0.11, 0.06), (0.115, 0.085), (0.108, 0.085), (0.1, 0.06), (0, 0.055)], (0.12, 1.01, z), (WHITE, finish("#23405c", 0.25), finish("#c0392b", 0.25))[q % 3], around=22)
        for d in range(5):
            k.tube([(0.12 + math.cos(d + s) * 0.05, 1.075 + 0.006 * math.sin(s * 2 + d), z + math.sin(d + s) * 0.06) for s in range(6)], 0.007, finish("#e8c98a", 0.5), 4, curve=2)
        k.ball((0.05, 0.025, 0.05), (0.15, 1.08, z + 0.03), finish("#f6f0e0", 0.4), around=8)
        k.tube([(0.02, 1.085, z - 0.1), (0.26, 1.1, z - 0.02)], 0.004, OAK, 4)
        k.tube([(0.02, 1.085, z - 0.08), (0.26, 1.1, z + 0.0)], 0.004, OAK, 4)
    return k


def menuboard():
    k = Kit("menuboard")
    k.box((3.3, 0.95, 0.05), (0, 0, 0.025), WALNUT, 0.012)
    k.box((3.2, 0.86, 0.006), (0, 0, 0.052), finish("#1e2422", 0.9), 0)
    chalk = finish("#f1ead8", 0.8, glow=0.25)
    for c in range(3):
        x = -1.06 + c * 1.06
        k.box((0.5, 0.055, 0.004), (x - 0.16, 0.32, 0.057), finish(("#ffd166", "#5beac6", "#ff8a7a")[c], 0.8, glow=0.4), 0)
        for r in range(6):
            w = 0.42 + ((r * 7 + c * 5) % 4) * 0.06
            k.box((w, 0.02, 0.003), (x - 0.42 + w / 2, 0.2 - r * 0.1, 0.057), chalk, 0)
            k.box((0.1, 0.02, 0.003), (x + 0.36, 0.2 - r * 0.1, 0.057), chalk, 0)
    return k


def awning():
    """A striped cloth awning on iron arms, one metre of it; the page sets them side by side."""
    k = Kit("awning")
    cloth, pale = PAINTED | {"w": 2, "r": 0.85}, finish("#f4efe4", 0.88, weave="cloth")
    for q in range(4):
        x0, x1 = -0.5 + q * 0.25, -0.25 + q * 0.25
        look = cloth if q % 2 else pale
        path = [(0.42, 0.02), (0.32, 0.5), (0.14, 1.0), (0.02, 1.42), (0.0, 1.5)]
        k.skin([[(x, y, z) for x in (x0, (x0 + x1) / 2, x1)] for y, z in path], look, closed=False, out=(0, -3, 0))
        k.skin([[(x, y - 0.008, z) for x in (x0, (x0 + x1) / 2, x1)] for y, z in path], look, closed=False, out=(0, 9, 0))
        k.skin([[(mix(x0, x1, s / 6), y - (0.05 * math.sin(s / 6 * math.pi) if y < 0 else 0), 1.5) for s in range(7)] for y in (0.0, -0.17)], look, closed=False, out=(0, 0, 0))
        k.skin([[(mix(x0, x1, s / 6), y - (0.05 * math.sin(s / 6 * math.pi) if y < 0 else 0), 1.492) for s in range(7)] for y in (0.0, -0.17)], look, closed=False, out=(0, 0, 9))
    k.tube([(-0.5, 0.0, 1.49), (0.5, 0.0, 1.49)], 0.014, IRON, 6)
    k.tube([(0.0, -0.3, 0.02), (0.0, -0.01, 1.48)], 0.012, IRON, 6)
    return k


MAKERS = {f.__name__: f for f in (aisle, freezer, backbar, counter, chest, atm, rollergrill, cabinet, barberchair, mirrorwall, espresso, cafetable, diningtable, chandelier, bar, washer, pizzaoven, rack, dumbbells, treadmill, toolwall, bins, showcase, guitar, tank, rods, lantern, noodlebar, menuboard, awning)}
