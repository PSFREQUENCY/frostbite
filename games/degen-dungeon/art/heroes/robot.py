"""Bit, the robot with questions: a hard-shelled little machine with real joints, each limb a brushed-metal shell turning on a dark
ball joint (shoulders, elbows, wrists, hips, knees, ankles), a rounded head whose face is a screen of two glowing eyes, an antenna,
and gripper hands. Rigid parts on the same rig names as every hero, so the game plays its clips. An original design.

    python robot.py           writes art/out/hero-bit.glb and its preview
"""
import bpy  # noqa: F401
from mathutils import Vector

import beast
import lib

HIP, SHOULDER, WIDTH = 0.6, 1.0, 0.2


def build():
    scene = lib.use_scene("Bit")
    with lib.in_scene(scene):
        coll = lib.collection("Hero · Bit")
        shell = lib.material("robot_shell", "#c7d2e0", rough=0.3, metal=0.85)
        trim = lib.material("robot_trim", "#5a6b82", rough=0.4, metal=0.7)
        joint = lib.material("robot_joint", "#22262e", rough=0.35, metal=0.5)
        screen = lib.material("robot_screen", "#0a1418", rough=0.1)
        glow = lib.material("robot_glow", "#5beac6", rough=0.2, emit="#5beac6", strength=4.0)
        parts = []
        torso = lib.box((0.36, 0.24, 0.34), bevel=0.06, segments=2)
        lib.transform(torso, loc=(0, 0, SHOULDER - 0.16))
        parts.append(lib.part("torso", torso, shell, "body"))
        belly = lib.transform(lib.cone(0.12, 0.1, 0.12, segments=20), loc=(0, 0, HIP + 0.08))
        parts.append(lib.part("waist", belly, joint, "body"))
        pelvis = lib.box((0.3, 0.2, 0.1), bevel=0.04, segments=2)
        lib.transform(pelvis, loc=(0, 0, HIP))
        parts.append(lib.part("pelvis", pelvis, trim, "body"))
        light = lib.transform(lib.uv_sphere(0.035, 16, 10), loc=(0, -0.125, SHOULDER - 0.12), scale=(1, 0.4, 1))
        parts.append(lib.part("chest_light", light, glow, "body"))
        # The head: a rounded shell, a dark screen for a face with two glowing eyes, ear discs and an antenna.
        head = lib.box((0.3, 0.25, 0.24), bevel=0.08, segments=3)
        lib.transform(head, loc=(0, 0, SHOULDER + 0.2))
        parts.append(lib.part("head", head, shell, "head"))
        face = lib.box((0.24, 0.02, 0.15), bevel=0.04, segments=3)
        lib.transform(face, loc=(0, -0.122, SHOULDER + 0.2))
        parts.append(lib.part("face", face, screen, "head"))
        eyes = []
        for side, s in (("L", 1), ("R", -1)):
            at = Vector((0.055 * s, -0.135, SHOULDER + 0.21))
            parts.append(lib.part(f"eye_{side}", lib.transform(lib.uv_sphere(0.025, 14, 8), loc=tuple(at), scale=(1, 0.35, 1.2)), glow, f"eye.{side}"))
            eyes.append(at)
            ear = lib.transform(lib.cone(0.05, 0.05, 0.03, segments=20), loc=(0.16 * s, 0, SHOULDER + 0.2), rot=(0, 90, 0))
            parts.append(lib.part(f"ear_{side}", ear, trim, "head"))
        parts.append(lib.part("antenna", lib.tube([(0, 0, SHOULDER + 0.32), (0, 0.02, SHOULDER + 0.44)], [0.008, 0.006], sides=8), joint, "head"))
        parts.append(lib.part("antenna_tip", lib.transform(lib.uv_sphere(0.02, 12, 8), loc=(0, 0.02, SHOULDER + 0.45)), glow, "head"))
        neck = lib.transform(lib.cone(0.05, 0.05, 0.08, segments=16), loc=(0, 0, SHOULDER + 0.05))
        parts.append(lib.part("neck", neck, joint, "head"))
        joints = {"hip": Vector((0, 0, HIP)), "chest": Vector((0, 0, SHOULDER))}
        for side, s in (("L", 1), ("R", -1)):
            arm = [Vector(p) for p in ((WIDTH * s, 0, SHOULDER - 0.05), ((WIDTH + 0.04) * s, 0.01, SHOULDER - 0.27), ((WIDTH + 0.06) * s, -0.01, SHOULDER - 0.47), ((WIDTH + 0.065) * s, -0.03, SHOULDER - 0.57))]
            leg = [Vector(p) for p in ((0.09 * s, 0, HIP - 0.04), (0.095 * s, -0.01, HIP * 0.5), (0.095 * s, 0.01, 0.08), (0.095 * s, -0.09, 0.03))]
            joints[side] = {"arm": arm, "leg": leg}
            for k, (bone, at) in enumerate(((f"arm.{side}", arm[0]), (f"fore.{side}", arm[1]), (f"hand.{side}", arm[2]), (f"leg.{side}", leg[0]), (f"shin.{side}", leg[1]), (f"toe.{side}", leg[2]))):
                ball = lib.transform(lib.uv_sphere(0.045 if k in (0, 3) else 0.035, 12, 8), loc=tuple(at))
                parts.append(lib.part(f"joint_{side}_{k}", ball, joint, bone))
            for bone, a, b, r in ((f"arm.{side}", arm[0], arm[1], 0.042), (f"fore.{side}", arm[1], arm[2], 0.036), (f"leg.{side}", leg[0], leg[1], 0.05), (f"shin.{side}", leg[1], leg[2], 0.044)):
                way = (b - a).normalized()
                limb = lib.tube([a + way * 0.04, a + (b - a) * 0.5, b - way * 0.035], [r * 0.9, r, r * 0.8], sides=16)
                parts.append(lib.part(f"{bone}_shell", limb, shell, bone))
                piston = lib.tube([a + way * 0.05 + Vector((0, 0.03, 0)), b - way * 0.05 + Vector((0, 0.03, 0))], [0.008, 0.008], sides=6)
                parts.append(lib.part(f"{bone}_piston", piston, trim, bone))
            for k in (-1, 1):
                finger = lib.tube([arm[3] + Vector((0.012 * k, 0, 0.02)), arm[3] + Vector((0.016 * k, -0.02, -0.04))], [0.012, 0.008], sides=8)
                parts.append(lib.part(f"finger_{side}_{k}", finger, trim, f"hand.{side}"))
            foot = lib.box((0.09, 0.16, 0.05), bevel=0.02, segments=2)
            lib.transform(foot, loc=(leg[3].x, leg[3].y + 0.02, 0.025))
            parts.append(lib.part(f"foot_{side}", foot, trim, f"toe.{side}"))
        mesh = lib.join(parts, "Bit")
        for poly in mesh.data.polygons:
            poly.use_smooth = True
        lib.link(mesh, coll)
        rig = lib.armature("Rig_Bit", beast.biped_bones(joints, Vector((0, 0, SHOULDER + 0.05)), Vector((0, 0, SHOULDER + 0.46)), eyes))
        lib.link(rig, coll)
        lib.skin(mesh, rig)
        beast.finish(rig, beast.biped_roles(0, lean=6, stride=24))
    return rig, mesh, scene


if __name__ == "__main__":
    rig, mesh, scene = build()
    with lib.in_scene(scene):
        lib.export_glb([rig], "hero-bit.glb", animations=True)
        lib.preview([rig], "hero-bit.png", views=((8, -30), (4, 0)), size=420)
