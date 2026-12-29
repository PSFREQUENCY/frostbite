import { cardWords, playAt } from "../script/cards.ts";

// Passing a card on: into the player's own files, or to somebody by the phone's own share sheet. The platform's frame may allow neither,
// and nothing on the page can change that; but the browser's own menu on a picture (press and hold) works in any frame, and on a phone has
// Share in it. So the answer says what came of it, for the page to say the rest.
export type Passed = "blocked" | "closed" | "saved" | "shared";

export const fileName = (title: string, number: string): string =>
  `degen-dungeon-${title.toLowerCase().replace(/[^a-z]+/gu, "-")}-${number.slice(0, 9).replace(" ", "")}.png`;

export function saveCard(
  source: string,
  title: string,
  number: string,
): Passed {
  const link = document.createElement("a");
  link.href = source;
  link.download = fileName(title, number);
  link.click();
  return "saved";
}

export async function shareCard(
  canvas: HTMLCanvasElement,
  title: string,
  number: string,
): Promise<Passed> {
  const blob = await new Promise<Blob | null>((done) => {
    canvas.toBlob(done);
  });
  if (blob === null) return "blocked";
  const offer = {
    files: [new File([blob], fileName(title, number), { type: "image/png" })],
    text: `${title} ${cardWords.play} ${playAt}`,
    title,
  };
  if (typeof navigator.canShare !== "function" || !navigator.canShare(offer))
    return "blocked";
  try {
    await navigator.share(offer);
    return "shared";
  } catch (error) {
    // Shut by the player, which is their own business; anything else is the frame saying no.
    return error instanceof DOMException && error.name === "AbortError"
      ? "closed"
      : "blocked";
  }
}
