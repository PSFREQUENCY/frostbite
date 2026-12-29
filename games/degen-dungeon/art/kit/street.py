"""What stands along a street. Each stands on the pavement at its middle, facing the road (+z)."""
import math

from forge import AMBER, BLACK, CHROME, GLASS, GLOSS, RUBBER, STEEL, TAIL, Kit, finish
from home import CLEAR, LEAF, LEAF2, OAK, SOIL, WALNUT, leaf, mix

TAU = math.tau
IRON = finish("#23272c", 0.45, 0.5)
CAST = finish("#ffffff", 0.38, 0.1, paint=1)
STONE = finish("#b9b5ac", 0.85, weave="stone")
LAMPLIGHT = finish("#fff0cf", 0.4, glow=0.25)
CYAN = finish("#4fe6ff", 0.3, glow=1.0)


def lamp():
    """A tall curved lamp with a lit blade, a ring of light at its foot, a banner arm and a small screen."""
    k = Kit("lamp")
    k.turn([(0, 0), (0.2, 0), (0.21, 0.05), (0.13, 0.12), (0.1, 0.5), (0.085, 0.55), (0, 0.55)], (0, 0, 0), IRON, around=20)
    k.turn([(0.101, 0.46), (0.108, 0.46), (0.106, 0.49), (0.098, 0.49)], (0, 0, 0), CYAN, around=20)
    path = [(0, 0.5, 0), (0, 2.4, -0.02), (0, 4.2, 0.02), (0, 5.1, 0.32), (0, 5.45, 0.95), (0, 5.46, 1.7)]
    k.tube(path, [0.075, 0.065, 0.055, 0.045, 0.035, 0.03], IRON, 12, curve=5)
    k.box((0.2, 0.05, 0.92), (0, 5.45, 1.35), IRON, 0.02, rot=(0.02, 0, 0))
    k.box((0.15, 0.012, 0.8), (0, 5.42, 1.36), LAMPLIGHT, 0.003, rot=(0.02, 0, 0))
    k.tube([(0, 3.5, 0), (0.62, 3.5, 0)], 0.014, IRON, 7)
    k.tube([(0, 2.5, 0), (0.62, 2.5, 0)], 0.014, IRON, 7)
    k.skin([[(0.1 + 0.5 * t, y, 0.02 * math.sin(t * 5 + y * 2)) for y in (2.52, 2.85, 3.18, 3.48)] + [(0.1 + 0.5 * t, y, 0.02 * math.sin(t * 5 + y * 2) - 0.006) for y in (3.48, 3.18, 2.85, 2.52)] for t in [q / 6 for q in range(7)]], finish("#ffffff", 0.85, paint=1, weave="cloth"), caps=(True, True))
    k.box((0.12, 0.2, 0.05), (0, 1.35, 0.1), GLOSS, 0.012)
    k.box((0.09, 0.13, 0.004), (0, 1.36, 0.127), CYAN, 0)
    return k


def hydrant():
    k = Kit("hydrant")
    k.turn([(0, 0), (0.17, 0), (0.17, 0.045), (0.125, 0.06), (0.12, 0.42), (0.15, 0.44), (0.15, 0.48), (0.12, 0.5), (0.12, 0.62), (0.145, 0.64), (0.145, 0.67), (0.12, 0.7), (0.095, 0.77), (0.05, 0.81), (0.035, 0.82), (0.035, 0.87), (0, 0.875)], (0, 0, 0), CAST, around=28)
    for a in range(6):
        t = a / 6 * TAU
        k.post(0.013, 0.03, (math.sin(t) * 0.147, 0.055, math.cos(t) * 0.147), STEEL, around=6)
        k.post(0.011, 0.075, (math.sin(t) * 0.134, 0.46, math.cos(t) * 0.134), STEEL, around=6)
    k.turn([(0, 0), (0.07, 0), (0.07, 0.03), (0.085, 0.04), (0.085, 0.1), (0.04, 0.11), (0.03, 0.14), (0, 0.14)], (0, 0.57, 0.1), CAST, (math.pi / 2, 0, 0), 20)
    k.turn([(0, 0), (0.05, 0), (0.05, 0.03), (0.062, 0.035), (0.062, 0.08), (0.03, 0.09), (0.022, 0.115), (0, 0.115)], (0.1, 0.57, 0), CAST, (0, 0, -math.pi / 2), 18, mirror=True)
    k.tube([(0.07, 0.64, 0.19), (0.12, 0.52, 0.17), (0.13, 0.62, 0.08)], 0.006, STEEL, 5, curve=4)
    return k


