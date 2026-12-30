"""What is sewn onto each outfit: ribs, collars, buttons, a hood, a pocket, gold, and the edges of a jacket."""

import numpy as np

from cloth import Piece, normals, smooth
from cuts import trunk_of
from paint import linear
from trims import ball, band, edge_frame, evened, loops, rolled, sweep, tube

IVORY, GOLD, DARK = "#efe3cb", "#d9a23c", "#33332f"


class Sewing:
    """Gathers sewn things by what they are made of, each with its colour at every vertex."""

    def __init__(self):
        self.made = {}

    def put(self, stuff, piece, colour, out=None):
        # Every surface faces outward, whatever way its line ran.
        c = piece.at.mean(0) if out is None else None
        n = normals(piece.at, piece.quads)
        if out is None:
            middle = np.zeros(len(piece.at))
            a = piece.at[piece.quads]
            volume = np.einsum("ij,ij->i", a[:, 0] - c, np.cross(a[:, 1] - c, a[:, 2] - c)).sum()
            volume += np.einsum("ij,ij->i", a[:, 0] - c, np.cross(a[:, 2] - c, a[:, 3] - c)).sum()
            if volume < 0:
                piece.quads = piece.quads[:, ::-1]
        elif (n * out).sum() < 0:
            piece.quads = piece.quads[:, ::-1]
        tone = np.broadcast_to(linear(colour), (len(piece.at), 3))
        self.made.setdefault(stuff, []).append((piece, tone))


def runs(line, on):
    """The unbroken stretches of a closed line where `on` holds, in order; the whole line if it holds all round."""
    if on.all():
        return [(np.arange(len(line)), True)]
    start = int(np.argmin(on))
    order = np.roll(np.arange(len(line)), -start)
    out, now = [], []
    for k in order:
        if on[k]:
            now.append(k)
        elif now:
            out.append((np.array(now), False))
            now = []
    if now:
        out.append((np.array(now), False))
    return [run for run in out if len(run[0]) > 3]


def level(at):
    """Away from the middle of a level edge (a hem, a neck), and straight up."""
    middle = (at.min(0) + at.max(0)) / 2
    half = np.maximum((at.max(0) - at.min(0)) / 2, 1e-3)
    out = (at - middle) / half**2 * [1, 0, 1]
    return out / np.linalg.norm(out, axis=1)[:, None], np.tile([0.0, 1, 0], (len(at), 1))


def squarely(at, into):
    """Away from the bone a cuff goes round, and along it into the cloth."""
    middle = at.mean(0)
    d = np.linalg.svd(at - middle)[2][2]
    d = d * np.sign(d @ (into - middle))
    out = at - middle
    out = out - np.outer(out @ d, d)
    return out / np.linalg.norm(out, axis=1)[:, None], np.tile(d, (len(at), 1))


def edges(piece, H):
    """The open edges of a top or trousers, told apart: neck, hem, cuffs, front (of a jacket), waist and ankles."""
    out = []
    flat = piece.sewn
    trunk = flat[trunk_of(piece.part)]
    low = trunk[:, 1].min()
    top = trunk[:, 1].max()
    for line in loops(piece.quads):
        line = np.array(line)
        at, part = flat[line], np.bincount(piece.part[line], minlength=5).argmax()
        now = piece.at[line]
        if part in (1, 2) or (part in (3, 4) and at[:, 1].max() < low + 0.1 * H):
            same = piece.part == part
            into = piece.at[same].mean(0)
            out.append(("cuff" if part < 3 else "ankle", line, *squarely(now, into), True))
            continue
        hem = at[:, 1] < low + 0.012 * H
        if hem.all():
            out.append(("hem", line, *level(now), True))
        elif not hem.any() and at[:, 1].min() > low + 0.2 * H and np.abs(at[:, 0]).max() < 0.12 * H:
            out.append(("neck", line, *level(now), True))
        elif not hem.any():
            out.append(("waist", line, *level(now), True))
        else:
            back = at[:, 2] < flat[:, 2].mean() + 0.02 * H
            collar = (at[:, 1] > top - 0.075 * H) & (back | (at[:, 1] > top - 0.05 * H))
            for kind, on in (("hem", hem), ("neck", collar), ("front", ~hem & ~collar)):
                for run, closed in runs(line, on):
                    outward, up = edge_frame(piece, line) if kind == "front" else level(now)
                    if kind != "front":
                        outward, up = level(now[run])
                        if kind == "hem":
                            outward, up = level(now[hem])
                            whole = np.nonzero(hem)[0]
                            place = np.searchsorted(whole, run)
                            outward, up = outward[place], up[place]
                    else:
                        outward, up = outward[run], up[run]
                    out.append((kind, line[run], outward, up, closed))
    return out


