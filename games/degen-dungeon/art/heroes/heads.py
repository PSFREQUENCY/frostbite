"""The heads of Degen Dungeon's heroes, each grown on the neck of a standing body (`beast.biped`): its skull and muzzle as nodes
of the same continuous skin, and its ears, horns, eyes, nose and whiskers as pieces riding the head. `n` is the top of the neck.
Each returns where the eyes are, and the top of the head (for the rig).
"""
import bpy  # noqa: F401
from mathutils import Vector

import beast
import lib


def _eyes(parts, mats, skull, radius, way, size, name):
    """Two eyes set into the skull's surface (its middle and radius), looking out along `way` (mirrored for the left)."""
    out = []
    for side, s in (("L", 1), ("R", -1)):
        at = Vector(skull) + Vector((way[0] * s, way[1], way[2])).normalized() * (radius * 0.93)
        parts.append(lib.part(f"{name}_eye_{side}", beast.eye(tuple(at), size), mats["eye"], f"eye.{side}"))
        out.append(at)
    return out


def bull(b, n, parts, mats):
    b.chain(["nape", "skull", "muzzle", "nose"], [(0, 0.01, n + 0.08), (0, -0.03, n + 0.2), (0, -0.16, n + 0.12), (0, -0.21, n + 0.09)],
            [(0.13, 0.12), (0.16, 0.16), (0.13, 0.1), (0.11, 0.08)], "neck")
    for side, s in (("L", 1), ("R", -1)):
        parts.append(lib.part(f"horn_{side}", beast.horn((0.1 * s, -0.02, n + 0.3), (s, 0.05, 0.1), (0, 0, 1), (0, -1, 0), 0.24, 0.05), mats["horn"], "head"))
        ear = lib.transform(lib.ico(1, 2), loc=(0.17 * s, 0.0, n + 0.24), rot=(0, 0, 25 * s), scale=(0.07, 0.035, 0.03))
        parts.append(lib.part(f"ear_{side}", ear, mats["fur"], "head"))
        parts.append(lib.part(f"nostril_{side}", lib.transform(lib.uv_sphere(0.017, 10, 6), loc=(0.035 * s, -0.285, n + 0.1)), mats["nose"], "head"))
    ring = lib.tube([(0.035 * k, -0.3 - 0.02 * (1 - k * k), n + 0.07 - 0.045 * (1 - k * k)) for k in (-1, -0.5, 0, 0.5, 1)], [0.008] * 5, sides=8)
    parts.append(lib.part("ring", ring, mats["metal"], "head"))
    return _eyes(parts, mats, (0, -0.03, n + 0.2), 0.16, (0.6, -0.75, 0.25), 0.022, "bull"), Vector((0, -0.02, n + 0.36))


def bear(b, n, parts, mats):
    b.chain(["nape", "skull", "muzzle"], [(0, 0.01, n + 0.07), (0, -0.02, n + 0.18), (0, -0.14, n + 0.12)], [(0.12, 0.12), (0.16, 0.15), (0.09, 0.075)], "neck")
    parts.append(lib.part("nose", lib.transform(lib.ico(1, 3), loc=(0, -0.235, n + 0.135), scale=(0.035, 0.025, 0.025)), mats["nose"], "head"))
    for side, s in (("L", 1), ("R", -1)):
        ear = lib.transform(lib.ico(1, 3), loc=(0.12 * s, 0.0, n + 0.32), scale=(0.05, 0.025, 0.05))
        parts.append(lib.part(f"ear_{side}", ear, mats["fur"], "head"))
    return _eyes(parts, mats, (0, -0.02, n + 0.18), 0.155, (0.4, -0.85, 0.3), 0.018, "bear"), Vector((0, -0.02, n + 0.35))


def dog(b, n, parts, mats):
    b.chain(["nape", "skull", "muzzle", "snout"], [(0, 0.01, n + 0.07), (0, -0.02, n + 0.18), (0, -0.15, n + 0.13), (0, -0.23, n + 0.12)],
            [(0.1, 0.1), (0.13, 0.13), (0.07, 0.065), (0.055, 0.05)], "neck")
    parts.append(lib.part("nose", lib.transform(lib.ico(1, 3), loc=(0, -0.285, n + 0.135), scale=(0.03, 0.022, 0.022)), mats["nose"], "head"))
    for side, s in (("L", 1), ("R", -1)):
        ear = lib.transform(lib.ico(1, 3), loc=(0.13 * s, 0.0, n + 0.2), rot=(0, 20 * s, 0), scale=(0.025, 0.06, 0.1))
        parts.append(lib.part(f"ear_{side}", ear, mats["fur"], "head"))
    return _eyes(parts, mats, (0, -0.02, n + 0.18), 0.13, (0.42, -0.85, 0.25), 0.019, "dog"), Vector((0, -0.02, n + 0.32))


