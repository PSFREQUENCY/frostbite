"""Builds people: MPFB_DATA=mpfb2/src/mpfb/data python3 build.py [names from cast.py] [--out folder] [--cut], writing each to <folder>/<name>.json.

Needs Blender as a module (pip install bpy), numpy, OpenCV, gcc, and MakeHuman's CC0 base mesh and targets (the mpfb2 repository; MPFB_DATA points at
them). A person takes a minute or two. Their clothes are kept in /tmp once cut and draped: --cut makes them again after a change to them.
"""

import json
import os
import pickle
import sys
import time

import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

import finish
import hairline
import paint
import skin
from cloth import Piece, normals, smooth
from cuts import Body, about, laid_out, on_line, trunk_of
from cast import AT_REST, LOOKS, PEOPLE, TEETH
from gown import ROUND
from human import Base, expression, joint, shape
from outfits import wardrobe
from pack import Part, joined, picture, text
from paint import linear
from skeleton import Skeleton
from trims import evened, rolled, shoe, tube

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = sys.argv[sys.argv.index("--out") + 1] if "--out" in sys.argv else f"{HERE}/../data"
BONES = lambda base, starts: [i for i, n in enumerate(base.bones) if n.startswith(starts)]
HEAD = ("head", "jaw", "neck", "eye", "levator", "oculi", "orbi", "oris", "risor", "special", "tempor", "tongue")


def linear_of(pixel):
    c = np.asarray(pixel, float) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


def openness(at, to, tree, reach=0.09, rays=40):
    """How open to the air each place is (0 to 1): what makes a fold dark and a brow light."""
    random = np.random.default_rng(1)
    ways = random.normal(size=(rays, 3))
    ways /= np.linalg.norm(ways, axis=1)[:, None]
    out = np.ones(len(at))
    for i in range(len(at)):
        n = to[i]
        c = ways @ n
        from_ = Vector(at[i] + n * 0.0012)
        hit = 0.0
        for q, d in zip(ways, c):
            found = tree.ray_cast(from_, Vector(q if d > 0 else -q), reach)
            if found[0] is not None:
                hit += abs(d) * (1 - found[3] / reach)
        out[i] = 1 - hit / max(np.abs(c).sum(), 1e-6)
    return out


def tree_of(things):
    at, faces, count = [], [], 0
    for points, quads in things:
        at.extend(map(tuple, points))
        faces.extend([[int(i) + count for i in q] for q in quads])
        count += len(points)
    return BVHTree.FromPolygons(at, faces)


def outward(piece, body):
    """Turns a garment's faces out, so its normals are the outside's."""
    n = normals(piece.at, piece.quads)
    c = np.array([0, 0, body.j("pelvis")[2]])
    trunk = trunk_of(piece.part)
    if ((piece.at - c) * [1, 0, 1] * n)[trunk].sum() < 0:
        piece.quads = piece.quads[:, ::-1]
        if hasattr(piece, "coarse"):
            piece.coarse = piece.coarse[:, ::-1]


def wrapped(body, piece, low, high, sleeves=True):
    """A garment on one picture: round it once, and up its body in the lower half, along its sleeves in the upper."""
    turns, own = laid_out(body, piece, 9)
    out = turns.copy()
    y = piece.at[piece.quads][..., 1]
    trunk = trunk_of(own)
    half = 0.5 if sleeves else 1
    out[trunk, :, 1] = np.clip((y[trunk] - low) / (high - low), 0.004, 0.996) * half
    if sleeves:
        out[~trunk, :, 1] = 0.5 + np.clip(piece.along[piece.quads][~trunk][..., 0], 0.004, 0.996) * half
    return out


def dressed(base, verts, who, person, H):
    """The clothes, from the last time they were cut if nothing about them has changed."""
    kept = f"/tmp/people-{who}.pkl"
    body = Body(base, verts)
    if os.path.exists(kept) and "--cut" not in sys.argv:
        worn = pickle.load(open(kept, "rb"))
    else:
        worn = wardrobe(person["wears"], body, H)
        pickle.dump(worn, open(kept, "wb"))
    for piece in worn.values():
        outward(piece, body)
    return body, worn


