"""Who Nakasato's townspeople are (Degen Dungeon, after the 3D people kit's cast): Ama, Kojo, Rosa and Dayo, and
Lucia, Mateo, Priya, Arjun, Freya, Conor, Mei and Kenji.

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
    # Lucia, about twenty-eight, from Seville: an oval face, dark eyes under arched brows, a straight nose and a wide laugh. Long dark waves.
    "lucia": {
        "age": {"young": 1},
        "features": {"head/head-oval": 0.4, "cheek/*-cheek-bones-incr": 0.35, "eyes/*-eye-scale-incr": 0.65, "eyes/*-eye-trans-out": 0.45, "eyes/*-eye-corner2-up": 0.2, "mouth/mouth-angles-up": 0.4, "mouth/mouth-scale-horiz-incr": 0.3, "mouth/mouth-lowerlip-volume-incr": 0.35, "neck/neck-scale-vert-decr": 0.15, "nose/nose-width2-decr": 0.2, "nose/nose-hump-incr": 0.12},
        "head": 1.04,
        "height": 1.66,
        "muscle": {"average": 1},
        "nails": "#b3262e",
        "paint": {"kohl": True, "lids": "#9a6a50"},
        "race": {"african": 0.08, "asian": 0.05, "caucasian": 0.87},
        "sex": "female",
        "tone": {"base": "#c79272", "brow": 0.95, "brows": "#21130c", "deep": "#8f5d44", "lip": "#a8453f", "lower": "#bd5a50", "palm": "#dca98a", "warm": 0.9},
        "wears": {"cloth": ("#c8323c", "#8d2028"), "cut": "shirt", "fit": {"loose": 0.045, "leg": 0.012, "room": 0.01}, "rib": "#8d2028", "shoes": ("flat", "#1f1a1a", "#3a2a22", "#d9b26a"), "sock": None, "tile": 0.09, "trims": ("neck rib", "hem rib")},
        "weight": {"average": 0.9, "max": 0.1},
    },
    # Mateo, about thirty-five, from Valencia: a long jaw with a week of beard, deep-set eyes, thick brows, hair swept back in a wave.
    "mateo": {
        "age": {"young": 0.8, "old": 0.2},
        "features": {"head/head-rectangular": 0.3, "chin/chin-width-incr": 0.25, "chin/chin-prominent-incr": 0.2, "eyebrows/eyebrows-trans-down": 0.2, "eyes/*-eye-scale-incr": 0.5, "eyes/*-eye-trans-out": 0.4, "mouth/mouth-angles-up": 0.25, "mouth/mouth-scale-horiz-incr": 0.2, "neck/neck-scale-vert-decr": 0.15, "nose/nose-hump-incr": 0.3, "nose/nose-scale-vert-incr": 0.15},
        "head": 1.03,
        "height": 1.78,
        "muscle": {"average": 0.7, "max": 0.3},
        "paint": {"beard": "#2a1b13"},
        "race": {"african": 0.08, "asian": 0.04, "caucasian": 0.88},
        "sex": "male",
        "tone": {"base": "#bd8765", "brow": 1.1, "brows": "#1d110b", "deep": "#80523a", "lip": "#94594a", "lower": "#a8685a", "palm": "#d6a283", "warm": 0.6},
        "wears": {"cloth": ("#e9e2d0", "#b9b09a"), "cut": "shirt", "fit": {"loose": 0.05, "leg": 0.013, "room": 0.01}, "rib": "#cfc6b0", "shoes": ("boot", "#5a3b26", "#22170f", "#c8a468"), "sock": "#2d2b29", "tile": 0.09, "trims": ("neck rib", "neck buttons", "hem rib")},
        "weight": {"average": 0.9, "max": 0.1},
    },
    # Priya, about thirty, from Jaipur: a heart of a face, large eyes lined dark, full brows, a small round chin. Long black hair, nearly straight.
    "priya": {
        "age": {"young": 0.95, "old": 0.05},
        "features": {"head/head-round": 0.25, "chin/chin-triangle": 0.2, "cheek/*-cheek-volume-incr": 0.25, "eyes/*-eye-scale-incr": 0.85, "eyes/*-eye-trans-out": 0.45, "eyes/*-eye-corner2-up": 0.2, "mouth/mouth-angles-up": 0.4, "mouth/mouth-lowerlip-volume-incr": 0.45, "mouth/mouth-upperlip-volume-incr": 0.25, "neck/neck-scale-vert-decr": 0.2, "nose/nose-point-width-incr": 0.1},
        "head": 1.05,
        "height": 1.61,
        "muscle": {"average": 1},
        "nails": "#8d2b52",
        "paint": {"kohl": True, "lids": "#6e4030"},
        "race": {"african": 0.18, "asian": 0.2, "caucasian": 0.62},
        "sex": "female",
        "tone": {"base": "#9a6442", "brow": 1.05, "brows": "#120a07", "deep": "#613a24", "lip": "#7d3b34", "lower": "#985046", "palm": "#c99272", "warm": 0.7},
        "wears": {"cloth": ("#e08a1e", "#a35a10"), "cut": "shirt", "fit": {"loose": 0.06, "leg": 0.02, "room": 0.012}, "rib": "#7a1f4a", "shoes": ("flat", "#7a1f4a", "#3b1024", "#ffd166"), "sock": None, "tile": 0.09, "trims": ("neck rib", "neck buttons", "hem rib")},
        "weight": {"average": 0.85, "max": 0.15},
    },
    # Arjun, about forty, from Pune: broad cheeks, a strong nose, a full neat beard and kind, tired eyes. Short thick hair, parted at the side.
    "arjun": {
        "age": {"young": 0.65, "old": 0.35},
        "features": {"head/head-oval": 0.25, "cheek/*-cheek-volume-incr": 0.25, "eyebrows/eyebrows-trans-down": 0.1, "eyes/*-eye-scale-incr": 0.65, "eyes/*-eye-trans-out": 0.45, "eyes/*-eye-bag-incr": 0.2, "mouth/mouth-angles-up": 0.3, "mouth/mouth-lowerlip-volume-incr": 0.3, "neck/neck-scale-vert-decr": 0.2, "nose/nose-hump-incr": 0.2, "nose/nose-width2-incr": 0.2, "nose/nose-volume-incr": 0.15},
        "head": 1.03,
        "height": 1.75,
        "muscle": {"average": 0.9, "max": 0.1},
        "paint": {"beard": "#130c09"},
        "race": {"african": 0.18, "asian": 0.17, "caucasian": 0.65},
        "sex": "male",
        "tone": {"base": "#865536", "brow": 1.15, "brows": "#0f0907", "deep": "#50301d", "lip": "#6e4033", "lower": "#855043", "palm": "#bb8564", "warm": 0.5},
        "wears": {"cloth": ("#2f7d6b", "#1d5246"), "cut": "shirt", "fit": {"loose": 0.055, "leg": 0.016, "room": 0.012}, "rib": "#1d5246", "shoes": ("sneaker", "#2b2f45", "#f2efe8", "#e08a1e"), "sock": "#f2ede2", "tile": 0.09, "trims": ("neck rib", "neck buttons", "hem rib")},
        "weight": {"average": 0.6, "max": 0.4},
    },
    # Freya, about twenty-six, from Bergen: a square, open face, wide-set grey-blue eyes, a short nose and freckled cheeks. Fair hair to her shoulders.
    "freya": {
        "age": {"young": 1},
        "features": {"head/head-square": 0.2, "cheek/*-cheek-bones-incr": 0.4, "chin/chin-prominent-incr": 0.1, "eyes/*-eye-scale-incr": 0.6, "eyes/*-eye-trans-out": 0.55, "mouth/mouth-angles-up": 0.45, "mouth/mouth-scale-horiz-incr": 0.35, "neck/neck-scale-vert-decr": 0.1, "nose/nose-point-up": 0.3, "nose/nose-scale-vert-decr": 0.15, "nose/nose-width2-decr": 0.15},
        "head": 1.04,
        "height": 1.72,
        "muscle": {"average": 0.85, "max": 0.15},
        "nails": "#d99a94",
        "paint": {"lids": "#d3a594"},
        "race": {"african": 0.01, "asian": 0.03, "caucasian": 0.96},
        "sex": "female",
        "tone": {"base": "#e3b69e", "brow": 0.75, "brows": "#8a6238", "deep": "#b47c66", "lip": "#c26a66", "lower": "#d08079", "palm": "#ecc0aa", "warm": 1.3},
        "wears": {"cloth": ("#3a6ea5", "#274b72"), "cut": "shirt", "fit": {"loose": 0.05, "leg": 0.012, "room": 0.011}, "rib": "#274b72", "shoes": ("sneaker", "#f2efe8", "#d9d4c8", "#3a6ea5"), "sock": "#f2ede2", "tile": 0.09, "trims": ("neck rib", "pocket", "hem rib")},
        "weight": {"average": 1},
    },
    # Conor, near fifty, from Galway: a long face, lined and ruddy, pale eyes, a crooked smile. Auburn hair going grey, short, and a trimmed beard.
    "conor": {
        "age": {"young": 0.5, "old": 0.5},
        "features": {"head/head-rectangular": 0.35, "chin/chin-width-incr": 0.2, "cheek/*-cheek-bones-incr": 0.2, "eyes/*-eye-scale-incr": 0.5, "eyes/*-eye-trans-out": 0.45, "eyes/*-eye-bag-incr": 0.2, "mouth/mouth-angles-up": 0.3, "mouth/mouth-scale-horiz-incr": 0.2, "neck/neck-scale-vert-decr": 0.15, "nose/nose-scale-vert-incr": 0.15, "nose/nose-point-width-incr": 0.2},
        "head": 1.03,
        "height": 1.82,
        "muscle": {"average": 0.8, "max": 0.2},
        "paint": {"beard": "#7a4a30"},
        "race": {"african": 0.01, "asian": 0.02, "caucasian": 0.97},
        "sex": "male",
        "tone": {"base": "#d9a68e", "brow": 0.95, "brows": "#7a4a2c", "deep": "#a56c58", "lip": "#ae6f64", "lower": "#bd7d71", "palm": "#e4b39c", "warm": 1.4},
        "wears": {"cloth": ("#5d6b4a", "#3f4a32"), "cut": "shirt", "fit": {"loose": 0.055, "leg": 0.015, "room": 0.012}, "rib": "#3f4a32", "shoes": ("boot", "#4a3424", "#1e150e", "#b8965e"), "sock": "#2d2b29", "tile": 0.09, "trims": ("neck rib", "neck buttons", "hem rib")},
        "weight": {"average": 0.7, "max": 0.3},
    },
    # Mei, about thirty-three, from Chengdu: a soft round face, bright narrow eyes, a small full mouth. Straight black hair cut to the jaw, with a fringe.
    "mei": {
        "age": {"young": 0.9, "old": 0.1},
        "features": {"head/head-round": 0.35, "cheek/*-cheek-volume-incr": 0.25, "chin/chin-prominent-decr": 0.1, "eyes/*-eye-scale-incr": 0.6, "eyes/*-eye-trans-out": 0.35, "eyes/*-eye-corner2-up": 0.15, "mouth/mouth-angles-up": 0.45, "mouth/mouth-cupidsbow-incr": 0.3, "mouth/mouth-lowerlip-volume-incr": 0.3, "neck/neck-scale-vert-decr": 0.15},
        "head": 1.05,
        "height": 1.62,
        "muscle": {"average": 1},
        "nails": "#c94f5a",
        "paint": {"lids": "#c08a72"},
        "race": {"african": 0.01, "asian": 0.93, "caucasian": 0.06},
        "sex": "female",
        "tone": {"base": "#d9ac8a", "brow": 0.85, "brows": "#17100d", "deep": "#a37353", "lip": "#b5534f", "lower": "#c9665f", "palm": "#e6bc9f", "warm": 0.9},
        "wears": {"cloth": ("#efe6da", "#c9bda9"), "cut": "shirt", "fit": {"loose": 0.055, "leg": 0.018, "room": 0.012}, "rib": "#2f6f62", "shoes": ("sneaker", "#2f6f62", "#f2efe8", "#ffffff"), "sock": "#f2ede2", "tile": 0.09, "trims": ("neck rib", "pocket", "hem rib")},
        "weight": {"average": 1},
    },
    # Kenji, about twenty-four, from Osaka: a lean face, high cheeks, straight brows and a dry half smile. Black hair, thick and pushed forward.
    "kenji": {
        "age": {"young": 1},
        "features": {"head/head-oval": 0.35, "head/head-fat-decr": 0.15, "cheek/*-cheek-bones-incr": 0.35, "chin/chin-triangle": 0.15, "eyes/*-eye-scale-incr": 0.5, "eyes/*-eye-trans-out": 0.35, "mouth/mouth-angles-up": 0.25, "neck/neck-scale-vert-decr": 0.1, "nose/nose-scale-vert-incr": 0.1},
        "head": 1.04,
        "height": 1.74,
        "muscle": {"average": 0.8, "max": 0.2},
        "race": {"african": 0.01, "asian": 0.93, "caucasian": 0.06},
        "sex": "male",
        "tone": {"base": "#cf9f7c", "brow": 1.0, "brows": "#130d0b", "deep": "#976a4b", "lip": "#a5675a", "lower": "#b57769", "palm": "#dfb293", "warm": 0.6},
        "wears": {"cloth": ("#23262e", "#14161b"), "cut": "shirt", "fit": {"ankle": 0.007, "bend": 1.1, "dip": 0.016, "drop": 0.013, "leg": 0.018, "loose": 0.07, "low": 0.95, "room": 0.016}, "rib": "#3a3f4c", "shoes": ("sneaker", "#ff5d3a", "#f2efe8", "#23262e"), "sock": "#f2ede2", "tile": 0.09, "trims": ("hood", "pocket", "hem rib", "ankle rib")},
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
