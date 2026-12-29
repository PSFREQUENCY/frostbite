"""Degen Dungeon's six standing heroes with a realistic touch (Volt, Nib, Lumen and Hrimm come from Floe Run, and Bit is
`robot.py`): Omen the wizard, Chip the dog, Mint the collectible kitty, Rally the bull, Dip the bear and Slip the unicorn. Each is
one skinned body in fur and clothes, in the colours the game gives them (`src/view/looks.ts`). Original designs.

    python cast.py            builds them all, writes each to art/out/hero-<name>.glb, and a preview sheet of each
"""
import bpy  # noqa: F401
from mathutils import Vector

import beast
import heads
import lib

# name: head, fur, top, bottom, light parts of the fur, feet ("hoof", "cloven", "paw" or "boot"), tail (links, colour) or None, build.
CAST = {
    "omen": ("human", "#8a5634", "#4a2f9c", "#3d2a8c", "#a86c46", "boot", None, {"hip": 0.88, "shoulder": 1.4, "width": 0.19, "bulk": 0.95, "limb": 0.055}),
    "chip": ("dog", "#c98a4b", "#ff7a45", "#33415c", "#f0d2a8", "paw", (3, "#c98a4b"), {"hip": 0.78, "shoulder": 1.22, "width": 0.18, "bulk": 0.95, "limb": 0.055}),
    "mint": ("cat", "#f3c6d6", "#ffffff", "#ff9ecf", "#fff4f8", "paw", (4, "#ff6fb5"), {"hip": 0.74, "shoulder": 1.14, "width": 0.16, "bulk": 0.85, "limb": 0.048}),
    "rally": ("bull", "#8b4a2b", "#2b2f45", "#1b1e2d", "#e8cfae", "cloven", (3, "#5a2e1a"), {"hip": 0.92, "shoulder": 1.46, "width": 0.24, "bulk": 1.3, "limb": 0.075}),
    "dip": ("bear", "#6b4a32", "#3e7d5a", "#2f3b3a", "#c9a27a", "paw", (1, "#6b4a32"), {"hip": 0.84, "shoulder": 1.38, "width": 0.23, "bulk": 1.35, "limb": 0.075}),
    "slip": ("horse", "#f5f0ff", "#b48cff", "#f5f0ff", "#ffffff", "hoof", (4, "#ff8fd8"), {"hip": 0.86, "shoulder": 1.32, "width": 0.18, "bulk": 0.95, "limb": 0.055}),
}


