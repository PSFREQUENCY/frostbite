// What the mom-and-pop shops say over the counter, by kind (the rules' `counters`, whose prices the first answer names), the lantern
// ground after dark, and the trip to the moon. Each line is written once. A draft for the owner.
const lookRound = "Look around the ship first";
export const shopTalks: Readonly<
  Record<string, { readonly answers: readonly string[]; readonly say: string }>
> = {
  lantern: {
    answers: [
      "Wish for clear sight",
      "Wish for respect",
      "Wish for a cold freezer",
      "Wish for a full pocket",
      "Not tonight",
    ],
    say: "The lantern ground. Thousands of paper lanterns drift up over the Old Floe, every one a message to the crypto gods. Write yours, then pick a wish.",
  },
  "shop-arcade": {
    answers: [
      "Claw machine, 10",
      "Hoop shot, 10",
      "Coin pusher, 10",
      "Dance machine, 10",
      "Leave",
    ],
    say: "Cabinets hum in the dark: a claw, a hoop shot, a coin pusher and a dance machine. Each wins on its own candles, one go a day.",
  },
  "shop-bait": {
    answers: ["A tin of lures, 10", "Leave"],
    say: "Worms, lures and harbour gossip. Buy something and the regulars warm to you.",
  },
  "shop-barber": {
    answers: ["A fresh fade, 60", "Leave"],
    say: "Take a seat. A new cut, and the street forgets your face for a while.",
  },
  "shop-coffee": {
    answers: ["A cup to calm the nerves, 5", "Leave"],
    say: "Steam, beans, and a chalkboard that just says gm.",
  },
  "shop-gym": {
    answers: ["One session, 20", "Leave"],
    say: "Plates clank. Lift with the regulars and they remember you.",
  },
  "shop-hardware": {
    answers: ["A bundle of glow sticks, 30", "Leave"],
    say: "Tape, rope, torches, and glow sticks bright enough to read a tell by.",
  },
  "shop-laundry": {
    answers: ["Wash and change, 20", "Run a washer, 5", "Leave"],
    say: "Machines tumble. A change of clothes, and you look like somebody else. Or feed a washer and see what the last load left behind.",
  },
  "shop-noodles": {
    answers: ["A bowl of noodles, 15", "Leave"],
    say: "Broth, steam, and a counter where people still talk to each other.",
  },
  "shop-pawn": {
    answers: ["Pawn what you carry", "Leave"],
    say: "The pawnbroker squints through a loupe: no questions, forty cents on the dollar.",
  },
  "shop-pizza": {
    answers: ["Two slices, 10", "Leave"],
    say: "Two slices, still hot. Somebody once paid a fortune in coins for a pair of these.",
  },
  "wash-change": {
    answers: ["Pocket it"],
    say: "The drum slows to a stop. Under somebody's forgotten towels: a little pile of loose change.",
  },
  "wash-clothes": {
    answers: ["Put them on"],
    say: "A whole clean outfit, left behind and still warm. Pull it on and the heat loses your trail.",
  },
  "wash-lint": {
    answers: ["Shrug"],
    say: "Lint, and one lonely sock. Very clean lint, though.",
  },
  "window-empty": {
    answers: ["Pocket it"],
    say: "One floorboard rocks under your foot. Below it, in a biscuit tin: 15 DUN and a note that says for a rainy day.",
  },
  "window-loft": {
    answers: ["Thank them"],
    say: "The painter never looks up from the easel: everybody uses the stairs, you know. Then a pencil and a clean page for you. Sketch the rooftops while the light lasts.",
  },
  "window-shut": {
    answers: ["Hold on tight"],
    say: "Somebody is home, and not pleased to see a face at the window. It slams. They will mention it to the beat cop.",
  },
  "window-snack": {
    answers: ["Thank them"],
    say: "You must be the climber! Half a sandwich, a glass of water, and all the news from up here. Go on, have a look out of the window.",
  },
  abduction: {
    answers: [
      "Offer the glow sticks and pizza",
      "Show them your meme coins",
      "Go quietly",
      lookRound,
    ],
    say: "The envoy, tall and silver with eyes like moons, bows. They point at your hands, very politely, and wait.",
  },
  visit: {
    answers: [
      "Share the glow sticks and pizza",
      "Trade them your meme coins",
      "Ask to be set down",
      lookRound,
    ],
    say: "A visitor waves all six fingers. The visitors know you now, and they blink hello in three colours.",
  },
  "alien-stall": {
    answers: ["A star map, 20", "A moon rock, 30", "Zero-g gum, 7", "Leave"],
    say: "The star stall floats a little off the deck. A visitor spreads out wonders from far away and hums a price.",
  },
  "alien-pad": {
    answers: ["Beam me down", "Stay aboard"],
    say: "A ring of light on the deck. Step in, and the beam carries you back down to the crossing.",
  },
  colony: {
    answers: ["Say hello", "Leave"],
    say: "The airlock hisses. A colonist in a patched suit waves you in: they grow beans under the domes and mine nothing at all.",
  },
  crater: {
    answers: ["Take the rock", "Leave"],
    say: "The rim of an old crater. Earth hangs over it, blue and small, and a rock the size of a fist sits by your boot.",
  },
  "moon-pad": {
    answers: ["Fly home", "Stay a while"],
    say: "The shuttle home idles on the pad, dust settling round its feet.",
  },
  shuttle: {
    answers: ["Buy a seat, 500,000", "Not today"],
    say: "The night shuttle to the colony leaves from the top of Moon Tower. A seat is 500,000 DUN, helmet included.",
  },
};
