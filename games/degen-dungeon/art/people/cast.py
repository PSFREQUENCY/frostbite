"""Who Nakasato's townspeople are (Degen Dungeon, after the 3D people kit's cast): Ama, Kojo, Rosa and Dayo.

age       shares of baby / child / young / old (young is about 25; between child and young lies a teenager)
race      shares of MakeHuman's three sets of bones: real people are mixtures, and so should these be
features  published targets and how much of each: `python3 names.py nose` lists them; a `*` is both sides of the face
height    metres; `head` makes the head that much larger than life (1.05 reads well on a small screen, 1.15 is a storybook child)
tone      the colours of the skin (see skin.py): lit and shaded, the two lips, the palm, the brows and how thick they are, how rosy the cheeks
paint     lids, kohl, beard (a colour), parting, gold ("chevrons" or "stars"): leave out what they do not have
wears     what they have on: a `cut` ("shirt" or "gown"), how it fits, its colours and trims
"""

PEOPLE = {
    # NAKASATO'S TOWNSPEOPLE (Degen Dungeon). Ama, about thirty-five: a wide warm face, full cheeks, eyes that crease before the mouth does;
    # she stands with her weight on one hip and her hands busy. A shopkeeper's apron colours over a shirt and wide trousers.
    "ama": {
        "accents": ("#ff5d9e", "#38e8ff"),
        "age": {"young": 0.85, "old": 0.15},
        "features": {
            "cheek/*-cheek-volume-incr": 0.45,
            "cheek/*-cheek-bones-incr": 0.35,
            "chin/chin-prominent-decr": 0.15,
            "eyes/*-eye-scale-incr": 0.7,
            "eyes/*-eye-trans-out": 0.5,
            "eyes/*-eye-corner2-up": 0.25,
            "head/head-round": 0.35,
            "mouth/mouth-angles-up": 0.45,
            "mouth/mouth-scale-horiz-incr": 0.4,
            "mouth/mouth-lowerlip-volume-incr": 0.5,
            "mouth/mouth-upperlip-volume-incr": 0.4,
            "neck/neck-scale-vert-decr": 0.25,
            "nose/nose-width2-incr": 0.35,
            "nose/nose-point-width-incr": 0.25,
        },
        "head": 1.05,
        "height": 1.66,
        "muscle": {"average": 0.9, "max": 0.1},
        "nails": "#d9467a",
        "paint": {"lids": "#5a3324"},
        "race": {"african": 0.82, "asian": 0.03, "caucasian": 0.15},
        "sex": "female",
        "tone": {"base": "#6e4127", "brow": 0.9, "brows": "#140a06", "deep": "#3e2114", "lip": "#5c3022", "lower": "#7d4436", "palm": "#b98466", "warm": 0.9},
        "wears": {
            "cloth": ("#ff5d9e", "#c2386f"),
            "cut": "shirt",
            "fit": {"loose": 0.07, "leg": 0.02, "room": 0.014},
            "rib": "#a52d5c",
            "shoes": ("sneaker", "#1f2a44", "#f2efe8", "#38e8ff"),
            "sock": "#f2ede2",
            "tile": 0.09,
            "trims": ("neck rib", "pocket", "hem rib"),
        },
        "weight": {"average": 0.6, "max": 0.4},
    },
    # Kojo, near fifty: broad and planted, a square jaw under a short dark beard, heavy brows that lift easily; he stands square with his
    # arms loose and ready, and laughs with his whole chest. A work shirt, work trousers and a jacket for the night streets.
    "kojo": {
        "accents": ("#ffd166", "#2f6fb5"),
        "age": {"young": 0.6, "old": 0.4},
        "features": {
            "chin/chin-width-incr": 0.45,
            "chin/chin-bones-incr": 0.35,
            "head/head-square": 0.45,
            "eyebrows/eyebrows-trans-down": 0.2,
            "eyes/*-eye-scale-incr": 0.55,
            "eyes/*-eye-trans-out": 0.45,
            "mouth/mouth-angles-up": 0.25,
            "mouth/mouth-scale-horiz-incr": 0.4,
            "mouth/mouth-lowerlip-volume-incr": 0.4,
            "neck/neck-scale-horiz-incr": 0.2,
            "nose/nose-width2-incr": 0.3,
            "nose/nose-scale-vert-incr": 0.15,
            "torso/measure-shoulder-dist-incr": 0.25,
        },
        "head": 1.03,
        "height": 1.84,
        "muscle": {"average": 0.5, "max": 0.5},
        "paint": {"beard": "#16100c"},
        "race": {"african": 0.9, "asian": 0.02, "caucasian": 0.08},
        "sex": "male",
        "tone": {"base": "#4f2f1e", "brow": 1.1, "brows": "#0e0806", "deep": "#2a170e", "lip": "#45281d", "lower": "#5a3427", "palm": "#a2725a", "warm": 0.5},
        "wears": {
            "cloth": ("#2f6fb5", "#244f86"),
            "cut": "shirt",
            "fit": {"loose": 0.05, "leg": 0.016, "room": 0.01},
            "jacket": "#1c2236",
            "rib": "#243d66",
            "shoes": ("boot", "#3b2a1e", "#1a120d", "#b8965e"),
            "sock": "#2d2b29",
            "tile": 0.09,
            "trims": ("neck rib", "neck buttons", "hem rib"),
        },
        "weight": {"average": 0.7, "max": 0.3},
    },
    # Rosa, past sixty: small and quick, laugh lines and bright eyes, a pointed chin; she tilts her head when she listens and is always
    # on her way somewhere. A teal cardigan over wide trousers, flat shoes.
    "rosa": {
        "accents": ("#3fd0c9", "#ffd166"),
        "age": {"young": 0.1, "old": 0.9},
        "features": {
            "cheek/*-cheek-bones-incr": 0.45,
            "chin/chin-triangle": 0.4,
            "eyes/*-eye-scale-incr": 0.75,
            "eyes/*-eye-trans-out": 0.55,
            "eyes/*-eye-corner2-up": 0.3,
            "head/head-oval": 0.3,
            "mouth/mouth-angles-up": 0.4,
            "mouth/mouth-cupidsbow-incr": 0.3,
            "neck/neck-scale-vert-decr": 0.25,
            "nose/nose-point-up": 0.2,
            "nose/nose-scale-horiz-decr": 0.1,
        },
        "head": 1.05,
        "height": 1.56,
        "ideal": 0.4,
        "muscle": {"average": 1},
        "nails": "#c94f3a",
        "paint": {"kohl": True, "lids": "#6a4a3a"},
        "race": {"african": 0.35, "asian": 0.15, "caucasian": 0.5},
        "sex": "female",
        "tone": {"base": "#a8714c", "brow": 0.7, "brows": "#5b4a42", "deep": "#6b4229", "lip": "#8e4c3c", "lower": "#a6604f", "palm": "#cf9e7c", "warm": 0.7},
        "wears": {
            "cloth": ("#3fd0c9", "#1f4f5a"),
            "cut": "shirt",
            "fit": {"loose": 0.06, "leg": 0.02, "room": 0.012},
            "rib": "#2a9a94",
            "shoes": ("flat", "#2a6f6b", "#1c3b39", "#ffd166"),
            "sock": "#e8e2d6",
            "tile": 0.09,
            "trims": ("neck rib", "neck buttons", "hem rib"),
        },
        "weight": {"average": 0.8, "max": 0.2},
    },
    # Dayo, about twenty-two: lean and long-limbed, a narrow face with a quick grin that starts on the left, eyebrows that do the talking;
    # he walks loose and light. A hoodie and joggers in the city's neon.
    "dayo": {
        "accents": ("#56f5a6", "#c9b6ff"),
        "age": {"young": 1},
        "features": {
            "cheek/*-cheek-bones-incr": 0.4,
            "chin/chin-prominent-incr": 0.25,
            "eyes/*-eye-scale-incr": 0.6,
            "eyes/*-eye-trans-out": 0.5,
            "head/head-oval": 0.35,
            "head/head-fat-decr": 0.2,
            "mouth/mouth-angles-up": 0.3,
            "mouth/mouth-scale-horiz-incr": 0.3,
            "neck/neck-scale-vert-decr": 0.15,
            "nose/nose-width2-incr": 0.15,
        },
        "head": 1.04,
        "height": 1.79,
        "muscle": {"average": 0.7, "max": 0.3},
        "race": {"african": 0.7, "asian": 0.1, "caucasian": 0.2},
        "sex": "male",
        "tone": {"base": "#7a4b2e", "brow": 0.95, "brows": "#120a07", "deep": "#462817", "lip": "#5e3626", "lower": "#7a4636", "palm": "#bd8a68", "warm": 0.7},
        "wears": {
            "cloth": ("#56f5a6", "#2fa874"),
            "cut": "shirt",
            "fit": {"ankle": 0.007, "bend": 1.1, "dip": 0.016, "drop": 0.013, "leg": 0.018, "loose": 0.08, "low": 0.95, "room": 0.016},
            "rib": "#2a8f63",
            "shoes": ("sneaker", "#c9b6ff", "#f2efe8", "#ffffff"),
            "sock": "#f2ede2",
            "tile": 0.09,
            "trims": ("hood", "pocket", "hem rib", "ankle rib"),
        },
        "weight": {"average": 1},
    },
}

