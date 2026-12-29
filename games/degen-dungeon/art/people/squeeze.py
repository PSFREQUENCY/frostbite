"""Squeezes a person from `build.py` into a quarter of the room: python3 squeeze.py <in.json> <out.json>.

Every part's triangles are walked edge to edge, so each new corner can be guessed from the triangle it is joined to; only how far the guess was off
is kept, a column at a time, and all of it squeezed together. `src/view/people/body/unpack.ts` reads it back the same way.
"""

import base64
import json
import sys
import zlib

import numpy as np

EDGES = 16


def read(text, kind, wide):
    return np.frombuffer(base64.b64decode(text), dtype=kind).astype(np.int64).reshape(-1, wide)


def walked(tris):
    """The triangles in an order where each shares an edge with one just drawn, if any does."""
    by = {}
    for t, tri in enumerate(tris):
        for k in range(3):
            by.setdefault((tri[k], tri[(k + 1) % 3]), []).append(t)
    left, edges, out, start = np.ones(len(tris), bool), [], [], 0
    while len(out) < len(tris):
        pick = None
        for e in range(len(edges) - 1, max(-1, len(edges) - 1 - EDGES), -1):
            a, b = edges[e]
            for t in by.get((b, a), ()):
                if left[t]:
                    pick = (t, a, b)
                    break
            if pick:
                break
        if pick is None:
            while not left[start]:
                start += 1
            t, tri = start, list(tris[start])
        else:
            t, a, b = pick
            tri = list(tris[t])
            while tri[0] != b or tri[1] != a:
                tri = tri[1:] + tri[:1]
        left[t] = False
        out.append(tri)
        edges += [(tri[0], tri[1])] if pick is None else []
        edges += [(tri[1], tri[2]), (tri[2], tri[0])]
        edges = edges[-64:]
    return out


def octa(n):
    n = n / np.maximum(np.linalg.norm(n, axis=1), 1e-9)[:, None]
    p = n[:, :2] / np.maximum(np.abs(n).sum(1), 1e-9)[:, None]
    low = n[:, 2] < 0
    sign = np.where(p >= 0, 1, -1)
    p[low] = (1 - np.abs(p[low][:, ::-1])) * sign[low]
    return np.round(p * 127).astype(np.int64) + 127


def squeezed(part, columns):
    tris = read(part["index"], "<u2", 3)
    first = part.get("first")
    halves = [tris] if first is None else [tris[: first // 3], tris[first // 3 :]]
    at = np.round(read(part["at"], "<u2", 3) / 16.0037).astype(np.int64)
    uv = np.round(read(part["uv"], "<u2", 2) / 16.0037).astype(np.int64)
    to = octa(read(part["to"], "i1", 3).astype(float))
    skin = np.concatenate([read(part["bone"], "u1", 4), read(part["weight"], "u1", 4)], 1)
    tone = read(part["tone"], "u1", 3)
    many = len(at)
    new, order, guess = {}, [], []
    edge, third = [], []
    fifo = []
    for half in halves:
        fifo = []
        for tri in walked([tuple(t) for t in half.tolist()]):
            found = None
            for back in range(min(EDGES, len(fifo))):
                a, b, c = fifo[len(fifo) - 1 - back]
                if tri[0] == b and tri[1] == a:
                    found = (back, a, b, c)
                    break
            edge.append(255 if found is None else found[0])
            for k in (range(3) if found is None else (2,)):
                v = tri[k]
                if v not in new:
                    new[v] = len(order)
                    order.append(v)
                    guess.append((new[found[1]], new[found[2]], new[found[3]]) if found else None)
                    third.append(0)
                else:
                    third.append(len(order) - new[v])
            if found is None:
                fifo.append((tri[0], tri[1], tri[2]))
            fifo += [(tri[1], tri[2], tri[0]), (tri[2], tri[0], tri[1])]
            fifo = fifo[-64:]
    # (A corner no triangle uses is left out.)
    order = np.array(order)
    at, uv, to, skin, tone = at[order], uv[order], to[order], skin[order], tone[order]
    a = np.array([k - 1 if g is None else g[0] for k, g in enumerate(guess)])
    b = np.array([k - 1 if g is None else g[1] for k, g in enumerate(guess)])
    c = np.array([k - 1 if g is None else g[2] for k, g in enumerate(guess)])
    zero = lambda t: np.vstack([t, np.zeros((1, t.shape[1]), np.int64)])
    flat = lambda t: t[a] + t[b] - t[c]
    columns += [np.array(edge)]
    third = np.array(third)
    columns += [third & 255, third >> 8]
    for table in (at, uv):
        t = zero(table)
        off = table - flat(t)
        zig = np.where(off < 0, -off * 2 - 1, off * 2)
        for k in range(table.shape[1]):
            columns += [zig[:, k] & 255, zig[:, k] >> 8]
    t = zero(to)
    off = to - (t[a] + t[b]) // 2
    columns += [off[:, k] & 255 for k in range(2)]
    for table in (skin, tone):
        off = table - zero(table)[a]
        columns += [off[:, k] & 255 for k in range(table.shape[1])]
    looks = {}
    for name, look in part.get("looks", {}).items():
        on, move = read(look["on"], "<u2", 1)[:, 0], read(look["move"], "i1", 3)
        keep = [k for k, v in enumerate(on) if v in new]
        own = np.array([new[on[k]] for k in keep])
        turn = np.argsort(own)
        own, move = own[turn], move[keep][turn]
        gap = np.diff(own, prepend=0)
        columns += [gap & 255, gap >> 8]
        step = np.diff(move, axis=0, prepend=np.zeros((1, 3), np.int64))
        columns += [step[:, k] & 255 for k in range(3)]
        looks[name] = [look["far"], len(own)]
    made = dict(low=part["low"], name=part["name"], points=len(order), span=part["span"], thirds=len(third), triangles=len(tris), uvLow=part["uvLow"], uvSpan=part["uvSpan"])
    if first is not None:
        made["first"] = first
    if looks:
        made["looks"] = looks
    assert many >= len(order)
    return made


def main(source, target):
    person = json.load(open(source))
    columns = []
    parts = [squeezed(part, columns) for part in person["parts"]]
    raw = b"".join(np.asarray(c).astype("u1").tobytes() for c in columns)
    hair = person["hair"]
    dense = base64.b64decode(hair["at"]) + base64.b64decode(hair["to"]) + base64.b64decode(hair["deep"])
    person["hair"] = {**{k: v for k, v in hair.items() if k not in ("at", "deep", "to")}, "many": len(base64.b64decode(hair["deep"]))}
    person["parts"] = parts
    person["data"] = base64.b64encode(zlib.compress(raw + dense, 9)).decode()
    json.dump(person, open(target, "w"), separators=(",", ":"))
    print(target, len(person["data"]) // 1000, "+", sum(map(len, person["pictures"].values())) // 1000, "KB")


main(*sys.argv[1:3])
