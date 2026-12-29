// The words of ADOR's stores (`rules/ador-stores.ts`), each good in the order of the rules' answers, then walking away. Omi Omy's bar
// is the concert's (`concert.ts`). Each line is written once. A draft for the owner.
const leave = "Leave";
const talk = (say: string, ...answers: readonly string[]) => ({
  answers: [...answers, leave],
  say,
});
export const mallTalks: Readonly<
  Record<string, { readonly answers: readonly string[]; readonly say: string }>
> = {
  "ador-books": talk(
    "BOOK NOOK, all beanbags and the smell of new paper. A city guide sits face-out on the counter: every shortcut in Nakasato.",
    "The city guide, 15",
    "A comic, 6",
  ),
  "ador-food": talk(
    "FOOD HALL, steam and sizzle over the doorway. The cook bangs a wok: noodles or dumplings, hot right now.",
    "Noodles, 12",
    "Dumplings, 9",
  ),
  "ador-games": talk(
    "GAME ZONE, all blinking lights and happy noise. The demo kiosk costs a token to play, and the games stack to the ceiling.",
    "Play the demo, 5",
    "Buy a game, 40",
  ),
  "ador-glow": talk(
    "GLOW & CO smells like a garden at midnight. The clerk lifts two tiny bottles: Moon Musk for the bold, Frost Mist for the calm.",
    "Moon Musk, 15",
    "Frost Mist, 25",
  ),
  "ador-home": talk(
    "COZY HOME, soft lamps and softer blankets. A moon lamp glows on the counter as if it is listening.",
    "A moon lamp, 70",
    "A candle, 9",
  ),
  "ador-music": talk(
    "MUSIC BOX: crates of records and a wall of headphones, every pair playing a different song.",
    "Headphones, 50",
    "A record, 18",
  ),
  "ador-phones": talk(
    "PIXEL PHONES, a wall of screens all showing the same cat. The clerk taps a clip-on lens: it sees the city at night.",
    "A night lens, 40",
    "Charge my phone, 12",
  ),
  "ador-sneakers": talk(
    "SNEAKER VAULT, shoeboxes stacked like gold bars. The clerk laces a pair that hums: built for running the city.",
    "Fresh kicks, 90",
    "Glow laces, 10",
  ),
  "ador-sparkle": talk(
    "SPARKLE, every case lit like a tiny stage. A frost ring turns slowly on a velvet stand.",
    "The frost ring, 150",
    "A silver chain, 60",
  ),
  "ador-sport": talk(
    "SPORT LAB: a treadmill nobody is on, and a fridge of bright sports drinks humming by the till.",
    "A sports drink, 5",
    "A sweatband, 8",
  ),
  "ador-sweets": talk(
    "SWEET TOOTH: jars to the ceiling and a candy floss machine spinning pink clouds.",
    "A bag of candy, 4",
    "Candy floss, 6",
  ),
  "ador-tech": talk(
    "TECH HUB: laptops in rows, and a 3D printer at the counter tracing a tiny moon in glowing plastic.",
    "Print a tiny moon, 35",
    "A cosy headset, 45",
  ),
  "ador-threads": talk(
    "THREADS, racks of neon and fleece. The clerk holds up a jacket that glows at the seams: fresh drop.",
    "The neon jacket, 60",
    "A frost scarf, 20",
  ),
  "ador-toys": talk(
    "TOY BOX, a little train circling the ceiling and plush moons in a pile.",
    "A plush moon, 12",
    "A kite, 10",
  ),
};
