"""The cast of Degen Dungeon, sculpted the way Floe Run's heroes are: four of them are Floe Run's own (`floe.py`), given a coat where they
have wool or snow on them, and the other six and Bit are made here. All of them stand up, dressed for the city, with a shoulder, an elbow, a
hip, a knee and an ankle that bend; those with fur have fur, and there are horns in rings, split hooves, pads and claws."""
import math

import floe
from floe import Creature


def standing(eyes, triangles, h=0.43, s=0.745, w=0.19, l=0.105, head=0.8, more=None):
    """The skeleton of somebody on two legs: hips at `h`, shoulders at `s`, `w` out; legs `l` out; the head turns at `head`."""
    bones = {"root": (None, (0, h, 0)), "body": ("root", (0, h + 0.04, 0)), "head": ("body", (0, head, 0.01))}
    for side, m in ((".L", 1), (".R", -1)):
        bones["arm" + side] = ("body", (w * m, s, 0))
        bones["fore" + side] = ("arm" + side, ((w + 0.085) * m, s - 0.155, 0.005))
        bones["leg" + side] = ("root", (l * m, h, 0))
        bones["shin" + side] = ("leg" + side, ((l + 0.008) * m, h * 0.56, 0.018))
        bones["foot" + side] = ("shin" + side, ((l + 0.01) * m, 0.075, -0.004))
    bones.update(more or {})
    c = Creature(bones, eyes, triangles)
    c.h, c.s, c.w, c.l = h, s, w, l
    return c


def trousers(c, paint, cuff, thick=1.0, belt=None, buckle=None, wide=1.0):
    s, h, l = c.solid, c.h, c.l
    s.coat = 0
    s.egg((0, h + 0.03, 0), (0.155 * wide, 0.085, 0.125 * wide), paint, "root", 0.03)
    s.cone((l, h, 0), (l + 0.008, h * 0.56, 0.018), 0.083 * thick, 0.066 * thick, paint, "leg.L", 0.03, both=True)
    s.cone((l + 0.008, h * 0.56, 0.018), (l + 0.01, 0.125, 0), 0.065 * thick, 0.06 * thick, paint, "shin.L", 0.015, both=True)
    # Folds behind the knee and over the shoe.
    for y, r in ((h * 0.56 + 0.02, 0.069), (0.155, 0.064)):
        s.egg((l + 0.009, y, 0.012), (r * thick, 0.012, r * thick), paint, "shin.L", 0.012, rot=(8, 0, 5), both=True)
    s.egg((l + 0.01, 0.12, 0), (0.067 * thick, 0.014, 0.068 * thick), cuff, "shin.L", 0.006, both=True)
    if belt:
        s.egg((0, h + 0.085, 0), (0.158 * wide, 0.018, 0.128 * wide), belt, "body", 0.005)
        s.egg((0, h + 0.085, 0.124 * wide), (0.024, 0.02, 0.012), buckle or "#e2b04a", "body", 0.003, glow=0.05)


def top(c, paint, wide=1.0, sleeve=None, cuff=None, bare=None, arm=1.0, fur=0.0):
    """A chest and a belly in cloth, sleeves to the wrist (or to the elbow with `bare` arms below)."""
    s, h, y, w = c.solid, c.h, c.s, c.w
    sleeve = sleeve or paint
    s.coat = 0
    s.egg((0, h + 0.13, 0.005), (0.158 * wide, 0.11, 0.13 * wide), paint, "body", 0.04)
    s.egg((0, y - 0.075, -0.005), (0.18 * wide, 0.125, 0.128 * wide), paint, "body", 0.05)
    s.egg((w * 0.82, y - 0.005, 0), (0.075 * arm, 0.068 * arm, 0.075 * arm), paint, "body", 0.04, both=True)
    a, b, d = (w, y, 0), (w + 0.085, y - 0.155, 0.005), (w + 0.115, y - 0.29, 0.055)
    s.cone(a, b, 0.064 * arm, 0.054 * arm, sleeve, "arm.L", 0.03, both=True)
    s.egg((w + 0.05, y - 0.09, 0.0), (0.063 * arm, 0.011, 0.063 * arm), sleeve, "arm.L", 0.012, rot=(0, 0, 28), both=True)
    s.coat = fur if bare else 0
    s.cone(b, d, 0.052 * arm, 0.043 * arm, bare or sleeve, "fore.L", 0.012, both=True)
    s.coat = 0
    if cuff:
        k = 0.12 if bare else 0.88
        m = [b[i] + (d[i] - b[i]) * k for i in range(3)]
        s.egg(m, (0.054 * arm, 0.018, 0.054 * arm), cuff, "fore.L", 0.005, rot=(-22, 0, 12), both=True)
    return d


def hand(c, d, paint, tips=None, size=1.0, fur=0.4):
    """A palm, a thumb and three fingers, half curled."""
    s = c.solid
    x, y, z = d
    s.coat = fur
    s.egg((x + 0.006, y - 0.035, z + 0.012), (0.036 * size, 0.045 * size, 0.043 * size), paint, "fore.L", 0.014, both=True)
    s.coat = fur * 0.3
    for k in (-1, 0, 1):
        s.chain([(x + 0.012, y - 0.06 * size, z + 0.014 + 0.027 * k * size), (x + 0.014, y - 0.088 * size, z + 0.022 + 0.029 * k * size), (x + 0.002, y - 0.108 * size, z + 0.028 + 0.029 * k * size)],
                [0.017 * size, 0.0155 * size, 0.012 * size], paint, "fore.L", 0.006, both=True, steps=2)
        if tips:
            s.coat = 0
            s.egg((x - 0.002, y - 0.112 * size, z + 0.032 + 0.029 * k * size), (0.008, 0.012, 0.009), tips, "fore.L", 0.003, both=True)
            s.coat = fur * 0.3
    s.chain([(x - 0.018, y - 0.03 * size, z + 0.045 * size), (x - 0.03, y - 0.055 * size, z + 0.062 * size)], [0.017 * size, 0.013 * size], paint, "fore.L", 0.008, both=True, steps=2)
    s.coat = 0


def shoe(c, upper, sole, lace="#ffffff"):
    s, x = c.solid, c.l + 0.01
    s.coat = 0
    s.egg((x, 0.06, -0.004), (0.05, 0.05, 0.06), upper, "foot.L", 0.015, both=True)
    s.egg((x + 0.004, 0.045, 0.065), (0.052, 0.036, 0.075), upper, "foot.L", 0.02, both=True)
    s.egg((x + 0.003, 0.016, 0.04), (0.057, 0.017, 0.112), sole, "foot.L", 0.004, both=True)
    s.egg((x + 0.004, 0.04, 0.125), (0.04, 0.025, 0.025), sole, "foot.L", 0.006, both=True)
    for k in range(3):
        s.cone((x - 0.02, 0.083 - 0.01 * k, 0.045 + 0.022 * k), (x + 0.028, 0.083 - 0.01 * k, 0.045 + 0.022 * k), 0.0055, 0.0055, lace, "foot.L", 0.002, both=True)


