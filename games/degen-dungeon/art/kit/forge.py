"""The workshop: modelled things made of pieces in Blender (bpy), each piece in a finish, packed small for the page.

A `Kit` takes pieces (a bevelled box, a turned profile, a tube along a path, a cushion, a skin over rings) and packs them as one mesh:
places and normals in whole numbers, how shut in each corner is (baked by rays), and which finish it has. A finish is a colour, how rough
and how metal it is, whether it takes the thing's own paint, how brightly it is lit, its weave (wood, cloth, leather, stone), and the axle
it turns about. +y is up and +z the front, in metres.
"""
import base64
import math
import zlib

import bmesh
import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree

WEAVES = {None: 0, "wood": 1, "cloth": 2, "leather": 3, "stone": 4, "brushed": 5, "rug": 6, "leaf": 7}


def finish(colour, rough=0.6, metal=0.0, paint=0, glow=0.0, weave=None, glass=0, axle=None):
    return dict(c=colour, r=rough, m=metal, p=paint, g=glow, w=WEAVES[weave], s=glass, a=axle)


PAINT = finish("#ffffff", 0.17, 0.3, paint=1)
BLACK = finish("#15171b", 0.55)
GLOSS = finish("#0c0d10", 0.12, 0.1)
RUBBER = finish("#17181a", 0.88)
CHROME = finish("#e6e6e4", 0.12, 0.95)
STEEL = finish("#b3b4b4", 0.36, 0.7, weave="brushed")
GLASS = finish("#26323e", 0.04, 0.55, glass=1)
LAMP = finish("#fff6df", 0.08, 0.1, glow=0.9)
TAIL = finish("#c3121c", 0.12, 0.0, glow=0.55)
AMBER = finish("#ff9a2c", 0.15, 0.0, glow=0.4)


def turned(rot):
    x, y, z = rot
    return Matrix.Rotation(y, 4, "Y") @ Matrix.Rotation(x, 4, "X") @ Matrix.Rotation(z, 4, "Z")


