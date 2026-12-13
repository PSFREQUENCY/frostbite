# ZoriginZ

A living history with no script. You begin as a lone wanderer in an endless world grown from one seed, walk into a village of named
people who farm, trade, teach, have children, grow old and remember, and carry your house on through your children and grandchildren for
up to 240 years. Every deed is written in the ledger and sets things moving: a burned mill means a hungry winter, a lesson taught raises a
builder years later, a wrong your house did can come back to the gate as a band led by the wronged one's heir. Turn the wheel a season, a
year or a decade at a time to see what your choices became, and read the whole chronicle as a tree of cause and effect in the Living
Tapestry.

## Playing

- **Deeds.** Four that build (trade, offer, teach, protect), four that take (bribe, threaten, steal, sabotage) and a look (observe). Click
  or tap a soul or a work for its ring of deeds, or type what you mean on the intent line ("teach Ansel", "buy bread", "guard the
  village", "walk north", "dig the tunnel", "wait a year").
- **Time.** The Season, Year and Decade buttons (J, K, L) turn the wheel; the Chronicler tells what the years brought. A chronicle ends at
  240 years, at 4,000 choices, or when you seal it (End, or Seal, twice).
- **The village tunnel.** Dig (G) a stretch a season, for ten coin of timber: the well hole, the grain store, the hearth door, the trough
  hatch, the air well, the shrine stair, the watch bell and the long way out. When raiders come the village goes underground: the deeper
  the tunnel, the less they find, and from the watch bell on they find empty houses and leave with nothing. Leave a tunnel ten years
  undug and its newest stretch caves in; your heirs can take up the spade where you stopped.
- **The Archon Peaks.** Obsidian Echoes, Solar Ash and Verdant Whisper stand sixteen to twenty-two stretches out, on the horizon. Press
  M, tap a peak, choose Peak on the walking ring, or type "go to the mountain" (or a peak's name) to set out: the journey walks a stretch
  at a time to the peak's foot, each stretch a travel the rules record with its weeks and provisions, and stops sooner for a bandit at a
  gate or a village reached with provisions running low. Build composure, endurance and navigation, buy rope, pitons, lanterns, warmth
  and food in the markets (bakers, farmers and millers sell food; merchants warmth, rope and lanterns; smiths pitons and rope), and climb
  band by band (R and F). Turned back, you are told what you lacked, and you leave your best gear frozen where you fell, for whoever of
  your line climbs back. On a summit the Archon asks three questions about the life you lived (1 to 4: hold, burn, release, or offer an
  heirloom) and may set a new age that changes the world's laws.
- **Walking, in the 3D world.** WASD or the arrows walk (Shift runs), Q and E turn the camera, a drag looks round, a pinch or the wheel
  zooms; walking over the edge of the land travels on, if the rules allow it. A gamepad's left stick walks, its right stick looks, its
  first button runs. Without the 3D world (no WebGL 2, or software drawing) the same chronicle is drawn on the 2D Focus-Horizon screen,
  and the arrows, WASD and Q, E, Z, C travel.
- **Other keys.** Enter or Space opens a ring and picks from it, [ and ] (or , and .) choose who to deal with, 1 to 9 do a deed to them,
  M sets out for the nearest peak, H opens the tapestry, / goes to the intent line, P pauses, Escape closes.

## The village tunnel's history

The tunnel is after the defence tunnels that villages on the North China Plain dug under their houses in the 1940s; Ranzhuang's, in Hebei,
is the best known and is kept as a memorial site. The game keeps their idea, a village that survives by hiding and moving underground,
in a family-friendly form: people shelter in it, raiders find nobody, and nobody is hurt.

## How it is built

- **Rules** (`src/rules/`): a pure, seeded, whole-number state machine. The world is an endless grid of chunks; villages, people, their
  roles, needs, grudges and children, markets, bandits, the three peaks and their weather all grow from the seed. The same seed and choices
  always give the same chronicle. The rules never read the clock, the screen or a model.
- **Voices** (`src/agents/`): the narrator, the people, the Chronicler and the Archons speak only from the ledger and the state. Each has a
  local voice made from the facts, and a prompt and a strict reply parser for a language model, should the platform ever offer one (the
  frame forbids the network, so the game ships with the local voices). The Archon's system prompt (`archonAgent.ts`) lets the model speak
  and name one of four stances; it never changes the world.
- **Archon Communion's state rules** (`src/rules/communion.ts`): three rounds, about the wanderer's heaviest deed, an echo of it, and what
  they wish for the world. Each answer adds to a resonance that starts from the alignment of the life lived (up to 20): 25 for an heirloom
  given up, 20 for answering a deed in its own nature, 10 for the Archon's affinity, 10 less for what it fears. At 70 or more, with the
  wish its affinity or an offering, the Archon sets its greater age; at 45 or more, with any wish but the one it fears, its lesser age;
  otherwise it keeps silent. An age is a law: food, coin, unrest, banditry, rebuilding, gear prices, and flags such as fires or oaths.
- **The 2D screen** (`src/screen/`): five painted layers composited through the 4K-to-lo-res focal dissolve, a GLSL fragment shader
  (`focus/glsl.ts`) that keeps the focal point sharp and dissolves the rest by depth and distance, with a canvas fallback.
- **The 3D world** (`src/view/`, Three.js): sky, terrain, flora, the village and its tunnel, the peaks, weather and a crowd living its
  day. Every body is built in code: 170 elements of clay melted by surface nets into one skinned mesh on 66 joints with limits, then
  dressed and moved in layers (gait, poses, breathing, looking, hands, two-bone IK for the feet, springs for cloth and hair). Heads and
  hair are made the way Peaceful Savage makes its family's: each head is sculpted (soft solids for the skull, the masses of the face and
  the features, melted together, with the sockets the eyes sit in), its face painted on a canvas (brows, the lines of the nose, cheeks, a
  mouth for each mood, an elder's lines, a beard), with real eyes that look about and blink; hair is thousands of tight coils grown from
  the scalp to a real hairline (an afro, puffs, a bun, a high-top fade), locs as tapered ropes, or a wrap of cloth knotted over the brow.
  Everything is shaded in painted bands with a gold rim and inked round, and the deepest skin catches the light on its high planes. A
  spring-damped camera follows, frames a conversation, a group or a climb, and takes its moments (arrival, the wheel, the tunnel, a
  summit).
- **Blender**, through the Blender MCP on the owner's machine, was used for look development only: the clay elements were sent to it as
  metaballs and rendered to check proportions. Blender's metaball field is the same function `view/body/field.ts` computes, so what was
  seen there is what the game melts. Nothing from Blender is committed; the repository holds no binary files.

## Layout

- `src/rules/`: the world, people, settlements, deeds, the economy, lineage, standoffs, climbing, communion, the tunnel, the ledger, the
  score and the milestones.
- `src/agents/`: what is said, and how a typed intent is read.
- `src/session.ts`: one chronicle as the player plays it, and its run record.
- `src/page/`: the page's parts, keys, hands, the director that turns keys and taps into choices, the narrator and the tapestry.
- `src/screen/`: the 2D screen, its rings of choices and the card after a chronicle. `src/guide.ts` is the first card.
- `src/view/`: the 3D world; `view/body/` the bodies, `view/camera/` the camera.
- `src/audio.ts`, `src/feedback.ts`: sound as data, and what the player hears for what happened.
- `src/replay.ts`, `src/sample-run.ts`: the verifier the platform replays, and one whole chronicle it is shown with.
- `src/main.ts`: joins the above to the page and the platform.

## Runs and milestones

A sealed chronicle is sent as a run record (the seed and every choice); the platform replays it with `src/replay.ts`, and the manifest
(`configs/games/zoriginz.ts`) pins that verifier's digest. There are 28 milestones, all replay-verified, each decided by the chronicle's
state alone: First Deed, The Wheel Turns, A Kind Hand, Ash on the Wind, The Pupil Rises, Your Name Travels, Blood Remembers, Old Debts,
Debt Repaid, Golden Hour, A Hundred Echoes, A Decade Gone, The Long Count, The Line Continues, Third of the Line, The Known World, First
Stretch, The Long Way Out, Empty Houses, The Old Tunnel, Base Camp, Above the Clouds, The Frozen Relic, Obsidian Echoes, Solar Ash,
Verdant Whisper, A New Age and Three Ages. The title, the words and the milestones are a draft for the owner.

## Fairness

Everything that decides a chronicle is in the rules and the seed: no clock, no network, no hidden state. The 3D world, the voices, the
sound and the camera only show what the rules decided, and nothing they do feeds back.

## Tests

`pnpm --filter @game/zoriginz test:unit`, `test:integration`, `test:coverage`. Test players (`test/support/bots.ts`) play whole
chronicles and between them earn every milestone: a climber who stands on all three summits and moves all three Archons, a rogue who digs
the long way out and turns a raid away, a keeper whose heir reopens an old tunnel and mends an inherited grudge. A seeded fuzz test throws
any choices at all at the rules, under every age. The page runs bundled against a simulated platform; the 3D world is built in Node with
the GPU parts stood in.

## Ownership

The game's author owns it; the platform games team reviews every game before it is merged.
