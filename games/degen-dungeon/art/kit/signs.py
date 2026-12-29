"""Signs: every letter of the sign face as a lit channel letter, and a round neon sign to hang out over the pavement for each kind of shop.

The letters are Bungee's (David Jonathan Ross, SIL Open Font License, `fonts/`), one metre tall, standing on their base line with their
faces to +z; the page sets them side by side by the widths kept with them.
"""
import math
import os

import bmesh
import bpy

from forge import BLACK, CHROME, GLOSS, STEEL, Kit, finish
from home import mix

TAU = math.tau
FONT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "fonts", "bungee.ttf")
FACE = finish("#ffffff", 0.35, paint=1, glow=0.75)
CAN = finish("#22242a", 0.35, 0.7)
TUBE = finish("#ffffff", 0.3, paint=1, glow=1.5)
WHITE = finish("#fff7e6", 0.3, glow=1.4)
LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789&'!?.,:%*-"
NAMES = {"&": "and", "'": "quote", "!": "bang", "?": "query", ".": "stop", ",": "comma", ":": "colon", "%": "percent", "*": "star", "-": "dash"}


def outline(letter, deep, bevel, inset=0.0):
    """A letter's shape, cut out thick; Blender sizes a font by its own box, so `tall` measures it."""
    font = bpy.data.fonts.get("bungee") or bpy.data.fonts.load(FONT)
    font.name = "bungee"
    curve = bpy.data.curves.new("letter", "FONT")
    curve.body, curve.font, curve.size = letter, font, 1.0
    curve.extrude, curve.bevel_depth, curve.bevel_resolution, curve.offset = deep, bevel, 1, inset
    curve.resolution_u = 4
    thing = bpy.data.objects.new("letter", curve)
    bpy.context.scene.collection.objects.link(thing)
    bpy.context.view_layer.update()
    mesh = bpy.data.meshes.new_from_object(thing.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bpy.data.objects.remove(thing)
    return bm


_tall = []


def tall():
    """How much bigger the letters are made, so a capital is one metre."""
    if not _tall:
        bm = outline("H", 0.0, 0.0)
        ys = [v.co.y for v in bm.verts]
        bm.free()
        _tall.append(1 / (max(ys) - min(ys)))
    return _tall[0]


def glyph(letter):
    k = Kit(f"glyph-{NAMES.get(letter, letter)}", 30)
    for deep, bevel, inset, look, z in ((0.07, 0.012, 0.0, CAN, 0.0), (0.012, 0.006, -0.022, FACE, 0.078)):
        bm = outline(letter, deep, bevel, inset / tall())
        for v in bm.verts:
            v.co.x *= tall()
            v.co.y *= tall()
            v.co.z += z
        k.take(bm, look)
    return k


def blade(name, draw):
    """A round lit box on a bracket out from the wall (the wall is at x = -0.75), its picture in neon on both sides."""
    k = Kit(f"blade-{name}")
    k.turn([(0, -0.07), (0.5, -0.07), (0.53, -0.05), (0.53, 0.05), (0.5, 0.07), (0, 0.07)], (0, 0, 0), GLOSS, (math.pi / 2, 0, 0), 40)
    for z in (0.075, -0.075):
        k.tube([(math.cos(a / 40 * TAU) * 0.49, math.sin(a / 40 * TAU) * 0.49, z) for a in range(40)], 0.014, TUBE, 7, closed=True)
    k.tube([(-0.76, 0.62, 0), (0.12, 0.62, 0)], 0.022, STEEL, 8)
    k.tube([(-0.76, 0.2, 0), (-0.6, 0.55, 0), (-0.3, 0.62, 0)], 0.014, STEEL, 7, curve=4)
    for x in (-0.18, 0.1):
        k.tube([(x, 0.5, 0), (x, 0.62, 0)], 0.01, STEEL, 6)
    k.box((0.03, 0.62, 0.14), (-0.765, 0.42, 0), STEEL, 0.008)
    for side in (1, -1):
        def line(points, look=TUBE, r=0.016, closed=False, curve=0, side=side):
            k.tube([(x * side, y, side * 0.09) for x, y in points], r, look, 6, closed=closed, curve=curve)
        def ring(cx, cy, rx, ry=None, look=TUBE, a0=0, a1=1, side=side):
            ry = ry or rx
            n = 24
            whole = a1 - a0 >= 1
            line([(cx + math.cos((a0 + (a1 - a0) * t / n) * TAU) * rx, cy + math.sin((a0 + (a1 - a0) * t / n) * TAU) * ry) for t in range(n if whole else n + 1)], look, closed=whole)
        draw(line, ring)
    return k


def coffee(line, ring):
    line([(-0.2, 0.06), (-0.17, -0.2), (-0.08, -0.26), (0.06, -0.26), (0.13, -0.2), (0.16, 0.06)], closed=True)
    ring(0.2, -0.07, 0.09, 0.08, a0=-0.25, a1=0.3)
    line([(-0.26, -0.32), (0.24, -0.32)], WHITE)
    for x in (-0.1, 0.0, 0.1):
        line([(x, 0.12), (x + 0.035, 0.18), (x - 0.02, 0.25), (x + 0.02, 0.32)], WHITE, 0.012, curve=5)


def pizza(line, ring):
    line([(-0.26, 0.2), (0.0, -0.34), (0.26, 0.2)])
    line([(-0.29, 0.21), (-0.15, 0.29), (0, 0.31), (0.15, 0.29), (0.29, 0.21)], WHITE, curve=4)
    for x, y in ((-0.08, 0.12), (0.1, 0.08), (0.0, -0.1)):
        ring(x, y, 0.045)


def noodles(line, ring):
    line([(-0.3, 0.0), (-0.24, -0.18), (-0.1, -0.29), (0.1, -0.29), (0.24, -0.18), (0.3, 0.0)], curve=3)
    line([(-0.33, 0.0), (0.33, 0.0)])
    for x in (-0.16, -0.04, 0.08):
        line([(x, 0.02), (x + 0.04, 0.09), (x - 0.02, 0.16), (x + 0.03, 0.22)], WHITE, 0.012, curve=4)
    line([(0.12, 0.05), (0.3, 0.34)], WHITE)
    line([(0.18, 0.05), (0.36, 0.3)], WHITE)


def barber(line, ring):
    ring(-0.13, -0.22, 0.08)
    ring(0.13, -0.22, 0.08)
    line([(-0.09, -0.15), (0.13, 0.32)], WHITE)
    line([(0.09, -0.15), (-0.13, 0.32)], WHITE)


def gym(line, ring):
    line([(-0.2, 0.0), (0.2, 0.0)], WHITE, 0.022)
    for s in (1, -1):
        line([(s * 0.2, 0.16), (s * 0.27, 0.16), (s * 0.27, -0.16), (s * 0.2, -0.16)], closed=True)
        line([(s * 0.29, 0.1), (s * 0.35, 0.1), (s * 0.35, -0.1), (s * 0.29, -0.1)], closed=True)


def bait(line, ring):
    line([(-0.12, 0.0), (0.02, 0.13), (0.2, 0.11), (0.31, 0.0), (0.2, -0.11), (0.02, -0.13)], closed=True, curve=5)
    line([(-0.11, 0.0), (-0.3, 0.14), (-0.25, 0.0), (-0.3, -0.14)], closed=True)
    ring(0.2, 0.03, 0.02, look=WHITE)
    line([(0.06, 0.09), (0.1, 0.0), (0.06, -0.09)], WHITE, 0.01, curve=4)


def hardware(line, ring):
    line([(-0.27, -0.29), (0.1, 0.1)], r=0.02)
    line([(-0.21, -0.33), (0.15, 0.05)], r=0.02)
    ring(0.2, 0.18, 0.13, a0=0.2, a1=1.02)
    line([(-0.26, 0.28), (0.26, -0.28)], WHITE)
    line([(-0.36, 0.2), (-0.16, 0.38)], WHITE, 0.03)


def laundry(line, ring):
    line([(-0.24, 0.3), (0.24, 0.3), (0.24, -0.32), (-0.24, -0.32)], closed=True)
    ring(0, -0.06, 0.16)
    line([(-0.15, -0.06), (-0.07, -0.01), (0.03, -0.09), (0.15, -0.04)], WHITE, 0.012, curve=5)
    ring(-0.15, 0.22, 0.025, look=WHITE)
    line([(0.0, 0.22), (0.16, 0.22)], WHITE, 0.012)


def pawn(line, ring):
    for x, y in ((-0.17, 0.02), (0.17, 0.02), (0.0, -0.22)):
        ring(x, y, 0.1)
    line([(-0.26, 0.3), (0.26, 0.3)], WHITE)
    line([(-0.17, 0.3), (-0.17, 0.12)], WHITE, 0.012)
    line([(0.17, 0.3), (0.17, 0.12)], WHITE, 0.012)
    line([(0, 0.3), (0, -0.12)], WHITE, 0.012)


def arcade(line, ring):
    line([(-0.25, -0.12), (0.25, -0.12), (0.3, -0.3), (-0.3, -0.3)], closed=True)
    line([(0, -0.12), (0, 0.14)], WHITE, 0.02)
    ring(0, 0.23, 0.09)
    ring(0.17, -0.2, 0.03, look=WHITE)


def bodega(line, ring):
    line([(-0.24, 0.1), (0.24, 0.1), (0.19, -0.32), (-0.19, -0.32)], closed=True)
    line([(-0.11, 0.1), (-0.09, 0.27), (0.0, 0.33), (0.09, 0.27), (0.11, 0.1)], WHITE, curve=4)
    line([(-0.09, -0.1), (-0.02, -0.18), (0.11, -0.02)], WHITE)


def gas(line, ring):
    line([(0, 0.32), (0.2, -0.02), (0.18, -0.2), (0, -0.31), (-0.18, -0.2), (-0.2, -0.02)], closed=True, curve=4)
    line([(-0.09, -0.08), (-0.07, -0.18), (0.01, -0.22)], WHITE, curve=4)


def restaurant(line, ring):
    line([(-0.3, 0.1), (-0.16, 0.26), (0.16, 0.26), (0.3, 0.1), (0, -0.32)], closed=True)
    line([(-0.3, 0.1), (0.3, 0.1)], WHITE, 0.012)
    line([(-0.16, 0.26), (-0.1, 0.1), (0, -0.32), (0.1, 0.1), (0.16, 0.26)], WHITE, 0.012)


def billboard():
    """A billboard's frame, ten metres by four, with a walkway, lamps and struts; the page hangs the picture at z = 0.1."""
    k = Kit("billboard")
    dark = finish("#2b2f36", 0.5, 0.5)
    for y in (2.08, -2.08):
        k.box((10.4, 0.18, 0.3), (0, y, 0), dark, 0.03)
    for x in (5.1, -5.1):
        k.box((0.18, 4.3, 0.3), (x, 0, 0), dark, 0.03)
    k.box((10.1, 4.05, 0.08), (0, 0, -0.06), GLOSS, 0)
    k.tube([(-5.0, 1.99, 0.17), (5.0, 1.99, 0.17), (5.0, -1.99, 0.17), (-5.0, -1.99, 0.17)], 0.03, TUBE, 8, closed=True)
    k.box((10.4, 0.05, 0.7), (0, -2.4, 0.3), STEEL, 0.01)
    k.tube([(-5.1, -1.95, 0.62), (5.1, -1.95, 0.62)], 0.018, STEEL, 6)
    for q in range(6):
        x = mix(-5.0, 5.0, q / 5)
        k.tube([(x, -2.4, 0.62), (x, -1.95, 0.62)], 0.015, STEEL, 5)
        if q < 5:
            k.tube([(x + 1, -2.36, 0.35), (x + 1, -2.3, 0.85), (x + 1, -2.15, 0.95)], 0.02, dark, 6, curve=3)
            k.box((0.5, 0.08, 0.14), (x + 1, -2.12, 0.92), dark, 0.02, rot=(-0.7, 0, 0))
            k.box((0.44, 0.015, 0.1), (x + 1, -2.085, 0.9), WHITE, 0, rot=(-0.7, 0, 0))
    for x in (-3.2, 0, 3.2):
        k.box((0.2, 4.6, 0.2), (x, -0.2, -0.24), dark, 0.02)
    return k


def totem():
    """A screen on a curved pole by a crossroads, three metres and a half wide; the pictures go at z = 0.13 and -0.13."""
    k = Kit("totem")
    dark = finish("#23272c", 0.45, 0.5)
    k.turn([(0, 0), (0.3, 0), (0.3, 0.06), (0.17, 0.18), (0.13, 0.6), (0, 0.6)], (0, 0, 0), dark, around=22)
    k.tube([(0, 0.4, 0), (0, 2.6, 0), (0, 3.6, 0)], [0.12, 0.09, 0.1], dark, 14)
    k.box((3.7, 2.1, 0.2), (0, 4.7, 0), dark, 0.07)
    for z in (0.115, -0.115):
        k.tube([(-1.79, 5.7, z), (1.79, 5.7, z), (1.79, 3.7, z), (-1.79, 3.7, z)], 0.022, TUBE, 7, closed=True)
    k.box((3.3, 0.06, 0.34), (0, 5.8, 0), dark, 0.02)
    return k


def posterframe():
    """A lit case on a wall for a poster, a metre and a quarter by a metre and nine tenths; the sheet goes at z = 0.05."""
    k = Kit("posterframe")
    for y in (0.99, -0.99):
        k.box((1.4, 0.08, 0.09), (0, y, 0.04), STEEL, 0.015)
    for x in (0.66, -0.66):
        k.box((0.08, 2.06, 0.09), (x, 0, 0.04), STEEL, 0.015)
    k.box((1.3, 1.96, 0.03), (0, 0, 0.015), GLOSS, 0)
    k.box((1.24, 0.03, 0.03), (0, 0.94, 0.07), WHITE, 0.004)
    return k


MAKERS = {f"glyph-{NAMES.get(letter, letter)}": (lambda one=letter: glyph(one)) for letter in LETTERS}
MAKERS |= {f"blade-{f.__name__}": (lambda one=f: blade(one.__name__, one)) for f in (coffee, pizza, noodles, barber, gym, bait, hardware, laundry, pawn, arcade, bodega, gas, restaurant)}
MAKERS |= {"billboard": billboard, "totem": totem, "posterframe": posterframe}
