"""The features a face or a body can be given: MPFB_DATA=... python3 names.py nose chin (no words lists the groups)."""
import collections, glob, os, re, sys

DATA = os.environ["MPFB_DATA"]
SKIP = ("macrodetails", "expression", "genitals", "_images")
groups = collections.defaultdict(set)
for path in glob.glob(f"{DATA}/targets/*/*.target.gz"):
    group, name = path.split("/")[-2:]
    if group not in SKIP:
        groups[group].add(re.sub(r"^[lr]-", "*-", name[: -len(".target.gz")]))
for group in sys.argv[1:] or sorted(groups):
    names = sorted(groups.get(group, []))
    print(f"{group} ({len(names)})", *([f"  {group}/{name}" for name in names] if sys.argv[1:] else []), sep="\n")