def build(name):
    head, fur, top, bottom, light, feet, tail, shape = CAST[name]
    title = name.capitalize()
    scene = lib.use_scene(title)
    with lib.in_scene(scene):
        coll = lib.collection(f"Hero · {title}")
        mats = {
            "fur": lib.material(f"fur_{name}", fur, rough=0.9, vcol=True),
            "top": lib.material(f"cloth_top_{name}", top, rough=0.8),
            "bottom": lib.material(f"cloth_bottom_{name}", bottom, rough=0.85),
            "horn": lib.material("horn", "#e8dcc0" if head != "horse" else "#ffe9a8", rough=0.4, metal=0.0 if head != "horse" else 0.6),
            "hoof": lib.material("hoof", "#221a16", rough=0.3),
            "eye": lib.material("eye", "#0e0906", rough=0.04),
            "nose": lib.material("nose", "#1c1414" if head != "cat" else "#e88aa8", rough=0.3),
            "metal": lib.material("brass", "#d4a84a", rough=0.25, metal=1.0),
            "whisker": lib.material("whisker", "#fafafa", rough=0.5),
            "mane": lib.material(f"fur_mane_{name}", tail[1] if tail is not None and head == "horse" else "#e9e6e0", rough=0.85),
            "claw": lib.material("claw", "#2a2420", rough=0.35),
            "belt": lib.material("belt", "#2a1d16", rough=0.45),
        }
        b = beast.Body()
        joints = beast.biped(b, shape)
        neck_top = shape["shoulder"] + 0.07
        parts = []
        eyes_at, head_top = heads.HEADS[head](b, neck_top, parts, mats)
        tail_points = None
        if tail is not None:
            links, colour = tail
            start = Vector((0, 0.12 * shape["bulk"], shape["hip"] + 0.02))
            # Each tail its own way: a bull's hangs, a dog's curls up, a cat's rises in an S, a unicorn's falls in a sweep.
            ways = {
                "rally": [(0, 0.08, -0.1), (0, 0.04, -0.2), (0, 0.02, -0.2)],
                "chip": [(0, 0.1, 0.06), (0, 0.08, 0.12), (0, 0.02, 0.12)],
                "mint": [(0, 0.12, 0.02), (0, 0.1, 0.14), (0.04, 0.02, 0.16), (0.02, -0.04, 0.12)],
                "slip": [(0, 0.1, -0.04), (0, 0.08, -0.14), (0, 0.04, -0.18), (0, 0.02, -0.16)],
                "dip": [(0, 0.07, 0.02)],
            }[name]
            tail_points = [start]
            for step in ways:
                tail_points.append(tail_points[-1] + Vector(step))
            b.chain([f"tail{k}" for k in range(len(tail_points) - 1)], tail_points[1:], [0.06 if links == 1 else 0.035 - 0.005 * k for k in range(len(tail_points) - 1)], "pelvis", "tail")
        body = beast.grow(title, b, {"fur": mats["fur"], "top": mats["top"], "bottom": mats["bottom"]})
        hip, chest = shape["hip"], shape["shoulder"]
        lib.paint(body, lambda c, n, i: light if (c.y < -0.05 and c.z > neck_top + 0.02 and n.y < -0.3) or (c.z > hip and c.z < chest and n.y < -0.6 and name != "omen") else "#ffffff" if c.z > hip * 0.2 else "#d8d0c8")
        for side in ("L", "R"):
            ankle, toe = joints[side]["leg"][2], joints[side]["leg"][3]
            wrist, hand = joints[side]["arm"][2], joints[side]["arm"][3]
            if feet in ("hoof", "cloven"):
                parts.append(lib.part(f"hoof_{side}", beast.hoof(ankle, shape["limb"] * 1.15, feet == "cloven"), mats["hoof"], f"toe.{side}"))
            elif feet == "paw":
                parts.append(lib.part(f"claws_{side}", beast.claws(toe + Vector((0, -0.05, 0)), shape["limb"] * 1.3), mats["claw"], f"toe.{side}"))
            else:
                boot = lib.transform(lib.ico(1, 3), loc=(toe.x, toe.y + 0.03, 0.05), scale=(shape["limb"] * 1.2, shape["limb"] * 2.4, shape["limb"] * 1.0))
                parts.append(lib.part(f"boot_{side}", boot, mats["bottom"], f"toe.{side}"))
            thumb = lib.transform(lib.ico(1, 2), loc=(hand.x - 0.02 * (1 if side == "L" else -1), hand.y - 0.03, hand.z + 0.02), scale=(0.02, 0.02, 0.035))
            parts.append(lib.part(f"thumb_{side}", thumb, mats["fur"], f"hand.{side}"))
        # A belt where the top meets the trousers, a collar at the neck and cuffs at the wrists hide where the cloth ends.
        bulk = shape["bulk"]
        if name != "omen":
            belt = beast.band((0, 0.01, hip + 0.09), 0.18 * bulk, 0.142 * bulk, 0.024)
            parts.append(lib.part("belt", belt, mats["belt"], "body"))
        parts.append(lib.part("collar", beast.band((0, 0.0, chest + 0.04), 0.1 * bulk, 0.095 * bulk, 0.02), mats["top"], "body"))
        for side in ("L", "R"):
            elbow, wrist = joints[side]["arm"][1], joints[side]["arm"][2]
            cuff = beast.band(tuple(wrist + (elbow - wrist).normalized() * 0.02), shape["limb"] * 0.88, shape["limb"] * 0.88, 0.01, axis=tuple(elbow - wrist))
            parts.append(lib.part(f"cuff_{side}", cuff, mats["top"], f"fore.{side}"))
        if name == "omen":
            # A long coat over the trousers, to the knee, open at the front.
            coat = lib.tube([(0, 0.0, chest - 0.05), (0, 0.0, hip), (0, 0.0, hip * 0.55)], [0.2, 0.24, 0.3], sides=24, cap=False)
            parts.append(lib.part("coat", coat, mats["top"], "body"))
        if tail is not None and head == "horse":
            hair = lib.lumpy(lib.tube(tail_points, [0.05, 0.07, 0.08, 0.07, 0.03][: len(tail_points)], sides=10), 0.012, seed=2)
            parts.append(lib.part("tail_hair", hair, mats["mane"], "tail.2"))
        if tail is not None and name == "rally":
            tuft = lib.lumpy(lib.transform(lib.ico(1, 2), loc=tuple(tail_points[-1]), scale=(0.04, 0.04, 0.07)), 0.01, seed=5)
            parts.append(lib.part("tail_tuft", tuft, mats["fur"], f"tail.{len(tail_points) - 1}"))

        hip_at, chest_at = Vector((0, 0, hip)), Vector((0, 0, chest))
        joints["hip"], joints["chest"] = hip_at, chest_at
        rig = lib.armature(f"Rig_{title}", beast.biped_bones(joints, Vector((0, 0, neck_top)), head_top, eyes_at, tail_points))
        lib.link(rig, coll)
        beast.weigh(body, rig)
        beast.attach(body, parts)
        lib.whiten_plain_faces(body)
        lib.link(body, coll)
        beast.finish(rig, beast.biped_roles(len(tail_points) - 1 if tail_points else 0, lean=6 if head == "bull" else 8))
    return rig, body, scene


if __name__ == "__main__":
    import sys
    for each in sys.argv[1:] or list(CAST):
        rig, mesh, scene = build(each)
        with lib.in_scene(scene):
            lib.export_glb([rig], f"hero-{each}.glb", animations=True)
            lib.preview([rig], f"hero-{each}.png", views=((8, -30), (4, 0)), size=420, distance=0.75, target=(0, 0, 1.25))