def pads(c, paint, claw, fur=0.5):
    s, x = c.solid, c.l + 0.01
    s.coat = fur
    s.egg((x, 0.06, 0.02), (0.062, 0.05, 0.082), paint, "foot.L", 0.02, both=True)
    for k in (-1, 0, 1):
        s.coat = fur
        s.egg((x + 0.034 * k, 0.036, 0.095 - 0.012 * abs(k)), (0.024, 0.026, 0.032), paint, "foot.L", 0.008, both=True)
        s.coat = 0
        s.cone((x + 0.034 * k, 0.03, 0.12 - 0.012 * abs(k)), (x + 0.035 * k, 0.017, 0.142 - 0.012 * abs(k)), 0.0085, 0.003, claw, "foot.L", 0.002, both=True)


def hooves(c, sock, paint, split, fur=0.7):
    s, x = c.solid, c.l + 0.01
    # Feathering over the hoof.
    s.coat = fur
    s.egg((x, 0.098, 0.0), (0.06, 0.036, 0.064), sock, "foot.L", 0.012, both=True)
    s.coat = 0
    s.cone((x, 0.075, 0.006), (x, 0.045, 0.02), 0.047, 0.056, paint, "foot.L", 0.006, both=True)
    s.egg((x, 0.02, 0.02), (0.062, 0.019, 0.066), paint, "foot.L", 0.01, both=True)
    if split:
        s.egg((x, 0.03, 0.095), (0.0065, 0.07, 0.05), "#0c0a0a", "foot.L", 0.004, both=True, cut=True)


def lashes(c, x, y, z, paint="#1a1210"):
    c.solid.chain([(x - 0.03, y + 0.006, z + 0.004), (x, y + 0.018, z + 0.006), (x + 0.034, y + 0.008, z - 0.014)], [0.004, 0.006, 0.003], paint, "head", 0.003, both=True, steps=3)


def chip():
    """A scruffy brown and cream street dog in an orange hoodie, a red neckerchief and good trainers."""
    c = standing([((0.068, 0.965, 0.137), 0.03, 16, "#f6efe2", "#2a1608")], 9000, more={
        "jaw": ("head", (0, 0.89, 0.1)), "ear.L": ("head", (0.115, 1.03, -0.01)), "ear.R": ("head", (-0.115, 1.03, -0.01)),
        "tail.1": ("root", (0, 0.45, -0.12)), "tail.2": ("tail.1", (0, 0.5, -0.24)), "tail.3": ("tail.2", (0, 0.6, -0.31))})
    s = c.solid
    tan, cream, dark, orange, deep = "#b9793a", "#f1dcb9", "#6b3f1d", "#ff6a2b", "#d94d14"
    trousers(c, "#2d4468", "#4a6690")
    d = top(c, orange, cuff=deep)
    hand(c, d, tan, "#241812")
    shoe(c, "#f4f1ea", "#e4e0d6", "#ff6a2b")
    s.egg((0, 0.515, 0), (0.162, 0.024, 0.134), deep, "body", 0.008)
    # The pouch, the hood down his back, its strings.
    s.egg((0, 0.575, 0.118), (0.09, 0.045, 0.022), deep, "body", 0.008)
    s.chain([(0.125, 0.78, 0.03), (0.1, 0.8, -0.09), (0, 0.795, -0.14)], [0.036, 0.05, 0.055], orange, "body", 0.02, both=True)
    s.cone((0.035, 0.765, 0.122), (0.04, 0.665, 0.132), 0.007, 0.006, "#ffffff", "body", 0.003, both=True)
    # Neck, skull, a stop, a muzzle with a grin.
    s.coat = 0.8
    s.cone((0, 0.77, 0), (0, 0.86, 0.01), 0.075, 0.08, tan, "head", 0.03)
    s.egg((0, 0.965, 0.0), (0.13, 0.118, 0.128), tan, "head", 0.04)
    s.egg((0.085, 0.9, 0.035), (0.06, 0.065, 0.07), tan, "head", 0.03, both=True)
    s.coat = 0.35
    s.egg((0, 0.985, 0.095), (0.026, 0.07, 0.05), cream, "head", 0.014)
    s.cone((0, 0.925, 0.1), (0, 0.912, 0.2), 0.062, 0.046, cream, "head", 0.022)
    s.egg((0.028, 0.9, 0.188), (0.034, 0.03, 0.04), cream, "head", 0.01, both=True)
    s.egg((0, 0.872, 0.145), (0.042, 0.02, 0.07), cream, "jaw", 0.012)
    s.coat = 0
    s.egg((0, 0.884, 0.215), (0.04, 0.006, 0.05), "#5a1f22", "jaw", 0.004, cut=True)
    s.egg((0, 0.94, 0.236), (0.026, 0.019, 0.019), "#17100e", "head", 0.005)
    s.egg((0, 0.875, 0.2), (0.021, 0.007, 0.034), "#f07c8c", "jaw", 0.004)
    s.coat = 0.5
    s.egg((0.068, 1.012, 0.112), (0.028, 0.011, 0.014), dark, "head", 0.006, rot=(0, 20, -12), both=True)
    # Ears that fold over, a scruff of hair on top.
    s.chain([(0.09, 1.055, -0.02), (0.15, 1.09, -0.01), (0.19, 1.035, 0.03), (0.195, 0.975, 0.05)], [0.03, 0.04, 0.037, 0.016], dark, "ear.L", 0.016, both=True)
    for x, a in ((0, 0), (0.03, 0.02), (-0.03, 0.02)):
        s.cone((x, 1.065, 0.02), (x * 1.8, 1.12 - a, 0.065), 0.03, 0.006, tan, "head", 0.014)
    s.coat = 1
    s.chain([(0, 0.46, -0.11), (0, 0.49, -0.23), (0, 0.6, -0.31), (0, 0.69, -0.28)], [0.04, 0.045, 0.045, 0.015], lambda t: tan if t < 0.72 else cream, ["tail.1", "tail.2", "tail.3"], 0.02)
    s.coat = 0
    for k in range(14):
        a = k / 14 * math.tau
        s.egg((math.sin(a) * 0.1, 0.795 + 0.018 * math.cos(a), math.cos(a) * 0.1), (0.034, 0.022, 0.028), "#e02a3a" if k % 2 else "#c51f30", "body", 0.01)
    s.cone((0, 0.775, 0.11), (0, 0.7, 0.142), 0.036, 0.008, "#e02a3a", "body", 0.012)
    return c