class Kit:
    def __init__(self, name, smooth=38):
        self.name, self.smooth = name, math.cos(math.radians(smooth))
        self.finishes, self.pieces = [], []
        self.move = Matrix.Identity(4)
        self.part = ""

    def mark(self, look):
        if look not in self.finishes:
            self.finishes.append(look)
        return self.finishes.index(look)

    # Takes a bmesh in (its faces' material_index already set where `look` is None).
    def take(self, bm, look=None, at=(0, 0, 0), rot=(0, 0, 0), mirror=False, flat=False):
        if look is not None:
            k = self.mark(look)
            for face in bm.faces:
                face.material_index = k
        base = Matrix.Translation(at) @ turned(rot)
        for flip in (False, True) if mirror else (False,):
            other = bm.copy()
            matrix = self.move @ (Matrix.Scale(-1, 4, (1, 0, 0)) if flip else Matrix.Identity(4)) @ base
            other.transform(matrix)
            if matrix.determinant() < 0:
                bmesh.ops.reverse_faces(other, faces=other.faces)
            bmesh.ops.triangulate(other, faces=other.faces)
            other.normal_update()
            other.verts.index_update()
            points = [v.co.copy() for v in other.verts]
            tris = [([v.index for v in f.verts], f.normal.copy(), f.calc_area(), f.material_index) for f in other.faces if f.calc_area() > 1e-10]
            self.pieces.append((points, tris, flat, self.part))
            other.free()
        bm.free()

    def box(self, size, at, look, bevel=0.01, rot=(0, 0, 0), segments=2, mirror=False, taper=None):
        bm = bmesh.new()
        bmesh.ops.create_cube(bm, size=1)
        for v in bm.verts:
            high = v.co.y > 0
            v.co = Vector((v.co.x * size[0], v.co.y * size[1], v.co.z * size[2]))
            if taper and high:
                v.co.x *= taper[0]
                v.co.z *= taper[1]
        if bevel > 0:
            bmesh.ops.bevel(bm, geom=bm.edges[:], offset=min(bevel, min(size) * 0.45), segments=segments, profile=0.5, affect="EDGES", clamp_overlap=True)
        self.take(bm, look, at, rot, mirror)

    # A profile of (radius, height) turned about y.
    def turn(self, profile, at, look, rot=(0, 0, 0), around=24, mirror=False, squash=1.0):
        bm = bmesh.new()
        rings = []
        for r, y in profile:
            if r < 1e-6:
                rings.append([bm.verts.new((0, y, 0))])
            else:
                rings.append([bm.verts.new((r * math.sin(k / around * math.tau), y, r * squash * math.cos(k / around * math.tau))) for k in range(around)])
        for low, high in zip(rings, rings[1:]):
            for k in range(around):
                n = (k + 1) % around
                if len(low) == 1 and len(high) == 1:
                    continue
                if len(low) == 1:
                    bm.faces.new((low[0], high[n], high[k]))
                elif len(high) == 1:
                    bm.faces.new((low[k], low[n], high[0]))
                else:
                    bm.faces.new((low[k], low[n], high[n], high[k]))
        self.take(bm, look, at, rot, mirror)

    def post(self, r, tall, at, look, rot=(0, 0, 0), around=20, bevel=0.008, mirror=False, top=None):
        t = top if top is not None else r
        b = min(bevel, r * 0.45, tall * 0.45, max(t, 0.001) * 0.45)
        h = tall / 2
        self.turn([(0, -h), (r - b, -h), (r, -h + b), (t, h - b), (t - b, h), (0, h)], at, look, rot, around, mirror)

    def ball(self, size, at, look, rot=(0, 0, 0), around=20, mirror=False):
        rows = around // 2
        profile = [(math.sin(k / rows * math.pi) * 0.5, -math.cos(k / rows * math.pi) * 0.5) for k in range(rows + 1)]
        profile[0], profile[-1] = (0, -0.5), (0, 0.5)
        bm = bmesh.new()
        rings = [[bm.verts.new((r * size[0] * math.sin(k / around * math.tau), y * size[1], r * size[2] * math.cos(k / around * math.tau))) for k in range(around)] if r > 1e-6 else [bm.verts.new((0, y * size[1], 0))] for r, y in profile]
        for low, high in zip(rings, rings[1:]):
            for k in range(around):
                n = (k + 1) % around
                if len(low) == 1:
                    bm.faces.new((low[0], high[n], high[k]))
                elif len(high) == 1:
                    bm.faces.new((low[k], low[n], high[0]))
                else:
                    bm.faces.new((low[k], low[n], high[n], high[k]))
        self.take(bm, look, at, rot, mirror)

    # A round bar along a path; `r` may be a list, one for each point.
    def tube(self, path, r, look, around=10, closed=False, mirror=False, curve=0):
        points = [Vector(p) for p in path]
        if curve:
            points = smooth_path(points, curve, closed)
        rs = r if isinstance(r, (list, tuple)) else None
        bm = bmesh.new()
        rings = []
        many = len(points)
        side = None
        for k, p in enumerate(points):
            ahead = points[(k + 1) % many] if closed or k + 1 < many else p
            behind = points[k - 1] if closed or k > 0 else p
            way = (ahead - behind).normalized()
            if side is None:
                side = way.cross(Vector((0, 1, 0)) if abs(way.y) < 0.9 else Vector((1, 0, 0))).normalized()
            else:
                side = (side - way * side.dot(way)).normalized()
            over = side.cross(way)
            here = rs[min(len(rs) - 1, round(k / max(1, many - 1) * (len(rs) - 1)))] if rs else r
            rings.append([bm.verts.new(p + side * math.cos(a / around * math.tau) * here + over * math.sin(a / around * math.tau) * here) for a in range(around)])
        pairs = list(zip(rings, rings[1:])) + ([(rings[-1], rings[0])] if closed else [])
        for low, high in pairs:
            for a in range(around):
                n = (a + 1) % around
                bm.faces.new((low[a], low[n], high[n], high[a]))
        if not closed:
            bm.faces.new(rings[0][::-1])
            bm.faces.new(rings[-1])
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        self.take(bm, look, mirror=mirror)

    # A stuffed thing: a rounded slab, fuller in the middle, with piping round its seam.
    def cushion(self, size, at, look, rot=(0, 0, 0), puff=0.35, piping=None, mirror=False, detail=9):
        w, h, d = size
        bm = bmesh.new()
        def point(u, v, top):
            sx, sz = 2 * u - 1, 2 * v - 1
            edge = max(0.0, (1 - sx ** 6) * (1 - sz ** 6)) ** 0.32
            full = 1 + puff * (1 - sx * sx) * (1 - sz * sz)
            c = 1 - 0.07 * (abs(sx) * abs(sz)) ** 3
            return (sx * w / 2 * c, top * h / 2 * edge * full / (1 + puff) * (1 + 0.0), sz * d / 2 * c)
        for top in (1, -1):
            grid = [[bm.verts.new(point(i / detail, j / detail, top)) for j in range(detail + 1)] for i in range(detail + 1)]
            for i in range(detail):
                for j in range(detail):
                    q = (grid[i][j], grid[i][j + 1], grid[i + 1][j + 1], grid[i + 1][j])
                    bm.faces.new(q if top > 0 else q[::-1])
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
        self.take(bm, look, at, rot, mirror)
        if piping:
            ring = []
            for k in range(28):
                a = k / 28 * math.tau
                c, s = math.cos(a), math.sin(a)
                q = (abs(c) ** 6 + abs(s) ** 6) ** (-1 / 6)
                ring.append(Matrix.Translation(at) @ turned(rot) @ Vector((c * q * w / 2 * 0.985, 0, s * q * d / 2 * 0.985)))
            self.tube(ring, 0.007, piping, around=5, closed=True, mirror=mirror)

    # A skin over rings of points (each ring the same count); `closed` rings go round; looks may be a function of (row, column).
    def skin(self, rings, look, closed=True, caps=(False, False), mirror=False, flat=False, out=None):
        bm = bmesh.new()
        grid = [[bm.verts.new(p) for p in ring] for ring in rings]
        n = len(grid[0])
        for row in range(len(grid) - 1):
            for k in range(n if closed else n - 1):
                j = (k + 1) % n
                here = look(row, k) if callable(look) else look
                if here is None:
                    continue
                quad = [grid[row][k], grid[row][j], grid[row + 1][j], grid[row + 1][k]]
                face = bm.faces.new(quad)
                face.material_index = self.mark(here)
        for which, row in enumerate((0, -1)):
            if caps[which]:
                face = bm.faces.new(grid[row] if which else grid[row][::-1])
                face.material_index = self.mark(look(row, -1) if callable(look) else look)
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        if out is not None:
            # The first face's normal should point away from this place.
            face = max(bm.faces, key=lambda f: f.calc_area())
            if face.normal.dot(face.calc_center_median() - Vector(out)) < 0:
                bmesh.ops.reverse_faces(bm, faces=bm.faces)
        self.take(bm, None, mirror=mirror, flat=flat)

    def blob(self, bm, look, **more):
        self.take(bm, look, **more)

    # ---------------------------------------------------------------------------------------------------------------- packing

    def pack(self, shade=True, ground=True, rays=28, reach=1.2):
        rows, faces, groups = {}, {"": [], "glass": []}, {}
        every, everytris = [], []
        for points, tris, _, part in self.pieces:
            # What moves on its own (a door) throws no shade on what is behind it.
            if part.startswith("door"):
                continue
            base = len(every)
            every += points
            everytris += [[base + i for i in t[0]] for t in tris]
        if ground:
            base = len(every)
            low = min(p.y for p in every) - 0.002
            every += [Vector((-60, low, -60)), Vector((60, low, -60)), Vector((60, low, 60)), Vector((-60, low, 60))]
            everytris += [[base, base + 1, base + 2], [base, base + 2, base + 3]]
        tree = BVHTree.FromPolygons(every, everytris)
        known = {}

        def light(p, n):
            key = (round(p.x, 3), round(p.y, 3), round(p.z, 3), round(n.x, 1), round(n.y, 1), round(n.z, 1))
            if key in known:
                return known[key]
            up = Vector((0, 1, 0)) if abs(n.y) < 0.9 else Vector((1, 0, 0))
            a = n.cross(up).normalized()
            b = n.cross(a)
            total = 0.0
            for k in range(rays):
                h = math.sqrt((k + 0.5) / rays)
                t = k * 2.399963
                way = a * (h * math.cos(t)) + b * (h * math.sin(t)) + n * math.sqrt(max(0.0, 1 - h * h))
                hit = tree.ray_cast(p + n * 0.004, way, reach)
                total += 1 if hit[0] is None else min(1.0, hit[3] / reach) ** 0.7
            known[key] = total / rays
            return known[key]

        verts, out = {}, []
        order = {}
        for points, tris, flat, part in self.pieces:
            by = {}
            for t, (corners, normal, area, _) in enumerate(tris):
                for c in corners:
                    by.setdefault(c, []).append(t)
            for corners, normal, area, mark in tris:
                look = self.finishes[mark]
                group = part + "glass" if look["s"] else part
                target = order.setdefault(group, [])
                for c in corners:
                    n = Vector((0, 0, 0))
                    for t in by[c]:
                        _, other, weight, m2 = tris[t]
                        if not flat and other.dot(normal) >= self.smooth:
                            n += other * weight
                    n = n.normalized() if n.length > 0 else normal
                    p = points[c]
                    key = (round(p.x, 4), round(p.y, 4), round(p.z, 4), round(n.x, 2), round(n.y, 2), round(n.z, 2), mark)
                    if key not in verts:
                        verts[key] = len(out)
                        out.append((p.copy(), n.copy(), mark, light(p, n) if shade else 1.0))
                    target.append(verts[key])
        low = [min(v[0][k] for v in out) for k in range(3)]
        high = [max(v[0][k] for v in out) for k in range(3)]
        place = np.array([[round((v[0][k] - low[k]) / max(1e-9, high[k] - low[k]) * 65535) for v in out] for k in range(3)], dtype="<u2")
        normal = np.array([[round(max(-1, min(1, v[1][k])) * 127) for v in out] for k in range(3)], dtype="i1")
        rest = np.array([[v[2] for v in out], [round(max(0, min(1, v[3])) * 255) for v in out]], dtype="u1")
        assert len(out) < 65536, self.name
        index, spans = [], {}
        for group in sorted(order):
            spans[group or "body"] = [len(index), len(order[group])]
            index += order[group]
        # Everything as small differences, column by column, and squeezed: places to 1/4095 of the thing's size.
        delta = lambda a: np.diff(a.astype(int), prepend=0) & 0xFFFF
        wide = lambda a: [a & 255, a >> 8]
        columns = [c for row in np.round(place / 16.0037) for c in wide(delta(row))]
        columns += [delta(row) & 255 for row in normal]
        columns += [rest[0], delta(rest[1]) & 255]
        columns += wide(delta(np.array(index)))
        raw = b"".join(np.asarray(c).astype("u1").tobytes() for c in columns)
        data = base64.b64encode(zlib.compress(raw, 9)).decode()
        print(f"{self.name}: {len(index) // 3} triangles, {len(out)} points, {len(data) // 1024} KB", flush=True)
        return dict(
            corners=len(index),
            data=data,
            finishes=[[f["c"], round(f["r"], 2), round(f["m"], 2), f["p"], round(f["g"], 2), f["w"], f["s"], *(f["a"] or [])] for f in self.finishes],
            from_=[round(x, 4) for x in low],
            points=len(out),
            spans=spans,
            to=[round(x, 4) for x in high],
        )


