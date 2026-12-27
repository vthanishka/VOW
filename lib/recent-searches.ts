/** The last few things someone searched for, kept in this browser only. */
const KEY = "vow:recent-searches";
const MAX = 6;

export function recentSearches(): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((s): s is string => typeof s === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function write(searches: string[]) {
  try {
    localStorage.setItem(KEY, JSON.stringify(searches));
  } catch {
    // Searching works without it.
  }
}

export function rememberSearch(text: string) {
  const query = text.trim();
  if (query) write([query, ...recentSearches().filter((s) => s.toLowerCase() !== query.toLowerCase())].slice(0, MAX));
}

export const forgetSearch = (text: string) => write(recentSearches().filter((s) => s !== text));
export const forgetSearches = () => write([]);
