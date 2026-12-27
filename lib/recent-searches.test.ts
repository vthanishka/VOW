import assert from "node:assert/strict";
import { test } from "node:test";
import { forgetSearch, forgetSearches, recentSearches, rememberSearch } from "./recent-searches.ts";

test("one recent search can go without the others, and all of them at once", () => {
  const kept = new Map<string, string>();
  globalThis.localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) } as unknown as Storage;
  for (const s of ["paris", "saree", "goa"]) rememberSearch(s);
  forgetSearch("saree");
  assert.deepEqual(recentSearches(), ["goa", "paris"]);
  forgetSearch("never searched");
  assert.equal(recentSearches().length, 2);
  forgetSearches();
  assert.deepEqual(recentSearches(), []);
});
