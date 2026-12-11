import type { TextEmphasis } from "../domain/types";

/** Use the earliest match and prefer the longest phrase at the same position. */
export function* matchPublicationEmphasis(text: string, emphasis: readonly TextEmphasis[] = []) {
  const valid = emphasis.filter((item) => item.phrase && ["bold", "accent", "highlight"].includes(item.kind));
  let cursor = 0;
  while (cursor < text.length) {
    const match = valid.map((item) => ({ item, start: text.indexOf(item.phrase, cursor) }))
      .filter(({ start }) => start >= 0)
      .sort((a, b) => a.start - b.start || b.item.phrase.length - a.item.phrase.length)[0];
    if (!match) return;
    yield match;
    cursor = match.start + match.item.phrase.length;
  }
}