def bench():
    k = Kit("bench")
    for q in range(5):
        z, y = mix(0.24, -0.17, q / 4), 0.45 - 0.02 * math.sin(q / 4 * math.pi)
        k.box((1.8, 0.035, 0.085), (0, y, z), OAK if q % 2 else finish("#aa7c4c", 0.55, weave="wood"), 0.012)
    for q in range(4):
        k.box((1.8, 0.085, 0.03), (0, 0.57 + q * 0.105, -0.235 - q * 0.028), OAK if q % 2 else finish("#aa7c4c", 0.55, weave="wood"), 0.012, rot=(-0.24, 0, 0))
    for x in (0.74, -0.74):
        k.tube([(x, 0.0, 0.26), (x, 0.22, 0.23), (x, 0.425, 0.25), (x, 0.415, -0.16), (x, 0.55, -0.25), (x, 0.94, -0.35)], 0.022, IRON, 8, curve=4)
        k.tube([(x, 0.0, -0.33), (x, 0.24, -0.23), (x, 0.42, -0.12)], 0.022, IRON, 8, curve=4)
        k.tube([(x, 0.44, 0.22), (x, 0.65, 0.22), (x, 0.68, 0.05), (x, 0.66, -0.27)], 0.018, IRON, 8, curve=4)
        k.box((0.09, 0.015, 0.1), (x, 0.0075, 0.26), IRON, 0.004)
        k.box((0.09, 0.015, 0.1), (x, 0.0075, -0.33), IRON, 0.004)
    return k


def bin_():
    k = Kit("bin")
    k.turn([(0, 0.02), (0.25, 0.02), (0.27, 0.05), (0.28, 0.78), (0.26, 0.8), (0, 0.8)], (0, 0, 0), IRON, around=26)
    for a in range(22):
        t = a / 22 * TAU
        k.box((0.05, 0.68, 0.014), (math.sin(t) * 0.288, 0.41, math.cos(t) * 0.288), CAST, 0.005, rot=(0, t, 0), segments=1)
    k.turn([(0.285, 0.78), (0.31, 0.78), (0.31, 0.83), (0.285, 0.84), (0.16, 0.84), (0.15, 0.81), (0.285, 0.8)], (0, 0, 0), CAST, around=30)
    k.turn([(0.31, 1.06), (0.3, 1.09), (0.12, 1.15), (0, 1.16), (0, 1.13), (0.28, 1.055)], (0, 0, 0), CAST, around=30)
    for a in range(3):
        t = a / 3 * TAU
        k.tube([(math.sin(t) * 0.27, 0.8, math.cos(t) * 0.27), (math.sin(t) * 0.27, 1.08, math.cos(t) * 0.27)], 0.012, IRON, 6)
    return k


def newsbox():
    k = Kit("newsbox")
    k.box((0.5, 0.62, 0.44), (0, 0.83, 0), CAST, 0.03)
    k.box((0.5, 0.12, 0.4), (0, 1.17, -0.02), CAST, 0.03, taper=(0.95, 0.7))
    k.box((0.4, 0.38, 0.02), (0, 0.87, 0.225), GLOSS, 0.008)
    k.box((0.34, 0.31, 0.006), (0, 0.87, 0.238), finish("#ece8dd", 0.8), 0)
    for r in range(5):
        k.box((0.3 if r else 0.26, 0.012 if r else 0.05, 0.002), (0, 0.98 - r * 0.045 - (0.02 if r else 0), 0.242), finish("#33353a", 0.8), 0)
    k.tube([(-0.12, 0.63, 0.235), (-0.12, 0.63, 0.27), (0.12, 0.63, 0.27), (0.12, 0.63, 0.235)], 0.009, CHROME, 6)
    k.box((0.1, 0.14, 0.05), (0.16, 1.08, 0.225), STEEL, 0.01)
    k.post(0.035, 0.52, (0, 0.27, 0), IRON, around=12)
    k.box((0.34, 0.03, 0.3), (0, 0.015, 0), IRON, 0.01)
    return k