def mint():
    """A white kitty with pink points in a cropped puffer and a pleated skirt, a bell at her throat: one of ten thousand."""
    c = standing([((0.062, 0.94, 0.114), 0.035, 20, "#b9ffd9", "#0f2a22")], 9000, h=0.42, s=0.715, w=0.165, l=0.088, head=0.77, more={
        "ear.L": ("head", (0.08, 1.02, 0)), "ear.R": ("head", (-0.08, 1.02, 0)),
        "tail.1": ("root", (0, 0.45, -0.11)), "tail.2": ("tail.1", (0, 0.44, -0.24)), "tail.3": ("tail.2", (0.02, 0.54, -0.34)), "tail.4": ("tail.3", (0.05, 0.68, -0.34))})
    s = c.solid
    white, pink, rose, puff, shade = "#fbf6f4", "#ffa9c6", "#ff6fa5", "#ff8fbd", "#e2609a"
    s.coat = 0.5
    s.cone((c.l, 0.42, 0), (c.l + 0.008, 0.235, 0.018), 0.07, 0.052, white, "leg.L", 0.03, both=True)
    s.coat = 0
    s.cone((c.l + 0.008, 0.25, 0.018), (c.l + 0.01, 0.12, 0), 0.055, 0.05, "#7be8c4", "shin.L", 0.01, both=True)
    s.egg((c.l + 0.008, 0.262, 0.018), (0.06, 0.013, 0.06), "#ffffff", "shin.L", 0.005, both=True)
    shoe(c, "#ffffff", "#ff8fbd", "#7be8c4")
    for k in range(18):
        a = k / 18 * math.tau
        s.cone((math.sin(a) * 0.115, 0.5, math.cos(a) * 0.092), (math.sin(a) * 0.178, 0.368, math.cos(a) * 0.15), 0.026, 0.029, "#ffffff" if k % 2 else "#ffe3ee", "root", 0.006)
    s.egg((0, 0.45, 0), (0.13, 0.05, 0.105), "#ffffff", "root", 0.02)
    # The puffer: fat rings, sleeves of rings, a stand-up collar with its zip.
    for y, r in ((0.545, 0.15), (0.6, 0.158), (0.655, 0.16), (0.706, 0.148)):
        s.egg((0, y, 0), (r, 0.037, r * 0.82), puff, "body", 0.006)
    a, b, d = (c.w, c.s, 0), (c.w + 0.085, c.s - 0.155, 0.005), (c.w + 0.115, c.s - 0.29, 0.055)
    s.egg((c.w * 0.86, 0.71, 0), 0.062, puff, "arm.L", 0.02, both=True)
    for k in range(6):
        t = k / 5.4
        p, q, bone = (a, b, "arm.L") if t < 0.5 else (b, d, "fore.L")
        u = t * 2 if t < 0.5 else t * 2 - 1
        s.egg([p[i] + (q[i] - p[i]) * u for i in range(3)], (0.058 - 0.008 * t, 0.034, 0.058 - 0.008 * t), puff, bone, 0.006, rot=(-12 if t > 0.5 else 0, 0, 26 if t < 0.5 else 10), both=True)
    s.egg((c.w + 0.108, c.s - 0.262, 0.045), (0.045, 0.014, 0.045), shade, "fore.L", 0.005, rot=(-20, 0, 10), both=True)
    s.cone((0, 0.53, 0.129), (0, 0.735, 0.115), 0.006, 0.006, "#ffffff", "body", 0.003)
    hand(c, d, white, "#ffb3cb", 0.9, 0.5)
    for k in range(16):
        t = k / 16 * math.tau
        s.egg((math.sin(t) * 0.085, 0.752, math.cos(t) * 0.08), (0.03, 0.03, 0.026), puff, "body", 0.008)
    s.coat = 0.5
    s.cone((0, 0.75, 0), (0, 0.83, 0.005), 0.058, 0.066, white, "head", 0.02)
    s.egg((0, 0.93, 0), (0.135, 0.112, 0.122), white, "head", 0.03)
    s.egg((0.075, 0.885, 0.045), (0.055, 0.048, 0.06), white, "head", 0.025, both=True)
    s.coat = 0.15
    s.egg((0.022, 0.888, 0.118), (0.03, 0.023, 0.026), white, "head", 0.008, both=True)
    s.egg((0, 0.868, 0.11), (0.02, 0.013, 0.02), white, "head", 0.006)
    s.coat = 0
    s.egg((0, 0.907, 0.138), (0.012, 0.008, 0.008), rose, "head", 0.003)
    s.egg((0.1, 0.898, 0.09), (0.02, 0.012, 0.014), pink, "head", 0.008, both=True)
    lashes(c, 0.062, 0.965, 0.118)
    for dy, up in ((0.0, 0.008), (-0.012, -0.012)):
        s.cone((0.05, 0.89 + dy, 0.125), (0.15, 0.895 + dy * 2 + up, 0.1), 0.0022, 0.0012, "#ffffff", "head", 0.001, both=True)
    s.coat = 0.5
    s.cone((0.078, 1.005, 0.0), (0.112, 1.105, -0.005), 0.046, 0.01, white, "ear.L", 0.012, both=True)
    s.coat = 0
    s.cone((0.082, 1.015, 0.03), (0.109, 1.08, 0.012), 0.024, 0.006, pink, "ear.L", 0.004, both=True)
    s.coat = 0.9
    s.chain([(0, 0.45, -0.1), (0, 0.43, -0.23), (0.02, 0.53, -0.35), (0.05, 0.68, -0.35), (0.1, 0.77, -0.3)], [0.032, 0.036, 0.038, 0.036, 0.02],
            lambda t: white if t < 0.6 else pink, ["tail.1", "tail.2", "tail.3", "tail.4"], 0.02)
    s.coat = 0
    s.egg((0, 0.745, 0.105), 0.019, "#ffd24a", "body", 0.003, glow=0.15)
    # A gem on her brow: her serial shines.
    s.egg((0, 0.99, 0.112), (0.014, 0.018, 0.008), "#7bffd0", "head", 0.002, glow=0.9)
    return c