def ribs(sewing, stuff, piece, H, colour, sizes, thick=0.0032):
    for kind, line, outward, up, closed in edges(piece, H):
        if kind not in sizes:
            continue
        high, low, count = sizes[kind]
        made = band(piece.at[line], piece.weights[line], outward, up, thick, high, low, count, closed)
        sewing.put(stuff, made, colour, np.repeat(rolled(evened(piece.at[line], outward, count, closed)[1], 2, closed), 6, 0))


def front(piece, y, H, lift=0.002):
    """A place down the middle of the chest, on the cloth."""
    n = normals(piece.at, piece.quads)
    if n[piece.at[:, 2].argmax()][2] < 0:
        n = -n
    ahead = (n[:, 2] > 0.2) & trunk_of(piece.part)
    d = np.hypot(piece.at[:, 0], piece.at[:, 1] - y) + ~ahead * 9
    pick = np.argsort(d)[:4]
    w = 1 / (d[pick] + 1e-4)
    w /= w.sum()
    out = n[pick].T @ w
    return piece.at[pick].T @ w + out * lift, piece.weights[pick].T @ w, out


def buttons(sewing, piece, H, ys, colour, strip, size=0.0055):
    spots = [front(piece, y, H, 0.0016) for y in np.linspace(ys[0] + 0.008 * H, ys[-1] - 0.008 * H, 24)]
    points = rolled(np.array([s[0] for s in spots]), 3, False)
    outs = rolled(np.array([s[2] for s in spots]), 3, False)
    across = np.tile([1.0, 0, 0], (24, 1))
    shape = np.array([[-0.011, -0.001], [-0.011, 0.0014], [-0.0095, 0.002], [0.0095, 0.002], [0.011, 0.0014], [0.011, -0.001]]) * H / 1.7
    sewing.put("cloth", sweep(points, across, outs, shape, np.array([s[1] for s in spots]), False), strip)
    for y in ys:
        at, w, out = front(piece, y, H, 0.0052 * H / 1.7)
        sewing.put("shine", ball(at, size * H / 1.7, w, 0.35, out), colour)


def collar(sewing, piece, H, colour, edge_colour):
    """A soft turned-down collar, open at the throat, with a line of piping."""
    for kind, line, outward, up, _ in edges(piece, H):
        if kind != "neck":
            continue
        at = piece.at[line]
        start = int(np.argmax(at[:, 2]))
        order = np.roll(np.arange(len(line)), -start)
        points, extra, _ = evened(at[order], np.concatenate([piece.weights[line], outward], 1)[order], 52, True)
        points, extra = rolled(points, 3, True)[2:-1], extra[2:-1]
        w = piece.weights.shape[1]
        out = extra[:, w:] * [1, 0.15, 1]
        out /= np.linalg.norm(out, axis=1)[:, None]
        t = np.abs(np.linspace(-1, 1, len(points)))
        leaf = np.array([[-0.002, -0.004], [-0.001, 0.016], [0.004, 0.0215], [0.011, 0.018], [0.021, 0.002], [0.029, -0.018], [0.0265, -0.0195], [0.0175, -0.002], [0.008, 0.0125], [0.003, 0.0145], [0.0015, -0.004]])
        shape = np.stack([leaf * (H / 1.45) * [1, 1] * (1 + 0.38 * np.clip((q - 0.72) / 0.28, 0, 1)) for q in t])
        rise = np.tile([0.0, 1, 0], (len(points), 1))
        made = sweep(points, out, rise, shape, extra[:, :w], False)
        sewing.put("cloth", made, colour)
        tip = made.at.reshape(len(points), 11, 3)[:, 5]
        sewing.put("cloth", tube(rolled(tip, 1, False), 0.0016, extra[:, :w], 5), edge_colour)


