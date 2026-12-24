export const SORTS = [
  ["edited", "Recently edited"],
  ["created", "Newest first"],
  ["name", "Name"],
] as const;
export type Sort = (typeof SORTS)[number][0];

type Sortable = { name: string; createdAt: string; updatedAt: string };

export function sorted<T extends Sortable>(items: T[], by: Sort): T[] {
  const compare: Record<Sort, (a: T, b: T) => number> = {
    edited: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
    created: (a, b) => b.createdAt.localeCompare(a.createdAt),
    name: (a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }),
  };
  return [...items].sort(compare[by]);
}