def rally():
    """A bull of the trading floor: a barrel of a chest in a navy waistcoat and rolled sleeves, a gold chain, a ring, horns swept up."""
    c = standing([((0.093, 1.0, 0.128), 0.026, 30, "#fff1d8", "#2a1206")], 10000, h=0.44, s=0.8, w=0.245, l=0.118, head=0.86, more={
        "jaw": ("head", (0, 0.9, 0.1)), "ear.L": ("head", (0.145, 1.02, 0.0)), "ear.R": ("head", (-0.145, 1.02, 0.0)),
        "tail.1": ("root", (0, 0.5, -0.14)), "tail.2": ("tail.1", (0, 0.4, -0.22)), "tail.3": ("tail.2", (0, 0.27, -0.24))})
    s = c.solid
    hide, dark, muzzle, vest, shirt, gold = "#8a4524", "#5b2a14", "#e2b48d", "#1d2f55", "#f2f4f8", "#ffc94d"
    trousers(c, "#232a3c", "#323b52", 1.2, "#5a3218", gold, 1.18)
    s.coat = 0
    s.egg((0, 0.59, 0.01), (0.185, 0.115, 0.155), vest, "body", 0.04)
    s.egg((0, 0.71, 0.0), (0.225, 0.145, 0.165), vest, "body", 0.06)
    s.egg((0.17, 0.79, -0.01), (0.105, 0.08, 0.1), shirt, "body", 0.03, both=True)
    s.coat = 0.6
    s.egg((0, 0.83, -0.06), (0.15, 0.09, 0.1), hide, "body", 0.05)
    s.coat = 0
    # Shirt front, waistcoat edges, buttons, a tie pulled loose.
    s.cone((0, 0.83, 0.115), (0, 0.67, 0.176), 0.052, 0.012, shirt, "body", 0.004)
    s.cone((0.05, 0.83, 0.13), (0.008, 0.655, 0.18), 0.012, 0.01, "#2c4274", "body", 0.004, both=True)
    for y in (0.52, 0.57, 0.62):
        s.egg((0, y, 0.166 if y > 0.55 else 0.158), 0.0085, gold, "body", 0.002)
    s.chain([(0, 0.8, 0.152), (0.008, 0.73, 0.178), (0.004, 0.665, 0.19)], [0.016, 0.02, 0.016], "#1fae62", "body", 0.004, steps=3)
    for k in range(17):
        a = (k / 16 - 0.5) * 2.5
        s.egg((math.sin(a) * 0.125, 0.8 - 0.075 * math.cos(a), 0.05 + math.cos(a) * 0.125), 0.0125, gold, "body", 0.002, glow=0.1)
    a, b, d = (c.w, c.s, 0), (c.w + 0.085, c.s - 0.155, 0.005), (c.w + 0.115, c.s - 0.29, 0.055)
    s.cone(a, b, 0.09, 0.08, shirt, "arm.L", 0.03, both=True)
    s.egg((c.w + 0.088, c.s - 0.165, 0.006), (0.083, 0.02, 0.083), "#dfe4ee", "arm.L", 0.006, rot=(0, 0, 20), both=True)
    s.coat = 0.45
    s.cone(b, d, 0.072, 0.056, hide, "fore.L", 0.01, both=True)
    hand(c, d, hide, "#1d120c", 1.35, 0.3)
    s.coat = 0
    s.egg((c.w + 0.11, c.s - 0.268, 0.047), (0.062, 0.017, 0.062), gold, "fore.L", 0.004, rot=(-20, 0, 10))
    hooves(c, dark, "#2a1d18", True)
    # A thick neck, a broad brow, a wet nose.
    s.coat = 0.5
    s.cone((0, 0.82, -0.02), (0, 0.93, 0.015), 0.125, 0.12, hide, "head", 0.04)
    s.egg((0, 1.01, 0.02), (0.135, 0.11, 0.125), hide, "head", 0.035)
    s.egg((0, 1.045, 0.085), (0.105, 0.04, 0.055), hide, "head", 0.025)
    s.coat = 0.2
    s.cone((0, 0.96, 0.1), (0, 0.918, 0.19), 0.09, 0.078, hide, "head", 0.03)
    s.coat = 0
    s.egg((0, 0.905, 0.225), (0.083, 0.056, 0.05), muzzle, "head", 0.018)
    s.egg((0, 0.863, 0.175), (0.062, 0.026, 0.07), muzzle, "jaw", 0.012)
    s.egg((0.036, 0.92, 0.274), (0.017, 0.013, 0.016), "#2a1210", "head", 0.004, cut=True, both=True)
    s.egg((0, 0.873, 0.262), (0.05, 0.005, 0.04), "#4a1d18", "jaw", 0.003, cut=True)
    for k in range(13):
        t = -2.35 + k / 12 * 4.7
        s.egg((math.sin(t) * 0.028, 0.872 - math.cos(t) * 0.028, 0.276), 0.0072, gold, "head", 0.002, glow=0.1)
    s.coat = 0.9
    for x, y, z in ((0, 1.115, 0.06), (0.04, 1.105, 0.075), (-0.04, 1.105, 0.075), (0.02, 1.08, 0.115), (-0.025, 1.08, 0.112), (0.0, 1.12, 0.015)):
        s.egg((x, y, z), 0.032, dark, "head", 0.012)
    s.coat = 0.5
    s.chain([(0.115, 1.015, 0.0), (0.19, 1.02, -0.01), (0.25, 0.985, 0.005)], [0.028, 0.038, 0.01], hide, "ear.L", 0.014, both=True)
    s.coat = 0
    way = [(0.09, 1.075, 0.02), (0.165, 1.1, 0.02), (0.235, 1.13, 0.04), (0.265, 1.2, 0.075), (0.25, 1.27, 0.09)]
    ring = floe.curve(way, 7) if hasattr(floe, "curve") else way
    for k in range(len(ring) - 1):
        t = k / (len(ring) - 2)
        r = 0.045 * (1 - 0.85 * t) * (1 + (0.09 if k % 3 == 0 and t < 0.6 else 0)) + 0.003
        s.cone(ring[k], ring[k + 1], r, r * 0.97, "#efe0c0" if t < 0.72 else "#3a2a20", "head", 0.004, both=True)
    s.coat = 0.3
    s.chain([(0, 0.5, -0.13), (0, 0.4, -0.22), (0, 0.28, -0.24)], [0.024, 0.017, 0.014], hide, ["tail.1", "tail.2"], 0.015)
    s.coat = 1
    s.egg((0, 0.23, -0.24), (0.032, 0.055, 0.032), dark, "tail.3", 0.015)
    return c