def hood(sewing, piece, H, colour, inner):
    """A hood, down: a deep soft fold behind her neck, thinning to nothing at the throat."""
    for kind, line, outward, up, _ in edges(piece, H):
        if kind != "neck":
            continue
        at = piece.at[line]
        start = int(np.argmax(at[:, 2]))
        order = np.roll(np.arange(len(line)), -start)
        points, extra, _ = evened(at[order], np.concatenate([piece.weights[line], outward], 1)[order], 60, True)
        points, extra = rolled(points, 4, True)[2:-1], extra[2:-1]
        w = piece.weights.shape[1]
        out = extra[:, w:] * [1, 0, 1]
        out /= np.linalg.norm(out, axis=1)[:, None]
        rise = np.tile([0.0, 1, 0], (len(points), 1))
        t = np.linspace(-1, 1, len(points))
        deep = np.maximum(np.cos(t * np.pi / 2), 0) ** 0.75
        ends = np.clip((1 - np.abs(t)) / 0.12, 0.12, 1) ** 0.5
        turn = np.linspace(0, 2 * np.pi, 14, endpoint=False)
        for stuff, tone, wide, high, off, lift, crease in (("cloth", colour, 0.03, 0.046, 0.022, -0.012, 0.05), ("cloth", inner, 0.021, 0.018, 0.016, 0.022, 0.1)):
            shape = []
            for q, d, end in zip(t, deep, ends):
                fold = 1 + 0.6 * crease * np.sin(q * 23 + turn * 2) * d
                x = np.cos(turn) * (0.008 + wide * d) * fold + 0.004 + off * d
                y = np.sin(turn) * (0.009 + high * d) * fold * np.where(np.sin(turn) < 0, 1.15, 0.75) + lift * d
                shape.append(np.stack([x * end, y * end], -1) * H / 1.24)
            sewing.put(stuff, sweep(points, out, rise, np.array(shape), extra[:, :w], False), tone)
        for s in (1, -1):
            neck = np.array([s * 0.022 * H, points[0][1] - 0.004, 0])
            cord, weights = [], []
            for k in range(9):
                y = neck[1] - 0.012 * H * k
                at_, w_, out_ = front_beside(piece, s * (0.024 + 0.0012 * k) * H, y)
                cord.append(at_ + out_ * 0.004)
                weights.append(w_)
            cord = rolled(np.array(cord), 3, False)
            sewing.put("cloth", tube(cord, 0.0024, np.array(weights), 6), "#f4f0fa")
            sewing.put("metal", tube(np.array([cord[-1], cord[-1] - [0, 0.005, 0], cord[-1] - [0, 0.012, 0]]), 0.0031, np.array([weights[-1]] * 3), 8), GOLD)


def front_beside(piece, x, y):
    n = normals(piece.at, piece.quads)
    if n[piece.at[:, 2].argmax()][2] < 0:
        n = -n
    ahead = (n[:, 2] > 0.1) & trunk_of(piece.part)
    d = np.hypot(piece.at[:, 0] - x, piece.at[:, 1] - y) + ~ahead * 9
    pick = np.argsort(d)[:4]
    w = 1 / (d[pick] + 1e-4)
    w /= w.sum()
    return piece.at[pick].T @ w, piece.weights[pick].T @ w, n[pick].T @ w


def pocket(sewing, piece, H, hem, colour):
    """The pouch on the front of the hoodie: a patch of the same cloth standing a little proud of it."""
    n = normals(piece.at, piece.quads)
    if n[piece.at[:, 2].argmax()][2] < 0:
        n = -n
    flat = piece.sewn
    high = flat[:, 1] - hem
    wide = 0.085 * H - np.clip((high - 0.07 * H) / (0.05 * H), 0, 1) * 0.04 * H
    on = (np.abs(flat[:, 0]) < wide) & (high > 0.03 * H) & (high < 0.125 * H) & (n[:, 2] > 0) & trunk_of(piece.part)
    quads = piece.quads[on[piece.quads].all(1)]
    used = np.unique(quads)
    back = np.full(len(piece.at), -1)
    back[used] = np.arange(len(used))
    patch = Piece(piece.at[used] + n[used] * 0.0055, back[quads], piece.weights[used], piece.along[used], piece.part[used])
    for line in loops(patch.quads):
        patch.at[line] -= n[used][line] * 0.0045
    patch.at = smooth(patch.at, patch.quads, 1, share=0.3)
    sewing.put("cloth", patch, colour, n[used])


def laid_on(tree, point, toward, lift):
    """The nearest place on a person along a way in, and out again by a little."""
    from mathutils import Vector

    hit = tree.ray_cast(Vector(point), Vector(toward))
    return None if hit[0] is None else (np.array(hit[0]) + np.array(hit[1]) * lift * np.sign(-np.dot(hit[1], toward)), hit[2])