def signal():
    """Two sets of lights on a curved arm; the lit lenses are the page's own."""
    k = Kit("signal")
    k.turn([(0, 0), (0.17, 0), (0.17, 0.06), (0.1, 0.14), (0.085, 0.5), (0, 0.5)], (0, 0, 0), IRON, around=18)
    k.tube([(0, 0.4, 0), (0, 3.3, 0), (0, 4.6, 0.02)], [0.075, 0.06, 0.05], IRON, 12)
    for z in (0.27, -0.27):
        s = 1 if z > 0 else -1
        k.box((0.36, 1.02, 0.2), (0, 4.0, z - s * 0.1), IRON, 0.05)
        k.box((0.5, 1.2, 0.02), (0, 4.0, z - s * 0.19), BLACK, 0.01)
        for q in range(3):
            y = 4.32 - q * 0.32
            k.turn([(0, 0), (0.115, 0), (0.115, 0.012), (0, 0.02)], (0, y, z), GLOSS, (s * math.pi / 2, 0, 0), 20)
            k.skin([[(math.cos(t) * 0.13, y + math.sin(t) * 0.13, z + s * d) for d in (0, 0.19 * max(0.25, math.sin(t)))] for t in [a / 12 * math.pi * 1.1 - 0.15 for a in range(13)]], BLACK, closed=False)
    k.box((0.2, 0.3, 0.14), (0, 2.5, 0.12), IRON, 0.03)
    k.box((0.13, 0.13, 0.01), (0, 2.52, 0.195), finish("#f6f1e4", 0.4, glow=0.5), 0)
    k.box((0.11, 0.16, 0.08), (0, 1.1, 0.09), finish("#e8b21a", 0.5), 0.02)
    k.turn([(0, 0), (0.03, 0), (0.03, 0.02), (0, 0.022)], (0, 1.12, 0.13), CHROME, (math.pi / 2, 0, 0), 14)
    return k


def bollard():
    k = Kit("bollard")
    k.turn([(0, 0), (0.09, 0), (0.09, 0.03), (0.07, 0.06), (0.062, 0.8), (0.075, 0.82), (0.075, 0.86), (0.05, 0.92), (0, 0.94)], (0, 0, 0), IRON, around=18)
    k.turn([(0.064, 0.68), (0.068, 0.68), (0.068, 0.74), (0.064, 0.74)], (0, 0, 0), CYAN, around=18)
    return k


def meter():
    k = Kit("meter")
    k.post(0.032, 1.05, (0, 0.525, 0), IRON, around=12)
    k.box((0.17, 0.3, 0.13), (0, 1.2, 0), CAST, 0.05)
    k.box((0.11, 0.08, 0.006), (0, 1.26, 0.066), GLOSS, 0)
    k.box((0.09, 0.055, 0.004), (0, 1.262, 0.07), finish("#a6ff9c", 0.4, glow=0.7), 0)
    k.box((0.05, 0.008, 0.01), (0, 1.17, 0.067), BLACK, 0.002)
    k.turn([(0, 0), (0.09, 0), (0.09, 0.02), (0, 0.03)], (0, 0, 0), IRON, around=16)
    return k


def mailbox():
    k = Kit("mailbox")
    k.box((0.56, 0.8, 0.5), (0, 0.58, 0), CAST, 0.03)
    k.skin([[(x, 0.96 + math.sin(t) * 0.25, math.cos(t) * 0.25) for x in (-0.28, 0.28)] for t in [a / 12 * math.pi for a in range(13)]], CAST, closed=False, out=(0, 0.8, 0))
    for x in (0.28, -0.28):
        k.skin([[(x, 0.96, math.cos(t) * 0.25), (x, 0.96 + math.sin(t) * 0.25, math.cos(t) * 0.25)] for t in [a / 12 * math.pi for a in range(13)]], CAST, closed=False, out=(0, 0.9, 0))
    k.box((0.42, 0.05, 0.05), (0, 1.02, 0.235), STEEL, 0.015)
    k.box((0.3, 0.22, 0.006), (0, 0.72, 0.252), finish("#f2efe6", 0.6), 0)
    for x in (0.23, -0.23):
        for z in (0.2, -0.2):
            k.box((0.05, 0.2, 0.05), (x, 0.1, z), IRON, 0.008)
    return k


