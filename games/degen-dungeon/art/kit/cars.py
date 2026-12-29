"""Cars, vans and pickups: one body maker, and the numbers that make each a different car.

The body is a skin over sections along its length: sill to shoulder to bonnet, its corners rounded in plan, its haunches flared over the
wheels, the arches cut out of it. The cabin is a skin from the belt line to the roof, its glass let in between the pillars.
"""
import math

import bmesh
from mathutils import Vector

from forge import AMBER, BLACK, CHROME, GLASS, GLOSS, LAMP, PAINT, RUBBER, STEEL, TAIL, Kit, carve, finish, shut

SEAM = finish("#08090a", 0.9)
CABIN = finish("#45464e", 0.8, weave="leather")
TAN = finish("#a87b52", 0.55, weave="leather")
PLATE = finish("#f2f4f0", 0.4)


def mix(a, b, t):
    return a + (b - a) * t


def ease(t):
    t = max(0.0, min(1.0, t))
    return t * t * (3 - 2 * t)


def along(points, z):
    """A smooth height at z, through (z, value) points sorted from the back."""
    if z <= points[0][0]:
        return points[0][1]
    for (z0, v0), (z1, v1) in zip(points, points[1:]):
        if z <= z1:
            return mix(v0, v1, ease((z - z0) / (z1 - z0)))
    return points[-1][1]


def wheel(kit, x, y, z, r, w, look="alloy", spokes=5, far=False):
    """A tyre with a shaped side, a rim with a lip, spokes and a hub, a disc behind; every finish turns about its axle."""
    axle = [round(y, 3), round(z, 3), round(r, 3)]
    tyre = finish("#1a1b1d", 0.9, axle=axle)
    rim = finish("#c9ced6", 0.22, 0.95, axle=axle) if look != "black" else finish("#26282d", 0.3, 0.8, axle=axle)
    dark = finish("#0e0f11", 0.8, axle=axle)
    a, h = (14, w / 2) if far else (28, w / 2)
    inner = r * (0.68 if look != "steel" else 0.6)
    lay = (0, 0, -math.pi / 2)
    for side in (1, -1):
        at = (side * x, y, z)
        rot = (0, 0, -side * math.pi / 2)
        kit.turn([(inner, -h), (r * 0.94, -h), (r, -h * 0.72), (r, h * 0.72), (r * 0.94, h * 0.97), (r * 0.82, h * 1.04), (inner, h * 0.92)], at, tyre, rot, a)
        kit.turn([(inner, h * 0.92), (inner * 0.95, h * 0.86), (inner * 0.92, h * 0.3)], at, rim, rot, a)
        kit.turn([(inner * 0.94, h * 0.28), (0, h * 0.28)], at, dark, rot, a)
        if far:
            kit.turn([(inner * 0.9, h * 0.5), (inner * 0.25, h * 0.72), (0, h * 0.72)], at, rim, rot, spokes * 2)
            continue
        kit.turn([(inner * 0.2, h * 0.3), (inner * 0.2, h * 0.8), (inner * 0.13, h * 0.88), (0, h * 0.88)], at, rim, rot, 14)
        if look == "steel":
            kit.turn([(inner * 0.93, h * 0.55), (inner * 0.6, h * 0.82), (inner * 0.45, h * 0.6), (inner * 0.18, h * 0.7)], at, rim, rot, a)
            continue
        for k in range(spokes):
            turn = k / spokes * math.tau
            for split in (-1, 1) if look == "split" else (0,):
                a0, a1 = turn + split * 0.06, turn + split * 0.2
                wide0, wide1 = (0.055, 0.05) if look == "split" else (0.1, 0.12)
                rings = []
                for t in range(5):
                    rr = mix(inner * 0.14, inner * 0.94, t / 4)
                    ang, ww = mix(a0, a1, t / 4), mix(wide0, wide1, t / 4) * r / 0.33 * 0.6
                    depth = h * mix(0.82, 0.8, t / 4) - h * 0.14 * math.sin(t / 4 * math.pi)
                    c, s = math.cos(ang), math.sin(ang)
                    ring = []
                    for q, d in ((-ww / 2, -0.04), (-ww / 2 * 0.7, 0), (ww / 2 * 0.7, 0), (ww / 2, -0.04)):
                        ring.append((side * (x + depth + d), y + s * rr + c * q, z + (c * rr - s * q)))
                    rings.append(ring)
                kit.skin(rings, rim, closed=False, out=(0, y, z))