def dip():
    """A bear who fishes: a cable jumper under green waders, a bucket hat with flies in the band, great soft paws."""
    c = standing([((0.07, 0.975, 0.127), 0.026, 16, "#efe6d8", "#1c0f08")], 9500, h=0.42, s=0.765, w=0.23, l=0.12, head=0.82, more={
        "jaw": ("head", (0, 0.89, 0.09)), "ear.L": ("head", (0.11, 1.07, -0.01)), "ear.R": ("head", (-0.11, 1.07, -0.01)), "tail.1": ("root", (0, 0.47, -0.16))})
    s = c.solid
    fur, light, knit, green, strap = "#70482c", "#d0a676", "#e9dcc2", "#3d7a57", "#2a5a3f"
    trousers(c, green, strap, 1.3, wide=1.3)
    s.coat = 0
    s.egg((0, 0.57, 0.02), (0.215, 0.145, 0.19), green, "body", 0.05)
    s.egg((0, 0.71, -0.005), (0.21, 0.125, 0.155), knit, "body", 0.02)
    s.egg((0, 0.66, 0.13), (0.115, 0.085, 0.05), green, "body", 0.012)
    s.egg((0, 0.655, 0.172), (0.055, 0.04, 0.016), strap, "body", 0.005)
    s.chain([(0.09, 0.73, 0.145), (0.12, 0.81, 0.07), (0.1, 0.8, -0.07), (0.05, 0.68, -0.15)], [0.02, 0.02, 0.02, 0.02], strap, "body", 0.005, both=True)
    s.egg((0.09, 0.725, 0.157), 0.014, "#e2b04a", "body", 0.003, both=True)
    # Cables down the jumper's sleeves.
    a, b, d = (c.w, c.s, 0), (c.w + 0.085, c.s - 0.155, 0.005), (c.w + 0.115, c.s - 0.29, 0.055)
    s.cone(a, b, 0.09, 0.078, knit, "arm.L", 0.03, both=True)
    s.cone(b, d, 0.075, 0.064, knit, "fore.L", 0.012, both=True)
    for k in range(7):
        t = k / 6
        p = [a[i] + (b[i] - a[i]) * t for i in range(3)]
        s.egg((p[0] + 0.012, p[1], p[2] + 0.082 - 0.01 * t), (0.017, 0.015, 0.012), "#d9c9a8", "arm.L", 0.004, both=True)
    s.egg((c.w + 0.11, c.s - 0.268, 0.047), (0.071, 0.024, 0.071), "#d9c9a8", "fore.L", 0.005, rot=(-20, 0, 10), both=True)
    hand(c, d, fur, "#1e1510", 1.45, 0.8)
    pads(c, fur, "#1e1510", 0.8)
    for k in range(16):
        t = k / 16 * math.tau
        s.egg((math.sin(t) * 0.115, 0.812, math.cos(t) * 0.108), (0.036, 0.028, 0.03), knit, "body", 0.01)
    s.coat = 1
    s.cone((0, 0.81, 0), (0, 0.89, 0.01), 0.11, 0.115, fur, "head", 0.03)
    s.egg((0, 0.97, 0.0), (0.152, 0.13, 0.138), fur, "head", 0.04)
    s.egg((0.1, 0.9, 0.03), (0.07, 0.065, 0.075), fur, "head", 0.03, both=True)
    s.coat = 0.4
    s.egg((0, 0.922, 0.135), (0.072, 0.056, 0.068), light, "head", 0.025)
    s.egg((0, 0.882, 0.12), (0.045, 0.02, 0.058), light, "jaw", 0.012)
    s.coat = 0
    s.egg((0, 0.953, 0.196), (0.031, 0.021, 0.018), "#120c0a", "head", 0.006)
    s.cone((0, 0.935, 0.2), (0, 0.905, 0.196), 0.004, 0.004, "#2a1812", "head", 0.002)
    s.egg((0, 0.897, 0.188), (0.045, 0.004, 0.03), "#4a1d18", "jaw", 0.003, cut=True)
    s.coat = 0.9
    s.egg((0.122, 1.075, -0.015), (0.045, 0.047, 0.026), fur, "ear.L", 0.014, both=True)
    s.coat = 0.2
    s.egg((0.125, 1.075, 0.01), (0.026, 0.028, 0.012), light, "ear.L", 0.005, both=True)
    s.egg((0.07, 1.013, 0.122), (0.03, 0.011, 0.012), "#4a2c18", "head", 0.006, both=True)
    # The hat, a little back on his head.
    s.coat = 0
    s.cone((0, 1.055, -0.015), (0, 1.13, -0.035), 0.128, 0.095, "#c9b083", "head", 0.008)
    s.egg((0, 1.055, -0.01), (0.19, 0.014, 0.18), "#c9b083", "head", 0.012, rot=(-8, 0, 0))
    s.egg((0, 1.077, -0.017), (0.137, 0.017, 0.134), "#7a4a2a", "head", 0.004, rot=(-8, 0, 0))
    for x, col in ((-0.07, "#ff5a4a"), (-0.03, "#4ad8ff"), (0.05, "#ffd24a")):
        s.cone((x, 1.08, 0.115), (x + 0.012, 1.115, 0.122), 0.0085, 0.002, col, "head", 0.002, glow=0.1)
    s.coat = 1
    s.egg((0, 0.47, -0.17), 0.05, fur, "tail.1", 0.015)
    return c


def slip():
    """A unicorn, late for the party: pearl hide, a mane of pink and violet, a wound horn that glows, a lilac bomber and silver hooves."""
    c = standing([((0.085, 1.045, 0.107), 0.031, 38, "#f6ecff", "#3b1466")], 10000, h=0.46, s=0.785, w=0.175, l=0.095, head=0.86, more={
        "jaw": ("head", (0, 0.98, 0.15)), "ear.L": ("head", (0.06, 1.12, 0)), "ear.R": ("head", (-0.06, 1.12, 0)),
        "mane.1": ("head", (0, 1.05, -0.08)), "mane.2": ("mane.1", (0, 0.94, -0.13)), "mane.3": ("mane.2", (0, 0.82, -0.16)),
        "tail.1": ("root", (0, 0.52, -0.11)), "tail.2": ("tail.1", (0, 0.47, -0.22)), "tail.3": ("tail.2", (0, 0.35, -0.27)), "tail.4": ("tail.3", (0, 0.22, -0.27))})
    s = c.solid
    pearl, muzzle, lilac, rib, pink, violet, gold = "#f4eefc", "#e8cfe6", "#b78cf2", "#7a4fd0", "#ff7fd0", "#8f6bff", "#ffe08a"
    trousers(c, "#efeaf8", "#d9d0ec", 0.92, "#7a4fd0", gold)
    d = top(c, lilac, cuff=rib)
    hand(c, d, pearl, None, 0.95, 0.15)
    hooves(c, "#ffffff", "#aeb6cc", False)
    s.egg((0, 0.545, 0), (0.158, 0.026, 0.13), rib, "body", 0.006)
    s.cone((0, 0.53, 0.13), (0, 0.755, 0.115), 0.007, 0.007, gold, "body", 0.003)
    for k in range(15):
        t = k / 15 * math.tau
        s.egg((math.sin(t) * 0.09, 0.808, math.cos(t) * 0.086), (0.03, 0.02, 0.026), rib, "body", 0.008)
    # A long arched neck and a fine long face.
    s.coat = 0.2
    s.cone((0, 0.79, -0.015), (0, 0.98, -0.01), 0.082, 0.07, pearl, "head", 0.03)
    s.egg((0, 1.055, 0.01), (0.09, 0.09, 0.1), pearl, "head", 0.035)
    s.egg((0.05, 1.0, 0.04), (0.045, 0.06, 0.06), pearl, "head", 0.025, both=True)
    s.cone((0, 1.03, 0.09), (0, 0.985, 0.2), 0.064, 0.046, pearl, "head", 0.03)
    s.coat = 0
    s.egg((0, 0.972, 0.222), (0.049, 0.042, 0.04), muzzle, "head", 0.016)
    s.egg((0, 0.942, 0.19), (0.034, 0.018, 0.045), muzzle, "jaw", 0.01)
    s.egg((0.024, 0.985, 0.258), (0.0095, 0.011, 0.012), "#6a4a78", "head", 0.003, cut=True, both=True)
    s.egg((0, 0.951, 0.247), (0.03, 0.004, 0.026), "#8a5a86", "jaw", 0.003, cut=True)
    s.egg((0.062, 0.985, 0.125), (0.018, 0.012, 0.02), "#ffb6dc", "head", 0.008, both=True)
    lashes(c, 0.09, 1.064, 0.105, "#4a2a78")
    s.coat = 0.2
    s.chain([(0.055, 1.12, 0.005), (0.08, 1.185, 0.0), (0.075, 1.235, 0.01)], [0.024, 0.026, 0.005], pearl, "ear.L", 0.01, both=True)
    s.coat = 0
    for k in range(24):
        t = k / 23
        y, z = 1.125 + 0.2 * t, 0.075 + 0.085 * t
        s.egg((math.sin(k * 0.9) * 0.006 * (1 - t), y, z + math.cos(k * 0.9) * 0.006 * (1 - t)), (0.026 * (1 - 0.86 * t), 0.0095, 0.026 * (1 - 0.86 * t)), gold if k % 3 else "#fff6d0", "head", 0.004, rot=(22, 0, 14), glow=0.75)
    # Locks of mane: a forelock over one eye, and long ones down the back.
    s.coat = 0.55
    for k, (x, tint) in enumerate(((0.045, pink), (0.0, violet), (-0.045, pink), (0.022, "#ffb3e6"), (-0.022, "#c5a3ff"))):
        s.chain([(x * 0.5, 1.135 - 0.01 * k, -0.02), (x, 1.07, -0.11), (x * 1.6, 0.93, -0.155), (x * 1.9, 0.8, -0.16), (x * 2.4, 0.7, -0.19 - 0.01 * k)], [0.032, 0.04, 0.038, 0.03, 0.006],
                tint, ["mane.1", "mane.2", "mane.3"], 0.01)
    s.chain([(0.0, 1.14, 0.03), (-0.045, 1.13, 0.09), (-0.078, 1.075, 0.115), (-0.095, 1.02, 0.1)], [0.026, 0.028, 0.022, 0.005], pink, "head", 0.01)
    s.chain([(0.0, 1.14, 0.03), (0.035, 1.13, 0.085), (0.048, 1.1, 0.108)], [0.02, 0.02, 0.005], violet, "head", 0.01)
    for x, tint in ((0, violet), (0.035, pink), (-0.035, pink), (0.0, "#ffb3e6")):
        s.chain([(0, 0.52, -0.1), (x, 0.49, -0.22), (x * 1.3, 0.36, -0.28), (x * 1.5, 0.22, -0.27), (x, 0.13, -0.22)], [0.026, 0.036, 0.042, 0.034, 0.006], tint, ["tail.1", "tail.2", "tail.3", "tail.4"], 0.01)
    return c