def neckpiece(sewing, tree, faces, weights, body, H, accents):
    """A broad collar lying on the shoulders: rings of it, each a row of beads."""
    neck = body.j("neck")
    centre = np.array([0, neck[1] - 0.045 * H, neck[2] + 0.004 * H])
    turn = np.linspace(0, 2 * np.pi, 72, endpoint=False)
    # Out from the foot of her neck over the shoulders and the chest, each way round, as a tape would lie.
    tapes = []
    for a in turn:
        way = np.array([np.sin(a), 0, np.cos(a)])
        tape = []
        for high in np.linspace(1.25, -0.35, 60):
            to = way * np.cos(high) + np.array([0, np.sin(high), 0])
            found = laid_on(tree, centre + to * 0.7, -to, 0.0)
            if found and found[0][1] < neck[1] + 0.034 * H:
                tape.append((found[0], weights[faces[found[1]]].mean(0)))
        tapes.append(tape)
    one, two = accents
    rings = [(0.004, GOLD, 0.0042), (0.0125, one, 0.0036), (0.0205, GOLD, 0.0034), (0.0285, two, 0.0036), (0.0365, one, 0.0036), (0.0455, GOLD, 0.0048)]
    for far, colour, thick in rings:
        points, own = [], []
        for a, tape in zip(turn, tapes):
            line = np.array([t[0] for t in tape])
            gone = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
            want = far * H * (1 + 0.55 * max(0, np.cos(a)) ** 2)
            points.append(np.array([np.interp(want, gone, line[:, q]) for q in range(3)]))
            own.append(tape[int(np.argmin(np.abs(gone - want)))][1])
        points = rolled(np.array(points), 9, True)
        own = rolled(np.array(own), 9, True)
        along = np.roll(points, -1, 0) - np.roll(points, 1, 0)
        along /= np.linalg.norm(along, axis=1)[:, None]
        out = points - centre
        out /= np.linalg.norm(out, axis=1)[:, None]
        points = points + out * thick * 0.8
        up = np.cross(out, along)
        up *= np.sign(up[:, 1])[:, None]
        a = np.linspace(0, 2 * np.pi, 8, endpoint=False)
        shape = np.stack([np.stack([np.cos(a) * 1.15, np.sin(a)], -1) * thick * H / 1.74 * (1.0 if k % 2 else 0.78) for k in range(72)])
        sewing.put("metal" if colour == GOLD else "shine", sweep(points, out, up, shape, own, True), colour)


def broad_collar(sewing, tree, faces, weights, body, H, accents):
    """A royal collar, row on row of tall beads fanning out over the collarbones and shoulders, a gold cord between each row and the next,
    and a fringe of gold drops round its edge."""
    neck = body.j("neck")
    centre = np.array([0, neck[1] - 0.045 * H, neck[2] + 0.004 * H])
    count = 132
    turn = np.linspace(0, 2 * np.pi, count, endpoint=False)
    lines, owns = [], []
    for a in turn:
        way = np.array([np.sin(a), 0, np.cos(a)])
        tape = []
        for high in np.linspace(1.25, -0.5, 70):
            to = way * np.cos(high) + np.array([0, np.sin(high), 0])
            found = laid_on(tree, centre + to * 0.7, -to, 0.0)
            if found and found[0][1] < neck[1] + 0.026 * H:
                tape.append((found[0], weights[faces[found[1]]].mean(0)))
        line = np.array([t[0] for t in tape])
        gone = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(line, axis=0), axis=1))])
        fall = 1 + 0.32 * max(0, np.cos(a)) ** 2
        want = np.linspace(0.004, 0.05, 25) * H * fall
        lines.append(np.stack([np.interp(want, gone, line[:, q]) for q in range(3)], -1))
        owns.append(np.array([tape[int(np.argmin(np.abs(gone - w)))][1] for w in want]))
    # [round, down]: smoothed both ways, so it lies as one stiff thing over the hollows under it.
    lines = rolled(np.array(lines), 40, True)
    owns = rolled(np.array(owns), 12, True)
    for _ in range(3):
        lines[:, 1:-1] = (lines[:, :-2] + lines[:, 1:-1] * 2 + lines[:, 2:]) / 4
    down = np.gradient(lines, axis=1)
    down /= np.linalg.norm(down, axis=2)[..., None]
    along = np.roll(lines, -1, 0) - np.roll(lines, 1, 0)
    out = np.cross(along, down)
    out /= np.linalg.norm(out, axis=2)[..., None]
    out *= np.sign((out * (lines - centre)).sum(2))[..., None]
    k = H / 1.74
    lines = lines + out * 0.0055 * k
    one, two = accents
    rows = ((0, 4, one), (4, 8, two), (8, 13, one), (13, 17, GOLD), (17, 23, one))
    c = np.linspace(0, 2 * np.pi, 5, endpoint=False)
    for a, b, colour in rows:
        mid = (a + b) // 2
        half_ = np.linalg.norm(lines[:, b] - lines[:, a], axis=1) / 2
        middle = (lines[:, a] + lines[:, b]) / 2
        # Every bead stands up from the thread at either side of it.
        shape = np.stack([np.array([[-h, -0.002], [-h * 0.9, t], [h * 0.9, t], [h, -0.002]]) * [1, k] for h, t in zip(half_, np.where(np.arange(count) % 2, 0.0024, 0.0005))])
        sewing.put("metal" if colour == GOLD else "shine", sweep(middle, down[:, mid], out[:, mid], shape, owns[:, mid], True), colour)
    for at, thick in ((0, 0.0026), (4, 0.0017), (8, 0.0017), (13, 0.0017), (17, 0.0017), (23, 0.0026)):
        cord = np.stack([np.cos(c), np.sin(c)], -1) * thick * k
        sewing.put("metal", sweep(lines[:, at] + out[:, at] * 0.0012, down[:, at], out[:, at], cord, owns[:, at], True), GOLD)
    for n in range(0, count, 4):
        sewing.put("metal", ball(lines[n, 24] + out[n, 24] * 0.0004, 0.0034 * k, owns[n, 24], 0.7, out[n, 24]), GOLD)


