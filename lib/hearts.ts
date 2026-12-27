/** Hearts on a room's items: who loves what. The lists come from other people's browsers, so they're checked first. */

/** firestore.rules enforces the same number for each person. */
export const MOST_HEARTS = 400;
/** What each person loves, by person. */
export type Hearts = ReadonlyMap<string, string[]>;

export const readHearts = (data: Record<string, unknown>): string[] =>
  Array.isArray(data.items) ? [...new Set(data.items.filter((id): id is string => typeof id === "string"))].slice(0, MOST_HEARTS) : [];

/** Who loves each item, in the order people joined. Only counts people who are still in the room. */
export function lovedBy(hearts: Hearts, memberIds: string[]): Map<string, string[]> {
  const loved = new Map<string, string[]>();
  for (const person of memberIds) for (const item of hearts.get(person) ?? []) loved.set(item, [...(loved.get(item) ?? []), person]);
  return loved;
}

/** The items with the most hearts, best first. Between equals, whatever sits on top of the pile wins. */
export function mostLoved<T extends { id: string; hidden: boolean }>(elements: T[], loved: ReadonlyMap<string, string[]>, most = 12): T[] {
  const hearts = (e: T) => loved.get(e.id)?.length ?? 0;
  return elements.filter((e) => !e.hidden && hearts(e) > 0).reverse().sort((a, b) => hearts(b) - hearts(a)).slice(0, most);
}

/** Hearts for things that are long gone. They're only cleared when someone's list is nearly full, so putting an item back keeps its hearts. */
export const oldHearts = (mine: string[], itemIds: ReadonlySet<string>) => (mine.length < MOST_HEARTS - 20 ? [] : mine.filter((id) => !itemIds.has(id)));