def omen():
    """The wizard: a lean old man in a star-hemmed robe, a beard to his belt, a hat bent at the tip and a staff with a lit stone."""
    c = standing([((0.038, 0.968, 0.092), 0.0165, 12, "#f6f0e6", "#241026")], 10500, h=0.47, s=0.79, w=0.165, l=0.08, head=0.85, more={
        "beard": ("head", (0, 0.92, 0.085)), "staff": ("fore.R", (-0.28, 0.5, 0.055)), "hat": ("head", (0, 1.09, -0.01)), "hem.L": ("root", (0.1, 0.36, 0)), "hem.R": ("root", (-0.1, 0.36, 0))})
    s = c.solid
    skin, deep, robe, inner, trim, beard, hat = "#8d5836", "#6d4026", "#5a38b8", "#2f1c70", "#ffd166", "#f2eee8", "#4a2c9e"
    s.cone((c.l, 0.47, 0), (c.l + 0.008, 0.263, 0.018), 0.07, 0.056, inner, "leg.L", 0.03, both=True)
    s.cone((c.l + 0.008, 0.263, 0.018), (c.l + 0.01, 0.12, 0), 0.054, 0.05, inner, "shin.L", 0.015, both=True)
    s.egg((c.l + 0.01, 0.05, 0.02), (0.052, 0.05, 0.085), "#6b3a1e", "foot.L", 0.015, both=True)
    s.chain([(c.l + 0.01, 0.04, 0.08), (c.l + 0.012, 0.045, 0.135), (c.l + 0.014, 0.09, 0.15)], [0.036, 0.02, 0.007], "#6b3a1e", "foot.L", 0.012, both=True)
    # The robe: a belted chest and a skirt of folds that open at the front.
    s.egg((0, 0.6, 0), (0.145, 0.12, 0.112), robe, "body", 0.04)
    s.egg((0, 0.725, 0), (0.165, 0.11, 0.112), robe, "body", 0.05)
    for k in range(18):
        a = (k + 0.5) / 18 * math.tau
        if math.cos(a) > 0.955:
            continue
        x, z = math.sin(a), math.cos(a)
        bone = "root" if abs(x) < 0.35 else ("hem.L" if x > 0 else "hem.R")
        r = 0.034 + 0.006 * (k % 2)
        s.cone((x * 0.115, 0.56, z * 0.088), (x * 0.2, 0.2, z * 0.17), r, r * 1.12, robe, bone, 0.012)
        s.egg((x * 0.203, 0.185, z * 0.173), (0.042, 0.016, 0.042), trim, bone, 0.008)
    s.egg((0, 0.545, 0), (0.142, 0.023, 0.11), "#3a2012", "body", 0.005)
    s.egg((0, 0.545, 0.108), (0.026, 0.024, 0.011), trim, "body", 0.003, glow=0.1)
    s.cone((0.045, 0.82, 0.095), (0.008, 0.57, 0.12), 0.013, 0.012, trim, "body", 0.004, both=True)
    s.cone((0.1, 0.54, 0.07), (0.115, 0.46, 0.085), 0.024, 0.034, "#7a4a28", "body", 0.008)
    a, b, d = (c.w, c.s, 0), (c.w + 0.085, c.s - 0.155, 0.005), (c.w + 0.115, c.s - 0.29, 0.055)
    s.cone(a, b, 0.06, 0.056, robe, "arm.L", 0.03, both=True)
    s.cone(b, (d[0] - 0.004, d[1] + 0.03, d[2] - 0.012), 0.056, 0.075, robe, "fore.L", 0.012, both=True)
    s.egg((d[0] - 0.003, d[1] + 0.012, d[2] - 0.004), (0.079, 0.015, 0.079), trim, "fore.L", 0.005, rot=(-22, 0, 12), both=True)
    s.cone((d[0], d[1] + 0.03, d[2] - 0.01), d, 0.032, 0.029, skin, "fore.L", 0.006, both=True)
    hand(c, d, skin, None, 0.85, 0)
    s.egg((0, 0.815, 0), (0.088, 0.03, 0.08), inner, "body", 0.012)
    s.cone((0, 0.8, 0), (0, 0.9, 0.012), 0.044, 0.046, skin, "head", 0.015)
    s.egg((0, 0.98, 0.0), (0.09, 0.108, 0.1), skin, "head", 0.03)
    s.egg((0, 0.915, 0.035), (0.06, 0.045, 0.055), skin, "head", 0.025)
    s.egg((0.052, 0.945, 0.066), (0.024, 0.017, 0.022), skin, "head", 0.014, both=True)
    s.egg((0, 0.995, 0.083), (0.05, 0.012, 0.016), skin, "head", 0.012)
    s.cone((0, 0.985, 0.093), (0, 0.948, 0.122), 0.013, 0.019, skin, "head", 0.01)
    s.egg((0.015, 0.944, 0.11), (0.011, 0.01, 0.011), deep, "head", 0.006, both=True)
    s.egg((0.093, 0.968, 0.0), (0.013, 0.026, 0.019), skin, "head", 0.008, both=True)
    s.coat = 0.5
    s.chain([(0.018, 1.0, 0.102), (0.042, 1.006, 0.094), (0.068, 0.992, 0.076)], [0.0085, 0.01, 0.005], beard, "head", 0.004, both=True, steps=3)
    s.chain([(0.006, 0.932, 0.118), (0.036, 0.92, 0.11), (0.068, 0.895, 0.092)], [0.013, 0.014, 0.005], beard, "head", 0.006, both=True, steps=3)
    s.egg((0.062, 0.92, 0.035), (0.028, 0.05, 0.045), beard, "beard", 0.014, both=True)
    for x, long, r in ((0, 0.34, 0.036), (0.03, 0.31, 0.032), (-0.03, 0.31, 0.032), (0.055, 0.22, 0.027), (-0.055, 0.22, 0.027)):
        s.chain([(x, 0.9, 0.075), (x * 1.1, 0.9 - long * 0.45, 0.122), (x * 0.6 + 0.008, 0.9 - long, 0.142)], [r, r * 0.92, 0.006], beard, "beard", 0.012)
    s.chain([(0.075, 1.0, -0.03), (0.09, 0.9, -0.05), (0.075, 0.8, -0.075)], [0.028, 0.032, 0.008], beard, "head", 0.014, both=True)
    s.egg((0, 0.95, -0.075), (0.075, 0.1, 0.04), beard, "head", 0.02)
    s.coat = 0
    s.egg((0, 1.055, -0.005), (0.205, 0.013, 0.195), hat, "head", 0.012, rot=(-5, 0, 0))
    s.chain([(0, 1.05, -0.005), (0, 1.16, -0.015), (0.01, 1.27, -0.045), (0.04, 1.345, -0.1), (0.085, 1.35, -0.15)], [0.112, 0.085, 0.052, 0.03, 0.007], hat, ["head", "hat", "hat"], 0.012)
    s.egg((0, 1.085, -0.008), (0.113, 0.018, 0.112), trim, "head", 0.004, rot=(-5, 0, 0), glow=0.1)
    s.egg((0, 1.09, 0.108), (0.021, 0.021, 0.008), "#7be8ff", "head", 0.003, glow=0.8)
    for x, y, z in ((0.04, 1.17, 0.062), (-0.05, 1.145, 0.063), (0.0, 1.235, 0.028)):
        s.egg((x, y, z), 0.0085, "#ffe9a8", "hat", 0.002, glow=0.7)
    # The staff.
    x, z = -d[0] - 0.004, d[2] + 0.028
    s.chain([(x, 0.03, z), (x - 0.006, 0.5, z), (x + 0.004, 0.95, z), (x, 1.12, z)], [0.013, 0.015, 0.014, 0.017], "#7a4c2a", "staff", 0.004)
    for k in range(3):
        a = k / 3 * math.tau
        s.chain([(x, 1.11, z), (x + math.sin(a) * 0.045, 1.165, z + math.cos(a) * 0.045), (x + math.sin(a) * 0.028, 1.235, z + math.cos(a) * 0.028)], [0.012, 0.01, 0.004], "#7a4c2a", "staff", 0.005, steps=4)
    s.egg((x, 1.18, z), (0.029, 0.038, 0.029), "#8af4ff", "staff", 0.002, glow=1)
    return c