def girdle(sewing, gown, H, tree):
    """The gold band her skirt hangs from, leaning in with her hips as they narrow above it."""
    top = gown.sewn[:, 1].max()
    for line in loops(gown.quads):
        line = np.array(line)
        if gown.sewn[line, 1].min() < top - 0.02 * H:
            continue
        out, up = level(gown.at[line])
        rise = 0.012
        skin = [[laid_on(tree, at + way * 0.12 + [0, y, 0], -way, 0.0)[0] for at, way in zip(gown.at[line], out)] for y in (0, rise)]
        lean = np.array(skin[1]) - np.array(skin[0])
        up = up * rise + out * np.clip((lean * out).sum(1), -0.012, 0)[:, None]
        up /= np.linalg.norm(up, axis=1)[:, None]
        out = out - up * (out * up).sum(1)[:, None]
        out /= np.linalg.norm(out, axis=1)[:, None]
        made = band(gown.at[line] + out * 0.001, gown.weights[line], out, up, 0.0065, 0.009, -0.011, 72, True)
        sewing.put("metal", made, GOLD, np.repeat(evened(gown.at[line], out, 72, True)[1], 6, 0))


def waistbeads(sewing, tree, faces, weights, body, H, low, accents):
    """Two strands of beads about her waist, a little lower in front."""
    middle = np.array([0, 0, body.j("spine-3")[2]])
    turn = np.linspace(0, 2 * np.pi, 96, endpoint=False)
    for high, dip, colour, thick in ((0.027, 0.004, GOLD, 0.0024), (0.0205, 0.006, accents[0], 0.0028), (0.0185, 0.0085, accents[1], 0.0024)):
        points, own = [], []
        for a in turn:
            way = np.array([np.sin(a), 0, np.cos(a)])
            at = middle + np.array([0, low + H * (high - dip * np.cos(a)), 0])
            found = laid_on(tree, at + way * 0.23, -way, thick * 0.7 + 0.0016)
            points.append(found[0])
            own.append(weights[faces[found[1]]].mean(0))
        points = rolled(np.array(points), 5, True)
        own = rolled(np.array(own), 7, True)
        along = np.roll(points, -1, 0) - np.roll(points, 1, 0)
        along /= np.linalg.norm(along, axis=1)[:, None]
        out = points - middle
        out[:, 1] = 0
        out /= np.linalg.norm(out, axis=1)[:, None]
        up = np.cross(out, along)
        up *= np.sign(up[:, 1])[:, None]
        c = np.linspace(0, 2 * np.pi, 6, endpoint=False)
        shape = np.stack([np.stack([np.cos(c), np.sin(c)], -1) * thick * (1.0 if k % 2 else 0.55) for k in range(96)])
        sewing.put("metal" if colour == GOLD else "shine", sweep(points, out, up, shape, own, True), colour)


def bangles(sewing, body, H, weights):
    """Gold at each wrist."""
    for side in ("l", "r"):
        a, b = body.j(f"{side}-elbow"), body.j(f"{side}-hand")
        d = (b - a) / np.linalg.norm(b - a)
        near = body.at - b
        ring = near - np.outer(near @ d, d)
        skin = np.linalg.norm(ring[np.abs(near @ d + 0.025 * H) < 0.01 * H], axis=1)
        r = np.median(skin[skin < 0.05 * H]) * 1.03
        side_ = np.cross(d, [0, 0, 1.0])
        side_ /= np.linalg.norm(side_)
        other = np.cross(d, side_)
        turn = np.linspace(0, 2 * np.pi, 36, endpoint=False)
        out = np.outer(np.cos(turn), side_) + np.outer(np.sin(turn), other)
        w = weights[np.argsort(np.linalg.norm(body.at - (b - d * 0.02 * H), axis=1))[:6]].mean(0)
        for back, thick in ((0.013, 0.0022), (0.02, 0.0030), (0.028, 0.0022)):
            c = np.linspace(0, 2 * np.pi, 7, endpoint=False)
            shape = np.stack([np.cos(c), np.sin(c)], -1) * thick
            sewing.put("metal", sweep(b - d * back * H + out * (r + 0.004 * back / 0.013 * 0.4), out, np.tile(-d, (36, 1)), shape, np.tile(w, (36, 1)), True), GOLD)