def cat(b, n, parts, mats):
    b.chain(["nape", "skull", "muzzle"], [(0, 0.01, n + 0.07), (0, -0.01, n + 0.17), (0, -0.11, n + 0.12)], [(0.09, 0.09), (0.13, 0.12), (0.06, 0.05)], "neck")
    parts.append(lib.part("nose", lib.transform(lib.cone(0.018, 0.0, 0.02, segments=3), loc=(0, -0.175, n + 0.14), rot=(90, 0, 180)), mats["nose"], "head"))
    for side, s in (("L", 1), ("R", -1)):
        ear = lib.transform(lib.cone(0.05, 0.004, 0.11, segments=10), loc=(0.08 * s, 0.0, n + 0.31), rot=(-8, 18 * s, 0), scale=(1, 0.45, 1))
        parts.append(lib.part(f"ear_{side}", ear, mats["fur"], "head"))
        for k in (-1, 0, 1):
            whisker = lib.tube([(0.04 * s, -0.16, n + 0.12 + 0.008 * k), (0.15 * s, -0.13, n + 0.12 + 0.03 * k)], [0.0025, 0.001], sides=4)
            parts.append(lib.part(f"whisker_{side}_{k}", whisker, mats["whisker"], "head"))
    return _eyes(parts, mats, (0, -0.01, n + 0.17), 0.125, (0.4, -0.88, 0.2), 0.024, "cat"), Vector((0, -0.01, n + 0.36))


def horse(b, n, parts, mats):
    b.chain(["nape", "skull", "face", "muzzle"], [(0, 0.02, n + 0.09), (0, 0.0, n + 0.2), (0, -0.14, n + 0.16), (0, -0.26, n + 0.1)],
            [(0.09, 0.1), (0.11, 0.12), (0.085, 0.1), (0.075, 0.07)], "neck")
    parts.append(lib.part("horn", beast.spiral_horn((0, -0.09, n + 0.3), (0, -0.45, 0.89), 0.24, 0.028), mats["horn"], "head"))
    for side, s in (("L", 1), ("R", -1)):
        ear = lib.transform(lib.cone(0.035, 0.004, 0.1, segments=10), loc=(0.06 * s, 0.03, n + 0.33), rot=(-10, 12 * s, 0), scale=(1, 0.55, 1))
        parts.append(lib.part(f"ear_{side}", ear, mats["fur"], "head"))
        parts.append(lib.part(f"nostril_{side}", lib.transform(lib.uv_sphere(0.012, 8, 6), loc=(0.03 * s, -0.33, n + 0.1)), mats["nose"], "head"))
    # The mane, in tufts down the back of the neck from between the ears.
    for k in range(9):
        t = k / 8
        tuft = lib.lumpy(lib.transform(lib.ico(1, 2), loc=(0, 0.06 + 0.04 * t, n + 0.3 - 0.36 * t), rot=(30, 0, 0), scale=(0.035, 0.06, 0.08)), 0.01, seed=k)
        parts.append(lib.part(f"mane_{k}", tuft, mats["mane"], "head" if t < 0.4 else "body"))
    return _eyes(parts, mats, (0, 0.0, n + 0.2), 0.115, (0.75, -0.6, 0.2), 0.021, "horse"), Vector((0, 0.0, n + 0.42))


def human(b, n, parts, mats):
    b.chain(["nape", "skull"], [(0, 0.01, n + 0.06), (0, -0.01, n + 0.16)], [(0.06, 0.06), (0.1, 0.12)], "neck")
    parts.append(lib.part("nose", lib.transform(lib.ico(1, 2), loc=(0, -0.115, n + 0.15), scale=(0.018, 0.025, 0.03)), mats["fur"], "head"))
    beard = lib.lumpy(lib.transform(lib.ico(1, 3), loc=(0, -0.085, n + 0.05), scale=(0.06, 0.04, 0.08)), 0.008, seed=4)
    parts.append(lib.part("beard", beard, mats["mane"], "head"))
    # A tall hat with a brim and a crooked tip.
    brim = lib.transform(lib.cone(0.2, 0.19, 0.015, segments=24), loc=(0, 0, n + 0.25))
    parts.append(lib.part("brim", brim, mats["top"], "head"))
    crown = lib.tube([(0, 0, n + 0.25), (0, 0.01, n + 0.4), (0, 0.05, n + 0.52), (0, 0.11, n + 0.58)], [0.11, 0.075, 0.035, 0.008], sides=16)
    parts.append(lib.part("hat", crown, mats["top"], "head"))
    band = lib.transform(lib.cone(0.112, 0.105, 0.035, segments=24, cap=False), loc=(0, 0, n + 0.275))
    parts.append(lib.part("band", band, mats["metal"], "head"))
    return _eyes(parts, mats, (0, -0.01, n + 0.16), 0.11, (0.33, -0.92, 0.15), 0.013, "omen"), Vector((0, 0.0, n + 0.58))


HEADS = {"bear": bear, "bull": bull, "cat": cat, "dog": dog, "horse": horse, "human": human}
