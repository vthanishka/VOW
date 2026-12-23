import assert from "node:assert/strict";
import { test } from "node:test";
import { pexelsProvider } from "./pexels.ts";
import { drawSample, sampleProvider } from "./sample.ts";
import { CATEGORIES, parseSearch, ProviderError, searchToQuery } from "./search.ts";

const search = (query = "") => parseSearch(new URLSearchParams(query));

const photo = {
  id: 7, width: 3000, height: 4000, url: "https://www.pexels.com/photo/7/", photographer: "Ana",
  photographer_url: "https://www.pexels.com/@ana", avg_color: null, alt: " A street ",
  src: { original: "https://images.pexels.com/photos/7/7.jpeg" },
};

/** Stands in for Pexels and records what it was asked. */
function fakePexels(status: number, body: unknown) {
  const calls: { url: URL; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url: new URL(url), init });
    return new Response(JSON.stringify(body), { status });
  }) as unknown as typeof fetch;
  return { calls, provider: pexelsProvider("secret", fetcher) };
}

test("a search survives a trip through the web address", () => {
  const query = "q=paris+caf%C3%A9&category=travel&orientation=portrait&color=blue";
  assert.equal(searchToQuery(search(query)), query);
});

test("unknown filters and pages are ignored", () => {
  assert.deepEqual(search("category=nope&orientation=wide&color=mud&page=-2"), search());
  assert.equal(search("page=1.5").page, 1);
  assert.equal(search(`q=${"x".repeat(300)}`).query.length, 100);
});

test("Pexels searches combine words, category and filters", async () => {
  const { calls, provider } = fakePexels(200, { photos: [photo], total_results: 50, next_page: "yes" });
  const result = await provider.search(search("q=paris&category=travel&orientation=portrait&color=blue&page=2"));
  assert.equal(calls[0].url.pathname, "/v1/search");
  assert.deepEqual(Object.fromEntries(calls[0].url.searchParams), {
    page: "2", per_page: "24", query: "paris travel", orientation: "portrait", color: "blue",
  });
  assert.equal(new Headers(calls[0].init.headers).get("Authorization"), "secret");
  assert.equal(result.nextPage, 3);
  assert.equal(result.total, 50);
  assert.equal(result.images[0].id, "pexels:7");
  assert.equal(result.images[0].title, "A street");
  assert.equal(result.images[0].creator, "Ana");
});

test("an empty search uses the curated feed, and the last page has no next", async () => {
  const { calls, provider } = fakePexels(200, { photos: [] });
  assert.equal((await provider.search(search())).nextPage, null);
  assert.equal(calls[0].url.pathname, "/v1/curated");
});

test("Pexels problems become clear messages", async () => {
  for (const [status, message] of [[401, /API key/], [429, /limit/], [500, /problem/]] as const) {
    await assert.rejects(fakePexels(status, {}).provider.search(search()), (e) => e instanceof ProviderError && message.test(e.message));
  }
  await assert.rejects(fakePexels(200, { odd: true }).provider.search(search()), /unexpected/);
  const offline = pexelsProvider("k", (async () => { throw new TypeError("offline"); }) as unknown as typeof fetch);
  await assert.rejects(offline.search(search()), /didn't respond/);
});

test("samples: every page is distinct and all can be drawn", async () => {
  const seen: string[] = [];
  for (let page: number | null = 1; page; ) {
    const result = await sampleProvider.search({ ...search(), page });
    seen.push(...result.images.map((i) => i.id));
    page = result.nextPage;
  }
  assert.equal(seen.length, 104);
  assert.equal(new Set(seen).size, 104);
  for (const id of seen) assert.ok(drawSample(id.replace("sample:", "")));
  assert.equal(drawSample("nope"), null);
});

test("samples: words and categories work together", async () => {
  const titles = async (q: string) => (await sampleProvider.search(search(q))).images.map((i) => i.title);
  assert.deepEqual(await titles("q=paris"), ["Paris street"]);
  assert.deepEqual(await titles("q=paris&category=food"), []);
  for (const { id } of CATEGORIES.filter((x) => x.id)) assert.equal((await titles(`category=${id}`)).length, 8);
});