# How a face is held when nothing is asked of it: kind, awake, the lips just touching. A person may have a `rest` of their own.
AT_REST = {"eye-*-opened-up": 0.1, "mouth-corner-puller": 0.2, "mouth-parling": 0.05}

# What each feeling does to a face (the published expression units, and how much of each; `@left` keeps a unit to one side of the face, for
# no living face moves both halves alike). `ah`, `ee` and `oo` are the shapes a mouth makes as it talks.
LOOKS = {
    "blink": {"eye-*-closure": 1.0},
    "wide": {"eye-*-opened-up": 0.5, "eyebrows-*-up": 0.35},
    "smile": {"mouth-corner-puller": 0.5, "mouth-retraction": 0.14, "eye-*-slit": 0.12, "mouth-corner-puller@left": 0.1},
    "grin": {
        "mouth-corner-puller": 0.27,
        "mouth-retraction": 0.3,
        "mouth-upward-retraction": 0.46,
        "mouth-part-later": 0.12,
        "eye-*-slit": 0.14,
        "eyebrows-*-extern-up": 0.12,
    },
    "smirk": {"mouth-corner-puller@left": 0.85, "mouth-retraction@left": 0.3, "eyebrows-left-extern-up": 0.5, "eye-right-slit": 0.12},
    "worry": {"eyebrows-*-inner-up": 0.75, "mouth-depression": 0.35, "mouth-parling": 0.15},
    "open": {"mouth-open": 0.5, "mouth-upward-retraction": 0.12},
    "brows": {"eyebrows-*-up": 0.7},
    "frown": {"eyebrows-*-down": 0.7},
    "ah": {"mouth-open": 0.3, "mouth-parling": 0.1},
    "ee": {"mouth-parling": 0.4, "mouth-retraction": 0.45, "mouth-open": 0.06},
    "oo": {"mouth-pursing": 0.5, "mouth-open": 0.14},
}

# A smile shows the upper teeth and hides the lower: how far each row slides down behind the lips (metres).
TEETH = {"grin": (0.0022, 0.0060), "open": (0.0012, 0.0015), "ee": (0.0012, 0.0040), "ah": (0.0010, 0.0020)}