def bit():
    """Bit, the robot with questions: a round white shell, a screen for a face, black ball joints and mint lights."""
    c = standing([((0.052, 0.905, 0.126), 0.028, 8, "#7bffe0", "#08171a")], 9000, h=0.4, s=0.69, w=0.17, l=0.09, head=0.755, more={"ear.L": ("head", (0.13, 0.9, 0)), "ear.R": ("head", (-0.13, 0.9, 0)), "tuft": ("head", (0, 1.02, 0))})
    s = c.solid
    shell, shade, joint, mint, panel, orange = "#eef2f6", "#b9c6d4", "#22272f", "#5bffd6", "#0a1216", "#ff9a3c"
    s.egg((0, 0.41, 0), (0.115, 0.055, 0.095), shade, "root", 0.012)
    s.egg((0, 0.475, 0), (0.08, 0.04, 0.07), joint, "body", 0.006)
    s.egg((0, 0.61, 0), (0.158, 0.13, 0.128), shell, "body", 0.02)
    s.egg((0, 0.61, 0), (0.161, 0.0075, 0.131), shade, "body", 0.002)
    s.egg((0, 0.655, 0.12), (0.042, 0.042, 0.014), panel, "body", 0.003)
    s.egg((0, 0.655, 0.13), (0.026, 0.026, 0.011), mint, "body", 0.002, glow=1)
    for k in range(3):
        s.egg((-0.03 + 0.03 * k, 0.555, 0.121), 0.0085, (mint, orange, "#6ab0ff")[k], "body", 0.002, glow=0.7)
    s.cone((0, 0.72, 0), (0, 0.79, 0), 0.036, 0.036, joint, "head", 0.006)
    s.egg((0, 0.905, 0), (0.158, 0.125, 0.13), shell, "head", 0.02)
    s.egg((0, 0.9, 0.082), (0.118, 0.082, 0.056), panel, "head", 0.004)
    s.egg((0, 0.86, 0.134), (0.028, 0.005, 0.006), mint, "head", 0.001, glow=1)
    s.egg((0.155, 0.905, 0), (0.02, 0.05, 0.05), shade, "ear.L", 0.004, both=True)
    s.egg((0.172, 0.905, 0), (0.01, 0.026, 0.026), mint, "ear.L", 0.002, both=True, glow=0.9)
    s.chain([(0, 1.02, 0), (0.0, 1.07, 0), (0.015, 1.12, 0)], [0.012, 0.0075, 0.006], joint, "tuft", 0.004)
    s.egg((0.016, 1.13, 0), 0.02, orange, "tuft", 0.002, glow=0.9)
    a, b, d = (c.w, c.s, 0), (c.w + 0.085, c.s - 0.155, 0.005), (c.w + 0.115, c.s - 0.29, 0.055)
    mix = lambda p, q, t: [p[i] + (q[i] - p[i]) * t for i in range(3)]
    s.egg(a, 0.046, joint, "arm.L", 0.004, both=True)
    s.cone(mix(a, b, 0.3), mix(a, b, 0.72), 0.043, 0.037, shell, "arm.L", 0.004, both=True)
    s.egg(b, 0.035, joint, "fore.L", 0.004, both=True)
    s.cone(mix(b, d, 0.3), mix(b, d, 0.85), 0.037, 0.044, shell, "fore.L", 0.004, both=True)
    s.egg(mix(b, d, 0.86), (0.046, 0.0075, 0.046), mint, "fore.L", 0.002, rot=(-22, 0, 12), both=True, glow=0.7)
    s.egg(d, 0.028, joint, "fore.L", 0.004, both=True)
    hand(c, d, joint, shade, 0.9, 0)
    h, k, f = (c.l, 0.4, 0), (c.l + 0.008, 0.224, 0.018), (c.l + 0.01, 0.075, -0.004)
    s.egg(h, 0.047, joint, "leg.L", 0.004, both=True)
    s.cone(mix(h, k, 0.28), mix(h, k, 0.74), 0.048, 0.041, shell, "leg.L", 0.004, both=True)
    s.egg(k, 0.037, joint, "shin.L", 0.004, both=True)
    s.cone(mix(k, f, 0.3), mix(k, f, 0.86), 0.042, 0.054, shell, "shin.L", 0.004, both=True)
    s.egg(f, 0.032, joint, "foot.L", 0.004, both=True)
    s.egg((c.l + 0.01, 0.038, 0.032), (0.054, 0.034, 0.088), shell, "foot.L", 0.006, both=True)
    s.egg((c.l + 0.01, 0.014, 0.032), (0.058, 0.014, 0.094), joint, "foot.L", 0.003, both=True)
    return c


