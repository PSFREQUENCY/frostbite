"""The nine statues' masks, for a head one unit in radius that looks along +z: each a plate cut to a face, with two eye slits, a strap round
the back and a mark of its own."""
import math

from forge import BLACK, STEEL, Kit, finish
from home import mix

SLIT = finish("#08090c", 0.3)
LOOKS = {
    "visor": ("#1f2f5c", "#ffd166"), "fin": ("#1f8f86", "#6af0d4"), "plain": ("#f1f4f7", "#9ad7ff"), "mirror": ("#0b0b14", "#ff3df2"), "horns": ("#d8a02e", "#fff1b8"),
    "grin": ("#f07a45", "#15171c"), "weave": ("#b3322a", "#ffd166"), "lamp": ("#4a4f58", "#fff6c8"), "rays": ("#f2c14a", "#ff8a2c"),
}


def point(u, v, out=0.0):
    """A place on the plate: `u` across the face (-1 to 1), `v` up it (-1 chin to 1 brow)."""
    across, up = u * 1.32, v * 0.98
    narrow = 1 - 0.18 * max(0, -v) ** 1.6
    x = math.sin(across) * 0.98 * narrow * math.cos(up) ** 0.8
    z = math.cos(across) * 1.02 * math.cos(up) ** 0.6
    nose = 0.2 * math.exp(-((u / 0.13) ** 2) - (((v + 0.12) / 0.3) ** 2))
    brow = 0.07 * math.exp(-(((v - 0.36) / 0.09) ** 2)) * math.exp(-((abs(u) - 0.3) / 0.28) ** 2)
    socket = -0.07 * math.exp(-(((v - 0.16) / 0.12) ** 2) - (((abs(u) - 0.3) / 0.17) ** 2))
    d = 0.1 + nose + brow + socket + out
    n = math.hypot(x, z)
    return (x + x / n * d, math.sin(up) * 1.28, z + z / n * d * 0.9)


