"""Degen Dungeon's heroes with a realistic touch: one continuous body grown from a skeleton (Blender's Skin modifier, smoothed
and thinned), so an arm bends at a real shoulder, elbow and wrist and a leg at a hip, knee and ankle, instead of being sticks;
skinned to the rig by automatic weights; dressed by region (a top over the chest and arms, trousers over the legs) with the
rest in fur, which the game grows in shells from the `fur_` materials; horns ridged in rings, hooves or padded paws with claws,
wet eyes and a nose. Frost Run's rig names, roles and clips (`anim.py`), so the game plays them the same.

A body is a tree of nodes: (name, position, radius, parent). Positions are metres, the hero faces -Y, Z is up.
"""
import math

import bpy  # noqa: F401  (bpy first: it makes mathutils importable outside Blender)
from mathutils import Vector

import lib


class Body:
    def __init__(self):
        self.nodes = []
        self.index = {}
        self.region = {}

    def add(self, name, at, radius, parent=None, region="fur"):
        self.index[name] = len(self.nodes)
        r = radius if isinstance(radius, tuple) else (radius, radius)
        self.nodes.append((name, Vector(at), r, parent))
        self.region[name] = region
        return name

    def chain(self, names, points, radii, parent, region="fur"):
        last = parent
        for name, at, r in zip(names, points, radii):
            last = self.add(name, at, r, last, region)
        return last

    def at(self, name):
        return self.nodes[self.index[name]][1]

    def nearest(self, point):
        """The region of the bone segment nearest a point (a segment takes its child's region)."""
        best, region = 1e9, "fur"
        for name, at, _, parent in self.nodes:
            if parent is None:
                continue
            a = self.at(parent)
            ab = at - a
            t = max(0.0, min(1.0, (point - a).dot(ab) / max(ab.length_squared, 1e-9)))
            d = (a + ab * t - point).length
            if d < best:
                best, region = d, self.region[name]
        return region


def grow(name, body, materials, subsurf=2, keep=0.42):
    """The body's skin: the Skin modifier wraps every node in its radius and joins them, the subdivision rounds it off, and a
    decimation takes out the triangles a flat stretch does not need. Each face takes the material of its region."""
    verts = [n[1] for n in body.nodes]
    edges = [(body.index[n[3]], i) for i, n in enumerate(body.nodes) if n[3] is not None]
    me = bpy.data.meshes.new(name + "_frame")
    me.from_pydata(verts, edges, [])
    frame = bpy.data.objects.new(name + "_frame", me)
    bpy.context.scene.collection.objects.link(frame)
    frame.modifiers.new("Skin", "SKIN")
    layer = me.skin_vertices[0].data
    for i, n in enumerate(body.nodes):
        layer[i].radius = n[2]
        layer[i].use_root = n[3] is None
    sub = frame.modifiers.new("Smooth", "SUBSURF")
    sub.levels = subsurf
    sub.render_levels = subsurf
    thin = frame.modifiers.new("Light", "DECIMATE")
    thin.ratio = keep
    depsgraph = bpy.context.evaluated_depsgraph_get()
    mesh = bpy.data.meshes.new_from_object(frame.evaluated_get(depsgraph))
    bpy.data.objects.remove(frame, do_unlink=True)
    bpy.data.meshes.remove(me)
    mesh.name = name
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    order = list(materials)
    for key in order:
        mesh.materials.append(materials[key])
    waist = body.at("pelvis").z + 0.05 if "pelvis" in body.index else None
    for poly in mesh.polygons:
        poly.use_smooth = True
        centre = Vector(poly.center)
        region = body.nearest(centre)
        # A tail is fur only behind the body; on the back it is the clothes over it.
        if region == "tail":
            region = "fur" if "tail0" in body.index and centre.y > body.at("tail0").y - 0.03 else "top"
        # The top and the trousers meet at a level waistline, not wherever the nearest bone changes.
        if waist is not None and region in ("top", "bottom") and abs(centre.x) < 0.2:
            region = "top" if centre.z > waist else "bottom"
        poly.material_index = order.index(region) if region in order else 0
    return obj


