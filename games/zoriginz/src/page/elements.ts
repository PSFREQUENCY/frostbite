// The page's parts, found once by id and checked for their tag, so a missing part fails loudly at the start instead of quietly later.
export function element<Tag extends keyof HTMLElementTagNameMap>(
  id: string,
  tag: Tag,
  root: Document = document,
): HTMLElementTagNameMap[Tag] {
  const found = root.getElementById(id);
  if (found === null || found.tagName.toLowerCase() !== tag)
    throw new Error(`Missing #${id}`);
  return found as HTMLElementTagNameMap[Tag];
}
