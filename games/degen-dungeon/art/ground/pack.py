"""Packs the scanned surfaces small for the page: python3 pack.py <folder of scans> <out.json>

The scans are Poly Haven's (CC0, credited in assets/): each a picture of the surface and one of its relief (which way it faces in red and
green, how rough it is in blue), 512 across, as WebP.
"""
import base64
import io
import json
import sys

from PIL import Image

SURFACES = {"asphalt": "asphalt_02", "concrete": "concrete_pavement", "boards": "laminate_floor_02", "plaster": "white_plaster_02"}
room, out = sys.argv[1:]


def webp(picture, quality):
    data = io.BytesIO()
    picture.save(data, "WEBP", quality=quality, method=6)
    return "data:image/webp;base64," + base64.b64encode(data.getvalue()).decode()


packed = {}
for name, scan in SURFACES.items():
    load = lambda kind: Image.open(f"{room}/{scan}_{kind}.jpg").convert("RGB").resize((512, 512), Image.LANCZOS)
    x, y, _ = load("nor").split()
    rough = load("rough").split()[0]
    packed[name] = {"look": webp(load("diff"), 72), "relief": webp(Image.merge("RGB", (x, y, rough)), 74)}
    print(name, len(packed[name]["look"]) // 1024, len(packed[name]["relief"]) // 1024, "KB")
json.dump(packed, open(out, "w"))