def fit_to_make(who, person):
    """A child is made dressed from neck to ankle and shaped by age, face and height alone; and nobody is made without clothes."""
    if person["wears"]["cut"] not in ("gown", "shirt"):
        raise ValueError(f"{who} has nothing to wear")
    if any(name.startswith("genitals") for name in person["features"]):
        raise ValueError(f"{who}: not in this kit")
    young = person["age"].get("child", 0) + person["age"].get("baby", 0) > 0
    if young and (person["wears"]["cut"] != "shirt" or any(name.startswith(("breast", "buttocks", "hip", "stomach")) for name in person["features"])):
        raise ValueError(f"{who} is a child: a shirt and trousers, and no shaping of the body")


def build(base, who):
    person = PEOPLE[who]
    fit_to_make(who, person)
    wears, rest = person["wears"], person.get("rest", AT_REST)
    gown, trims, jewels = wears["cut"] == "gown", wears.get("trims", ()), person.get("jewels", ())
    accents = person.get("accents", (finish.GOLD, finish.GOLD))
    H = person["height"]
    verts, scale = shape(base, person)
    body, worn = dressed(base, verts, who, person, H)
    verts = verts + expression(base, person, scale, rest)
    skeleton = Skeleton(base, verts)
    neck = body.j("neck")
    faces = np.array([base.faces[i] for i in base.groups["body"]])
    face_uv = np.array([base.face_uvs[i] for i in base.groups["body"]])
    out = normals(verts, faces)
    share = lambda starts: base.weights[:, BONES(base, starts)].sum(1)
    # The skin that shows: head and neck, hands, and, with a gown, arms, shoulders and feet.
    on_head = share(HEAD) > 0.35
    arm = np.zeros(len(verts))
    for s in ("l", "r"):
        side = (verts[:, 0] > 0) == (s == "l")
        t, _ = on_line(verts, np.array([body.j(f"{s}-shoulder"), body.j(f"{s}-elbow"), body.j(f"{s}-hand")]))
        arm = np.where(side & (share(("shoulder01", "upperarm", "lowerarm", "wrist", "metac", "finger")) > 0.5), t, arm)
    hand = (share(("wrist", "metac", "finger")) > 0.5) | (arm > 0.88)
    near_neck = np.linalg.norm((verts - neck)[:, [0, 2]], axis=1) < 0.085 * H
    chest = (verts[:, 1] > neck[1] - 0.06 * H) & (arm < 0.02) & near_neck
    feet = waist = np.zeros(len(verts), bool)
    if gown:
        # As far down as her neckline goes, and her waist between the cropped top and the skirt.
        trunk = share(("upperleg",)) < 0.1
        hem = worn["top"].at[:, 1].min()
        chest = (verts[:, 1] > neck[1] - 0.12 * H) & trunk
        chest |= (verts[:, 1] > neck[1] - 0.15 * H) & (np.abs(verts[:, 0]) < 0.06 * H) & (verts[:, 2] > neck[2]) & trunk
        waist = (verts[:, 1] < hem + 0.012 * H) & (verts[:, 1] > worn["bottom"].at[:, 1].max() - 0.035 * H) & (arm < 0.02) & (np.abs(verts[:, 0]) < 0.13 * H)
        feet = verts[:, 1] < body.j("l-ankle")[1] + 0.06 * H
        # And the leg that shows in the slit of her gown.
        rise = worn["bottom"].at[worn["bottom"].slit[0][0], 1]
        toward = out @ [np.sin(ROUND), 0, np.cos(ROUND)] > -0.3
        feet |= toward & (verts[:, 1] < rise + 0.015 * H) & (verts[:, 0] > 0.004 * H) & (share(("upperleg", "lowerleg", "foot", "toe")) > 0.5)
    ids = {
        "face": on_head[faces].all(1),
        "bare": (hand | chest | feet | on_head | waist)[faces].all(1) & ~on_head[faces].all(1),
    }
    # The front of the neck lies on another part of the base's layout than the face: it is painted at its corners, like the hands.
    off = ((base.uvs[face_uv] < paint.BOX[0] - 1e-3) | (base.uvs[face_uv] > paint.BOX[1] + 1e-3)).any((1, 2))
    ids["bare"] |= ids["face"] & off
    ids["face"] &= ~off
    if gown:
        ids["bare"] |= ((arm > 0.02) | hand | chest)[faces].all(1) & (arm[faces].mean(1) > 0.03) & ~on_head[faces].all(1)
        # Skin well under the top is not there at all.
        worn_top = tree_of([(worn["top"].at, worn["top"].quads)])
        under = np.zeros(len(verts), bool)
        for v in np.nonzero((verts[:, 1] > hem - 0.02 * H) & (verts[:, 1] < neck[1]) & (arm < 0.02))[0]:
            hit = worn_top.ray_cast(tuple(verts[v] - out[v] * 0.015), tuple(out[v]))
            under[v] = hit[0] is not None and hit[3] < 0.06
        # (But for one row all round, so no gap shows at its edges.)
        under[np.unique(faces[~under[faces].all(1)])] = False
        ids["bare"] &= ~under[faces].any(1)
    # Everything sewn and strapped on.
    sew, over = finish.Sewing(), finish.Sewing()
    top, bottom, jacket = worn["top"], worn["bottom"], worn.get("jacket")
    skin_tree = tree_of([(verts, faces)])
    eyes = [joint(base, verts, "l-eye"), joint(base, verts, "r-eye")]
    centre = joint(base, verts, "head-2") * [0, 1, 1]
    centre = np.array([0, (centre[1] + eyes[0][1]) / 2, (body.j("head")[2] + eyes[0][2]) / 2 - 0.01])
    kind = person.get("hairline", "adult")
    growth = lambda at: hairline.growth(at, eyes, centre, kind)
    head_weight = np.zeros(len(base.bones))
    head_weight[base.bones.index("head")] = 1
    k = H / 1.6
    if "collar" in jewels:
        finish.neckpiece(sew, skin_tree, faces, base.weights, body, H, accents)
    if "broad collar" in jewels:
        finish.broad_collar(sew, skin_tree, faces, base.weights, body, H, accents)
    if "bangles" in jewels:
        finish.bangles(sew, body, H, body.weights)
    if "choker" in jewels:
        finish.choker(sew, skin_tree, faces, base.weights, body, H)
    ears = [int(i) for f, u in zip(faces[ids["face"]], face_uv[ids["face"]]) for i, c in zip(f, u) if paint.mask_at("ears", base.uvs[c][None, None])[0, 0] > 0.5]
    lobes = []
    for s in (1, -1):
        mine = verts[[i for i in set(ears) if verts[i, 0] * s > 0]]
        lobes.append(mine[np.argsort(mine[:, 1])[:6]].mean(0))
    if "hoops" in jewels:
        finish.hoops(sew, lobes, head_weight, H)
    if "diadem" in jewels:
        finish.diadem(sew, skin_tree, eyes, centre, head_weight, H, growth, accents)
    if "armlets" in jewels:
        finish.armlets(sew, skin_tree, faces, base.weights, body, H, accents)
    if "headband" in jewels:
        finish.headband(sew, skin_tree, eyes, centre, head_weight, H, growth, accents)
    if gown:
        for kind_, line, o, u, closed in finish.edges(top, H):
            low = top.sewn[line, 1].mean() < top.sewn[:, 1].mean()
            top.at[line] = rolled(top.at[line], 2, True)
            sizes = (0.0048, 0.006, -0.006, 72) if low else (0.0032, 0.004, -0.004, 72)
            sew.put("metal", finish.band(top.at[line], top.weights[line], o, u, *sizes, True), finish.GOLD, np.repeat(evened(top.at[line], o, 72, True)[1], 6, 0))
        finish.girdle(sew, bottom, H, skin_tree)
        if "straps" in wears:
            finish.straps(sew, top, skin_tree, faces, base.weights, body, H, wears["straps"])
        if "waistbeads" in jewels:
            finish.waistbeads(sew, skin_tree, faces, base.weights, body, H, bottom.at[:, 1].max(), accents)
        for line in bottom.slit:
            to = normals(bottom.at, bottom.quads)[line]
            at, extra, _ = evened(bottom.at[line] + to * 0.001, bottom.weights[line], 60, False)
            sew.put("metal", tube(rolled(at, 2, False), 0.0026, extra, 6), finish.GOLD)
    else:
        cloth, lining = wears["cloth"]
        if "collar" in trims:
            finish.collar(sew, top, H, wears["rib"], accents[0])
        if "front buttons" in trims:
            finish.buttons(sew, top, H, np.linspace(neck[1] - 0.075 * H, body.j("pelvis")[1] + 0.01 * H, 5), finish.IVORY, cloth, 0.007)
        if "hood" in trims:
            finish.hood(sew, top, H, cloth, lining)
        if "pocket" in trims:
            finish.pocket(sew, top, H, top.sewn[trunk_of(top.part)][:, 1].min(), cloth)
        if "neck rib" in trims:
            finish.ribs(sew, "knit", top, H, wears["rib"], {"neck": (0.011, -0.011, 64)}, 0.0036)
        if "neck buttons" in trims:
            finish.buttons(sew, top, H, np.linspace(neck[1] - 0.047 * H, neck[1] - 0.098 * H, 3), finish.DARK, cloth, 0.0055)
        # The cuffs of the shirt go under those of a jacket, so they are a thing of their own.
        finish.ribs(sew, "cuffs", top, H, wears["rib"], {"cuff": (0.03 * k, -0.016 * k, 44)}, 0.0036)
        finish.ribs(sew, "knit", top, H, wears["rib"], {"hem": (0.022 * k, -0.008 * k, 88)} if "hem rib" in trims else {"hem": (0.006, -0.003, 88)}, 0.0036)
        if "ankle rib" in trims:
            finish.ribs(sew, "knit", bottom, H, wears["rib"], {"ankle": (0.026 * k, -0.012 * k, 44)}, 0.0036)
    if jacket:
        finish.ribs(over, "jacketKnit", jacket, H, wears["jacket"], {"neck": (0.012 * k, -0.026 * k, 60), "hem": (0.026 * k, -0.022 * k, 88), "cuff": (0.026 * k, -0.026 * k, 44)}, 0.0048)
    for kind_, line, o, u, closed in finish.edges(jacket, H) if jacket else ():
        if kind_ == "front":
            at, extra, _ = evened(jacket.at[line] + o * 0.002, jacket.weights[line], 48, False)
            over.put("jacketMetal", tube(rolled(at, 3, False), 0.0030 * k, extra, 6), finish.GOLD)
    for side in ("l", "r"):
        kind_, a, b, c = wears["shoes"]
        upper, sole, laces = shoe(body, side, H, kind_)
        n = normals(upper.at, upper.quads)
        middle = upper.at.mean(0)
        sew.put("shoes", upper, a, (upper.at - middle))
        sew.put("shoes", sole, b)
        for lace in laces:
            sew.put("shoes", lace, c)
    if wears.get("sock"):
        low, high = body.j("l-ankle")[1] - 0.012 * H, body.j("l-ankle")[1] + 0.075 * H
        on = (verts[:, 1] > low) & (verts[:, 1] < high)
        quads = faces[on[faces].all(1)]
        sew.put("knit", Piece(verts + out * 0.0008, quads, base.weights, None, None), wears["sock"], out)
    # What is under cloth is not there at all.
    waist = top.sewn[trunk_of(top.part)][:, 1].min()
    if not gown:
        keep = bottom.sewn[bottom.quads][..., 1].min(1) < waist + 0.035 * H
        bottom.quads = bottom.quads[keep]
    parts, air = [], {}
    seen = [(verts, faces[ids["face"] | ids["bare"]]), (top.at, top.quads), (bottom.at, bottom.quads)]
    for made in sew.made.values():
        seen += [(p.at, p.quads) for p, _ in made]
    eyeballs = [(verts, [base.faces[i] for i in base.groups[f"helper-{s}-eye"]]) for s in ("l", "r")]
    inner = tree_of(seen + eyeballs)
    outer = tree_of(seen + ([(jacket.at, jacket.quads)] if jacket else []) + [(p.at, p.quads) for made in over.made.values() for p, _ in made])
    # The head, with its pictures.
    used = np.unique(faces[ids["face"] | ids["bare"]])
    lit = np.ones(len(verts))
    lit[used] = openness(verts[used], out[used], inner)
    corners = []
    for f, u in zip(faces[ids["face"]], face_uv[ids["face"]]):
        for tri in ([0, 1, 2], [0, 2, 3]):
            corners.append({"at": verts[f[tri]], "open": lit[f[tri]][:, None], "to": out[f[tri]], "uv": base.uvs[u[tri]]})
    lips = {int(i) for f, u in zip(faces[ids["face"]], face_uv[ids["face"]]) for i, c in zip(f, u) if paint.mask_at("lips", base.uvs[c][None, None])[0, 0] > 0.5}
    mouth = verts[list(lips)].mean(0) * [0, 1, 1]
    edge = np.intersect1d(faces[ids["face"]], faces[~ids["face"] & ids["bare"]])
    edges_of_face = {int(v) for v in edge}
    colour, look = skin.head(person, corners, eyes, mouth, growth)
    parts.append(Part("face", verts, faces[ids["face"]], base.weights, uv=paint.head_uv(base.uvs[face_uv[ids["face"]]]) * [1, -1] + [0, 1], to=out))
    # Hands and arms: the plain tone, lighter in the palms, their nails painted.
    tone = np.tile(skin.body_tone(person), (len(verts), 1))
    for s, name in (("l", "wristL"), ("r", "wristR")):
        palm = skeleton.frames[name][0][:, 2]
        at_hand = (share(("wrist", "metac", "finger")) > 0.5) & ((verts[:, 0] > 0) == (s == "l"))
        light = np.clip((out @ palm - 0.25) / 0.5, 0, 1) * at_hand
        tone = tone * (1 - light[:, None] * 0.7) + linear(person["tone"].get("palm", "#c08a66")) * light[:, None] * 0.7
    nails = np.zeros(len(verts))
    for f, u in zip(faces, face_uv):
        nails[f] = np.maximum(nails[f], paint.mask_at("fingernails", base.uvs[u][None])[0])
    nails = np.clip(nails * 1.6 - 0.3, 0, 1) * (arm > 0.9)
    tone = tone * (1 - nails[:, None]) + linear(person.get("nails", "#b98468")) * nails[:, None]
    shade = (0.42 + 0.58 * lit**1.1)[:, None]
    # Where the neck meets the face it takes the face's own colour, and leaves it slowly.
    painted = {}
    for f, u in zip(faces[ids["face"]], face_uv[ids["face"]]):
        for v, c in zip(f, u):
            if v in edges_of_face:
                x, y = paint.head_uv(base.uvs[c][None])[0] * [1, -1] + [0, 1]
                size = colour.shape[0]
                painted[int(v)] = linear_of(colour[min(size - 1, int(y * size)), min(size - 1, int(x * size))])
    known = np.array(list(painted))
    shown = tone * shade
    for v in np.unique(faces[ids["bare"]]):
        d = np.linalg.norm(verts[known] - verts[v], axis=1)
        if d.min() < 0.075:
            w = 1 / (d + 0.002) ** 2
            own = (np.array([painted[int(k)] for k in known]) * w[:, None]).sum(0) / w.sum()
            much = np.clip(1 - d.min() / 0.07, 0, 1) ** 1.2
            shown[v] = shown[v] * (1 - much) + own * much
    parts.append(Part("bare", verts, faces[ids["bare"]], base.weights, tone=shown, to=out))
    # Lashes, teeth and tongue.
    lash = [base.faces[i] for g in base.groups if "lashes" in g for i in base.groups[g]]
    lash_ids = np.unique(lash)
    skin_ids = np.unique(faces[ids["face"]])
    far = np.array([np.linalg.norm(verts[skin_ids] - verts[i], axis=1).min() for i in lash_ids])
    uv_at = np.zeros((len(verts), 2))
    for i, d in zip(lash_ids, far):
        eye = eyes[0] if verts[i, 0] > 0 else eyes[1]
        uv_at[i] = [np.arctan2(verts[i, 0] - eye[0], 0.55 * abs(eye[0])), min(1, d / np.percentile(far, 90))]
        if verts[i, 1] < eye[1] - 0.02 * abs(eye[0]):
            uv_at[i, 0] += 50
    parts.append(Part("lash", verts, np.array(lash), base.weights, uv=uv_at[np.array(lash)]))
    mouth_faces = [base.faces[i] for g in ("helper-upper-teeth", "helper-lower-teeth", "helper-tongue") for i in base.groups[g]]
    mouth_faces = np.array([f if len(f) == 4 else [*f, f[-1]] for f in mouth_faces])
    in_mouth = np.tile(linear("#e6dccb"), (len(verts), 1))
    in_mouth[np.unique([base.faces[i] for i in base.groups["helper-tongue"]])] = linear("#8c3f3d")
    parts.append(Part("mouth", verts, mouth_faces, base.weights, tone=in_mouth))
    # Clothes.
    gather = {"top": top, "bottom": bottom, **({"jacket": jacket} if jacket else {})}
    for name, piece in gather.items():
        to = normals(piece.at, piece.quads)
        open_ = openness(piece.at, to, outer if name == "jacket" else inner)
        trunk = trunk_of(piece.part)
        if name == "jacket":
            uv = wrapped(body, piece, piece.sewn[trunk, 1].min(), piece.sewn[trunk, 1].max())
        elif gown:
            uv = wrapped(body, piece, piece.at[:, 1].min(), piece.at[:, 1].max(), False)
        else:
            uv, _ = laid_out(body, piece, wears["tile"])
        own = np.array([np.bincount(piece.part[q], minlength=5).argmax() for q in piece.quads])
        order = np.argsort(~trunk_of(own), kind="stable")
        part = Part(name, piece.at, piece.quads[order], piece.weights, uv=uv[order], tone=np.repeat((0.3 + 0.7 * open_)[:, None], 3, 1), to=to)
        if name == "top" and not gown:
            part.first = int((trunk_of(own)).sum()) * 6
        parts.append(part)
    for made, tree in ((sew.made, inner), (over.made, outer)):
        for name, pieces in made.items():
            part = joined(name, pieces)
            part.tone = part.tone * (0.35 + 0.65 * openness(part.at, part.to, tree, rays=20))[:, None]
            parts.append(part)
    # What each feeling does to every vertex of the head.
    for look_name, units in {**LOOKS, **person.get("looks", {})}.items():
        units = dict(units)
        if look_name == "blink":
            units["eye-*-opened-up"] = -rest.get("eye-*-opened-up", 0)
        move = expression(base, person, scale, units)
        for row, slide in zip(("helper-upper-teeth", "helper-lower-teeth"), (TEETH if look_name not in person.get("looks", {}) else {}).get(look_name, (0, 0))):
            move[np.unique([base.faces[i] for i in base.groups[row]]), 1] -= slide
        for part in parts[:]:
            if part.name in ("face", "lash", "mouth"):
                part.looks[look_name] = move[part.source]
    # Roots of hair, about the joint of the head.
    head_at = skeleton.frames["head"][1]
    place, to, deep = hairline.roots(verts, faces[ids["face"]], out, np.where(on_head, growth(verts), -9), 3600, 11)
    low = place.min(0)
    span = float((place - low).max())
    lobes = [lobe - head_at for lobe in lobes]
    balls = []
    for s in ("l", "r"):
        points = verts[np.unique([base.faces[i] for i in base.groups[f"helper-{s}-eye"]])]
        c = points.mean(0)
        balls.append([*(c - head_at), np.linalg.norm(points - c, axis=1).mean()])
    five = lambda v: [round(float(x), 5) for x in np.ravel(v)]
    packed = {
        "build": {n: round(float(x), 4) for n, x in sorted(skeleton.build.items())},
        "ears": [five(x) for x in lobes],
        "eyes": [five(x) for x in balls],
        "frames": {n: five(np.concatenate([skeleton.frames[n][0].T.ravel(), skeleton.frames[n][1]])) for n in skeleton.names},
        "hair": {
            "at": text(np.round((place - low) / span * 65535).astype("<u2")),
            "centre": five(centre - head_at),
            "deep": text(np.round(np.clip(deep, 0, 4) / 4 * 255).astype(np.uint8)),
            "low": five(low - head_at),
            "span": round(span, 5),
            "to": text(np.round(to * 127).astype(np.int8)),
            "unit": round(float(eyes[0][0]), 5),
        },
        "height": round(float(skeleton.height), 4),
        "legs": round(float(skeleton.legs), 4),
        "names": skeleton.names,
        "offsets": {n: five(x) for n, x in skeleton.offsets.items()},
        "parts": [part.packed(skeleton) for part in parts],
        "pictures": {"look": picture(look, 70), "skin": picture(colour, 84)},
    }
    print(who, {p.name: len(p.at) for p in parts}, sum(len(p.at) for p in parts), "pictures", [len(x) // 1024 for x in packed["pictures"].values()])
    return packed


if __name__ == "__main__":
    bpy.ops.wm.read_factory_settings(use_empty=True)
    base = Base()
    os.makedirs(OUT, exist_ok=True)
    for who in [a for a in sys.argv[1:] if a in PEOPLE] or list(PEOPLE):
        started = time.time()
        with open(f"{OUT}/{who}.json", "w") as file:
            json.dump(build(base, who), file, separators=(",", ":"), sort_keys=True)
            file.write("\n")
        print(who, os.path.getsize(f"{OUT}/{who}.json") // 1024, "KB", round(time.time() - started), "s")