def hairline_ring(tree, centre, growth):
    """The way a band goes round a head, just inside the hairline: where it lies, which way is out, along and up at each place."""
    points = []
    for a in np.linspace(0, 2 * np.pi, 64, endpoint=False):
        low, high = -1.1, 1.5
        for _ in range(18):
            mid = (low + high) / 2
            way = np.array([np.sin(a) * np.cos(mid), np.sin(mid), np.cos(a) * np.cos(mid)])
            hit = laid_on(tree, centre + way * 0.4, -way, 0.0)
            if growth(hit[0][None])[0] < 0.5 + 1.1 * (1 - np.cos(a)) / 2:
                low = mid
            else:
                high = mid
        points.append(hit[0])
    points = rolled(np.array(points), 26, True) * 1.0
    middle = points.mean(0)
    points = middle + (points - middle) * 1.035
    out = points - centre
    out /= np.linalg.norm(out, axis=1)[:, None]
    along = np.roll(points, -1, 0) - np.roll(points, 1, 0)
    along /= np.linalg.norm(along, axis=1)[:, None]
    up = np.cross(along, out)
    up *= np.sign(up[:, 1] + 1e-9)[:, None]
    return points, out, along, up


def headband(sewing, tree, eyes, centre, weight, H, growth, accents):
    """A headband, just inside the hairline, gold at both edges."""
    points, out, along, up = hairline_ring(tree, centre, growth)
    w = np.tile(weight, (64, 1))
    wide = 0.0115
    sewing.put("cloth", sweep(points + out * 0.004, out, up, np.array([[-0.004, -wide], [0.004, -wide], [0.006, 0], [0.004, wide], [-0.004, wide]]), w, True), accents[0])
    c = np.linspace(0, 2 * np.pi, 7, endpoint=False)
    cord = np.stack([np.cos(c), np.sin(c)], -1) * 0.0026
    for s in (1, -1):
        sewing.put("metal", sweep(points + out * 0.0085 + up * wide * s, out, up, cord, w, True), GOLD)
    gem = points[0] + out[0] * 0.0115
    sewing.put("metal", ball(gem, 0.0105, weight, 0.45, out[0]), GOLD)
    sewing.put("shine", ball(gem + out[0] * 0.003, 0.0072, weight, 0.6, out[0]), accents[1])
    return points[0]


def diadem(sewing, tree, eyes, centre, weight, H, growth, accents):
    """A queen's circlet: a gold band inlaid with stone at the hairline, a crest of gold leaves standing up from it over the brow, tallest in
    the middle, a stone set in each, and one drop hanging on her forehead."""
    points, out, along, up = hairline_ring(tree, centre, growth)
    w = np.tile(weight, (64, 1))
    wide = 0.0088
    sewing.put("metal", sweep(points + out * 0.004, out, up, np.array([[-0.004, -wide], [0.003, -wide], [0.0042, -wide * 0.6], [0.0042, wide * 0.6], [0.003, wide], [-0.004, wide]]), w, True), GOLD)
    sewing.put("shine", sweep(points + out * 0.0078, out, up, np.array([[-0.001, -0.0034], [0.0011, -0.0022], [0.0016, 0], [0.0011, 0.0022], [-0.001, 0.0034]]), w, True), accents[0])
    c = np.linspace(0, 2 * np.pi, 7, endpoint=False)
    beads = np.stack([np.stack([np.cos(c), np.sin(c)], -1) * 0.0021 * (1.0 if k % 2 else 0.6) for k in range(64)])
    for s in (1, -1):
        sewing.put("metal", sweep(points + out * 0.0072 + up * wide * s, out, up, beads, w, True), GOLD)
    # The leaves, each a thin blade with a rib, leaning out a little less than the head does under it.
    for k in range(-5, 6):
        n = k % 64
        tall = 0.062 * (1 - (abs(k) / 7.5) ** 1.5)
        t = np.linspace(0, 1, 9)[:, None]
        rise = up[n] * 0.8 + out[n] * 0.34 + np.array([0, 0.25, 0])
        rise /= np.linalg.norm(rise)
        side = np.cross(rise, out[n])
        side /= np.linalg.norm(side)
        face = np.cross(side, rise)
        face *= np.sign(face @ out[n])
        line = points[n] + out[n] * 0.0055 + up[n] * wide * 0.7 + rise * tall * t - face * 0.004 * t**2
        blade = 0.0082 * np.sin(np.pi * np.clip(t[:, 0] * 0.86 + 0.12, 0, 1)) ** 0.8 * (1 - abs(k) * 0.045) + 0.0002
        shape = np.stack([np.array([[-b, 0], [-b * 0.5, 0.0007], [0, 0.0018], [b * 0.5, 0.0007], [b, 0], [0, -0.0008]]) for b in blade])
        sewing.put("metal", sweep(line, np.tile(side, (9, 1)), np.tile(face, (9, 1)), shape, np.tile(weight, (9, 1)), False), GOLD)
        sewing.put("shine", ball(line[3] + face * 0.0022, 0.0038 - 0.00016 * abs(k), weight, 0.6, face), accents[abs(k) % 2])
    # The drop: a few links down the middle of the brow, and a stone in gold.
    low = points[0] - up[0] * wide
    for k in range(5):
        at = low - np.array([0, 0.0052 * (k + 0.6), 0])
        found = laid_on(tree, at + np.array([0, 0, 0.1]), np.array([0, 0, -1.0]), 0.0022)[0]
        if k < 4:
            sewing.put("metal", ball(found, 0.0019, weight), GOLD)
        else:
            front = np.array([0, 0.12, 1.0]) / np.linalg.norm([0, 0.12, 1.0])
            sewing.put("metal", ball(found - [0, 0.0055, 0], 0.0082, weight, 0.4, front), GOLD)
            sewing.put("shine", ball(found - [0, 0.0055, 0] + front * 0.002, 0.006, weight, 0.6, front), accents[0])
    return points[0]


