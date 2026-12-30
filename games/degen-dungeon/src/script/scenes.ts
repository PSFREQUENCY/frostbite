// The scenes of the story: what is played, shot by shot, when a quest begins and when it is done. Each shot is how long it lasts (seconds)
// and the line under it; `view/scenes.ts` says where the camera is and what everyone does. Every line is written once. A draft for the
// owner. A scene with no line of its own under a shot takes the quest's words.
export const sceneNames = [
  "beach",
  "beat",
  "climb-in",
  "dash-off",
  "dash-over",
  "gig-done",
  "gig-on",
  "joined",
  "next",
  "paper",
  "purse-caught",
  "purse-returned",
  "ride-done",
  "ride-on",
  "sleep",
  "snatch",
  "speech",
  "speech-done",
  "trade",
  "tunnel",
  "wallet-found",
  "wallet-returned",
] as const;
export type SceneName = (typeof sceneNames)[number];
type Shot = readonly [seconds: number, line: string];
export interface SceneWords {
  readonly shots: readonly Shot[];
  readonly title: string;
}

export const sceneWords: Readonly<Record<SceneName, SceneWords>> = {
  beach: {
    shots: [
      [3, "Out of the dark, all at once, there is a sea."],
      [3, "No train ever reached it. You walked."],
      [3.5, "SHA Beach. The first light, the first block, and your friends."],
    ],
    title: "THE BEACH",
  },
  beat: {
    shots: [
      [2.6, ""],
      [2.2, "It is done, and you both know it."],
      [2.2, "One more thing in this city that is better for you being here."],
    ],
    title: "",
  },
  "climb-in": {
    shots: [
      [1.5, "Fingers under the sash, and up it goes."],
      [1.9, "One leg over the sill, then the other. You are in."],
    ],
    title: "THROUGH THE WINDOW",
  },
  "dash-off": {
    shots: [
      [2, "Miss Mirinda raises the flag."],
      [2, "Nine stages, one clock. Run!"],
    ],
    title: "ON YOUR MARKS",
  },
  "dash-over": {
    shots: [
      [2.4, "Over the line, and the arch goes off like New Year."],
      [2.6, "The whole street is shouting your name."],
    ],
    title: "THE FINISH LINE",
  },
  "gig-done": {
    shots: [
      [2.2, "Knock, knock. It is here, it is whole, and it is on time."],
      [2.2, "Honest work, paid on the spot."],
    ],
    title: "DELIVERED",
  },
  "gig-on": {
    shots: [
      [2, "A parcel, an address, and nobody's word but yours."],
      [2, "Off you go, before it gets cold."],
    ],
    title: "A GIG",
  },
  joined: {
    shots: [
      [2.2, "A nod, a grin, and a hand held out."],
      [2.4, "From here on, you walk it together."],
    ],
    title: "",
  },
  next: { shots: [[3.4, ""]], title: "NEXT" },
  paper: {
    shots: [
      [2.4, "One sheet of paper. No photo, no cloud, nobody looking."],
      [2.4, "Folded once, and put where only you know."],
    ],
    title: "YOUR KEYS",
  },
  "purse-caught": {
    shots: [
      [1.6, "Closer. Closer."],
      [2, "A hand on his hood, and the purse hits the pavement."],
      [2, "He runs off without it. Rosa is waiting at the door."],
    ],
    title: "GOT HIM",
  },
  "purse-returned": {
    shots: [
      [2.2, "Rosa holds her purse to her heart."],
      [2.2, "The whole street saw what you did."],
    ],
    title: "HERO OF THE MORNING",
  },
  "ride-done": {
    shots: [
      [2.2, "The doors open on a part of town you do not know yet."],
      [2.2, "Mind the gap. New streets, new faces."],
    ],
    title: "NEXT STOP",
  },
  "ride-on": {
    shots: [
      [2.2, "Up to the platform, with the city dropping away."],
      [2.4, "The Green Line slides in, right on time."],
    ],
    title: "ALL ABOARD",
  },
  sleep: {
    shots: [
      [2.4, "Boots off. The neon goes on without you for a while."],
      [2, "Tomorrow is another block."],
    ],
    title: "LIGHTS OUT",
  },
  snatch: {
    shots: [
      [2, "Rosa steps out of ADOR, her purse on her arm."],
      [1.8, "A grey hoodie, a tug, and it is gone."],
      [2, "He bolts east through the crowd."],
      [1.8, "She looks straight at you. Run!"],
    ],
    title: "STOP, THIEF!",
  },
  speech: {
    shots: [
      [3.2, "The shouting stops. On the steps, somebody taps a microphone."],
      [2.2, "Is that him? It is. It is really him."],
      [
        2.8,
        "Frost has been under the ice for sixteen years. He is not in a hurry.",
      ],
      [3, "You kept the lights on for me, he says. All of you."],
      [2.2, "A sign comes down. Then another one."],
      [2.8, "Thousands of people, and you could hear a coin drop."],
      [2.8, "Now let me tell you three things I learned in the cold."],
      [2.2, "Somebody in the front row starts to smile."],
      [2.4, "He finds your face in the crowd, and begins."],
    ],
    title: "FROST SPEAKS",
  },
  "speech-done": {
    shots: [
      [2.6, "One by one the signs come down."],
      [2.2, "People shake hands with whoever they were shouting at."],
      [2.2, "Frost nods to you, once, and that is plenty."],
      [2, "Where the crowd stood, something is lying in the gutter."],
    ],
    title: "THE RIOT IS OVER",
  },
  trade: {
    shots: [
      [2, "You check the price, twice, and then once more."],
      [2.2, "Filled. The number on the big board is partly yours now."],
    ],
    title: "FIRST TRADE",
  },
  tunnel: {
    shots: [
      [2.2, "Three words, one door, and cold air from the other side."],
      [2.2, "Boots on the stairs behind you. Max's Vests."],
      [2, "North. Do not look back."],
    ],
    title: "THE OLDEST TUNNEL",
  },
  "wallet-found": {
    shots: [
      [1.8, "Leather, worn soft, and heavier than it looks."],
      [2, "The card says Pearl. She will be in ADOR, turning out her pockets."],
    ],
    title: "FINDERS",
  },
  "wallet-returned": {
    shots: [
      [2.2, "Pearl stops mid-pocket. She knows it before she touches it."],
      [2.4, "She hugs the wallet, then you, and presses 200 DUN on you."],
    ],
    title: "GOOD AS GOLD",
  },
};
export const sceneLength = (name: SceneName): number =>
  sceneWords[name].shots.reduce((sum, [seconds]) => sum + seconds, 0);
// Which shot a scene is on, and how far through it, for how far through the scene it is (0 to 1).
export function shotAt(
  name: SceneName,
  part: number,
): { readonly index: number; readonly part: number } {
  const { shots } = sceneWords[name];
  let left = part * sceneLength(name);
  for (const [index, [seconds]] of shots.entries()) {
    if (left < seconds || index === shots.length - 1)
      return { index, part: Math.min(1, left / seconds) };
    left -= seconds;
  }
  return { index: 0, part: 1 };
}
export const isScene = (kind: string): kind is SceneName =>
  Object.hasOwn(sceneWords, kind);
