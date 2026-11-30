import type { Chronicle } from "../agents/chronicler.ts";

// The Dialogue Overlay: who is speaking, what they say, and (for a composed wanderer) what their face gives away; and the era card the
// Chronicler shows when the wheel turns. Both are page text over the screen, so they are sharp, read aloud by a screen reader, and never
// part of the picture the shader dissolves. Neither is a button, so nothing the hand touches ever moves when they appear.
export interface VoiceParts {
  readonly era: HTMLElement;
  readonly eraLines: HTMLOListElement;
  readonly eraTitle: HTMLElement;
  readonly box: HTMLElement;
  readonly say: HTMLElement;
  readonly speaker: HTMLElement;
  readonly thought: HTMLElement;
}

export interface VoiceOverlay {
  // A line from the narrator (no speaker), such as why a choice cannot be made.
  narrate(text: string): void;
  say(speaker: string, spoken: string, thought: string): void;
  era(chronicle: Chronicle): void;
  clear(): void;
}

export function createVoiceOverlay(parts: VoiceParts): VoiceOverlay {
  const show = (speaker: string, spoken: string, thought: string): void => {
    parts.speaker.textContent = speaker;
    parts.say.textContent = spoken;
    parts.thought.textContent = thought;
    parts.box.hidden = spoken === "";
    parts.box.classList.toggle("narrator", speaker === "");
  };
  return {
    clear() {
      show("", "", "");
      parts.era.hidden = true;
    },
    era(chronicle) {
      parts.eraTitle.textContent = chronicle.title;
      parts.eraLines.replaceChildren(
        ...chronicle.lines.map((line) => {
          const item = parts.eraLines.ownerDocument.createElement("li");
          item.textContent = line;
          return item;
        }),
      );
      parts.era.hidden = false;
    },
    narrate: (text) => show("", text, ""),
    say: (speaker, spoken, thought) => {
      show(speaker, spoken, thought);
      parts.era.hidden = true;
    },
  };
}