def mask(name):
    plate, detail = LOOKS[name]
    k = Kit(f"mask-{name}", 50)
    metal = name in ("horns", "rays", "lamp", "mirror")
    face = finish(plate, 0.12 if name == "mirror" else 0.3, 0.85 if metal else 0.1, weave="brushed" if name == "lamp" else None)
    mark = finish(detail, 0.25, 0.6 if name in ("visor", "horns", "rays") else 0.1, glow={"mirror": 1.4, "fin": 0.5, "plain": 0.4, "lamp": 1.6}.get(name, 0.0))
    us, vs = [q / 22 * 2 - 1 for q in range(23)], [q / 18 * 2 - 1 for q in range(19)]
    trim = lambda u, v: u * math.sqrt(max(0.05, 1 - 0.5 * max(0, abs(v) - 0.45) ** 2 * 3))
    k.skin([[point(trim(u, v), v) for u in us] for v in vs], face, closed=False, out=(0, 0, 0))
    k.skin([[point(trim(u, v), v, -0.05) for u in us] for v in vs], BLACK, closed=False, out=(0, 0, 9))
    rim = [point(trim(u, 1), 1, -0.02) for u in us] + [point(trim(1, v), v, -0.02) for v in vs[::-1][1:]] + [point(trim(u, -1), -1, -0.02) for u in us[::-1][1:]] + [point(trim(-1, v), v, -0.02) for v in vs[1:-1]]
    k.tube(rim, 0.035, mark if name in ("visor", "rays", "horns") else face, 7, closed=True)
    for s in (1, -1):
        k.tube([point(s * mix(0.17, 0.44, q / 6), 0.17 + 0.035 * math.sin(q / 6 * math.pi) + 0.03 * q / 6, 0.012) for q in range(7)], [0.02, 0.05, 0.055, 0.05, 0.02], SLIT, 8)
    k.tube([(math.sin(mix(1.2, 5.08, q / 14)) * 1.03, 0.12, math.cos(mix(1.2, 5.08, q / 14)) * 1.03) for q in range(15)], 0.05, BLACK, 6)
    if name == "visor":
        k.skin([[point(q / 16 * 1.8 - 0.9, v, 0.05) for q in range(17)] for v in (0.24, 0.29, 0.37, 0.42)], mark, closed=False, out=(0, 0, 0))
    if name == "fin":
        k.skin([[(x, 0.75 + math.sin(t) * 1.0 * s, -0.15 + math.cos(t) * 1.15) for s in (0.35, 0.8, 1.0)] for x, t in [(d, q / 12 * 2.4 + 0.25) for d in (0,) for q in range(13)]], mark, closed=False)
        for q in range(12):
            t = q / 11 * 2.3 + 0.3
            k.tube([(0, 0.75 + math.sin(t) * 0.3, -0.15 + math.cos(t) * 1.12), (0, 0.75 + math.sin(t) * 1.02, -0.2 + math.cos(t) * 1.2)], [0.05, 0.02], mark, 6)
    if name == "plain":
        k.tube([point(0, v, 0.004) for v in (0.5, 0.65, 0.8, 0.95)], 0.018, mark, 6)
    if name == "mirror":
        for v in (-0.35, -0.42):
            k.tube([point(q / 14 * 1.5 - 0.75, v, 0.02) for q in range(15)], 0.014, mark, 6)
    if name == "horns":
        for s in (1, -1):
            k.tube([(s * 0.62, 0.72, 0.5), (s * 1.15, 0.95, 0.45), (s * 1.5, 1.4, 0.45), (s * 1.42, 1.95, 0.6)], [0.2, 0.17, 0.12, 0.02], mark, 12, curve=5)
        k.tube([(math.cos(a / 18 * math.tau) * 0.13, -0.5 + math.sin(a / 18 * math.tau) * 0.13, 1.36) for a in range(18)], 0.03, mark, 7, closed=True)
    if name == "grin":
        k.tube([point(q / 16 * 0.9 - 0.45, -0.52 + 0.75 * (q / 16 * 0.9 - 0.45) ** 2, 0.012) for q in range(17)], [0.02, 0.07, 0.085, 0.07, 0.02], mark, 8)
        for q in range(6):
            u = -0.28 + q * 0.112
            k.tube([point(u, -0.46 + 0.75 * u * u, 0.08), point(u, -0.56 + 0.75 * u * u, 0.08)], 0.026, finish("#fff6e6", 0.3), 6)
    if name == "weave":
        for v in (-0.72, -0.5, -0.28, 0.42, 0.62, 0.82):
            k.tube([point(trim(q / 24 * 1.9 - 0.95, v), v + 0.035 * (1 if q % 2 else -1), 0.02) for q in range(25)], 0.024, mark, 6)
    if name == "lamp":
        k.turn([(0, 0), (0.24, 0), (0.28, 0.06), (0.28, 0.2), (0.24, 0.24), (0.22, 0.2), (0, 0.2)], (0, 0.86, 1.0), STEEL, (math.pi / 2, 0, 0), 24)
        k.turn([(0, 0), (0.21, 0), (0.12, 0.05), (0, 0.06)], (0, 0.86, 1.19), mark, (math.pi / 2, 0, 0), 24)
        for u in (-0.6, 0.6):
            k.ball((0.1, 0.1, 0.06), point(u, -0.5, 0.0), STEEL, around=10)
    if name == "rays":
        for q in range(13):
            a = q / 13 * math.tau + math.pi / 2
            long = 0.75 if q % 2 == 0 else 0.45
            k.skin([[(math.cos(a) * r - math.sin(a) * w * s, 0.05 + math.sin(a) * r * 1.05 + math.cos(a) * w * s, 0.55 + d) for s, d in ((-1, 0), (0, 0.05), (1, 0), (0, -0.05))] for r, w in ((0.95, 0.14), (1.05 + long * 0.5, 0.09), (1.05 + long, 0.01))], mark, caps=(True, True))
    return k


MAKERS = {f"mask-{name}": (lambda one=name: mask(one)) for name in LOOKS}