def smooth_path(points, steps, closed=False):
    out = []
    n = len(points)
    for k in range(n if closed else n - 1):
        p0 = points[(k - 1) % n] if closed or k > 0 else points[0]
        p1, p2 = points[k], points[(k + 1) % n]
        p3 = points[(k + 2) % n] if closed or k + 2 < n else points[-1]
        for s in range(steps):
            t = s / steps
            out.append(0.5 * (2 * p1 + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t * t + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(points[-1])
    return out


def shut(name, bm):
    """A bmesh as an object, for Blender's own modifiers, its finishes kept in a face attribute."""
    layer = bm.faces.layers.int.new("mark")
    for face in bm.faces:
        face[layer] = face.material_index
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    thing = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(thing)
    return thing


def carve(kit, thing, cutters, look):
    """Cuts closed things out of a closed thing, the walls of each cut in `look` (or the look a cutter brings along)."""
    for one in cutters:
        cutter, own = one if isinstance(one, tuple) else (one, look)
        k = kit.mark(own)
        for one in cutter.data.attributes["mark"].data:
            one.value = k
        mod = thing.modifiers.new("cut", "BOOLEAN")
        mod.object, mod.operation, mod.solver = cutter, "DIFFERENCE", "EXACT"
        bpy.context.view_layer.update()
        done = bpy.data.meshes.new_from_object(thing.evaluated_get(bpy.context.evaluated_depsgraph_get()))
        thing.modifiers.clear()
        thing.data = done
        bpy.data.objects.remove(cutter)
    bm = bmesh.new()
    bm.from_mesh(thing.data)
    layer = bm.faces.layers.int["mark"]
    for face in bm.faces:
        face.material_index = face[layer]
    bpy.data.objects.remove(thing)
    return bm