def planter():
    k = Kit("planter")
    k.box((1.7, 0.46, 0.6), (0, 0.23, 0), STONE, 0.05, taper=(1.05, 1.1))
    k.box((1.6, 0.03, 0.5), (0, 0.46, 0), SOIL, 0)
    seed = 3
    for q in range(46):
        seed = (seed * 16807) % 2147483647
        v, w = (seed % 997) / 997, (seed % 463) / 463
        a = q * 2.399
        leaf(k, (mix(-0.72, 0.72, v), 0.45, mix(-0.16, 0.16, w)), (math.sin(a), math.cos(a), 1.2 + w), 0.26 + v * 0.22, 0.045, LEAF if q % 3 else LEAF2, 0.8)
    for q in range(12):
        x = mix(-0.7, 0.7, q / 11)
        k.ball((0.075, 0.06, 0.075), (x, 0.72 + 0.09 * math.sin(q * 3), 0.1 * math.sin(q * 5)), CAST, around=8)
    return k


def grate():
    """The iron grating and soil round a street tree."""
    k = Kit("grate")
    k.box((1.5, 0.03, 1.5), (0, 0.0, 0), SOIL, 0)
    k.box((1.5, 0.05, 0.05), (0, 0.02, 0.725), IRON, 0.006)
    k.box((1.5, 0.05, 0.05), (0, 0.02, -0.725), IRON, 0.006)
    k.box((0.05, 0.05, 1.5), (0.725, 0.02, 0), IRON, 0.006, mirror=True)
    for q in range(14):
        x = mix(-0.66, 0.66, q / 13)
        gap = math.sqrt(max(0, 0.09 - x * x)) if abs(x) < 0.3 else 0
        for s in (1, -1):
            k.box((0.045, 0.03, 0.7 - gap), (x, 0.025, s * (gap + (0.7 - gap) / 2)), IRON, 0.004, segments=1)
    return k


def manhole():
    k = Kit("manhole")
    k.turn([(0, 0), (0.34, 0), (0.34, 0.012), (0.3, 0.014), (0.3, 0.008), (0, 0.008)], (0, 0, 0), IRON, around=30)
    for r in range(-2, 3):
        for q in range(-2, 3):
            if r * r + q * q < 6:
                k.box((0.08, 0.008, 0.08), (r * 0.115, 0.01, q * 0.115), IRON, 0.003, rot=(0, 0.785, 0), segments=1)
    return k


def pump():
    """A fuel pump: a tall lit cabinet with a screen, two hoses in their holsters."""
    k = Kit("pump")
    k.box((1.5, 0.16, 0.9), (0, 0.08, 0), STONE, 0.05)
    k.box((0.86, 1.55, 0.46), (0, 0.93, 0), finish("#f1efea", 0.3), 0.06)
    k.box((0.92, 0.3, 0.52), (0, 1.82, 0), CAST, 0.06)
    k.box((0.84, 0.05, 0.54), (0, 1.68, 0), CYAN, 0.01)
    for s in (1, -1):
        rot = (0, 0 if s > 0 else math.pi, 0)
        k.box((0.6, 0.36, 0.03), (0, 1.42, s * 0.235), GLOSS, 0.015)
        k.box((0.52, 0.12, 0.006), (0, 1.5, s * 0.253), finish("#ffd98a", 0.4, glow=1.0), 0)
        k.box((0.52, 0.1, 0.006), (0, 1.35, s * 0.253), finish("#8fe8ff", 0.4, glow=0.8), 0)
        for q in range(3):
            k.box((0.13, 0.13, 0.03), (-0.2 + q * 0.2, 1.1, s * 0.238), finish(("#e2543f", "#e8b21a", "#2f8f5f")[q], 0.4), 0.02)
        k.box((0.8, 0.42, 0.02), (0, 0.5, s * 0.235), CAST, 0.01)
    for s in (1, -1):
        x = s * 0.47
        k.box((0.09, 0.3, 0.2), (x, 1.1, 0), GLOSS, 0.02)
        k.box((0.05, 0.16, 0.09), (x + s * 0.06, 1.16, 0.02), BLACK, 0.02)
        k.tube([(x + s * 0.06, 1.1, 0.04), (x + s * 0.07, 0.98, 0.1), (x + s * 0.07, 0.9, 0.2)], [0.018, 0.014], CHROME, 8)
        k.tube([(x + s * 0.06, 1.24, 0), (x + s * 0.17, 0.85, -0.05), (x + s * 0.14, 0.35, -0.06), (x + s * 0.06, 0.6, -0.1), (x, 1.62, -0.12)], 0.018, RUBBER, 8, curve=6)
    return k


MAKERS = {"lamp": lamp, "hydrant": hydrant, "bench": bench, "bin": bin_, "newsbox": newsbox, "signal": signal, "bollard": bollard, "meter": meter, "mailbox": mailbox, "planter": planter, "grate": grate, "manhole": manhole, "pump": pump}