def runner():
    """An athlete carved in stone, for the nine statues and for whoever wears one's mask: painted by the page in the stone's own colour."""
    c = standing([((0.045, 0.925, 0.083), 0.012, 14, "#d8d8d8", "#8a8a8a")], 9500, h=0.5, s=0.765, w=0.155, l=0.07, head=0.82)
    s = c.solid
    h, y, w, l = c.h, c.s, c.w, c.l
    stone, cloth = "#ffffff", "#cfcfcf"
    # Trunk: a narrow waist, a broad chest, six squares, blades and a spine.
    s.egg((0, h + 0.01, 0), (0.108, 0.07, 0.085), stone, "root", 0.03)
    s.egg((0.045, h - 0.015, -0.045), (0.058, 0.06, 0.055), stone, "root", 0.02, both=True)
    s.egg((0, h + 0.09, 0), (0.088, 0.09, 0.066), stone, "body", 0.04)
    s.egg((0, y - 0.075, -0.004), (0.13, 0.1, 0.082), stone, "body", 0.045)
    s.egg((0.055, y - 0.05, 0.058), (0.06, 0.042, 0.03), stone, "body", 0.012, rot=(0, 0, 12), both=True)
    for k in range(3):
        s.egg((0.026, h + 0.07 + 0.042 * k, 0.058 + 0.004 * k), (0.026, 0.02, 0.016), stone, "body", 0.007, both=True)
    s.egg((0.098, y - 0.1, -0.02), (0.034, 0.085, 0.05), stone, "body", 0.02, both=True)
    s.egg((0.058, y - 0.02, -0.062), (0.05, 0.06, 0.028), stone, "body", 0.016, both=True)
    s.cone((0.02, y + 0.03, -0.02), (0.13, y + 0.005, -0.008), 0.03, 0.032, stone, "body", 0.025, both=True)
    # Arms: a round shoulder, both sides of the upper arm, a forearm that narrows to the wrist.
    e, r = (w + 0.045, y - 0.155, -0.005), (w + 0.065, y - 0.3, 0.045)
    s.egg((w, y - 0.012, 0), (0.05, 0.052, 0.052), stone, "arm.L", 0.022, both=True)
    s.cone((w, y - 0.02, 0), e, 0.038, 0.031, stone, "arm.L", 0.02, both=True)
    s.egg((w + 0.022, y - 0.08, 0.018), (0.031, 0.052, 0.027), stone, "arm.L", 0.014, both=True)
    s.egg((w + 0.022, y - 0.085, -0.02), (0.032, 0.056, 0.026), stone, "arm.L", 0.014, both=True)
    s.cone(e, r, 0.031, 0.021, stone, "fore.L", 0.014, both=True)
    s.egg((w + 0.054, y - 0.195, 0.008), (0.033, 0.045, 0.032), stone, "fore.L", 0.014, both=True)
    hand(c, r, stone, size=0.72, fur=0)
    # Legs: thighs in three, a knee, a calf in two, an ankle, bare feet with toes.
    k, a = (l + 0.008, h * 0.56, 0.018), (l + 0.01, 0.075, -0.004)
    s.cone((l, h - 0.01, 0), k, 0.07, 0.042, stone, "leg.L", 0.03, both=True)
    s.egg((l + 0.018, h - 0.11, 0.03), (0.04, 0.09, 0.036), stone, "leg.L", 0.018, both=True)
    s.egg((l - 0.02, h - 0.155, 0.032), (0.026, 0.05, 0.026), stone, "leg.L", 0.012, both=True)
    s.egg((l, h - 0.11, -0.036), (0.045, 0.09, 0.034), stone, "leg.L", 0.018, both=True)
    s.egg((k[0], k[1], k[2] + 0.024), (0.026, 0.028, 0.018), stone, "shin.L", 0.01, both=True)
    s.cone(k, a, 0.04, 0.023, stone, "shin.L", 0.016, both=True)
    s.egg((l + 0.022, h * 0.42, -0.012), (0.026, 0.06, 0.034), stone, "shin.L", 0.012, both=True)
    s.egg((l - 0.008, h * 0.41, -0.012), (0.026, 0.066, 0.034), stone, "shin.L", 0.012, both=True)
    s.egg((a[0], 0.04, -0.018), (0.027, 0.034, 0.032), stone, "foot.L", 0.014, both=True)
    s.egg((a[0] + 0.002, 0.03, 0.045), (0.034, 0.026, 0.066), stone, "foot.L", 0.018, both=True)
    for t in range(5):
        s.egg((a[0] - 0.024 + 0.0125 * t, 0.015, 0.108 - 0.004 * t * (t > 1)), (0.0085 - 0.0006 * t, 0.012, 0.017), stone, "foot.L", 0.004, both=True)
    # Shorts, cut in the same stone, with a hem and folds.
    s.cone((l + 0.004, h - 0.0, 0), (l + 0.012, h - 0.12, 0.006), 0.078, 0.076, cloth, "leg.L", 0.02, both=True)
    s.egg((0, h + 0.035, 0), (0.114, 0.036, 0.089), cloth, "root", 0.012)
    s.egg((l + 0.012, h - 0.125, 0.006), (0.08, 0.009, 0.08), cloth, "leg.L", 0.004, rot=(0, 0, 4), both=True)
    s.egg((0, h + 0.066, 0), (0.106, 0.01, 0.083), cloth, "body", 0.003)
    # Neck and head: a jaw, ears, brows, a nose, a mouth, and hair cropped close in small curls.
    s.cone((0, 0.775, -0.012), (0, 0.86, 0.002), 0.047, 0.042, stone, "body", 0.022)
    s.egg((0, 0.935, 0.004), (0.074, 0.086, 0.086), stone, "head", 0.02)
    s.egg((0, 0.892, 0.032), (0.05, 0.04, 0.05), stone, "head", 0.022)
    s.egg((0.075, 0.92, -0.004), (0.01, 0.022, 0.016), stone, "head", 0.006, both=True)
    s.cone((0.016, 0.945, 0.088), (0.052, 0.944, 0.076), 0.0085, 0.006, stone, "head", 0.007, both=True)
    s.cone((0, 0.94, 0.088), (0, 0.912, 0.103), 0.009, 0.0135, stone, "head", 0.008)
    s.cone((-0.019, 0.884, 0.083), (0.019, 0.884, 0.083), 0.0075, 0.0075, stone, "head", 0.005)
    for t in range(70):
        v = 1 - (t + 0.5) / 70 * 0.92
        turn = t * 2.399963
        out = math.sqrt(max(0.0, 1 - v * v))
        x, z = math.cos(turn) * out, math.sin(turn) * out
        if z > 0.55 and v < 0.55:
            continue
        s.egg((x * 0.076, 0.938 + v * 0.088, 0.002 + z * 0.088), 0.0135, cloth, "head", 0.004)
    return c


def coated(make, coats):
    """A hero of Floe Run's with a coat on whatever is painted in one of these colours."""
    def made():
        c = make()
        for shape in c.solid.shapes:
            shape["fur"] = coats.get(shape["paint"], 0.0)
        return c
    return made


cast = {
    "bit": bit, "chip": chip, "dip": dip,
    "hrimm": coated(floe.hrimm, {"#f4faff": 1.0}),
    "lumen": coated(floe.lumen, {"#d9f6ff": 0.5}),
    "mint": mint, "nib": floe.nib, "omen": omen, "rally": rally, "runner": runner, "slip": slip,
    "volt": coated(floe.volt, {"#6a2ff0": 0.8, "#9a4bff": 0.8}),
}