def weigh(body_obj, rig):
    """Automatic weights: every vertex rides the bones nearest it, blended across each joint."""
    bpy.ops.object.select_all(action="DESELECT")
    body_obj.select_set(True)
    rig.select_set(True)
    bpy.context.view_layer.objects.active = rig
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")


def attach(body_obj, parts):
    """Joins rigid parts (each riding one bone, `lib.part`) into the skinned body, smooth-shaded."""
    bpy.ops.object.select_all(action="DESELECT")
    for p in parts:
        for poly in p.data.polygons:
            poly.use_smooth = True
        p.select_set(True)
    body_obj.select_set(True)
    bpy.context.view_layer.objects.active = body_obj
    bpy.ops.object.join()
    return body_obj


def horn(base, out, up, forward, length, radius, rings=10, curl=0.6):
    """A horn: out from the skull, sweeping up and forward, narrowing to a point, ridged in rings."""
    pts, radii = [], []
    for i in range(rings + 1):
        t = i / rings
        bend = math.sin(t * math.pi * curl)
        p = Vector(base) + Vector(out) * (t * length) + Vector(up) * (bend * length * 0.6) + Vector(forward) * (t * t * length * 0.5)
        pts.append(p)
        ridge = 1.0 + (0.08 if i % 2 == 0 and i < rings - 1 else 0.0)
        radii.append(radius * (1 - 0.85 * t) * ridge + 0.004)
    return lib.tube(pts, radii, sides=10)


def spiral_horn(base, way, length, radius, turns=4.5, steps=36):
    """A unicorn's horn: a straight cone wound with a spiral groove."""
    pts, radii = [], []
    for i in range(steps + 1):
        t = i / steps
        pts.append(Vector(base) + Vector(way).normalized() * (t * length))
        radii.append(radius * (1 - 0.95 * t) * (1 + 0.12 * math.sin(t * turns * math.tau)) + 0.002)
    return lib.tube(pts, radii, sides=12)


def hoof(at, size, cloven):
    """A hoof under an ankle: a dark, glossy cone, split in two for a bull."""
    if not cloven:
        return lib.transform(lib.cone(size * 1.05, size * 0.85, size * 1.1, segments=14), loc=(at.x, at.y - size * 0.2, size * 0.55))
    halves = []
    for side in (1, -1):
        bm = lib.cone(size * 0.55, size * 0.42, size * 1.0, segments=10)
        lib.transform(bm, loc=(at.x + side * size * 0.32, at.y - size * 0.25, size * 0.5), scale=(1, 1.4, 1))
        halves.append(bm)
    return lib.merge(*halves)


def claws(at, size, down=True):
    """Four small dark claws at the front of a paw or a hand."""
    out = []
    for k in range(4):
        x = at.x + (k - 1.5) * size * 0.42
        tip = lib.cone(size * 0.09, 0.0, size * 0.32, segments=6)
        out.append(lib.transform(tip, loc=(x, at.y - size * 0.15, at.z - (size * 0.1 if down else 0)), rot=(110 if down else 90, 0, 0)))
    return lib.merge(*out)


def band(centre, rx, ry, thick, steps=28, axis=(0, 0, 1)):
    """A ring round a body (a belt, a collar, a cuff): an ellipse of `rx` by `ry` about `centre`, `thick` round, square to `axis`."""
    turn = Vector((0, 0, 1)).rotation_difference(Vector(axis).normalized())
    pts = [Vector(centre) + turn @ Vector((rx * math.cos(a), ry * math.sin(a), 0)) for a in (k / steps * math.tau for k in range(steps + 1))]
    return lib.tube(pts, [thick] * len(pts), sides=8, cap=False)


def eye(at, size):
    return lib.transform(lib.uv_sphere(size, 16, 10), loc=at)