def armlets(sewing, tree, faces, weights, body, H, accents):
    """A broad gold cuff on each upper arm, a stone at its front."""
    for side in ("l", "r"):
        a, b = body.j(f"{side}-shoulder"), body.j(f"{side}-elbow")
        d = (b - a) / np.linalg.norm(b - a)
        middle = a + (b - a) * 0.5
        front = np.array([0, 0, 1.0]) - d * d[2]
        front /= np.linalg.norm(front)
        across = np.cross(d, front)
        points, own = [], []
        for t in np.linspace(0, 2 * np.pi, 40, endpoint=False):
            way = front * np.cos(t) + across * np.sin(t)
            hit = tree.ray_cast(tuple(middle), tuple(way))
            points.append(np.array(hit[0]))
            own.append(weights[faces[hit[2]]].mean(0))
        points, own = rolled(np.array(points), 3, True), rolled(np.array(own), 9, True)
        out = points - middle
        out /= np.linalg.norm(out, axis=1)[:, None]
        up = np.tile(-d, (40, 1))
        # Deeper before than behind.
        tall = [(0.011 + 0.006 * max(0, np.cos(t)) ** 2) * H / 1.7 for t in np.linspace(0, 2 * np.pi, 40, endpoint=False)]
        cuff = np.stack([np.array([[-0.001, -q], [0.0026, -q], [0.0034, 0], [0.0026, q], [-0.001, q]]) for q in tall])
        sewing.put("metal", sweep(points + out * 0.001, out, up, cuff, own, True), GOLD)
        c = np.linspace(0, 2 * np.pi, 6, endpoint=False)
        cord = np.stack([np.cos(c), np.sin(c)], -1) * 0.0019
        for s in (1, -1):
            sewing.put("metal", sweep(points + out * 0.003 + up * np.array(tall)[:, None] * s, out, up, cord, own, True), GOLD)
        sewing.put("shine", ball(points[0] + out[0] * 0.0042, 0.0085, own[0], 0.5, out[0]), accents[1])


def choker(sewing, tree, faces, weights, body, H):
    """A close gold collar half way up her throat, tilted as a neck is, with one drop at the front."""
    foot, skull = body.j("neck"), body.j("head")
    along = (skull - foot) / np.linalg.norm(skull - foot)
    middle = foot + (skull - foot) * 0.36
    ahead = np.array([0, 0, 1.0]) - along * along[2]
    ahead /= np.linalg.norm(ahead)
    side = np.cross(along, ahead)
    points, own = [], []
    for a in np.linspace(0, 2 * np.pi, 72, endpoint=False):
        way = ahead * np.cos(a) + side * np.sin(a)
        found = laid_on(tree, middle + way * 0.3, -way, 0.0)
        points.append(found[0])
        own.append(weights[faces[found[1]]].mean(0))
    points, own = rolled(np.array(points), 6, True), rolled(np.array(own), 9, True)
    out = points - middle
    out -= np.outer(out @ along, along)
    out /= np.linalg.norm(out, axis=1)[:, None]
    up = np.tile(along, (72, 1))
    k = H / 1.7
    leaf = np.array([[-0.001, -0.006], [0.0022, -0.006], [0.003, -0.003], [0.003, 0.003], [0.0022, 0.006], [-0.001, 0.006]]) * k
    sewing.put("metal", sweep(points + out * 0.0006, out, up, leaf, own, True), GOLD)
    drop = points[0] + out[0] * 0.004 * k - along * 0.011 * k
    sewing.put("metal", ball(drop, 0.0052 * k, own[0], 0.7, out[0]), GOLD)


