// Nakasato's townspeople, modelled with the people kit (`art/people/cast.py`): Ama, a shopkeeper of about thirty-five; Dayo, about
// twenty-two, lean and quick to grin; Kojo, near fifty, broad and planted; Rosa, past sixty, small and always on her way; Lucia and Mateo
// from Spain, Priya and Arjun from India, Freya and Conor from the north of Europe, Mei and Kenji from the east of Asia, a woman and a man
// of each. They are drawn only near the hero, as the island's clerks, hustlers and people at its talks (`view/townsfolk.ts`), and all of
// them, made coarser, in its crowds. Names are a draft.
export type PersonId =
  | "ama"
  | "arjun"
  | "conor"
  | "dayo"
  | "freya"
  | "kenji"
  | "kojo"
  | "lucia"
  | "mateo"
  | "mei"
  | "priya"
  | "rosa";
// Anybody modelled so: the townspeople, and Miss Mirinda, who is one of a kind and never in a crowd (`view/zuri.ts`).
export type Somebody = PersonId | "mirinda";
export const personIds: readonly PersonId[] = [
  "ama",
  "dayo",
  "kojo",
  "rosa",
  "lucia",
  "mateo",
  "priya",
  "arjun",
  "freya",
  "conor",
  "mei",
  "kenji",
];