def biped(b, build):
    """A standing body: pelvis, belly, chest, neck; arms from the shoulders to the hands; legs from the hips to the feet. `build`
    sets its proportions: height of hips and shoulders, widths, thickness of limbs. Returns the joints for the rig."""
    hip, shoulder, width, bulk, limb = build["hip"], build["shoulder"], build["width"], build["bulk"], build["limb"]
    b.add("pelvis", (0, 0.01, hip + 0.04), (0.17 * bulk, 0.13 * bulk), None, "bottom")
    b.chain(["belly", "chest", "neck"], [(0, 0, hip + 0.22), (0, -0.01, shoulder - 0.1), (0, 0.0, shoulder + 0.07)],
            [(0.18 * bulk, 0.14 * bulk), (0.21 * bulk, 0.15 * bulk), (0.08 * bulk, 0.08 * bulk)], "pelvis", "top")
    joints = {"hip": Vector((0, 0, hip)), "chest": Vector((0, 0, shoulder))}
    for side, s in (("L", 1), ("R", -1)):
        sx = width * s
        # The collarbone and the top of the shoulder, so the chest is broad and the arm hangs from a shoulder.
        b.add(f"clavicle{side}", (sx * 0.55, 0.0, shoulder - 0.03), (0.09 * bulk, 0.08 * bulk), "chest", "top")
        arm = [(sx, 0.0, shoulder), (sx + 0.08 * s, 0.02, shoulder - 0.27), (sx + 0.11 * s, -0.02, shoulder - 0.52), (sx + 0.12 * s, -0.05, shoulder - 0.62)]
        b.chain([f"shoulder{side}", f"elbow{side}", f"wrist{side}"], arm[:3], [limb * 1.55, limb * 1.25, limb * 0.85], f"clavicle{side}", "top")
        b.add(f"hand{side}", arm[3], (limb * 0.85, limb * 0.55), f"wrist{side}", "fur")
        lx = 0.1 * s * bulk
        leg = [(lx, 0.0, hip), (lx * 1.05, -0.02, hip * 0.52), (lx * 1.05, 0.02, 0.1), (lx * 1.05, -0.12, 0.04)]
        b.chain([f"hip{side}", f"knee{side}", f"ankle{side}"], leg[:3], [limb * 1.8, limb * 1.35, limb * 0.95], "pelvis", "bottom")
        b.add(f"toe{side}", leg[3], (limb * 0.8, limb * 0.55), f"ankle{side}", "fur")
        joints[side] = {"arm": [Vector(p) for p in arm], "leg": [Vector(p) for p in leg]}
    return joints


def biped_bones(joints, head_base, head_top, eyes_at, tail=None):
    bones = [
        ("root", (0, 0, 0), (0, 0, 0.12), None),
        ("body", tuple(joints["hip"]), tuple(joints["chest"]), "root"),
        ("head", tuple(head_base), tuple(head_top), "body"),
    ]
    for side in ("L", "R"):
        arm = joints[side]["arm"]
        leg = joints[side]["leg"]
        bones += [
            (f"arm.{side}", tuple(arm[0]), tuple(arm[1]), "body"),
            (f"fore.{side}", tuple(arm[1]), tuple(arm[2]), f"arm.{side}"),
            (f"hand.{side}", tuple(arm[2]), tuple(arm[3]), f"fore.{side}"),
            (f"leg.{side}", tuple(leg[0]), tuple(leg[1]), "root"),
            (f"shin.{side}", tuple(leg[1]), tuple(leg[2]), f"leg.{side}"),
            (f"toe.{side}", tuple(leg[2]), tuple(leg[3]), f"shin.{side}"),
        ]
    for side, at in zip(("L", "R"), eyes_at):
        bones.append((f"eye.{side}", tuple(at), tuple(Vector(at) + Vector((0, 0, 0.05))), "head"))
    if tail is not None:
        last = "body"
        for k in range(len(tail) - 1):
            bones.append((f"tail.{k + 1}", tuple(tail[k]), tuple(tail[k + 1]), last))
            last = f"tail.{k + 1}"
    return bones


def biped_roles(tail_links=0, lean=8, stride=26):
    roles = {
        "root": "root", "body": "body", "head": "head", "eyes": ["eye.L", "eye.R"],
        "legs": [("leg.L", "shin.L", None, 1), ("leg.R", "shin.R", None, -1)],
        "arms": [("arm.L", "fore.L", 1), ("arm.R", "fore.R", -1)], "throw_side": 1, "wave_side": 1,
        "run_lean": lean, "stride": stride, "arm_swing": 36, "duck_scale": 0.8,
    }
    if tail_links:
        roles["tails"] = [[f"tail.{k + 1}" for k in range(tail_links)]]
    return roles


def finish(rig, roles):
    import anim
    anim.make_clips(rig, anim.Rig(roles))
