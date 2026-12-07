# WW3: Crypto Championship Wrestling

An original, family-friendly toon wrestling RPG for the platform's arcade: 256 crypto-parody wrestlers sculpted in clay and painted in oil,
from three-foot critters to six-foot giants, each with their own head, hair, gear, three named moves and a procedural entrance theme. It is
client-only: no server, no network, nothing stored by the game itself (the platform keeps progress and milestones). Every name, line, stat
and milestone is a draft for the owners (see `DESIGN.md`, which lists what changed from the compendium and why).

## What a player does

- **The Road to Genesis Mania** (the run that ranks). Choose a wrestler, or let the **Fate Gate** choose: a huge gate of 21 glowing
  symbols, one of which matches you to a wrestler by the run's seed. Five weeks from your hometown to the Main Event: walk the high
  street, train in four gyms, get booked, bet on yourself, pass the Commissioner's inspection, take belts, call the undercard, and
  wrestle for the Genesis Block. The score is **Legacy**: Clout plus a tenth of the $DUN and property you finish with.
- **The high street.** Five stores you walk into, each filled with locals and stock: the GM Café (a Gas Latte for momentum), the Mempool
  Arcade (cabinets playing the TAPE-369 easter egg; a practice game for XP), the Drip Shop (five tiers of gear that bling your wrestler
  out), Tape Rental (rent the tape for Clout) and Block Realty (four homes up from the gym's back room to the penthouse; a better home
  means better rest, so each week starts with more momentum). Errands are once a week. Every $DUN in or out floats up beside the counter
  and prints a receipt, the way Degen Dungeon shows it.
- **The Dance Studio.** 69 dances in three tiers, each eight steps on the beat. Master three for signature moves: a signature dancer's
  taunt near a rival starts a dance-off.
- **The arena.** Three round rings joined by walkways with electric fences that short-circuit on a cycle (walk into a live one and it
  throws you back), the announcers in the triangle pit between them, and three big screens over the crowd: the live market, the news wire
  and the match. Headlines move the market and drop power-ups into the rings: a pump drops green candles (the **Moon Shot**), a crash
  drops red candles and **FUD tears**, a world panic drops a **coffin** to lay a downed rival to rest, and there are Diamond Hands and the
  rug to pull. Entrances come through the crowd, up through the floor or down on a sky lift; Legends and three-belt champions arrive by
  jet, rocket or UFO, with flames, wild fans and a grab at the camera that cracks the fourth wall.
- **Exhibition.** Any unlocked wrestlers in any match (singles to six-way scrambles, tag, handicap) with any stipulation (Iron-Node,
  ladder, steel cage, gwei ropes).
- **Around WW3 · live**: a feed in the corner of what the other wrestlers are up to. It is made up as it goes from the roster; nobody
  else is connected (the frame allows no network), and nothing in it changes a run.

## Controls

Move with the arrows or WASD; **Strike** J (or Z, Space), **Grapple** K (or X), **Special** L (or C). Enter chooses and skips an entrance or
fate's reveal, Escape goes back, P pauses, M and N turn the music and effects off and on. A gamepad's stick and pad move, A strikes, B
grapples, X and Y are Special, Start pauses. On a touch screen a pad and three buttons appear while a match or drill is live.

## Milestones (35, every one decided by replaying the run)

Road (31): The Golden Invite, Finisher!, Tap Out, Kick Out at Two, Reversal, High-Flyer, Perfect Drill, Every Gym, Tag Champs, Mythic Art,
Cold Storage, Rug Exposed, Inspection Passed, Enforcers Beaten, Gas Fee Champion, Genesis Champion, Three Belts, Ten Times on Yourself,
Back from Zero, Called It, Untouchable, Quick Win, Iron-Node Hat Trick, Legacy 2,500, Legacy 5,000, Moon Shot, Laid to Rest, Dance Master,
Signature Moves, Penthouse, Full Drip. Exhibition (4): Exhibition Winner, Scramble Survivor, Cage Escape, Top of the Ladder. A milestone
earned shows as a brilliant coin with confetti that flies into the counter in the corner (the flashy badges effect, `src/ui/badges.ts`
and `medal.css`).

## Layout

- `src/rules/`: the rules, a pure seeded state machine in whole numbers (millimetres, 30 ticks a second, eight directions): the roster
  (`fighters.ts`), the arena of three rings (`arena.ts`, `route.ts`), the Fate Gate (`fate.ts`), a match (`match/`: moves, throws, pins,
  holds, the fences, the feed and its power-ups, the computer's wrestling), the Road (`road/`: bookings, drills, the Dance Studio, the
  high street and $DUN, settling bets and milestones) and the exhibition. Both cabinets are combined behind one verifier (`index.ts`).
- `src/session.ts`, `src/record.ts`: one run as the player plays it, and the run record its inputs make (packed, a letter a press).
- `src/app.ts`, `src/app-live.ts`, `src/app-cards.ts`, `src/app-scene.ts`: the screens and what moves between them.
- `src/ui/`: the page's panels (the HUD, the select screen, the Fate Gate's grid, the Road's cards, the stores, the receipts, the world
  feed, the badges). Every word the page says lives once in `words.ts` and `feed-words.ts`.
- `src/view/`: the Three.js show. `body/` builds every wrestler joint by joint (66 joints, each held inside its limits) and animates them;
  `arena/` the rings, fences, pit, crowd, props and screens; `scenes/` the Fate Gate, the hometown, the stores and the homes; `vhs.ts` the
  TAPE-369 tapes on every TV; `entrance.ts` and `vehicles.ts` the entrances; `stage.ts` the renderer and its oil-paint pass.
- `src/roster/`: each wrestler's look, words and theme. `src/audio.ts`: the sound as data.
- `src/replay.ts`, `src/sample-run.ts`: the verifier the platform replays; the manifest (`configs/games/ww3.ts`) pins its digest.
- `src/main.ts`: joins the above to the page and the platform.

## Fairness

The rules decide everything that counts: no clock, no `Math.random`, no input from the view. The same seed and the same inputs always give
the same run, so the platform can replay a run record and check every milestone it claims. A malformed record (a batch it cannot read, a
tick that goes backwards, a choice not on offer) is refused with a reason rather than replayed.

## Tests

`pnpm --filter @game/ww3 test:unit`, `test:integration`, `test:coverage`. Bots play the Road and the exhibition on many seeds until every
milestone is earned, and every bot run replays to the same milestones. The view is built and played in jsdom with a 2D context that draws
nothing (and once in node with no document at all); the WebGL stage itself (`src/view/stage.ts`) needs a real graphics context, so it is
left out of the coverage report and looked at in Chromium through the preview instead. The integration tests run the bundled page against
a simulated platform, where it says it cannot draw in 3D and stays playable.

## Ownership

The game's author owns it; the platform games team reviews every game before it is merged.
