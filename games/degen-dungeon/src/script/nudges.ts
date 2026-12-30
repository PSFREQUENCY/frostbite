// What a hero says to themselves about what to do next (`page/nudges.ts`). `{rent}` is today's rent, `{till}` what the shop has sold, and
// `[act]` the key or the button that does it. Each line is written once. A draft for the owner.
export const nudgeLines = {
  first:
    "Rent is {rent} DUN by nightfall, and my shop is selling already. While it does, Frost is speaking on the steps of the Global DEX.",
  home: "My shop has sold {till} DUN. That covers the rent! Back to my apartment: it is all on the laptop by the door.",
  landlord:
    "I have the rent, {rent} DUN. The landlord is waiting outside my front door.",
  pay: "There is the landlord. Walk up and [act] to pay the rent.",
  till: "The laptop is on my desk, by the door. Walk up and [act] to empty the till.",
} as const;