def straps(sewing, top, tree, faces, weights, body, H, colour):
    """A halter: from each side of the top, up over the collarbone and round behind the neck, lying on the skin all the way."""
    neck = body.j("neck")
    ahead = top.at[:, 2] > neck[2]
    half = []
    for s in (1, -1):
        x = s * 0.06 * H
        foot = top.at[ahead & (np.abs(top.at[:, 0] - x) < 0.012 * H), 1].max() - 0.008 * H
        collarbone = neck[1] - 0.012 * H
        front = lambda x, y: laid_on(tree, np.array([x, y, neck[2] + 0.4]), np.array([0, 0, -1.0]), 0.0)[0]
        round_ = lambda a, up: laid_on(tree, neck + np.array([np.sin(a) * s, up, np.cos(a)]) * 0.4, -np.array([np.sin(a) * s, up, np.cos(a)]), 0.0)[0]
        half.append([front(x, foot), front(x * 0.92, foot * 0.5 + collarbone * 0.5), front(x * 0.76, collarbone), round_(1.5, 0.45), round_(2.3, 0.35)])
    knots = np.array(half[0] + [laid_on(tree, neck + np.array([0, 0.3, -1.0]) * 0.4, np.array([0, -0.3, 1.0]), 0.0)[0]] + half[1][::-1])
    count = 120
    points, _, _ = evened(knots, np.zeros((len(knots), 1)), count, False)
    # Drawn tight between where it is sewn on and the back of her neck, and brought back onto the skin as it is.
    lie = lambda: [tree.find_nearest(tuple(p)) for p in points]
    for _ in range(60):
        points[1:-1] = (points[:-2] + points[1:-1] * 2 + points[2:]) / 4
        points[1:-1] = np.array([np.array(n[0]) for n in lie()])[1:-1]
    found = lie()
    out = rolled(np.array([np.array(n[1]) for n in found]), 9, False)
    out *= np.sign((out * (points - neck * [0, 1, 1])).sum(1))[:, None]
    own = rolled(np.array([weights[faces[n[2]]].mean(0) for n in found]), 30, False)
    along = np.gradient(points, axis=0)
    along /= np.linalg.norm(along, axis=1)[:, None]
    out -= along * (out * along).sum(1)[:, None]
    out /= np.linalg.norm(out, axis=1)[:, None]
    across = np.cross(along, out)
    # Broad where it leaves the top, narrow behind her neck.
    t = np.abs(np.linspace(-1, 1, count))
    wide = (0.0055 + 0.0105 * np.clip((t - 0.35) / 0.65, 0, 1) ** 1.3) * H / 1.7
    # Each side of it lies on the skin under it.
    lift = [np.array([max(0.0, (np.array(tree.find_nearest(tuple(p))[0]) - p) @ o) for p, o in zip(points + across * (wide * s)[:, None], out)]) for s in (-1, 1)]
    lift = np.maximum(rolled(np.maximum(*lift)[:, None], 7, False)[:, 0], 0) + 0.0012
    points = points + out * lift[:, None]
    leaf = np.stack([np.stack([[-0.0015, 0.0014, 0.0026, 0.0026, 0.0014, -0.0015], np.array([-1, -1, -0.6, 0.6, 1, 1]) * q], -1) for q in wide])
    sewing.put("cloth", sweep(points, out, across, leaf, own, False), colour)
    c = np.linspace(0, 2 * np.pi, 6, endpoint=False)
    cord = np.stack([np.cos(c), np.sin(c)], -1) * 0.0014
    for s in (1, -1):
        sewing.put("metal", sweep(points + out * 0.0016 + across * (wide * s)[:, None], out, across, cord, own, False), GOLD)


def hoops(sewing, lobes, weight, H):
    """A large thin gold hoop hanging from each ear."""
    big, thick = 0.031 * H / 1.7, 0.0021 * H / 1.7
    for s, lobe in zip((1, -1), lobes):
        turn = np.linspace(0, 2 * np.pi, 40, endpoint=False)
        way = np.array([0.18 * s, 0, 1.0])
        way /= np.linalg.norm(way)
        out = np.outer(np.cos(turn), [0, 1.0, 0]) + np.outer(np.sin(turn), way)
        centre = lobe + [0.0035 * s, -big + 0.004, 0]
        across = np.tile(np.cross([0, 1.0, 0], way), (40, 1))
        c = np.linspace(0, 2 * np.pi, 7, endpoint=False)
        ring = np.stack([np.cos(c), np.sin(c)], -1) * thick
        sewing.put("metal", sweep(centre + out * big, out, across, ring, np.tile(weight, (40, 1)), True), GOLD)
