"""Makes the modelled things and packs them, a few at a time side by side: python3 build.py <out.json> [name ...]

With names it makes only those and keeps the rest of the file as it was.
"""
import json
import os
import subprocess
import sys
import tempfile

PARTS = 4


def make(out, names):
    import bpy

    import places
    import rides

    bpy.ops.wm.read_factory_settings(use_empty=True)
    every = {**rides.MAKERS, **places.MAKERS}
    if names == ["?"]:
        json.dump(list(every), open(out, "w"))
        return
    packed = {}
    for name in names:
        one = every[name]().pack()
        one["from"] = one.pop("from_")
        packed[name] = one
    json.dump(packed, open(out, "w"))


def run(out, names):
    return subprocess.Popen([sys.executable, __file__, "--part", out, *names])


if __name__ == "__main__":
    if sys.argv[1] == "--part":
        make(sys.argv[2], sys.argv[3:])
        sys.exit()
    out, names = sys.argv[1], sys.argv[2:]
    with tempfile.TemporaryDirectory() as room:
        packed = json.load(open(out)) if names and os.path.exists(out) else {}
        if not names:
            listing = os.path.join(room, "names.json")
            assert run(listing, ["?"]).wait() == 0
            names = json.load(open(listing))
        files = [os.path.join(room, f"{k}.json") for k in range(PARTS)]
        jobs = [run(file, names[k::PARTS]) for k, file in enumerate(files) if names[k::PARTS]]
        assert all(job.wait() == 0 for job in jobs)
        for file in files[: len(jobs)]:
            packed.update(json.load(open(file)))
    json.dump({name: packed[name] for name in sorted(packed)}, open(out, "w"), separators=(",", ":"))