def block(name, x, y, z):
    """A closed box between two corners, to cut with."""
    cut = bmesh.new()
    bmesh.ops.create_cube(cut, size=1)
    for v in cut.verts:
        v.co = Vector(mix(a, b, c + 0.5) for (a, b), c in zip((x, y, z), v.co))
    return shut(name, cut)


def car(name, s, far=False):
    kit = Kit(name, 34)
    L, W, H = s["size"]
    zf, zb = L / 2, -L / 2
    r, tread = s["wheel"], s.get("tread", 0.23)
    fa, ba = s["front"], s["back"]
    low = s.get("low", 0.2)
    belt, top = s["belt"], s["top"]
    lo, hi = s["cabin"]  # rear and front foot of the cabin
    roof0, roof1 = s["roof"]
    flare = s.get("flare", 0.03)
    step = 3 if far else 1

    # ---- the body -----------------------------------------------------------------------------------------------------------
    round_ = s.get("round", 0.5)

    def wide(z):
        t = max(0.0, (abs(z) - (zf - round_)) / round_)
        nose = s.get("nose", 0.76) if z > 0 else s.get("rump", 0.84)
        return W / 2 * mix(1.0, nose, 1 - math.sqrt(max(0.0, 1 - t * t)) if t < 1 else 1)

    def sill(z):
        return low + 0.08 * ease((abs(z) - (zf - 0.75)) / 0.75) * s.get("lift", 1)

    seams = s["seams"]
    stops = {zb, zf}
    n = 14 if far else 40
    for k in range(n + 1):
        stops.add(mix(zb, zf, k / n))
    for e in (0.03, 0.09) if not far else (0.06,):
        stops |= {zb + e, zf - e}
    lampback, lampfront = s.get("lamps", (0.3, 0.42))
    stops |= {zb + lampback, zf - lampfront}
    stops = [z for z in sorted(stops) if all(abs(z - q) > 0.03 for q in seams)]
    if not far:
        for q in seams:
            stops += [q - 0.009, q - 0.004, q + 0.004, q + 0.009]
    stops = sorted(stops)
    side = [0.0, 0.05, 0.14, 0.3, 0.45, 0.6, 0.74, 0.86, 0.95, 1.0] if not far else [0.0, 0.14, 0.45, 0.74, 0.95, 1.0]
    crown = [0.94, 0.8, 0.5, 0.2, 0.0] if not far else [0.9, 0.45, 0.0]
    crease = s.get("crease", 0.62)

    def section(z, pull=0.0):
        end = min(zf - z, z - zb)
        shrink = 1 - math.sqrt(max(0.0, 1 - (1 - min(1, end / 0.09)) ** 2)) if end < 0.09 else 0
        w = wide(z) - 0.05 * shrink - pull
        y0, y1 = sill(z) + 0.05 * shrink, along(belt, z) - 0.05 * shrink
        yt = along(top, z) - 0.05 * shrink
        bulge = flare * (math.exp(-(((z - fa) / 0.45) ** 4)) + math.exp(-(((z - ba) / 0.45) ** 4)))
        ring = []
        for t in side:
            y = mix(y0, y1, t)
            tuck = 0.055 * (1 - ease(t / 0.3)) + s.get("shoulder", 0.05) * ease((t - 0.55) / 0.45) ** 2
            line = 0.012 * math.exp(-(((t - crease) / 0.07) ** 2)) - 0.012 * math.exp(-(((t - crease + 0.17) / 0.12) ** 2))
            ring.append((w * (1 - tuck) + line + bulge * ease(1.6 - abs(t - 0.45) * 2.6), y, z))
        x1 = ring[-1][0]
        for t in crown:
            ring.append((x1 * t, mix(yt, y1, (t) ** 6), z))
        return ring

    rings = []
    for z in stops:
        inside = not far and any(abs(z - q) < 0.006 for q in seams)
        half = section(z, 0.012 if inside else 0)
        rings.append(half + [(-x, y, zz) for x, y, zz in half[::-1][1:]])
    count = len(rings[0])
    top_from, top_to = len(side) - 1, count - len(side)
    dark = s.get("clad")

    def look(row, k):
        if k < 0:
            return PAINT
        z = (stops[row] + stops[min(row + 1, len(stops) - 1)]) / 2
        m = min(k, count - 2 - k)
        if not far and any(abs(z - q) < 0.0045 for q in seams) and m < len(side) - 1 and m > 0:
            return SEAM
        if m < (1 if not dark else 2):
            return BLACK
        lampy = s.get("lampat", (0.55, 0.9))
        t = (side[m] + side[m + 1]) / 2 if m + 1 < len(side) else 2
        if z > zf - lampfront and z < zf - 0.03 and lampy[0] < t < lampy[1]:
            return LAMP if (0.74 < t < 0.86 and z > zf - lampfront + 0.08) or far else GLOSS
        if z < zb + lampback and z > zb + 0.03 and 0.7 < t < 0.9:
            return TAIL
        return PAINT

    bm = bmesh.new()
    grid = [[bm.verts.new(p) for p in ring] for ring in rings]
    for row in range(len(grid) - 1):
        for k in range(count):
            j = (k + 1) % count
            face = bm.faces.new((grid[row][k], grid[row][j], grid[row + 1][j], grid[row + 1][k]))
            face.material_index = kit.mark(look(row, k) if k < count - 1 else BLACK)
    for ring in (grid[0][::-1], grid[-1]):
        face = bm.faces.new(ring)
        face.material_index = kit.mark(PAINT)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    body = shut(name, bm)
    cutters = []
    deep = s.get("arch", 1.13)
    for z in (fa, ba) if s.get("rims", "alloy") else ():
        for flip in (1, -1):
            cut = bmesh.new()
            bmesh.ops.create_cone(cut, cap_ends=True, segments=16 if far else 32, radius1=r * deep, radius2=r * deep, depth=0.6)
            for v in cut.verts:
                v.co = Vector((flip * (W / 2 - tread * 1.25 + 0.3) + v.co.z, r + v.co.y, z + v.co.x))
            if cut.calc_volume(signed=True) < 0:
                bmesh.ops.reverse_faces(cut, faces=cut.faces)
            cutters.append(shut("arch", cut))
    if "bed" in s:
        b0, b1, deepy = s["bed"]
        cut = bmesh.new()
        bmesh.ops.create_cube(cut, size=1)
        for v in cut.verts:
            v.co = Vector((v.co.x * (W - 0.26), deepy + (v.co.y + 0.5) * 2, mix(b0, b1, v.co.z + 0.5)))
        cutters.append(shut("bed", cut))
    # Inside: a cabin hollowed out between the wheels for people to sit in, and the way in at the driver's door.
    floor = max(low + 0.07, s.get("seat", 0.5) - 0.34)
    ways = s.get("door")
    front_wall = min(hi - 0.12, fa - r * deep - 0.04)
    back_wall = max(lo + 0.2, ba + r * deep + 0.04, s.get("bed", (0, -9, 0))[1] + 0.06)
    if not far:
        half = W / 2 * s.get("cabinwide", 0.9) - 0.09
        cutters.append((block("tub", (-half, half), (floor, 3), (back_wall, front_wall)), CABIN))
        if ways:
            cutters.append((block("way", (half - 0.033, W * 0.93), (max(sill(0) + 0.1, floor + 0.017), 2.7), (ways[0] + 0.006, ways[1] - 0.007)), CABIN))
    kit.take(carve(kit, body, cutters, SEAM), None)

    # ---- the cabin ----------------------------------------------------------------------------------------------------------
    ty = H
    foot = lambda z: along(belt, z) - 0.03
    wb = s.get("cabinwide", 0.9)
    wr = s.get("roofwide", 0.72)
    ringn = 24 if far else 48
    levels = [0.0, 0.12, 0.45, 0.8, 0.93, 1.0] if far else [0.0, 0.1, 0.14, 0.4, 0.7, 0.86, 0.9, 0.96, 1.0]

    def around(v):
        # Between the foot and the roof: how far up (0 to 1).
        bend = v + s.get("bow", 0.1) * math.sin(v * math.pi)
        z0, z1 = mix(lo, roof0, bend), mix(hi, roof1, bend)
        halfw = W / 2 * mix(wb, wr, v ** 1.35)
        ring = []
        for k in range(ringn):
            a = (k + 0.5) / ringn * math.tau
            c, d = math.cos(a), math.sin(a)
            e = s.get("square", 5)
            q = (abs(c) ** e + abs(d) ** e) ** (-1 / e)
            x, zz = d * q * halfw, mix(z0, z1, 0.5 + 0.5 * c * q)
            y = mix(foot(max(zb, min(zf, zz))), ty - 0.05 * (abs(d * q)) ** 3 - (0.03 * abs(c * q) ** 4), ease(v) * 0.25 + v * 0.75)
            ring.append((x, y, zz))
        return ring

    shells = [around(v) for v in levels]
    pillars = s["pillars"]

    def pane(row, k):
        if k < 0:
            return PAINT
        a, b = shells[row][k], shells[row][(k + 1) % ringn]
        z = (a[2] + b[2]) / 2
        v = (levels[row] + levels[row + 1]) / 2
        g0, g1 = (0.12, 0.88) if not far else (0.1, 0.85)
        ang = ((k + 1) % ringn) / ringn * math.tau
        c = math.cos(ang)
        if v < g0 or v > g1:
            return PAINT if v > g1 else GLOSS
        corner = abs(math.sin(ang * 2))
        # The corners of the ring are the front and rear pillars.
        edge = abs(abs(math.atan2(abs(math.sin(ang)), abs(c))) - math.pi / 4)
        if edge < s.get("post", 0.09):
            return PAINT if (c < 0 and s.get("thick", True)) else GLOSS
        if abs(math.sin(ang)) > abs(c):
            if any(p0 <= z <= p1 for p0, p1 in pillars):
                return GLOSS
            if s.get("solid") and s["solid"][0] < z < s["solid"][1]:
                return PAINT
        return GLASS

    # The driver's window goes with the door.
    def goes(row, k):
        if far or not ways or k < 0 or levels[row + 1] > 0.91:
            return False
        ang = ((k + 1) % ringn) / ringn * math.tau
        a, b = shells[row][k], shells[row][(k + 1) % ringn]
        return a[0] > 0 and b[0] > 0 and math.sin(ang) > abs(math.cos(ang)) * 1.05 and ways[0] + 0.03 <= (a[2] + b[2]) / 2 <= ways[1]

    middle = (0, belt[1][1], (lo + hi) / 2)
    kit.skin(shells, lambda row, k: None if goes(row, k) else pane(row, k), closed=True, out=middle)
    if not far:
        # From inside, the pillars and the lining of the roof.
        lined = [[(x * 0.975, y - 0.012, mix(middle[2], z, 0.985)) for x, y, z in ring] for ring in shells]
        kit.skin(lined, lambda row, k: None if pane(row, k) is GLASS or goes(row, k) else CABIN, closed=True, out=(0, 9, 0))
        kit.part = "door"
        kit.skin(shells, lambda row, k: pane(row, k) if goes(row, k) else None, closed=True, out=middle)
        kit.part = "roof"
        kit.skin([[(x * t, y, mix(middle[2], z, t)) for x, y, z in lined[-1]] for t in (1, 0.6)], CABIN, closed=True, caps=(False, True), out=(0, 9, 0))
        kit.part = ""
    dome = [shells[-1]] + [[(x * t, y + 0.035 * (1 - t * t), mix((shells[-1][0][2] + shells[-1][ringn // 2][2]) / 2, z, t)) for x, y, z in shells[-1]] for t in ((0.5,) if far else (0.8, 0.45))]
    roofing = GLOSS if s.get("glassroof") else PAINT
    # Its roof is a piece of its own, to come off when a hero with horns gets in.
    kit.part = "roof"
    kit.skin(dome, lambda row, k: PAINT if row == 0 else roofing, closed=True, caps=(False, True), out=(0, 0, 0))
    kit.part = ""

    # ---- wheels -------------------------------------------------------------------------------------------------------------
    for z in (fa, ba) if s.get("rims", "alloy") else ():
        wheel(kit, W / 2 - tread / 2 - 0.012 + flare * 0.5, r, z, r, tread, s.get("rims", "alloy"), s.get("spokes", 5), far)
    nose = section(zf - 0.001)
    face_w = nose[4 if not far else 2][0]
    y0, y1 = sill(zf) + 0.05, along(belt, zf) - 0.05
    if s.get("lampbox", True):
        ly = mix(sill(zf) + 0.05, along(belt, zf) - 0.05, 0.78)
        kit.box((face_w * 0.36, 0.07, 0.05), (face_w * 0.78, ly, zf - 0.012), GLOSS, 0.02, mirror=True)
        kit.box((face_w * 0.28, 0.035, 0.05), (face_w * 0.78, ly + 0.004, zf - 0.004), LAMP, 0.014, mirror=True)
        ty_ = mix(sill(zb) + 0.05, along(belt, zb) - 0.05, 0.8)
        kit.box((face_w * 0.42, 0.075, 0.05), (face_w * 0.76, ty_, zb + 0.012), TAIL, 0.02, mirror=True)
    # ---- the face and the tail ----------------------------------------------------------------------------------------------
    grille = s.get("grille", "bar")
    if grille == "grand":
        gw, gh = face_w * 0.9, (y1 - y0) * 0.86
        gy = mix(y0, y1, 0.56)
        kit.box((gw + 0.05, gh + 0.05, 0.05), (0, gy, zf + 0.005), CHROME, 0.02)
        kit.box((gw, gh, 0.05), (0, gy, zf + 0.012), SEAM, 0.015)
        if not far:
            for k in range(13):
                kit.box((0.014, gh - 0.01, 0.03), (mix(-gw / 2 + 0.03, gw / 2 - 0.03, k / 12), gy, zf + 0.03), CHROME, 0.004, segments=1)
            kit.turn([(0, 0), (0.02, 0), (0.008, 0.03), (0.006, 0.09), (0, 0.1)], (0, along(top, zf - 0.12) - 0.01, zf - 0.12), CHROME, around=10)
    elif grille == "sport":
        gy = mix(y0, y1, 0.22)
        kit.box((face_w * 1.5, 0.15, 0.06), (0, gy, zf - 0.005), SEAM, 0.03, taper=(0.86, 1))
        kit.box((face_w * 1.72, 0.018, 0.16), (0, y0 - 0.045, zf - 0.03), BLACK, 0.006)
        if not far:
            for k in range(4):
                kit.box((face_w * 1.4, 0.008, 0.02), (0, gy - 0.05 + k * 0.033, zf + 0.025), BLACK, 0.002, segments=1)
    elif grille == "none":
        pass
    else:
        gy = mix(y0, y1, 0.72)
        kit.box((face_w * 1.0, 0.11, 0.05), (0, gy, zf - 0.002), SEAM, 0.02)
        kit.box((face_w * 1.24, 0.17, 0.05), (0, mix(y0, y1, 0.2), zf - 0.004), SEAM, 0.03)
        if not far:
            for k in range(3):
                kit.box((face_w * 0.98, 0.012, 0.02), (0, gy - 0.036 + k * 0.036, zf + 0.022), CHROME if s.get("trim") else BLACK, 0.003, segments=1)
    kit.box((0.34, 0.09, 0.016), (0, mix(y0, y1, 0.36 if grille != "grand" else 0.02), zf + 0.03), PLATE, 0.004)
    ry0, ry1 = sill(zb) + 0.05, along(belt, zb) - 0.05
    kit.box((0.36, 0.1, 0.016), (0, mix(ry0, ry1, 0.5), zb - 0.008), PLATE, 0.004)
    kit.box((face_w * 1.5, 0.12, 0.05), (0, ry0 + 0.02, zb + 0.008), BLACK, 0.025)
    if s.get("bar"):
        kit.box((face_w * 1.7, 0.03, 0.03), (0, mix(ry0, ry1, 0.78), zb - 0.002), TAIL, 0.01)
    for x in s.get("pipes", (0.55,)):
        kit.turn([(0.03, -0.05), (0.042, -0.05), (0.042, 0.06), (0.032, 0.06), (0.03, -0.04), (0, -0.04)], (x * face_w, ry0 + 0.0, zb - 0.01), CHROME, (-math.pi / 2, 0, 0), 14, mirror=x != 0)
    # ---- mirrors, handles, wipers, trim -------------------------------------------------------------------------------------
    mz = hi - s.get("mirror", 0.42)
    mx = W / 2 * wb
    my = along(belt, mz) + 0.08
    kit.box((0.19, 0.12, 0.1), (mx + 0.13, my + 0.03, mz), PAINT, 0.035, rot=(0, -0.12, 0), mirror=True)
    kit.box((0.1, 0.03, 0.05), (mx + 0.03, my - 0.03, mz), BLACK, 0.01, mirror=True)
    if not far:
        kit.box((0.16, 0.09, 0.006), (mx + 0.135, my + 0.03, mz - 0.052), CHROME, 0.002, rot=(0, -0.12, 0), mirror=True)
        for q in s.get("handles", ()):
            at = section(q)
            px = at[6][0]
            kit.box((0.022, 0.026, 0.15), (px + 0.012, mix(sill(q), along(belt, q), 0.78), q), CHROME if s.get("trim") else PAINT, 0.009, mirror=True)
        if s.get("trim"):
            line = [(x + 0.004, y + 0.004, z) for x, y, z in (section(mix(lo + 0.35, hi - 0.35, k / 12))[len(side) - 1] for k in range(13))]
            kit.tube([(min(x, W / 2 * wb + 0.012), y + 0.006, z) for x, y, z in line], 0.008, CHROME, 6, mirror=True)
        for x in (-0.32, 0.22):
            kit.tube([(x, along(top, hi) + 0.012, hi - 0.02), (x + 0.42, along(top, hi) + 0.05, hi - 0.1)], 0.008, BLACK, 5)
        # ---- inside ---------------------------------------------------------------------------------------------------------
        skin_ = TAN if s.get("rich") else CABIN
        for zz in s.get("rows", (0.0, -0.85)):
            for x in (0.38, -0.38):
                kit.box((0.5, 0.16, 0.5), (x, s.get("seat", 0.5), zz + 0.05), skin_, 0.06, rot=(-0.08, 0, 0))
                kit.box((0.48, 0.56, 0.14), (x, s.get("seat", 0.5) + 0.32, zz - 0.22), skin_, 0.055, rot=(-0.2, 0, 0))
                kit.box((0.26, 0.15, 0.09), (x, s.get("seat", 0.5) + 0.68, zz - 0.31), skin_, 0.04, rot=(-0.2, 0, 0))
        dz = hi - s.get("dash", 0.5)
        dy = s.get("seat", 0.5) + 0.36
        ring = [(0.38 + math.cos(a / 18 * math.tau) * 0.17, dy + math.sin(a / 18 * math.tau) * 0.16, dz - 0.18 - math.sin(a / 18 * math.tau) * 0.06) for a in range(18)]
        kit.tube(ring, 0.015, BLACK, 6, closed=True)
        kit.box((0.28, 0.05, 0.03), (0.38, dy, dz - 0.18), BLACK, 0.012, rot=(-0.35, 0, 0))
        kit.box((W * 0.78, 0.2, 0.36), (0, dy - 0.02, dz + 0.1), CABIN, 0.07)
        kit.box((0.3, 0.13, 0.02), (0, dy + 0.08, dz - 0.07), finish("#1d5fd0", 0.2, glow=0.7), 0.008, rot=(-0.25, 0, 0))
    if s.get("wing"):
        wy, wz = s["wing"]
        kit.box((W * 0.86, 0.03, 0.26), (0, wy, wz), PAINT, 0.012, rot=(0.12, 0, 0))
        kit.box((0.03, 0.2, 0.16), (W * 0.3, wy - 0.1, wz), BLACK, 0.008, mirror=True)
    kit.part = "roof"
    if s.get("rails"):
        kit.tube([(W / 2 * wr * 0.9, H + 0.0, roof0 + 0.1), (W / 2 * wr * 0.9, H + 0.055, roof0 + 0.25), (W / 2 * wr * 0.9, H + 0.055, roof1 - 0.25), (W / 2 * wr * 0.9, H + 0.0, roof1 - 0.1)], 0.018, STEEL, 8, mirror=True)
    if s.get("taxi"):
        kit.box((0.62, 0.19, 0.22), (0, H + 0.1, (roof0 + roof1) / 2 + 0.2), finish("#fff1b0", 0.3, glow=0.8), 0.05, taper=(0.86, 0.6))
        kit.box((0.66, 0.03, 0.26), (0, H + 0.02, (roof0 + roof1) / 2 + 0.2), BLACK, 0.01)
        if not far:
            for k in range(20):
                z = mix(-1.35, 0.95, k / 19)
                at = section(z)
                for row in (0, 1):
                    if (k + row) % 2 == 0:
                        kit.box((0.006, 0.055, 0.115), (at[4][0] + 0.004, mix(sill(z), along(belt, z), 0.46) + row * 0.055, z), BLACK, 0.001, segments=1, mirror=True)
    kit.part = ""
    # The driver's door: its own piece of the same skin, to swing.
    if not far and "door" in s:
        z0, z1 = s["door"]
        kit.part = "door"
        outer = [[(x + 0.006, y, z) for x, y, z in section(mix(z0, z1, k / 6))[1:len(side)]] for k in range(7)]
        inner = [[(x - 0.05, y, z) for x, y, z in ring] for ring in outer]
        loop = [o + i[::-1] for o, i in zip(outer, inner)]
        kit.skin(loop, lambda row, k: PAINT if k < len(side) - 2 else CABIN, closed=True, caps=(True, True), out=(0.6, 0.6, (z0 + z1) / 2))
        kit.part = ""
    return kit


SEDAN = dict(size=(4.7, 1.84, 1.45), wheel=0.33, front=1.42, back=-1.36, belt=[(-2.35, 0.94), (-1.6, 0.98), (0.6, 0.94), (2.35, 0.8)], top=[(-2.35, 0.98), (-1.5, 1.04), (0.9, 0.99), (2.35, 0.86)],
             cabin=(-1.92, 1.02), roof=(-1.05, 0.05), pillars=[(-0.36, -0.28)], seams=[1.0, -0.32, -1.18], handles=(-0.16, -1.04), door=(-0.3, 0.98), rows=(-0.12, -0.86), seat=0.42, bar=False)
CARS = {
    "hatch": dict(SEDAN, size=(3.95, 1.74, 1.5), wheel=0.31, front=1.24, back=-1.24, belt=[(-1.97, 0.98), (-1.2, 0.98), (0.6, 0.93), (1.97, 0.82)], top=[(-1.97, 1.0), (-1.2, 1.02), (0.9, 0.99), (1.97, 0.88)],
                  cabin=(-1.9, 1.02), roof=(-1.45, 0.1), pillars=[(-0.42, -0.34)], seams=[0.9, -0.38, -1.05], handles=(-0.22,), door=(-0.36, 0.88), rims="steel", round=0.62, flare=0.025, rows=(-0.14, -0.84), nose=0.7),
    "sedan": SEDAN,
    "taxi": dict(SEDAN, taxi=True, rims="steel"),
    "saloon": dict(SEDAN, size=(5.35, 1.94, 1.5), wheel=0.37, tread=0.25, front=1.72, back=-1.6, belt=[(-2.67, 0.96), (-1.8, 1.04), (0.7, 0.99), (2.67, 0.86)], top=[(-2.67, 1.0), (-1.6, 1.1), (1.0, 1.05), (2.67, 0.95)],
                   cabin=(-2.05, 1.0), roof=(-1.1, 0.02), pillars=[(-0.42, -0.33)], seams=[1.02, -0.38, -1.42], handles=(-0.2, -1.24), door=(-0.36, 1.0), grille="grand", trim=True, rich=True, rims="split", spokes=8, nose=0.86, rump=0.88, round=0.4,
                   pipes=(0.6, 0.45), crease=0.7, bar=True),
    "coupe": dict(SEDAN, size=(4.45, 1.96, 1.2), wheel=0.355, tread=0.29, low=0.14, front=1.36, back=-1.28, belt=[(-2.22, 0.88), (-1.35, 0.93), (0.3, 0.8), (1.4, 0.78), (2.22, 0.58)], top=[(-2.22, 0.93), (-1.3, 0.97), (0.7, 0.87), (1.4, 0.82), (2.22, 0.63)],
                  cabin=(-1.75, 0.95), roof=(-0.62, -0.12), pillars=[(-0.72, -0.58)], seams=[0.72, -0.66], handles=(-0.45,), door=(-0.64, 0.7), grille="sport", rims="split", spokes=5, flare=0.075, roofwide=0.62, cabinwide=0.8, nose=0.66, rump=0.86, round=0.7,
                  wing=(1.1, -2.02), pipes=(0.35, 0.22), rows=(-0.3,), seat=0.3, dash=0.56, bar=True, rich=True, mirror=0.5, crease=0.5, lampat=(0.6, 0.97), lamps=(0.26, 0.6), square=3.6, glassroof=True),
    "suv": dict(SEDAN, size=(4.85, 1.98, 1.8), wheel=0.4, tread=0.27, low=0.3, front=1.5, back=-1.46, belt=[(-2.42, 1.14), (-1.4, 1.16), (0.7, 1.12), (2.42, 1.0)], top=[(-2.42, 1.17), (-1.4, 1.2), (1.0, 1.18), (2.42, 1.08)],
                cabin=(-2.34, 1.08), roof=(-2.0, 0.22), pillars=[(-0.34, -0.25), (-1.42, -1.33)], seams=[0.97, -0.27, -1.3], handles=(-0.12, -1.12), door=(-0.25, 0.95), rims="split", spokes=6, clad=True, rails=True, flare=0.05, roofwide=0.8, nose=0.88, rump=0.92, round=0.36,
                seat=0.62, rows=(-0.08, -0.92), bow=0.04, square=7, trim=True, pipes=(0.6,)),
    "van": dict(SEDAN, size=(5.0, 2.0, 1.95), wheel=0.36, front=1.62, back=-1.52, belt=[(-2.5, 1.12), (0.9, 1.1), (2.5, 0.96)], top=[(-2.5, 1.15), (1.2, 1.14), (2.5, 1.04)], cabin=(-2.46, 1.95), roof=(-2.3, 0.85),
                pillars=[(0.16, 0.26), (-0.95, -0.85)], seams=[1.2, 0.2, -0.9], handles=(0.36, 0.04), door=(0.22, 1.18), roofwide=0.84, nose=0.8, rump=0.94, round=0.4, bow=0.05, square=8, seat=0.6, rows=(0.45, -0.3, -1.05), dash=0.9, mirror=0.75, rims="steel", clad=True, pipes=(0.6,)),
    "truck": dict(SEDAN, size=(5.6, 2.04, 1.92), wheel=0.43, tread=0.3, low=0.4, front=1.82, back=-1.7, belt=[(-2.8, 1.18), (0.3, 1.18), (1.6, 1.16), (2.8, 1.12)], top=[(-2.8, 1.2), (0.3, 1.2), (1.6, 1.24), (2.8, 1.2)],
                  cabin=(-0.62, 1.62), roof=(-0.42, 0.7), pillars=[], seams=[1.32, 0.02, -0.72], handles=(0.2,), door=(0.04, 1.3), bed=(-2.68, -0.78, 0.86), rims="black", spokes=6, clad=True, flare=0.06, roofwide=0.8, nose=0.92, rump=0.96, round=0.26,
                  bow=0.03, square=8, seat=0.72, rows=(0.16,), dash=0.7, trim=True, mirror=0.6, pipes=(0.6,)),
}
